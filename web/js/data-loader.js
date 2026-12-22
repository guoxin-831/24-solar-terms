/* ============================================
   data-loader.js — 读取最终交付数据并归一化
   数据源：二十四节气智能体_数据与知识交付
   基础资料 data/solar_terms.json + 知识关系 kg/relations.json
   前端不写死任何节气内容。
   ============================================ */

const DATA_PATHS = {
  terms: '/api/knowledge/terms',
  relations: '/api/knowledge/graph',
  termTimes: 'data/solar-term-times.json',
  glossary: 'data/glossary.json',
  termPoems: 'data/term-poems.json',
  book: 'data/book-excerpts.json',
  hou: 'data/hou-notes.json',
  kgExtra: 'data/kg-extra.json',
  foodRecipes: 'data/food-recipes.json',
  regionKnowledge: 'data/region-knowledge.json',
  termTravel: 'data/term-travel.json',
  provinceLisi: 'data/province-lisi.json'
};

/* 交付数据用中文季节，前端内部用英文键驱动配色 */
const SEASON_MAP = {
  '春': { key: 'spring', cn: '春', en: 'SPRING' },
  '夏': { key: 'summer', cn: '夏', en: 'SUMMER' },
  '秋': { key: 'autumn', cn: '秋', en: 'AUTUMN' },
  '冬': { key: 'winter', cn: '冬', en: 'WINTER' }
};
const SEASON_KEYS = ['spring', 'summer', 'autumn', 'winter'];

/* 关系类型 → 前端分组 */
const REL_BUCKET = {
  has_phenology: 'phenology',
  has_custom:    'custom',
  has_food:      'food',
  has_poem:      'poem'
};

const EMPTY_GROUP = () => ({ phenology: [], custom: [], food: [], poem: [] });

/** 拉取单个 JSON，失败返回 null 并记录原因 */
async function fetchJson(key) {
  try {
    const res = await fetch(DATA_PATHS[key]);
    if (!res.ok) return { data: null, error: `${DATA_PATHS[key]} 返回 ${res.status}` };
    return { data: await res.json(), error: null };
  } catch (e) {
    return { data: null, error: `${DATA_PATHS[key]} 无法读取（${e.message}）` };
  }
}

/* ---------- 字段解析 ---------- */

/** 交付数据用全角分号分隔多项内容 */
function splitSemi(value) {
  return String(value || '')
    .split(/[；;]/)
    .map(s => s.trim())
    .filter(Boolean);
}

/** "太阳黄经 315°；公历 2 月 3—5 日" → 黄经与起始日期 */
function parseRule(rule) {
  const s = String(rule || '');
  const sun = /(\d{1,3})\s*°/.exec(s);
  const m = /(\d{1,2})\s*月\s*(\d{1,2})\s*[—\-–~至]\s*(\d{1,2})\s*日/.exec(s);
  return {
    sun: sun ? sun[1] : '',
    month: m ? +m[1] : null,
    day: m ? +m[2] : null,
    endDay: m ? +m[3] : null
  };
}

function parseAlmanacTime(value, datePrefix) {
  return typeof value === 'string' && value.startsWith(datePrefix) && value.endsWith('+08:00')
    ? Date.parse(value) : NaN;
}

/** 香港天文台的年表使用 UTC+08:00。区间左闭右开，元旦至小寒之间沿用上年冬至。 */
function solarTermPeriod(calendar, instant = Date.now()) {
  const now = Number(instant);
  const offset = 8 * 60 * 60 * 1000;
  const year = new Date(now + offset).getUTCFullYear();
  const nextYearStart = Date.UTC(year + 1, 0, 1) - offset;
  const years = calendar?.years;
  const starts = Object.entries(years?.[year] || {});
  if (starts.length !== 24) {
    return { current: null, nextAt: years?.[year + 1] ? nextYearStart : null };
  }

  const winter = years[year - 1]?.['冬至'] || calendar.precedingWinterSolstice;
  const winterAt = parseAlmanacTime(winter, `${year - 1}-12-`);
  let current = Number.isFinite(winterAt) ? { name: '冬至', start: winter, at: winterAt } : null;
  let nextAt = nextYearStart;
  for (const [name, start] of starts) {
    const at = parseAlmanacTime(start, year + '-');
    if (!Number.isFinite(at)) return { current: null, nextAt: null };
    if (at > now) {
      nextAt = Math.min(nextAt, at);
    } else if (!current || at > current.at) {
      current = { name, start, at };
    }
  }
  return { current, nextAt };
}

