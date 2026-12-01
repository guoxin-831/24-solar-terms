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
    ${[...links].map(([title,url]) => sourceLink(title,url)).join(' · ')}</p>
    <details><summary>查看知识库原文</summary><dl>${cites.map(c =>
      `<dt>${esc(c.name)} · ${esc(c.label)} <small><a href="/api/knowledge/evidence/${encodeURIComponent(c.ref)}"
        target="_blank" rel="noopener">${esc(c.ref)}</a></small></dt><dd>${esc(c.quote)}</dd>`).join('')}
    </dl></details></div>`;
}

function passage(item) {
  return `<p class="reading-copy">${esc(item.text)}</p>${renderEvidence(item.cites)}`;
}

function readingPanel(term) {
  return `<section class="reading-panel" data-term-reading="${esc(term.id)}" aria-label="${esc(term.name)}讲解">
    <div class="reading-bar"><div class="reading-switch" role="group" aria-label="讲解形式">
    ${[['intro','节气介绍'],['broadcast','口播稿'],['qa','带出处问答']].map(([k,v],i)=>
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
  const page = aiPage('节气问答', `<div class="qa-intro">
      <div>
        <p class="qa-kicker">ASK THE SEASONS</p>
        <p class="qa-lead">春生夏长，秋收冬藏。关于节气与时令的问题，想到什么都可以直接问。</p>
      </div>
      <span class="qa-seal" aria-hidden="true">问四时</span>
    </div>
    <section class="qa-stage">
      <div class="qa-topbar">
        <label class="qa-session">对话 <select id="chat-select" aria-label="对话"></select></label>
        <div class="qa-toolset">
          <button type="button" class="qa-ghost" id="new-chat">新对话</button>
          <button type="button" class="qa-ghost" id="delete-chat">删除此对话</button>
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

function scoreText(scores) {
  return scores && Object.hasOwn(scores,'faithfulness')
    ? `事实 ${scores.faithfulness}/5 · 切题 ${scores.relevance}/5 · 表达 ${scores.clarity}/5` : '引文或结构检查未通过';
}

async function renderStudio() {
  const page = aiPage('AI 创作台', `<div class="ai-summary" aria-live="polite"></div>
    <div class="ai-toolbar"><button type="button" class="ai-primary" id="batch-all" disabled>生成全部未入库节气</button>
    <label>单个节气 <select id="batch-term">${termOptions()}</select></label>
    <button type="button" class="ai-action" id="batch-one" disabled>为此节气生成新版</button>
    <a class="text-link" href="/api/library" download="节气生成内容库.json">导出内容库</a></div>
    <p class="ai-status" id="job-status" role="status"></p>
    <p class="ai-status" id="action-status" role="alert"></p>
    <h3>生成内容库</h3><div class="library-grid"></div>
    <details class="studio-detail"><summary>知识库覆盖</summary><div id="audit"></div></details>
    <details class="studio-detail"><summary>生成质量评估</summary><div id="reviews"></div></details>
    <details class="studio-detail" id="prompt-detail"><summary>Prompt 模板库</summary><div id="prompts"></div></details>`);
  const $=s=>page.querySelector(s);
  const names=new Map((store.terms || []).map(t=>[t.id,t.name]));
  let timer;
  function jobText(job) {
    if (!job) return '';
    const states={running:'生成中',complete:'已完成',partial:'部分完成',interrupted:'服务曾中断，可继续生成'};
    const current=(job.current||[]).map(t=>names.get(t)).join('、');
    const fails=Object.entries(job.failures||{}).map(([t,msg])=>names.get(t)+' · '+msg);
    return `${states[job.state] || job.state} ｜ 本次入库 ${job.succeeded.length}，已有 ${job.skipped}，共 ${job.total} 个节气。${current ? '正在处理'+current+'。' : ''} ${fails.join('　')}`;
  }
  async function refresh() {
    clearTimeout(timer);
    if (!page.isConnected) return;
    try {
      const {status,audit,catalog,reviews,job}=await solarApi('workbench');
      if (!page.isConnected) return;
      const count=Object.keys(catalog).length, running=job?.state==='running';
      $('.ai-summary').textContent=`${status.model} · ${status.configured ? '密钥已配置' : '等待配置密钥'}　｜　已入库 ${count} / ${audit.terms} 个节气`;
      $('#batch-all').disabled=running || !status.configured;
      $('#batch-one').disabled=running || !status.configured;
      $('#job-status').textContent=jobText(job);
      $('.library-grid').innerHTML=[...names].map(([id,name])=>
        `<a href="#/term/${esc(id)}" class="library-term"><strong>${esc(name)}</strong>
          <small>${catalog[id] ? '已评估入库' : '待生成'}</small></a>`).join('');
      $('#audit').innerHTML=`<p>${audit.terms} 个节气 · ${audit.field_records} 条字段资料 · ${audit.graph.relations} 条知识关系。
        诗词补录 ${audit.poems_supplemented} 项。</p><p>${esc(audit.limits)}</p>
        <ul class="audit-list">${audit.coverage.map(t=>`<li>${esc(t.name)}　${t.fields.length}/${Object.keys(audit.field_names).length} 类</li>`).join('')}</ul>
        <p>字段包括${Object.values(audit.field_names).map(esc).join('、')}。</p>`;
      $('#reviews').innerHTML=reviews.length ? reviews.map(r=>
        `<details><summary>${esc(names.get(r.term))} · ${r.report.passed ? '通过' : '退回'} · ${esc(scoreText(r.report.scores))}</summary>
          <p>${esc(r.created)} · 第 ${r.report.attempt} 稿</p>${(r.report.issues||[]).map(i=>`<p>${esc(i)}</p>`).join('')}</details>`).join('') : '<p>尚无评估记录。</p>';
      if (running) timer=setTimeout(refresh,3000);
    } catch(e) { $('#action-status').textContent=e.message; }
  }
  async function start(body) {
    $('#batch-all').disabled=true; $('#batch-one').disabled=true;
    $('#action-status').textContent='';
    try { await solarApi('batch',body); } catch(e) { $('#action-status').textContent=e.message; }
    await refresh();
  }
  $('#batch-all').onclick=()=>start({});
  $('#batch-one').onclick=()=>start({terms:[$('#batch-term').value],regenerate:true});
  $('#prompt-detail').ontoggle=async e=>{
    if (!e.target.open || $('#prompts').childElementCount) return;
    try {
      const prompts=await solarApi('prompts');
      $('#prompts').innerHTML=prompts.map(p=>`<details><summary>${esc(p.label)}</summary><pre>${esc(p.template)}</pre></details>`).join('');
    } catch(err) { $('#prompts').textContent=err.message; }
  };
  await refresh();
}
