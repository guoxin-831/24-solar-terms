async page => {
  const base = new URL('/web/', page.url()).href;
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const require = (condition, message) => { if (!condition) throw new Error(message); };

  await page.goto(base+'#overview');
  await page.reload();
  await page.locator('.term-card').first().waitFor({state:'attached'});
  require(await page.locator('.term-card').count()===24,'总览卡片缺项');
  await page.goto(base+'#/relations/ST18');
  await page.getByRole('heading',{name:'关系图谱'}).waitFor();
  require(await page.locator('.kg-center-name').textContent()==='霜降','图谱未打开选中节气');
  await page.goto(base+'#studio');
  await page.getByText(/已入库 24 \/ 24/).waitFor();
  const response=await page.request.get(new URL('/api/library',base).href);
  const library=(await response.json()).items;
  const no=Object.keys(library).length;
  require(no===24,'生成库未覆盖 24 个节气');
  await page.getByText('Prompt 模板库',{exact:true}).click();
  await page.getByText('意图与指代识别',{exact:true}).waitFor();
  await page.getByText('生成质量评估',{exact:true}).click();
  require(await page.locator('#reviews details').count() >= 24,'质量评估记录不足');

  for (const [id, record] of Object.entries(library)) {
    await page.goto(base+'#/term/'+id);
    const panel=page.locator('[data-term-reading="'+id+'"]');
    await panel.locator('.reading-copy').first().waitFor();
    require(await panel.locator('.reading-copy').textContent()===record.content.intro.text,'介绍不符 '+id);
    await panel.getByRole('button',{name:'口播稿'}).click();
    require(await panel.locator('.reading-copy').textContent()===record.content.broadcast.text,'口播不符 '+id);
    await panel.getByRole('button',{name:'带出处问答'}).click();
    require(await panel.locator('.ai-qa-item').count()===3,'问答数量不符 '+id);
    require(await panel.locator('.passage-evidence details').count()===3,'问答缺引文 '+id);
    for (const [n, qa] of record.content.qa.entries()) {
      const view=panel.locator('.ai-qa-item').nth(n);
      require(await view.locator('h4').textContent()===qa.question,'问题不符 '+id);
      require(await view.locator('.reading-copy').textContent()===qa.answer.text,'答案不符 '+id);
      const quotes=await view.locator('dd').allTextContents();
      require(JSON.stringify(quotes)===JSON.stringify(qa.answer.cites.map(c=>c.quote)),'引文原文不符 '+id);
    }
    await panel.locator('.passage-evidence summary').first().click();
    require(await panel.locator('.passage-evidence dd').first().isVisible(),'引文不能展开 '+id);
  }

  await page.goto(base+'#/term/ST22');
  await page.getByRole('link',{name:'问问冬至'}).click();
  await page.locator('#new-chat:enabled').waitFor();
  await page.getByRole('button',{name:'新对话',exact:true}).click();
  await page.getByText('已开始新对话。',{exact:true}).waitFor();
  const session1=await page.locator('#chat-select').inputValue();
  await page.locator('#chat-term').selectOption('');
  const ask=async question=>{
    const n=await page.locator('.chat-turn').count();
    await page.getByRole('textbox',{name:'问题',exact:true}).fill(question);
    const reply=page.waitForResponse(r=>r.url().endsWith('/api/chat') && r.request().method()==='POST',{timeout:180000});
    await page.getByRole('button',{name:'发送',exact:true}).click();
    const res=await reply, data=await res.json();
    require(res.ok(),data.message || '对话请求失败');
    await page.locator('.chat-turn').nth(n).waitFor({timeout:15000});
    require(await page.locator('.chat-turn').nth(n).locator('.answer-text').textContent()===data.text,'回答显示不符');
    return data;
  };
  const food=await ask('冬至有哪些食俗？');
  require(food.cites.some(c=>c.ref==='ST22.food') && /饺子/.test(food.text),'冬至食俗无据');
  require(await page.locator('.chat-turn').last().locator('a[href*="id=9743"]').count()>0,'缺少冬至来源直达地址');
  const follow=await ask('那它的第三候是什么？');
  require(follow.cites.some(c=>c.ref==='ST22.phenology') && /水泉动/.test(follow.text),'追问失去冬至上下文');
  const unknown=await ask('2099 年冬至当天下午三点，上海气温是多少摄氏度？');
  require(unknown.text==='资料未覆盖' && !unknown.cites.length,'未知天气未拒答');
  await page.reload();
  await page.locator('.chat-turn').nth(2).waitFor();
  require(await page.locator('#chat-select').inputValue()===session1,'刷新后丢失对话');

  await page.getByText('个人记忆',{exact:true}).click();
  const pref='回答请以“节气笔记”开头。';
  await page.locator('#preference').fill(pref);
  await page.getByRole('button',{name:'保存偏好'}).click();
  await page.getByText('已保存',{exact:true}).waitFor();
  await page.getByRole('button',{name:'新对话',exact:true}).click();
  await page.getByText('已开始新对话。',{exact:true}).waitFor();
  require(await page.locator('.chat-turn').count()===0,'新对话含旧历史');
  const session2=await page.locator('#chat-select').inputValue();
  require(session2!==session1,'没有创建独立对话');
  const personalized=await ask('立春的第一候是什么？');
  require(personalized.cites.some(c=>c.ref==='ST01.phenology') && personalized.text.includes('东风解冻'),'新对话答错节气');
  require(personalized.text.includes('节气笔记'),'真实模型未应用跨会话偏好');
  await page.getByRole('button',{name:'清除偏好'}).click();
  await page.getByText('已清除',{exact:true}).waitFor();
  await page.locator('#chat-select').selectOption(session1);
  await page.locator('.chat-turn').nth(2).waitFor();
  require(errors.length===0,errors.join('\n'));
  return {terms:no, introductions:no, broadcasts:no, sourcedQuestions:no*3, food:food.text,
    followUp:follow.text, uncovered:unknown.text, newConversation:personalized.text,
    historyRestored:true, memoryCleared:true, browserErrors:errors};
}