/** "张栻《立春偶成》：律回岁晚冰霜少……" → 题名 + 正文 */
function parsePoem(raw) {
  const s = String(raw || '').trim();
  if (!s || ['未收录', '未见记载', '资料未覆盖'].includes(s)) return null;
  const i = s.search(/[：:]/);
  if (i < 0) return { title: s, content: '' };
  return { title: s.slice(0, i).trim(), content: s.slice(i + 1).trim() };
}

/** 拆分来源，并识别其中的资料链接 */
function parseSources(raw) {
  return splitSemi(raw).map(text => {
    const m = /https?:\/\/[^\s；;]+/.exec(text);
    return m
      ? { text: text.replace(m[0], '').trim(), url: m[0] }
      : { text, url: null };
  });
}

/* ---------- 知识关系索引 ---------- */

function buildKg(raw) {
  if (!raw || !Array.isArray(raw.nodes) || !Array.isArray(raw.relations)) return null;

  const nodeById = new Map(raw.nodes.map(n => [n.id, n]));
  const solarNodes = raw.nodes.filter(n => n.type === 'solar_term');
  const byName = new Map(solarNodes.map(n => [n.name, n]));
  const groups = new Map();
  const typeCounts = {};

  raw.nodes.forEach(n => { typeCounts[n.type] = (typeCounts[n.type] || 0) + 1; });

  raw.relations.forEach(r => {
    const bucket = REL_BUCKET[r.type];
    if (!bucket) return;
    const from = nodeById.get(r.from);
    const to = nodeById.get(r.to);
    if (!from || from.type !== 'solar_term' || !to) return;
    if (!groups.has(r.from)) groups.set(r.from, EMPTY_GROUP());
    groups.get(r.from)[bucket].push({ node: to, relation: r });
  });

  groups.forEach(g => {
    g.phenology.sort((a, b) => (a.relation.order || 0) - (b.relation.order || 0));
  });

  return {
    raw,
    nodeById,
    solarNodes,
    byName,
    groups,
    stats: {
      nodes: raw.nodes.length,
      relations: raw.relations.length,
      typeCounts
    }
  };
}

/* ---------- 节气记录归一化 ---------- */

function normalizeTerm(raw, index, kg) {
  const node = kg ? kg.byName.get(raw.name) : null;
  const season = SEASON_MAP[node && node.season] ||
    SEASON_MAP[['春', '夏', '秋', '冬'][Math.floor(index / 6)]] ||
    SEASON_MAP['春'];

  const rule = parseRule(raw.term_rule);
  const calendar = splitSemi(raw.term_rule).find(part => part.includes('公历')) || raw.term_rule || '';

  return {
    id: node ? node.id : `ST${String(index + 1).padStart(2, '0')}`,
    index,
    name: raw.name || '',
    season: season.key,
    seasonCn: season.cn,
    seasonEn: season.en,
    term_rule: raw.term_rule || '',
    calendar,
    sun: rule.sun,
    month: rule.month,
    day: rule.day,
    endDay: rule.endDay,
    climate: raw.climate || '',
    phenology: splitSemi(raw.phenology),
    customs: splitSemi(raw.custom),
    foods: splitSemi(raw.food),
    poem: parsePoem(raw.poem),
    poemNote: raw.poem_note || '',
    regions: splitSemi(raw.region),
    sources: parseSources(raw.sources),
    relations: (kg && kg.groups.get(node && node.id)) || EMPTY_GROUP()
  };
}

