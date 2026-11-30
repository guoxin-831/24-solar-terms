const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const web = path.resolve(__dirname, '../web');
const calendar = JSON.parse(readFileSync(path.join(web, 'data/solar-term-times.json'), 'utf8'));
const browser = vm.createContext({});
vm.runInContext(readFileSync(path.join(web, 'js/data-loader.js'), 'utf8'), browser);
const { solarTermPeriod } = browser;

function at(iso) {
  return solarTermPeriod(calendar, Date.parse(iso));
}

test('2026 年大雪、冬至按年历分钟切换', () => {
  const cases = [
    ['2026-12-06T12:00:00+08:00', '小雪'],
    ['2026-12-07T10:52:59.999+08:00', '小雪'],
    ['2026-12-07T10:53:00+08:00', '大雪'],
    ['2026-12-21T23:59:59+08:00', '大雪'],
    ['2026-12-22T04:49:59.999+08:00', '大雪'],
    ['2026-12-22T04:50:00+08:00', '冬至'],
    ['2026-12-21T20:50:00Z', '冬至'],
  ];
  for (const [instant, expected] of cases) assert.equal(at(instant).current.name, expected, instant);
});

test('使用对应年份的数据，北京时间元旦至小寒沿用上一年冬至', () => {
  assert.equal(at('2025-12-07T05:05+08:00').current.name, '大雪');
  assert.equal(at('2026-12-07T05:05+08:00').current.name, '小雪');
  assert.equal(at('2025-12-31T16:00:00Z').current.start, '2025-12-21T23:03+08:00');
  assert.equal(at('2026-01-05T16:22:59.999+08:00').current.name, '冬至');
  assert.equal(at('2026-01-05T16:23:00+08:00').current.name, '小寒');
});

test('核对所有已收录年份的 24 个边界、前一毫秒和后一毫秒', () => {
  let previous = calendar.precedingWinterSolstice;
  for (const [year, times] of Object.entries(calendar.years)) {
    assert.equal(at(year + '-01-01T00:00+08:00').current.start, previous);
    const rows = Object.entries(times).sort((a, b) => Date.parse(a[1]) - Date.parse(b[1]));
    assert.equal(rows.length, 24);
    for (const [name, start] of rows) {
      const boundary = Date.parse(start);
      const before = solarTermPeriod(calendar, boundary - 1);
      assert.equal(before.current.start, previous, start);
      assert.equal(before.nextAt, boundary, start);
      assert.equal(solarTermPeriod(calendar, boundary).current.name, name, start);
      assert.equal(solarTermPeriod(calendar, boundary + 1).current.start, start);
      previous = start;
    }
  }
});

test('年表缺失、缺项或时间没有明确时区时不标记今日节气', () => {
  const now = Date.parse('2026-12-07T12:00+08:00');
  const years = { ...calendar.years };
  delete years[2026];
  assert.equal(solarTermPeriod({ years }, now).current, null);
  years[2026] = { ...calendar.years[2026], 大雪: '2026-12-07T10:53' };
  assert.equal(solarTermPeriod({ years }, now).current, null);
  delete years[2026]['大雪'];
  assert.equal(solarTermPeriod({ years }, now).current, null);
  assert.equal(solarTermPeriod(null, now).current, null);
});
