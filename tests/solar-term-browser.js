// Run with Playwright CLI's run-code on the running site's /web/ page.
async page => {
  const home = new URL('/web/', page.url()).href;
  const results = [];
  for (const zone of ['Asia/Shanghai', 'America/Los_Angeles']) {
    const context = await page.context().browser().newContext({ timezoneId: zone });
    try {
      const tab = await context.newPage();
      const errors = [];
      tab.on('pageerror', error => errors.push(error.message));
      await tab.clock.install({ time: new Date('2026-12-06T11:59+08:00') });
      let now = Date.parse('2026-12-06T12:00+08:00');
      await tab.clock.pauseAt(new Date(now));
      await tab.goto(home);
      await tab.locator('#today-term[data-start]').waitFor({ state: 'attached' });

      // Keep the same page open across both December transitions and New Year.
      const cases = [
        ['2026-12-06T12:00+08:00', '小雪', 'ST20', '2026-11-22T15:23+08:00'],
        ['2026-12-07T10:52:59.999+08:00', '小雪', 'ST20', '2026-11-22T15:23+08:00'],
        ['2026-12-07T10:53+08:00', '大雪', 'ST21', '2026-12-07T10:53+08:00'],
        ['2026-12-21T23:59+08:00', '大雪', 'ST21', '2026-12-07T10:53+08:00'],
        ['2026-12-22T04:49:59.999+08:00', '大雪', 'ST21', '2026-12-07T10:53+08:00'],
        ['2026-12-22T04:50+08:00', '冬至', 'ST22', '2026-12-22T04:50+08:00'],
        ['2027-01-01T00:00+08:00', '冬至', 'ST22', '2026-12-22T04:50+08:00'],
        ['2027-01-05T22:10+08:00', '小寒', 'ST23', '2027-01-05T22:10+08:00'],
      ];
      for (const [instant, name, id, start] of cases) {
        const target = Date.parse(instant);
        await tab.clock.fastForward(target - now);
        now = target;
        const card = tab.locator('a.today-card');
        const marked = tab.locator('.term-card.current');
        if (await card.locator('.today-v').textContent() !== name ||
            await card.locator('time').getAttribute('datetime') !== start ||
            await card.locator('time').textContent() !== '北京时间 ' + start.slice(0, 16).replace('T', ' ') + ' 交节' ||
            await card.getAttribute('href') !== '#/term/' + id ||
            await marked.count() !== 1 || await marked.getAttribute('data-term-id') !== id ||
            await marked.locator('.tc-now:not([hidden])').count() !== 1) {
          throw new Error(zone + ' ' + instant + ' 应显示' + name);
        }
      }
      // A failed timetable request must not fall back to the first day of the climatic range.
      await tab.route('**/data/solar-term-times.json', route => route.fulfill({ status: 404, body: '' }));
      await tab.reload();
      await tab.locator('#today-term[data-start]').waitFor({ state: 'attached' });
      if (await tab.locator('.today-d').textContent() !== '资料未覆盖' ||
          await tab.locator('a.today-card, .term-card.current').count() !== 0) {
        throw new Error(zone + ' 年表缺失时仍显示了节气');
      }
      if (errors.length) throw new Error(errors.join('\n'));
      results.push({ zone, instantsChecked: cases.length, missingTableChecked: true });
    } finally {
      await context.close();
    }
  }
  return results;
}