function validateTerms(terms, rawList) {
  const problems = [];
  if (!Array.isArray(rawList)) return ['节气表不是数组'];
  rawList.forEach((t, i) => {
    ['name', 'term_rule', 'climate', 'phenology', 'custom', 'food', 'region', 'sources']
      .forEach(f => { if (!t || t[f] === undefined) problems.push(`第 ${i + 1} 条缺少字段 ${f}`); });
  });
  if (terms.length && terms.length !== 24) problems.push(`节气记录为 ${terms.length} 条，预期 24 条`);
  return problems;
}

async function loadAllData() {
  const [termsRes, relRes, timesRes, glossRes, poemRes, bookRes, houRes, extraRes, recipeRes, regionRes, travelRes, lisiRes] = await Promise.all([
    fetchJson('terms'), fetchJson('relations'), fetchJson('termTimes'), fetchJson('glossary'),
    fetchJson('termPoems'), fetchJson('book'), fetchJson('hou'), fetchJson('kgExtra'), fetchJson('foodRecipes'), fetchJson('regionKnowledge'), fetchJson('termTravel'), fetchJson('provinceLisi')
  ]);
  const problems = [termsRes.error, relRes.error, timesRes.error].filter(Boolean);
  const kg = buildKg(relRes.data);
  const glossary = glossRes.data && typeof glossRes.data === 'object' ? glossRes.data : {};
  const termPoems = poemRes.data && typeof poemRes.data === 'object' ? poemRes.data : {};
  const bookRaw = bookRes.data && typeof bookRes.data === 'object' ? bookRes.data : null;
  const bookExcerpts = bookRaw?.terms || {};
  const bookNotes = Array.isArray(bookRaw?.notes) ? bookRaw.notes : [];
  const houNotes = houRes.data && typeof houRes.data === 'object' ? houRes.data : {};
  const extraRaw = extraRes.data && typeof extraRes.data === 'object' ? extraRes.data : {};
  const kgExtra = {
    source: extraRaw.source || '',
    farmingNote: extraRaw.farmingNote || '',
    similarityNote: extraRaw.similarityNote || '',
    farming: extraRaw.farming && typeof extraRaw.farming === 'object' ? extraRaw.farming : {},
    similarity: Array.isArray(extraRaw.similarity) ? extraRaw.similarity : []
  };
  const foodRecipes = recipeRes.data && typeof recipeRes.data.recipes === 'object' ? recipeRes.data.recipes : {};
  const regionRaw = regionRes.data && typeof regionRes.data === 'object' ? regionRes.data : {};
  const regionKnowledge = {
    note: regionRaw.note || '',
    fields: Array.isArray(regionRaw.fields) ? regionRaw.fields : [],
    regions: regionRaw.regions && typeof regionRaw.regions === 'object' ? regionRaw.regions : {}
  };
  const travelRaw = travelRes.data && typeof travelRes.data === 'object' ? travelRes.data : {};
  const termTravel = travelRaw.terms && typeof travelRaw.terms === 'object' ? travelRaw.terms : {};
  const lisiRaw = lisiRes.data && typeof lisiRes.data === 'object' ? lisiRes.data : {};
  const provinceLisi = {
    note: lisiRaw.note || '',
    fields: Array.isArray(lisiRaw.fields) ? lisiRaw.fields : [],
    terms: Array.isArray(lisiRaw.terms) ? lisiRaw.terms : [],
    provinces: lisiRaw.provinces && typeof lisiRaw.provinces === 'object' ? lisiRaw.provinces : {}
  };
  const terms = Array.isArray(termsRes.data)
    ? termsRes.data.map((row, i) => normalizeTerm(row, i, kg)) : null;
  if (terms) problems.push(...validateTerms(terms, termsRes.data));
  const farmCount = Object.values(kgExtra.farming).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);
  const extraRelations = farmCount + kgExtra.similarity.length;
  return { terms, kg, termTimes: timesRes.data, glossary, termPoems, bookExcerpts, bookNotes, houNotes, kgExtra, foodRecipes, regionKnowledge, termTravel, provinceLisi, problems, counts: { terms: terms?.length || 0,
    nodes: kg?.stats.nodes || 0, relations: (kg?.stats.relations || 0) + extraRelations } };
}


