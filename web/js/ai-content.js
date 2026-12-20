/* All generated copy, source excerpts, and conversation state come from the local service. */
async function solarApi(path, body) {
  const options = body === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  };
  const response = await fetch('/api/' + path, options);
  let data;
  try { data = await response.json(); } catch { throw new Error('无法读取本地 AI 服务，请用「一键启动网站.cmd」启动。'); }
  if (!response.ok) throw new Error(data.message || '本地服务请求失败');
  return data;
}

function sourceLink(title, url) {
  url = store.kg?.raw.source_pages?.[url] || url;
  return url && /^https:\/\//.test(url)
    ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>` : esc(title);
}

function renderEvidence(cites) {
  if (!cites?.length) return '';
  const links = new Map();
  for (const c of cites) {
    links.set(c.source, c.url);
    if (c.related_url) links.set(c.related_source, c.related_url);
  }
  return `<div class="passage-evidence"><p class="source-line"><strong>出处</strong>
    ${[...links].map(([title,url]) => sourceLink(title,url)).join(' · ')}</p></div>`;
}

function passage(item) {
  return `<p class="reading-copy">${esc(item.text)}</p>${renderEvidence(item.cites)}`;
}

function readingPanel(term) {
  return `<section class="reading-panel" data-term-reading="${esc(term.id)}" aria-label="${esc(term.name)}讲解">
    <div class="reading-bar"><div class="reading-switch" role="group" aria-label="讲解形式">
    ${[['intro','节气介绍'],['qa','带出处问答']].map(([k,v],i)=>
      `<button type="button" data-mode="${k}" aria-pressed="${i===0}">${v}</button>`).join('')}</div>
    <a class="text-link" href="#/qa/${esc(term.id)}">问问${esc(term.name)} →</a></div>
    <div class="reading-body" aria-live="polite">正在读取生成内容……</div></section>`;
}

async function bindReadingPanel(container) {
  const panel = container.querySelector('[data-term-reading]');
  if (!panel) return;
  const body = panel.querySelector('.reading-body');
  let mode = 'intro';
  let item;
  function show() {
    if (item === undefined) return;
    if (!item) {
      body.innerHTML = '<p class="muted">本节气的 AI 稿件待生成。</p><a class="text-link" href="#studio">前往创作台 →</a>';
      return;
    }
    const content = item.content;
    body.innerHTML = mode === 'qa' ? content.qa.map(q=>
      `<article class="ai-qa-item"><h4>${esc(q.question)}</h4>${passage(q.answer)}</article>`).join('') : passage(content[mode]);
  }
  panel.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{
    mode = button.dataset.mode;
    panel.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    show();
  });
  try { item = (await solarApi('library/' + panel.dataset.termReading)).item; show(); }
  catch (e) { body.textContent = e.message; }
}

function aiPage(title, content) {
  setSeason(null);
  const container = document.getElementById('scroll-container');
  container.innerHTML = `<section class="panel subpage-panel"><div class="subpage ai-page">
    <header class="ai-heading"><h2>${esc(title)}</h2></header>${content}</div></section>`;
  return container.querySelector('.ai-page');
}

function termOptions(selected) {
  return (store.terms || []).map(t=>
    `<option value="${esc(t.id)}" ${selected===t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
}

function turnHtml(turn) {
  const a = turn.answer;
  const tag = a.kind === 'memory' ? '个人记忆'
    : [a.kind === 'general' ? 'AI 通识回答' : '', a.model].filter(Boolean).join(' · ');
  return `<article class="chat-turn is-user"><div class="chat-bubble">${esc(turn.question)}</div></article>
    <article class="chat-turn is-ai"><span class="chat-avatar" aria-hidden="true">节</span>
      <div class="chat-body"><div class="answer-text">${esc(a.text)}</div>${renderEvidence(a.cites)}
      <small class="chat-meta">${esc(tag)}</small></div></article>`;
}

async function renderQa(term) {
  const suggestions = [
    '立春为什么要“咬春”？',
    '夏至是一年里最热的一天吗？',
    '霜降的名字是怎么来的？',
    '冬至为什么要吃饺子？',
    '二十四节气是怎么定出来的？',
    '小满为什么没有“大满”？'
  ];
  const emptyState = () => `<div class="qa-empty">
    <span class="qa-empty-glyph" aria-hidden="true">问</span>
    <p class="qa-empty-title">四时有问，皆可作答</p>
    <p class="qa-empty-desc">节气、物候、食俗、农事，或者任何你想知道的时令问题。</p>
    <div class="qa-suggest">${suggestions.map(q=>
      `<button type="button" class="qa-chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>`;
  const page = aiPage('节气问答', `<section class="qa-stage">
      <div class="qa-topbar">
        <div class="qa-title">
          <strong>节气问答</strong>
          <span>问四时 · 春生夏长，秋收冬藏，想到什么都可以直接问</span>
        </div>
        <div class="qa-bar-tools">
          <label class="qa-session">对话 <select id="chat-select" aria-label="对话"></select></label>
          <div class="qa-toolset">
            <button type="button" class="qa-ghost" id="new-chat">新对话</button>
            <button type="button" class="qa-ghost" id="delete-chat">删除此对话</button>
          </div>
        </div>
      </div>
      <details class="ai-memory qa-memory"><summary>个人记忆 · 让 AI 记住你的表达偏好</summary>
        <label for="preference">同一浏览器的新对话也会使用这些偏好。</label>
        <textarea id="preference" maxlength="600" rows="2" placeholder="例如：用适合小学生的短句回答"></textarea>
        <div class="qa-memory-actions">
          <button type="button" class="qa-ghost" id="save-memory">保存偏好</button>
          <button type="button" class="qa-ghost" id="clear-memory">清除偏好</button>
          <span id="memory-status" role="status"></span>
        </div></details>
      <div class="qa-feed" id="chat-log" aria-label="对话记录"></div>
      <div class="qa-compose">
        <div class="qa-context"><label for="chat-term">当前节气</label>
          <select id="chat-term"><option value="">跟随对话</option>${termOptions(term)}</select></div>
        <form class="qa-form" id="chat-form"><input class="qa-input" id="question" aria-label="问题" required maxlength="1400"
          placeholder="输入你的问题，按回车发送" autocomplete="off"><button class="qa-submit" aria-label="发送">问</button></form>
        <p class="ai-status" id="chat-status" role="status">正在连接本地服务……</p>
      </div>
    </section>`);
  page.classList.add('qa-page');
  const $ = s=>page.querySelector(s);
  let sid = '', sessions = [], pending = false, retry = null, navigation = 0;
  function enabled(value) {
    pending = !value;
    for (const el of page.querySelectorAll('#chat-form button,#chat-select,#new-chat,#delete-chat,#chat-term')) el.disabled = !value;
  }
  function select(id) {
    sid = id;
    sessionStorage.setItem('solar-chat',id);
    $('#chat-select').innerHTML = sessions.length ? sessions.map(s=>
      `<option value="${esc(s.id)}">${esc(s.title)}</option>`).join('') : '<option>新对话</option>';
    if (sid) $('#chat-select').value=sid;
  }
  async function history() {
    const revision = ++navigation;
    const turns = sid ? (await solarApi('sessions/' + sid)).turns : [];
    if (revision !== navigation) return;
    $('#chat-log').innerHTML = turns.length ? turns.map(turnHtml).join('') : emptyState();
    $('#chat-status').textContent = '';
  }
  async function newChat() {
    const data = await solarApi('sessions',{});
    sessions.unshift({id:data.id,title:'新对话'}); select(data.id);
    $('#chat-log').innerHTML=emptyState(); retry=null;
  }
  async function act(fn) {
    if (pending) return;
    enabled(false);
    try { await fn(); } catch(e) { $('#chat-status').textContent=e.message; } finally { enabled(true); }
  }
  $('#chat-select').onchange = e=>act(async()=>{ select(e.target.value); retry=null; await history(); });
  $('#new-chat').onclick=()=>act(async()=>{ await newChat(); $('#chat-status').textContent='已开始新对话。'; });
  $('#delete-chat').onclick=()=>act(async()=>{
    if (!sid || !window.confirm('删除此对话及其历史记录？')) return;
    await solarApi('sessions/delete',{session:sid});
    sessions=sessions.filter(s=>s.id!==sid); select(sessions[0]?.id || ''); await history();
  });
  async function saveMemory(value) {
    try {
      const result=await solarApi('memory',{preference:value});
      $('#preference').value=result.preference; $('#memory-status').textContent=value ? '已保存' : '已清除';
    } catch(e) { $('#memory-status').textContent=e.message; }
  }
  $('#save-memory').onclick=()=>saveMemory($('#preference').value);
  $('#clear-memory').onclick=()=>saveMemory('');
  $('#chat-log').addEventListener('click', e=>{
    const chip = e.target.closest('.qa-chip');
    if (!chip || pending) return;
    $('#question').value = chip.dataset.q;
    $('#chat-form').requestSubmit();
  });
  $('#chat-form').onsubmit=e=>{
    e.preventDefault();
    const question=$('#question').value.trim(), termId=$('#chat-term').value || null;
    if (!question || pending) return;
    act(async()=>{
      if (!sid) await newChat();
      if (!retry || retry.question!==question || retry.term!==termId || retry.session!==sid)
        retry={session:sid,question,term:termId,request:crypto.randomUUID()};
      $('#chat-status').textContent='DeepSeek 正在回答……';
      const answer=await solarApi('chat',retry);
      if ($('#chat-log').querySelector('.qa-empty')) $('#chat-log').innerHTML='';
      $('#chat-log').insertAdjacentHTML('beforeend',turnHtml({question,answer}));
      if ($('#question').value.trim()===question) $('#question').value='';
      retry=null; $('#chat-status').textContent='';
      const data=await solarApi('sessions');
      sessions=data.sessions; select(sid);
      if (answer.kind==='memory') $('#preference').value=data.preference;
      $('#chat-log').lastElementChild?.scrollIntoView({block:'nearest'});
      $('#chat-term').value=termId || '';
    });
  };
  enabled(false);
  try {
    const data=await solarApi('sessions'); sessions=data.sessions;
    $('#preference').value=data.preference;
    const remembered=sessionStorage.getItem('solar-chat');
    select(sessions.some(s=>s.id===remembered) ? remembered : sessions[0]?.id || '');
    await history();
  } catch(e) { $('#chat-status').textContent=e.message; } finally { enabled(true); }
}

const STUDIO_KINDS = [
  ['moments', '朋友圈文案'],
  ['article', '科普短文'],
  ['poster', '海报题签'],
  ['poem', '节气小诗']
];

async function renderStudio() {
  const focus = (store.terms || []).find(t => t.id === (getCurrentTerm(store.terms || []) || {}).id) || (store.terms || [])[0];
  const page = aiPage('AI 创作台', `
    <div class="studio-intro">
      <p class="qa-kicker">SOLAR TERMS STUDIO</p>
      <p class="qa-lead">选一个节气，挑一种体裁，写一段可以马上用的时令文字。生成结果可复制，也可换一版再写。</p>
    </div>
    <section class="studio-shell">
      <div class="studio-form">
        <div class="studio-row">
          <label class="studio-field"><span>节气</span>
            <select id="studio-term">${termOptions(focus && focus.id)}</select>
          </label>
          <div class="studio-kinds" role="group" aria-label="创作体裁">
            ${STUDIO_KINDS.map(([k, v], i) => `<button type="button" class="studio-kind${i === 0 ? ' is-active' : ''}" data-kind="${k}" aria-pressed="${i === 0}">${v}</button>`).join('')}
          </div>
        </div>
        <label class="studio-field studio-note-field"><span>补充要求（选填）</span>
          <textarea id="studio-note" maxlength="300" rows="2" placeholder="例如：适合公众号发布、提到春饼做法、语气轻快……"></textarea>
        </label>
        <div class="studio-actions">
          <button type="button" class="studio-generate" id="studio-generate">开始创作</button>
          <span class="ai-status" id="studio-status" role="status"></span>
        </div>
      </div>
      <article class="studio-result" id="studio-result" hidden>
        <div class="studio-result-head">
          <div><span class="studio-result-kicker">创作结果</span><span class="studio-result-meta" id="studio-meta"></span></div>
          <div class="studio-result-actions">
            <button type="button" class="qa-ghost" id="studio-again">再写一版</button>
            <button type="button" class="qa-ghost" id="studio-copy">复制</button>
          </div>
        </div>
        <div class="studio-text" id="studio-text" aria-live="polite"></div>
      </article>
      <div class="studio-empty" id="studio-empty">
        <span class="qa-empty-glyph" aria-hidden="true">创</span>
        <p class="qa-empty-title">因时成文</p>
        <p class="qa-empty-desc">选好节气与体裁，写一句要求，剩下的交给它。</p>
      </div>
    </section>`);
  const $ = s => page.querySelector(s);
  const terms = new Map((store.terms || []).map(t => [t.id, t.name]));
  const kindNames = new Map(STUDIO_KINDS);
  let kind = 'moments', pending = false, lastText = '';

  page.querySelectorAll('.studio-kind').forEach(btn => {
    btn.addEventListener('click', () => {
      kind = btn.dataset.kind;
      page.querySelectorAll('.studio-kind').forEach(b => {
        b.classList.toggle('is-active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
    });
  });

  async function copyText() {
    if (!lastText) return;
    try {
      await navigator.clipboard.writeText(lastText);
      $('#studio-status').textContent = '已复制到剪贴板。';
    } catch {
      const area = document.createElement('textarea');
      area.value = lastText;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
      $('#studio-status').textContent = '已复制到剪贴板。';
    }
  }

  async function create() {
    if (pending) return;
    const term = $('#studio-term').value;
    const note = $('#studio-note').value.trim();
    pending = true;
    $('#studio-generate').disabled = true;
    $('#studio-again').disabled = true;
    $('#studio-status').textContent = '正在创作……';
    try {
      const data = await solarApi('create', { term, kind, note });
      if (!page.isConnected) return;
      lastText = data.text;
      $('#studio-text').textContent = data.text;
      $('#studio-meta').textContent = `${terms.get(term) || ''} · ${kindNames.get(kind) || ''}${data.model ? ` · ${data.model}` : ''}`;
      $('#studio-result').hidden = false;
      $('#studio-empty').hidden = true;
      $('#studio-status').textContent = '';
    } catch (e) {
      $('#studio-status').textContent = e.message;
    } finally {
      pending = false;
      $('#studio-generate').disabled = false;
      if ($('#studio-again')) $('#studio-again').disabled = false;
    }
  }

  $('#studio-generate').onclick = create;
  $('#studio-again').onclick = create;
  $('#studio-copy').onclick = copyText;
}

