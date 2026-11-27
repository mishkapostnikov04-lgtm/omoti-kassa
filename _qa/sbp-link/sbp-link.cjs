'use strict';
// «Оплата» в кассе Аникиной: только заглушки orders.omoti.ru, Service Worker заблокирован,
// никаких настоящих чеков, ссылок или платежей.
const H=require('../anikina-freeze/shift-harness.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=path.resolve(process.env.QA_OUTPUT||path.join(H.root,'_qa/sbp-link/evidence'));fs.mkdirSync(out,{recursive:true});
const URL1='https://qr.nspk.ru/AD10TESTFIXTURE0000000000000000000?type=02&bank=100000000004&sum=125050&cur=RUB&crc=AB12';
const rows=[];
const customerUrl=id=>'https://orders.omoti.ru/pay/anikina/#'+id+'.'+'f'.repeat(43);
const fixtureLink=(id,over)=>Object.assign({id,amount:500,comment:'',status:'waiting',url:URL1,customerUrl:customerUrl(id),createdAt:new Date(Date.now()-id*60000).toISOString(),paidAt:null,cancelledAt:null,activeUntil:null,message:''},over);
function sbp(page,init){
 const st=Object.assign({calls:[],links:[],failCreate:0,failList:0,nextStatus:'waiting',cancelPaid:false},init||{});
 return page.route('**/b2c-api/cashier-sbp/**',async r=>{
  const req=r.request(),u=new URL(req.url()),action=u.pathname.split('/').at(-1),body=req.postData()?JSON.parse(req.postData()):{};
  st.calls.push({action,method:req.method(),body,auth:req.headers().authorization||''});
  if(action==='links'&&req.method()==='POST'&&st.failCreate>0){st.failCreate--;return r.abort('connectionreset');}
  if(action==='links'&&req.method()==='GET'&&st.failList>0){st.failList--;return r.abort('connectionreset');}
  let res;const find=id=>st.links.find(l=>l.id===id);
  const today=()=>{const p=st.links.filter(l=>l.status==='paid');return {count:p.length,amount:p.reduce((a,l)=>a+l.amount,0)};};
  if(action==='links'&&req.method()==='GET')res={ok:true,links:st.links,today:today()};
  else if(action==='links'){
   let link=st.links.find(l=>l.requestId===body.requestId);
   if(!link){link=fixtureLink(100+st.links.length,{requestId:body.requestId,amount:body.amount,comment:body.comment,createdAt:new Date().toISOString()});st.links.unshift(link);}
   res={ok:true,link};
  }else if(action==='status'){const link=find(body.id);link.status=st.nextStatus;if(link.status==='paid')link.paidAt=new Date().toISOString();res={ok:true,link};}
  else if(action==='cancel'){const link=find(body.id);if(st.cancelPaid){link.status='paid';link.paidAt=new Date().toISOString();res={ok:true,link,cancelled:false};}else{link.status='cancelled';link.url=null;res={ok:true,link,cancelled:true};}}
  else if(action==='hide'){st.links=st.links.filter(l=>l.id!==body.id);res={ok:true,hidden:body.id};}
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(res)});
 }).then(()=>st);
}
(async()=>{
 const server=await H.server(),browser=await H.chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 async function test(name,fn,opts={}){let t;try{t=await H.context(browser,server.url,'anikina');if(opts.width)await t.page.setViewportSize({width:opts.width,height:780});await fn(t);assert.deepEqual(t.s.errors,[]);assert.deepEqual(t.s.leaks.filter(h=>!/kaspersky-labs\.com$/.test(h)),[]);rows.push({name,status:'PASS'});console.log('PASS',name);}
  catch(e){console.error('FAIL',name,e.message.split('\n')[0]);rows.push({name,status:'FAIL',error:e.stack});if(t)await t.page.screenshot({path:path.join(out,'FAIL-'+name.replace(/[^a-z0-9]/gi,'-')+'.png')}).catch(()=>{});}
  finally{if(t)await t.ctx.close();fs.writeFileSync(path.join(out,'RESULT.json'),JSON.stringify({rows,productionBusinessCalls:0},null,2));}}
 const shot=(p,n)=>p.screenshot({path:path.join(out,n+'.png')});
 const open=async p=>{await p.locator('#tab-pay').click();await p.waitForFunction(()=>document.getElementById('screen-pay').classList.contains('active'));};
 try{
  for(const width of [360,390,430])await test('tab, create, copy text, paid, receipt '+width,async t=>{
   const p=t.page,st=await sbp(p);await p.evaluate(()=>{
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.copiedMessage=text;}}});
    Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.sharedMessage=data;}});
   });
   const nav=await p.evaluate(()=>({n:document.querySelectorAll('.k-nav button').length,four:document.querySelector('.k-nav').classList.contains('k-nav--4'),icon:!!document.querySelector('#tab-pay svg path'),text:document.getElementById('tab-pay').textContent.trim()}));
   assert.deepEqual(nav,{n:5,four:true,icon:true,text:'Оплата'});
   await open(p);assert.equal(await p.locator('#tab-pay').getAttribute('aria-current'),'page');
   await p.waitForFunction(()=>!document.getElementById('sbp-today').hidden);assert.equal(await p.locator('#sbp-today').textContent(),'Сегодня оплат по ссылкам ещё не было');
   assert.equal(st.calls[0].auth,'Bearer fixture-token');
   await p.locator('#sbp-amount').fill('5');await p.locator('#sbp-create').click();
   assert.equal(await p.locator('#sbp-form-error').isVisible(),true);assert.equal(st.calls.filter(c=>c.method==='POST').length,0);
   await p.locator('#sbp-amount').fill('1 250,50');await p.locator('#sbp-comment').fill('Анна, доставка');await p.locator('#sbp-create').click();
   await p.waitForFunction(()=>!document.getElementById('sbp-result').hidden);
   const post=st.calls.find(c=>c.method==='POST');assert.equal(post.body.amount,1250.5);assert.match(post.body.requestId,/^[0-9a-f-]{36}$/);
   assert.equal(await p.locator('#sbp-result-status').textContent(),'Ждём оплату');assert.equal(await p.locator('#sbp-qr svg').count(),1);
   assert.equal(await p.locator('#sbp-cancel').isVisible(),true);assert.equal(await p.locator('#sbp-hide').isVisible(),false);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
   await shot(p,width+'-01-waiting');
   const expected='Оплата заказа ОМОТИ — 1 250,50 ₽\n'+customerUrl(st.links[0].id);
   assert.equal(await p.locator('#sbp-result-link').inputValue(),customerUrl(st.links[0].id));
   await p.locator('#sbp-copy').click();assert.equal(await p.evaluate(()=>window.copiedMessage),expected);
   await p.locator('#sbp-share').click();assert.deepEqual(await p.evaluate(()=>window.sharedMessage),{text:expected});
   await p.locator('#sbp-result').evaluate(el=>el.scrollIntoView({block:'end'}));await shot(p,width+'-02-waiting-bottom');
   st.nextStatus='paid';await p.locator('#sbp-check').click();await p.waitForFunction(()=>document.getElementById('sbp-result-status').textContent==='Оплачено');
   assert.equal(await p.locator('#sbp-receipt').isVisible(),true);assert.equal(await p.locator('#sbp-cancel').isVisible(),false);assert.equal(await p.locator('#sbp-hide').isVisible(),true);
   await p.locator('#screen-pay .k-list').evaluate(el=>el.scrollTop=0);await shot(p,width+'-03-paid');
   await p.locator('#sbp-receipt').click();await p.waitForFunction(()=>document.getElementById('screen-kassa').classList.contains('active'));
   assert.equal(await p.evaluate(()=>payType),'Безналичный');assert.equal((await p.locator('#comment-input').inputValue()).replace(/[  ]/g,' '),'Оплата по ссылке 1 250,50 ₽');
   await H.add(p);await H.close(p);assert.equal(t.s.checks.length,1);assert.match(JSON.stringify(t.s.checks[0]).replace(/[  ]/g,' '),/Оплата по ссылке 1 250,50 ₽/);
   await shot(p,width+'-04-receipt-saved');
  },{width});
  await test('list failure shows cached list, retries, refresh button',async t=>{
   const p=t.page,st=await sbp(p,{links:[fixtureLink(1,{status:'paid',paidAt:new Date().toISOString(),comment:'Иван'}),fixtureLink(2,{status:'failed',url:null,message:'Банк не принял подпись запроса'})]});
   await open(p);await p.waitForFunction(()=>document.querySelectorAll('#sbp-history .sbp-row').length===2);
   assert.equal(await p.locator('#sbp-today').textContent(),'Сегодня оплачено по ссылкам: 1 · 500 ₽'.replace(/ ₽/,' ₽'));
   await p.evaluate(()=>{
    const key='omoti_anikina_sbp_links_v1';
    const cached=JSON.parse(localStorage.getItem(key));
    cached.links.reverse(); // Older cashiers saved the last viewed link first.
    localStorage.setItem(key,JSON.stringify(cached));
   });
   await p.reload();await p.waitForFunction(()=>window.AnikinaBoot.state==='ready'&&promotionConfig);
   st.failList=1;await open(p);
   await p.waitForFunction(()=>!document.getElementById('sbp-list-error').hidden);
   assert.match(await p.locator('#sbp-list-error').textContent(),/^Нет связи с сервером. Проверьте интернет. Показан список от .*Повторим через 3 с/);
   assert.deepEqual(await p.locator('#sbp-history .sbp-row').evaluateAll(buttons=>buttons.map(button=>button.dataset.id)),['1','2'],'legacy offline cache is ordered by creation');await shot(p,'05-offline-cached');
   await p.waitForFunction(()=>document.getElementById('sbp-list-error').hidden,null,{timeout:8000});
   const before=st.calls.filter(c=>c.action==='links').length;await p.locator('#sbp-refresh').click();await p.waitForTimeout(400);assert.equal(st.calls.filter(c=>c.action==='links').length,before+1);
  });
  await test('cached legacy bank URL is never shared; refresh and manual copy',async t=>{
   const p=t.page,st=await sbp(p,{links:[fixtureLink(2,{customerUrl:undefined})]});await open(p);
   await p.locator('#sbp-history .sbp-row[data-id="2"]').click();
   assert.equal(await p.locator('#sbp-copy').isVisible(),false);assert.equal(await p.locator('#sbp-qr svg').count(),1);
   st.links[0].customerUrl=customerUrl(2);
   await p.locator('#sbp-refresh').click();await p.waitForFunction(()=>!document.getElementById('sbp-customer-actions').hidden);
   await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied');}}}));
   await p.locator('#sbp-copy').click();const manual=p.locator('#sbp-manual-copy');
   assert.equal(await manual.inputValue(),'Оплата заказа ОМОТИ — 500 ₽\n'+customerUrl(2));
   assert.equal(await manual.evaluate(el=>el.selectionStart===0&&el.selectionEnd===el.value.length),true);
  });
  for (const width of [360, 1024]) await test('history chronology and return to selected row '+width,async t=>{
   const page=t.page;
   const amounts=[10,800,2720,400,740,3320,1440,1440];
   const links=Array.from({length:24},(_,index)=>fixtureLink(index+1,{
    amount:amounts[index] || 500,
    status:index===4 ? 'cancelled' : 'waiting',
    comment:'Заказ '+(index+1),
   }));
   const expectedIds=links.map(link=>String(link.id));
   const state=await sbp(page,{links:links.slice().reverse()});
   const history=page.locator('#sbp-history');
   const row=id=>history.locator('[data-id="'+id+'"]');
   const readOrder=()=>history.locator('.sbp-row').evaluateAll(buttons=>buttons.map(button=>button.dataset.id));
   const back=page.locator('#sbp-back');
   await open(page);
   await row(1).waitFor();
   assert.deepEqual(await readOrder(),expectedIds);
   for(const [id,status] of [[2,'Ждём оплату'],[5,'Отменена'],[17,'Ждём оплату']]){
    const selected=row(id);
    await selected.evaluate(button=>button.scrollIntoView({block:'center'}));
    const position=await selected.boundingBox();
    await selected.click();
    assert.equal(await page.locator('#sbp-result-status').textContent(),status);
    assert.equal(await page.locator('#sbp-result-comment').textContent(),'Заказ '+id);
    assert.equal(await selected.isVisible(),false);
    if(id===17){
     state.nextStatus='paid';
     const incoming=fixtureLink(91,{amount:950,createdAt:new Date(Date.now()-1000).toISOString()});
     state.links.push(incoming);
     expectedIds.unshift(String(incoming.id));
     const refreshed=page.waitForResponse(response=>response.request().method()==='GET' && response.url().includes('/cashier-sbp/links?'));
     await page.locator('#sbp-check').click();
     await page.waitForFunction(()=>document.getElementById('sbp-result-status').textContent==='Оплачено');
     await refreshed;
    }
    await back.click();
    await page.waitForFunction(id=>String(document.activeElement.dataset.id)===String(id),id);
    const returned=await selected.boundingBox();
    assert.ok(Math.abs(returned.y-position.y)<=2,'Back should restore row position');
    assert.deepEqual(await readOrder(),expectedIds,'Viewing a link should not reorder history');
    if(id===17) assert.equal(await selected.locator('.sbp-badge').textContent(),'Оплачено');
   }
   assert.equal(state.calls.some(call=>['cancel','hide'].includes(call.action)),false);
   const unchanged=await row(2).elementHandle();
   await page.locator('#sbp-amount').fill('275');
   await page.locator('#sbp-create').click();
   await back.waitFor();
   const created=state.links[0];
   assert.equal(created.amount,275);
   await back.click();
   await row(created.id).waitFor();
   assert.deepEqual(await readOrder(),[String(created.id),...expectedIds]);
   assert.equal(await row(2).evaluate((button,original)=>button===original,unchanged),true);
  },{width});
  await test('open waiting link disappears from another cashier',async t=>{
   const page=t.page;
   const links=Array.from({length:24},(_,index)=>fixtureLink(index+1,{amount:500+index}));
   const state=await sbp(page,{links});
   const history=page.locator('#sbp-history');
   const row=id=>history.locator('[data-id="'+id+'"]');
   await open(page);
   const selected=row(9);
   await selected.evaluate(button=>button.scrollIntoView({block:'center'}));
   const position=await selected.boundingBox();
   await selected.click();
   await page.locator('#sbp-back').waitFor();
   state.links=state.links.filter(link=>link.id!==9);
   await page.locator('#sbp-refresh').click();
   await page.waitForFunction(()=>document.activeElement.dataset.id==='10');
   assert.equal(await row(9).count(),0);
   assert.ok(Math.abs((await row(10).boundingBox()).y-position.y)<=2,'Neighbor should occupy the removed row position');
   await row(10).click();
   state.links=[];
   await page.locator('#sbp-refresh').click();
   await page.waitForFunction(()=>document.activeElement===document.getElementById('sbp-create'));
   assert.equal(await page.locator('#sbp-result').isVisible(),false);
   assert.equal(await history.locator('.sbp-row').count(),0);
   assert.equal(state.calls.some(call=>call.action==='hide' || call.action==='cancel'),false);
  },{width:360});
  await test('waiting link in history updates by itself',async t=>{
   const p=t.page,st=await sbp(p,{links:[fixtureLink(1,{comment:'старая'})]});await open(p);
   await p.waitForFunction(()=>document.querySelector('#sbp-history .sbp-badge')?.textContent==='Ждём оплату');
   const row=p.locator('#sbp-history .sbp-row[data-id="1"]');
   const original=await row.elementHandle();
   await row.focus();
   st.links[0].status='paid';st.links[0].paidAt=new Date().toISOString();
   await p.waitForFunction(()=>document.querySelector('#sbp-history .sbp-badge')?.textContent==='Оплачено',null,{timeout:20000});
   assert.equal(await row.evaluate((button,old)=>button===old && document.activeElement===button,original),true,'Status update should preserve the row and focus');
   const n=st.calls.filter(c=>c.action==='links').length;await p.waitForTimeout(16000);assert.equal(st.calls.filter(c=>c.action==='links').length,n,'stops when nothing waits');
  });
  await test('cancel needs two taps; paid-race keeps paid',async t=>{
   const p=t.page,st=await sbp(p);await open(p);await p.locator('#sbp-amount').fill('700');await p.locator('#sbp-create').click();await p.waitForFunction(()=>!document.getElementById('sbp-result').hidden);
   await p.locator('#sbp-cancel').click();assert.equal(st.calls.filter(c=>c.action==='cancel').length,0);assert.match(await p.locator('#sbp-cancel').textContent(),/Нажмите ещё раз/);
   await p.locator('#sbp-result').evaluate(el=>el.scrollIntoView({block:'end'}));await shot(p,'06-cancel-confirm');
   await p.locator('#sbp-cancel').click();await p.waitForFunction(()=>document.getElementById('sbp-result-status').textContent==='Отменена');
   assert.equal(await p.locator('#sbp-result-link-box').isVisible(),false);await shot(p,'07-cancelled');
   await p.locator('#sbp-new').click();await p.locator('#sbp-amount').fill('800');await p.locator('#sbp-create').click();await p.waitForFunction(()=>document.getElementById('sbp-result-status').textContent==='Ждём оплату');
   st.cancelPaid=true;await p.locator('#sbp-cancel').click();await p.locator('#sbp-cancel').click();
   await p.waitForFunction(()=>document.getElementById('sbp-result-status').textContent==='Оплачено');assert.match(await p.locator('#sbp-result-error').textContent(),/уже оплатил/);
  });
  await test('hide finished link with confirmation',async t=>{
   const p=t.page,st=await sbp(p,{links:[fixtureLink(1,{status:'paid',paidAt:new Date().toISOString()}),fixtureLink(2,{status:'failed',url:null,message:'Банк не принял подпись запроса'})]});
   await open(p);await p.waitForFunction(()=>document.querySelectorAll('#sbp-history .sbp-row').length===2);
   await p.locator('#sbp-history .sbp-row[data-id="2"]').click();assert.equal(await p.locator('#sbp-hide').isVisible(),true);
   await p.locator('#sbp-hide').click();assert.equal(st.calls.filter(c=>c.action==='hide').length,0);await p.locator('#sbp-hide').click();
   await p.waitForFunction(()=>document.querySelectorAll('#sbp-history .sbp-row').length===1&&!document.getElementById('sbp-form').hidden);
   await p.locator('#sbp-history .sbp-row[data-id="1"]').click();await p.locator('#sbp-hide').click();assert.match(await p.locator('#sbp-hide').textContent(),/Оплаченная ссылка/);
   await shot(p,'08-hide-paid-confirm');await p.locator('#sbp-hide').click();await p.waitForFunction(()=>document.querySelectorAll('#sbp-history .sbp-row').length===0);
  });
  await test('network failure retries same request',async t=>{
   const p=t.page,st=await sbp(p);st.failCreate=1;await open(p);await p.locator('#sbp-amount').fill('700');await p.locator('#sbp-create').click();
   await p.waitForFunction(()=>document.getElementById('sbp-create').textContent==='Повторить');
   await p.locator('#sbp-create').click();await p.waitForFunction(()=>!document.getElementById('sbp-result').hidden);
   const ids=st.calls.filter(c=>c.method==='POST'&&c.action==='links').map(c=>c.body.requestId);assert.equal(ids.length,2);assert.equal(ids[0],ids[1]);
  });
  await test('kassa still sells after visiting Оплата',async t=>{
   const p=t.page,s=t.s;await sbp(p);await open(p);await p.locator('.k-nav button').nth(0).click();
   await p.waitForFunction(()=>document.getElementById('screen-kassa').classList.contains('active'));assert.equal(await p.locator('#tab-pay').getAttribute('aria-current'),'false');
   await H.add(p);await H.pay(p,'Наличный');await H.close(p);assert.equal(s.checks.length,1);
   await p.locator('.k-nav button').nth(1).click();await p.waitForFunction(()=>allChecks.length>0);await p.locator('.k-nav button').nth(2).click();await open(p);
   assert.equal(await p.evaluate(()=>document.querySelectorAll('.screen.active').length),1);
  });
  await test('module failure keeps tab hidden and kassa working',async t=>{
   const p=t.page,s=t.s;await p.route('**/releases/*/sbp-link.js*',r=>r.fulfill({status:404,body:''}));
   await p.reload();await p.waitForFunction(()=>window.AnikinaBoot.state==='ready'&&promotionConfig);
   assert.equal(await p.locator('#tab-pay').isVisible(),false);assert.equal(await p.locator('.k-nav button:visible').count(),4);
   await H.add(p);await H.pay(p,'Наличный');await H.close(p);assert.equal(s.checks.length,1);
   s.errors=s.errors.filter(e=>!/integrity|sbp-link/i.test(e));
  });
 }finally{await browser.close();server.s.close();}
 const failed=rows.filter(r=>r.status!=='PASS').length;console.log(failed?failed+' FAILED':'ALL PASS',rows.length);process.exitCode=failed?1:0;
})();
