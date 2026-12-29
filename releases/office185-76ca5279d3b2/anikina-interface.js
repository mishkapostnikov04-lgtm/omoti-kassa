window.yeRequest=async function({method,point,receiptNumber,body}){
 if(point!==CASHIER_ACCESS_POINT||!cashierAuthPromise||document.hidden)throw Error('Касса недоступна');
 const auth=cashierAuthPromise,token=await auth;
 if(!token||auth!==cashierAuthPromise)throw Error('Требуется доступ кассы');
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),12000);
 try{
  const path=CASHIER_CHECKS_API+'?view=yandex'+(receiptNumber?'&receipt='+encodeURIComponent(receiptNumber):'');
  const headers={Authorization:'Bearer '+token};
  if(method==='POST')headers['Content-Type']='application/json';
  const reply=await fetch(path,{method,headers,cache:'no-store',signal:c.signal,body:body?JSON.stringify(body):undefined});
  const data=await reply.json();
  if(auth!==cashierAuthPromise||(!reply.ok&&data.ok!==false))throw Error('Обновите список');
  return data;
 }finally{clearTimeout(timer)}
};
;(()=>{
 let poDirect=null,syncNative,editorIdentity=null,refreshEditor=()=>{};
/* C3.2 presentation adapter. Original price, write, retry and loyalty owners stay in the HTML/modules. */
(() => {
 'use strict';
 // A previously cached HTML may receive this new adapter. Quarantine before moving any node.
 if(!window.AnikinaBoot){
  const legacy=document.querySelector('.app');legacy.inert=true;legacy.style.cssText+=';visibility:hidden!important;opacity:0!important;pointer-events:none!important';
  closeCheck=()=>Promise.resolve();
  const box=document.createElement('section');box.id='cashier-upgrade';box.setAttribute('role','alert');box.style.cssText='position:fixed;inset:0;z-index:99999;overflow:auto;background:#f6f5f1;color:#171717;padding:48px 24px;font:16px/1.5 system-ui';
  const title=document.createElement('h1'),text=document.createElement('p'),button=document.createElement('button');title.textContent='Нужно обновить кассу';text.textContent='HTML и интерфейс относятся к разным выпускам. Продажи заблокированы. Повторная загрузка сохранит черновик и данные устройства.';button.type='button';button.textContent='Сохранить черновик и загрузить C3.2';button.style.cssText='padding:14px;margin-top:18px;border:0;border-radius:14px;background:#ffa21a;font:inherit';
  button.onclick=()=>{try{
   if(closeCheckInFlight){text.textContent='Дождитесь результата текущей операции. Данные не очищаются.';return;}
   const value={schema:1,point:'anikina',build:'legacy-upgrade',savedAt:Date.now(),cart:{...cart},seller,payType,selfPayType,comment:document.getElementById('comment-input').value,mixedCashReceived,mixedTransferAmount,mixedTransferMode,editNum,editDate,editTime,editSaleKey,editOriginalPayType,editPromotionId,editPromotionName,editPromotionDiscountPercent,operationPending:Boolean(window.AnikinaLoyalty?.isPending()||window.CashierLoyaltyCorrections?.isPending()),bonusEditing:Boolean(window.CashierLoyaltyCorrections?.isEditing()),requiresCard:Boolean(window.AnikinaLoyalty?.isActive())},key='omoti_anikina_boot_draft_v1',raw=JSON.stringify(value);
   // Preserve a previously saved bootstrap draft if this obsolete document has no new form input.
   if(Object.values(cart).some(q=>q>0)||!localStorage.getItem(key)){localStorage.setItem(key,raw);if(localStorage.getItem(key)!==raw)throw Error('Draft storage failed');}
   const url=new URL(location.href);url.searchParams.set('boot-retry',String(Date.now()));location.replace(url.href);
  }catch(_){text.textContent='Черновик сохранить не удалось. Перезагрузка заблокирована. Не очищайте данные; сообщите владельцу: legacy-upgrade / draft-save.';}};
  box.append(title,text,button);document.body.append(box);return;
 }
 if(!window.AnikinaBoot.preflight('anikina-boot-20261015-r1'))return;
 const feedback=(name,options)=>{try{window.KassaFeedback?.signal(name,options);}catch(_){}};
 let feedbackTouch=false;document.addEventListener('click',event=>{if(!event.isTrusted)return;feedbackTouch=true;setTimeout(()=>{feedbackTouch=false;},0);},true);
 try{window.KassaFeedback?.init({point:'anikina'});}catch(_){}
 const $=id=>document.getElementById(id), app=document.querySelector('.app'), kassa=$('screen-kassa');
 const icons={restock:'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',card:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18"/>',kassa:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',journal:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',stats:'<path d="M5 20V11M12 20V5M19 20v-6"/>',reload:'<path d="M20 11a8 8 0 1 0-2.2 6"/><path d="M20 4v7h-7"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',close:'<path d="M6 6l12 12M18 6 6 18"/>',check:'<path d="m5 12 4 4L19 6"/>',upload:'<path d="M12 19V5M6 11l6-6 6 6"/>',warning:'<path d="M12 8v5M12 17h.01"/><path d="m12 3 10 18H2z"/>'};
 const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
 const node=(tag,cls,html)=>{const el=document.createElement(tag);el.className=cls;if(html)el.innerHTML=html;return el;};
 let tab='kassa',opened='',lastFocus=null,stepName='',stepTimer,hintTimer,undoing=false,undo=[],search='',detail='',lastStats=null,lastEditNum=editNum,uiSaveBarrier=false,grossText=money(0);
 const dock=node('div','k-dock');dock.id='c31-dock';
 const nav=node('div','k-nav k-nav--auto');document.querySelectorAll('.tab-btn').forEach((b,i)=>{const name=['kassa','journal','stats','restock'][i];b.innerHTML=icon(name)+b.textContent;nav.append(b);});
 dock.append(node('div','k-dock__r1',`<button class="k-ib k-ib--check" id="c31-cart"><span>Чек · <span class="k-cnt"></span></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 14 6-6 6 6"/></svg></button><button class="k-ib" id="c31-card" aria-label="Карта клиента">${icon('card')}</button><span class="k-sum" id="c31-sum"></span>`),node('div','k-dock__r2'),nav);
 const dockRows=node('div','k-dock__rows'),dockInner=node('div','');dockInner.append(dock.querySelector('.k-dock__r1'),dock.querySelector('.k-dock__r2'));dockRows.append(dockInner);dock.prepend(dockRows);dockRows.inert=true;
 kassa.append(dock);
 $('c31-sum').append($('cart-total-label'),$('total-sum'));$('cart-total-label').replaceWith(Object.assign(node('small',''),{id:'cart-total-label',textContent:'К оплате'}));
 const qty=$('total-qty');qty.hidden=true;dock.append(qty);
 const close=$('close-btn');close.removeAttribute('style');dock.querySelector('.k-dock__r2').append(close);close.classList.add('k-close');
 kassa.append(dock);
 const top=node('div','k-top',`<button class="k-point" id="c31-report-point">OMOTI · <b>Аникина</b></button>`);app.append(top);top.hidden=true;
 const ctx=node('div','k-topline',`<button class="k-topline__point" id="c31-point"><small>OMOTI</small><b>Аникина</b></button><span class="k-tag" id="c31-operation-tag" hidden><i></i><b></b></span><button class="k-pill k-pill--queue" id="c31-queue" hidden></button><span class="k-pill k-pill--promo" id="c31-promo" hidden></span><button class="k-who" id="c31-staff"><i class="k-who__av"></i><b></b><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6"/></svg></button>`);kassa.prepend(ctx);kassa.classList.add('k-kassa');
 const editbar=node('div','k-editrow',`<span class="k-editbar__tag"></span><button class="k-editbar__cancel">Отмена правки</button>`);editbar.hidden=true;ctx.after(editbar);editbar.querySelector('button').onclick=()=>resetForm();
 const notices=node('div','k-notices');editbar.after(notices);notices.hidden=true;
 const fade=node('div','k-fade');app.append(fade);
 const scrim=node('div','k-scrim');scrim.id='c31-scrim';scrim.inert=true;app.append(scrim);
 const sheets={};
 function sheet(key,title){const el=node('section','k-sheet',`<div class="k-sheet__head"><b>${title}</b><button class="k-x" aria-label="Закрыть">${icon('close')}</button></div><div class="k-sheet__body"></div>`);el.id='c31-'+key+'-sheet';el.inert=true;el.setAttribute('aria-hidden','true');el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',title);kassa.append(el);el.querySelector('.k-x').onclick=()=>openSheet('');sheets[key]=el;return el.querySelector('.k-sheet__body');}
 const cartBody=sheet('cart','Чек');cartBody.append($('cart-empty'),$('cart-items'),$('promotion-summary'));
 const commentBox=node('div','c31-comment',`<button class="k-link">+ Комментарий</button>`);const commentInput=$('comment-input');commentBox.append(commentInput);commentInput.hidden=true;const commentButton=commentBox.querySelector('button');commentButton.onclick=()=>{commentInput.hidden=false;commentInput.focus();requestAnimationFrame(()=>commentInput.scrollIntoView({block:'end'}));};const tools=node('div','k-sheet__tools');const undoButton=node('button','k-tool k-tool--icon',icon('undo',20));undoButton.id='c31-undo';undoButton.setAttribute('aria-label','Отменить последнее нажатие');commentButton.className='k-tool';tools.append(undoButton,commentButton);sheets.cart.querySelector('.k-x').replaceWith(tools);cartBody.append(commentBox);
 const total=node('div','k-total');total.id='c31-cart-total';sheets.cart.append(total);sheets.cart.append(Object.assign(node('button','k-done'),{textContent:'Готово',onclick:()=>{document.activeElement?.blur();openSheet('');}}));
 const staffBody=sheet('staff','Кто продаёт?');sheets.staff.classList.add('k-sheet--seller');staffBody.append($('seller-row'),node('p','c31-meta','Список и выбор хранятся на этом телефоне. Имя продавца записывается в каждый чек.'));sheets.staff.querySelector('.k-sheet__head').append(node('small','','чек не сбросится'));
 const cardBody=sheet('card','Карта клиента');cardBody.append($('loyalty-load-state'),$('loyalty-panel'),$('loyalty-payment'));sheets.card.append(Object.assign(node('button','k-done'),{textContent:'Готово',onclick:()=>{if(window.AnikinaLoyalty?.confirmEntry?.())return;document.activeElement?.blur();openSheet('');}}));
 const cardHeading=$('loyalty-panel').querySelector('.loyalty-heading');cardHeading.append($('loyalty-clear'));const cardClose=node('button','k-x',icon('close'));cardClose.setAttribute('aria-label','Закрыть карту');cardClose.onclick=()=>openSheet('');cardHeading.append(cardClose);cardHeading.after($('loyalty-scan'));
 const cardTotal=node('div','c31-card-total');cardTotal.innerHTML='<span>Сумма чека</span><b></b>';$('loyalty-due').parentElement.before(cardTotal);
 const mixedBody=sheet('mixed','Смешанная оплата');mixedBody.append($('mixed-payment'));sheets.mixed.querySelector('.k-x').replaceWith(node('small','c31-mixed-total'));sheets.mixed.append(Object.assign(node('button','k-done'),{textContent:'Готово',onclick:()=>{document.activeElement?.blur();openSheet('');}}));document.querySelectorAll('.mixed-row').forEach(row=>{const input=row.querySelector('input'),field=node('div','c31-money-field');input.before(field);field.append(input,node('small','','₽'));});
 const moreBody=sheet('more','Оплата');
 const pointBody=sheet('point','Касса · Аникина');[['server-mirror-status','Очередь операций'],['cashier-push-setup','Уведомления о сообщениях'],['promotion-status','Акция']].forEach(([id,title])=>{const row=node('section','c31-setting-row');row.append(node('b','',title),$(id));pointBody.append(row);});const journalSetting=node('section','c31-setting-row','<b>Журнал</b><small>Последние 100 чеков точки</small>');journalSetting.append(Object.assign(node('button','k-btn k-btn--light'),{textContent:'Обновить',onclick:()=>{openSheet('');switchTab('journal');refreshData();}}));pointBody.append(journalSetting);
 const diagnosticRow=node('section','c31-setting-row','<b>Помощь при сбое</b><small>Технические события без номеров карт и содержимого чеков.</small>');const diagnosticCopy=node('button','k-btn k-btn--light','Скопировать диагностику');diagnosticCopy.id='c31-copy-diagnostics';diagnosticCopy.onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify(window.CashierConnection.diagnostics(),null,2));diagnosticCopy.textContent='Диагностика скопирована';}catch(_){diagnosticCopy.textContent='Не удалось скопировать — повторите';}};diagnosticRow.append(diagnosticCopy);pointBody.append(diagnosticRow);

 // Optional settings use existing C3.2 setting rows and buttons.
 const feedbackSettings=node('section','c31-setting-row');feedbackSettings.id='kassa-feedback-settings';feedbackSettings.append(node('b','','Звук и вибрация'));
 const soundPreferences=()=>{try{return window.KassaFeedback?.settings()||{sound:true,vibration:true};}catch(_){return {sound:true,vibration:true};}};
 for(const [key,label]of [['sound','Звуки'],['vibration','Вибрация']]){const row=node('label','k-feedback-setting'),input=document.createElement('input');input.type='checkbox';input.checked=soundPreferences()[key];input.id='kassa-feedback-'+key;row.append(node('span','',label),input);input.onchange=()=>{try{window.KassaFeedback?.setSettings({[key]:input.checked});}catch(_){}};feedbackSettings.append(row);}
 const capability=document.createElement('input');if(typeof navigator.vibrate!=='function'&&!('switch' in capability))feedbackSettings.append(node('small','','На этом телефоне вибрация может не работать'));
 const feedbackStatus=node('small','');feedbackStatus.id='kassa-feedback-status';feedbackStatus.setAttribute('role','status');feedbackStatus.setAttribute('aria-live','polite');
 const testFeedback=node('button','k-btn k-btn--light','Проверить');testFeedback.type='button';testFeedback.onclick=()=>{
  testFeedback.textContent='Проверяем…';testFeedback.disabled=true;feedbackStatus.textContent='Подготавливаем проверку';
  let result;try{result=window.KassaFeedback?.test();}catch(_){result=null;}
  Promise.resolve(result).then(state=>{
   if(state?.audioStarted)feedbackStatus.textContent='Проверка звука запущена. Если не слышно — проверьте громкость и беззвучный режим.';
   else if(state?.sound===false&&state?.vibration===false)feedbackStatus.textContent='Звук и вибрация выключены.';
   else if(state?.lastError==='audio-unavailable')feedbackStatus.textContent='Звук недоступен в этом браузере.';
   else if(state?.sound&&(state?.loaded===0||['sound-load','test-timeout'].includes(state?.lastError)))feedbackStatus.textContent='Звуки не загрузились. Проверьте интернет и повторите.';
   else if(state?.sound&&state?.context!=='running')feedbackStatus.textContent='Браузер приостановил звук. Нажмите «Проверить» ещё раз.';
   else if(state?.haptic==='unavailable')feedbackStatus.textContent='Вибрация не поддерживается этим браузером.';
   else if(state?.hapticAttempted)feedbackStatus.textContent='Проверка вибрации запущена; отклик зависит от телефона.';
   else feedbackStatus.textContent='Сигнал не запущен. Подождите секунду и повторите.';
  },()=>{feedbackStatus.textContent='Проверка не удалась. Нажмите ещё раз.';}).finally(()=>{testFeedback.textContent='Проверить ещё раз';testFeedback.disabled=false;});
 };feedbackSettings.append(testFeedback);if(!window.KassaFeedback){feedbackSettings.append(node('small','','Звуки не загрузились. Касса работает; повторите загрузку позже.'));testFeedback.disabled=true;}feedbackSettings.append(feedbackStatus);pointBody.append(feedbackSettings);
 if(!window.KassaFeedback)feedbackSettings.querySelectorAll('input').forEach(input=>input.disabled=true);
 document.addEventListener('kassa-feedback-ready',()=>{try{window.KassaFeedback?.init({point:'anikina'});const prefs=soundPreferences();for(const key of ['sound','vibration']){const input=$('kassa-feedback-'+key);input.checked=prefs[key];input.disabled=false;}testFeedback.disabled=false;[...feedbackSettings.querySelectorAll('small')].filter(el=>el.textContent.startsWith('Звуки не загрузились')).forEach(el=>el.remove());}catch(_){}});
 const feedbackStyle=node('style','');feedbackStyle.textContent='.c31-active .k-feedback-setting{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;cursor:pointer}.c31-active .k-feedback-setting input{width:24px;height:24px;margin:0;accent-color:var(--k-amber)}';feedbackStyle.textContent+='.c31-active #kassa-feedback-settings button:active{opacity:.65}.c31-active #kassa-feedback-status:empty{display:none}';app.append(feedbackStyle);
 // Cache only the optional feedback assets. The startup worker keeps HTML network-only.
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./omoti_anikina-sw.js',{scope:'./omoti_anikina.html'}).catch(()=>{});
 pointBody.append(Object.assign(node('button','k-btn k-btn--light'),{id:'c31-registration',textContent:'Показать QR-код',onclick:()=>{openSheet('');$('registration-qr-open').click()}}));
 const periodBody=sheet('period','Период');periodBody.append(document.querySelector('.period-row'));
 const periodLists=node('div','c31-period-lists');periodLists.append($('menu-week'),$('menu-month'));periodBody.append(periodLists);


 const defectsBody=sheet('defects','Брак · списано');
 const confirmBody=sheet('confirm','Сохранить исправление?');
 const confirmActions=node('div','c31-confirm-actions',`<button class="k-btn k-btn--light">Отмена</button><button class="k-btn k-btn--amber">Сохранить</button>`);sheets.confirm.append(confirmActions);let confirmResolve;
 window.C31Confirm=message=>new Promise(resolve=>{const lines=String(message).split('\n');sheets.confirm.querySelector('.k-sheet__head b').textContent=lines.shift();confirmBody.innerHTML=lines.map(line=>{const i=line.indexOf(': ');return i<0?'<p>'+escHtml(line)+'</p>':'<div class="c31-confirm-row"><span>'+escHtml(line.slice(0,i))+'</span><b>'+escHtml(line.slice(i+2))+'</b></div>';}).join('');confirmResolve=resolve;openSheet('confirm');});
 function endConfirm(value){if(confirmResolve){const resolve=confirmResolve;confirmResolve=null;resolve(value);}openSheet('');}
 confirmActions.children[0].onclick=()=>endConfirm(false);confirmActions.children[1].onclick=()=>endConfirm(true);
 function openSheet(key){if(poDirect&&key)return;if(opened==='confirm'&&key!=='confirm'&&confirmResolve){const resolve=confirmResolve;confirmResolve=null;resolve(false);}if(key===opened)key='';if(opened==='card'&&key!=='card')window.AnikinaLoyalty?.cancelLookup?.();if(key){lastFocus=document.activeElement;const parent=$('screen-'+tab);if(sheets[key].parentElement!==parent)parent.append(sheets[key]);sheets[key].getBoundingClientRect();}opened=key;if(key==='cart')window.showReserve13?.();Object.entries(sheets).forEach(([name,el])=>{el.classList.toggle('is-open',name===key);el.inert=name!==key;el.setAttribute('aria-hidden',String(name!==key));});scrim.classList.toggle('is-open',!!key);scrim.inert=!key;document.activeElement?.blur();sync();if(key)setTimeout(()=>sheets[key].querySelector('button:not(:disabled)')?.focus({preventScroll:true}),0);else lastFocus?.focus?.({preventScroll:true});}
 // A background tap is dismissal only; it must never reach a payment action.
 document.addEventListener('click',e=>{if(e.target.closest('[data-kassa-feedback-haptic]'))return;if(opened && !sheets[opened].contains(e.target) && !e.target.closest('dialog[open],#delete-modal.show')){e.preventDefault();e.stopImmediatePropagation();openSheet('');}},true);
 scrim.onclick=()=>openSheet('');$('c31-point').onclick=$('c31-queue').onclick=()=>openSheet('point');$('c31-staff').onclick=()=>openSheet('staff');$('c31-card').onclick=()=>openSheet('card');$('c31-cart').onclick=()=>openSheet('cart');
 const discard=node('button','k-btn k-btn--light c31-discard','Сбросить черновик');discard.id='c31-discard-draft';sheets.cart.append(discard);
 discard.onclick=()=>{if(confirm('Сбросить черновик на этом телефоне? Товары, карта и оплата будут убраны. Проведённые чеки не изменятся.'))(window.AnikinaBoot||window.PointsBoot).discardDraft();};
 const readNotice=node('section','k-status k-status--err c31-read-error','<p></p><button class="k-btn k-btn--light">Повторить проверку</button>');readNotice.id='c31-read-error';readNotice.hidden=true;readNotice.setAttribute('role','alert');notices.append(readNotice);readNotice.querySelector('button').onclick=recoverCardRead;
 function recoverCardRead(){const read=window.AnikinaLoyalty?.readState();if(read?.action==='mixed'){if(opened!=='mixed')openSheet('mixed');$('mixed-cash-input').focus();return;}if(opened!=='card')openSheet('card');if(read?.action==='retry')window.AnikinaLoyalty.retryRead();else if(read?.action==='amount')$('loyalty-amount').focus();}
 const self=$('self-clarify');self.removeAttribute('class');self.className='k-dock__sub self-clarify';dockInner.insertBefore(self,dockInner.querySelector('.k-dock__r2'));const transfer=$('transfer-clarify');if(transfer){transfer.removeAttribute('class');transfer.className='k-dock__sub self-clarify';transfer.hidden=true;dockInner.insertBefore(transfer,dockInner.querySelector('.k-dock__r2'));}const debtNote=node('div','k-dock__line');debtNote.hidden=true;dockInner.insertBefore(debtNote,dockInner.querySelector('.k-dock__r2'));const hiddenNotice=node('div','c31-hidden-notice k-status k-status--err');hiddenNotice.hidden=true;notices.append(hiddenNotice);notices.append($('cashier-notice'));
 // Service appearance is derived only from the native payment type.
 const originals={changeQty,resetForm,setSeller,setPay,switchTab,updateCart,renderJournal,renderFlavors,renderStatsSummary,selectWeek,selectMonth,selectAll,showModal,closeCheck};
 function armStep(){clearTimeout(stepTimer);stepTimer=setTimeout(()=>{stepName='';renderFlavors();},4000);}
 function hideHint(){clearTimeout(hintTimer);document.querySelector('.k-hint')?.remove();}
 function showHint(){let saved;try{saved=JSON.parse(localStorage.getItem('omoti_anikina_count_hint_v1')||'{"shown":0,"done":false}');if(saved.done||saved.shown>=3)return;localStorage.setItem('omoti_anikina_count_hint_v1',JSON.stringify({...saved,shown:saved.shown+1}));}catch(_){return;}const counter=document.querySelector('.k-count');if(!counter)return;const hint=node('div','k-hint','Нажмите на число — появятся <em>− и +</em>');kassa.append(hint);const r=counter.getBoundingClientRect(),a=app.getBoundingClientRect(),left=Math.max(8,Math.min(r.left-a.left-120,a.width-310));hint.style.left=left+'px';hint.style.setProperty('--k-hint-arrow',r.left-a.left+r.width/2-left+'px');hint.style.top=(r.top-a.top-45)+'px';hintTimer=setTimeout(hideHint,4000);}
 changeQty=function(name,delta){if(poDirect)return;const before=cart[name]||0;originals.changeQty(name,delta);const after=cart[name]||0;if(after!==before){const tile=[...grid.querySelectorAll('.k-tile')].find(t=>t.dataset.name===name);KMotion.pop(tile?.querySelector('.k-count'));if(delta>0&&!undoing)feedback('tap',{fromTouch:feedbackTouch});if(!undoing){undo.push({name,delta:after-before});if(!Object.keys(cart).length)hideHint();else if(Object.keys(cart).length===1&&after===1){clearTimeout(hintTimer);hintTimer=setTimeout(showHint,260);}}}if(stepName&&!cart[stepName])stepName='';sync();};
 $('c31-undo').onclick=()=>{const last=undo.pop();if(!last)return;undoing=true;try{changeQty(last.name,-last.delta);}finally{undoing=false;if(!Object.values(cart).some(q=>q>0)&&opened==='cart')openSheet('');sync();}};
 // Stable touch targets: state updates never detach a tile or assign scrollTop.
 const grid=$('flavors-grid');grid.classList.add('k-grid');
 let touching=false,lastScroll=0,rebuildTimer,pendingNames=null;
 const scrollQA=new URLSearchParams(location.search).get('qa')==='scroll';
 const scrollEvents=[];let touchTarget=null;
 function recordScroll(type,extra={}){if(!scrollQA)return;const row={time:Math.round(performance.now()),type,gridScroll:Math.round(grid.scrollTop),documentScroll:document.scrollingElement.scrollTop,targetConnected:touchTarget?touchTarget.isConnected:null,...extra};scrollEvents.push(row);if(scrollEvents.length>200)scrollEvents.shift();try{sessionStorage.setItem('omoti_anikina_scroll_qa_v1',JSON.stringify(scrollEvents));}catch(_){};}
 function scrollBusy(){return touching||performance.now()-lastScroll<150;}
 function settleGrid(){clearTimeout(rebuildTimer);rebuildTimer=setTimeout(()=>{if(scrollBusy()){settleGrid();return;}if(pendingNames){const names=pendingNames;pendingNames=null;reconcileTiles(names);}renderFlavors();},155);}
 grid.addEventListener('touchstart',e=>{touching=true;touchTarget=e.target;recordScroll('touchstart');},{passive:true});
 grid.addEventListener('touchmove',()=>recordScroll('touchmove'),{passive:true});
 for(const event of ['touchend','touchcancel'])grid.addEventListener(event,()=>{touching=false;recordScroll(event);settleGrid();},{passive:true});
 grid.addEventListener('scroll',()=>{lastScroll=performance.now();recordScroll('scroll');if(pendingNames)settleGrid();},{passive:true});
 grid.addEventListener('scrollend',()=>{if(pendingNames)settleGrid();},{passive:true});
 document.addEventListener('scroll',()=>recordScroll('document-scroll'),{passive:true});
 function makeTile(name){const tile=node('div','k-tile');tile.dataset.name=name;
  tile.append(node('button','k-tile__hit'),node('span','k-tile__name'),node('span','k-tile__status'),node('button','k-count'),node('div','k-step','<button class="k-step__minus">−</button><b></b><button class="k-step__plus">+</button>'));
  tile.querySelector('.k-tile__hit').dataset.qa='tile-hit';
  tile.querySelector('.k-tile__hit').onclick=e=>{const before=cart[name]||0;changeQty(name,1);if((cart[name]||0)>before)KMotion.flyFromEvent(app,e,tile);};
  tile.querySelector('.k-count').onclick=e=>{e.stopPropagation();hideHint();stepName=name;try{localStorage.setItem('omoti_anikina_count_hint_v1',JSON.stringify({shown:3,done:true}));}catch(_){}renderFlavors();armStep();};
  tile.querySelector('.k-step__minus').onclick=()=>{changeQty(name,-1);armStep();};tile.querySelector('.k-step__plus').onclick=()=>{changeQty(name,1);armStep();};return tile;
 }
 // group-blocks-20261114: the separate block is split by the server field cashierBlock {id,name,order} (product group).
 // BLOCK_CAPTIONS: true — a small grey caption above each named block («Кейки», «Мункейки»); false — new rows only.
 const BLOCK_CAPTIONS=true,CAP='\u0000block:';
 if(!$('k-grid-cap-style')){const st=document.createElement('style');st.id='k-grid-cap-style';st.textContent='.k-grid#flavors-grid.k-grid--caps{grid-auto-rows:auto}.k-grid .k-grid-cap{grid-column:1/-1;box-sizing:border-box;height:18px;margin:0 0 -2px;padding:5px 2px 0;font-size:var(--k-fs-group);font-weight:700;line-height:13px;letter-spacing:.02em;color:var(--k-muted-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;user-select:none;-webkit-user-select:none}';document.head.append(st);}
 function gridKey(el){return el.classList.contains('k-tile')?el.dataset.name:el.classList.contains('k-grid-cap')?CAP+el.dataset.block:undefined;}
 function makeCaption(key){const cap=node('div','k-grid-cap');cap.dataset.block=key.slice(CAP.length);return cap;}
 function reconcileTiles(names){const old=[...grid.children],same=old.length===names.length&&old.every((el,i)=>gridKey(el)===names[i]);if(same)return;
  if(scrollBusy()){pendingNames=names;recordScroll('rebuild-deferred');settleGrid();return;}
  const known=new Map(old.filter(el=>gridKey(el)!==undefined).map(el=>[gridKey(el),el]));grid.replaceChildren(...names.map(name=>known.get(name)||(name.startsWith(CAP)?makeCaption(name):makeTile(name))));recordScroll('grid-replaced',{tiles:names.length});
 }
 renderFlavors=function(){const shown=poDirect?.counts||cart,available=activeFlavors(),extra=name=>{const info=cashierKnownAssortment[name];return info?.itemType!=='set'&&(info?.cashierSeparate===true||info?.itemType==='mooncake'||name==='Мункейки');},rank=name=>cashierKnownAssortment[name]?.itemType==='set'?2:extra(name)?1:0,
   blockOf=name=>{const b=extra(name)?cashierKnownAssortment[name]?.cashierBlock:null;return b&&typeof b==='object'&&String(b.id??'')!==''?b:null;},
   blockCmp=(a,b)=>{const x=blockOf(a),y=blockOf(b);if(!x||!y)return (x?1:0)-(y?1:0);const i=String(x.id),j=String(y.id);return (Number(x.order)||0)-(Number(y.order)||0)||(i<j?-1:i>j?1:0);};
  const sorted=(poDirect?available.filter(n=>shown[n]>0):available).concat(Object.keys(shown).filter(n=>shown[n]>0&&!available.includes(n))).sort((a,b)=>rank(a)-rank(b)||(rank(a)===1?blockCmp(a,b):0)),starts=new Set(),captions=new Map(),names=[];let current;
  for(const name of sorted){if(extra(name)){const b=blockOf(name),id=b?String(b.id):'';if(id!==current){current=id;starts.add(name);const label=b?String(b.name??'').trim():'';if(BLOCK_CAPTIONS&&label){captions.set(id,label);names.push(CAP+id);}}}else if(current!==undefined&&current!==null&&rank(name)===2){current=null;starts.add(name);}names.push(name);}
  reconcileTiles(names);grid.classList.toggle('k-grid--caps',captions.size>0);for(const cap of grid.querySelectorAll('.k-grid-cap'))cap.textContent=captions.get(cap.dataset.block)||'';
  for(const tile of grid.querySelectorAll('.k-tile')){const name=tile.dataset.name,q=shown[name]||0,info=cashierKnownAssortment[name],hidden=!available.includes(name),off=!poDirect&&info?.itemType==='set'&&!editNum&&Number(info.availableQty||0)<=0,edit=!poDirect&&stepName===name&&q>0,locked=!!poDirect||isLocked();
   tile.classList.toggle('k-tile--extra',extra(name));tile.classList.toggle('k-tile--block-start',starts.has(name));tile.classList.toggle('k-tile--on',q>0);tile.classList.toggle('k-tile--off',hidden||off);tile.classList.toggle('k-tile--edit',edit);
   const hit=tile.querySelector('.k-tile__hit'),label=tile.querySelector('.k-tile__name'),counter=tile.querySelector('.k-count'),step=tile.querySelector('.k-step'),status=tile.querySelector('.k-tile__status');
   hit.disabled=hidden||off||edit||locked;hit.setAttribute('aria-label',name+(q?', в чеке '+q+' шт.':''));label.textContent=flavorButtonLabel(name)+(hidden?' · скрыт':'');status.textContent=off?'Нет в наличии':'';status.hidden=!off;
   counter.hidden=!q||edit;counter.disabled=locked;counter.textContent=q;counter.setAttribute('aria-label',poDirect?name+' · '+q+' шт.':'Изменить количество: '+q);step.hidden=!edit;step.querySelector('b').textContent=q;
   step.querySelector('.k-step__minus').disabled=locked;step.querySelector('.k-step__plus').disabled=locked||hidden||off;step.querySelector('.k-step__minus').setAttribute('aria-label','Уменьшить '+name);step.querySelector('.k-step__plus').setAttribute('aria-label','Добавить '+name);
  }
 };
 if(scrollQA){const button=node('button','c32-scroll-log','Журнал прокрутки');button.onclick=()=>{let panel=$('c32-scroll-panel');if(panel){panel.remove();return;}panel=node('section','c32-scroll-panel');panel.id='c32-scroll-panel';const exit=node('button','','Закрыть');exit.onclick=()=>panel.remove();const text=node('pre','');text.textContent=JSON.stringify(scrollEvents,null,2);panel.append(exit,text);app.append(panel);};app.append(button);recordScroll('diagnostics-enabled');}
 document.addEventListener('click',e=>{if(e.target.closest('[data-kassa-feedback-haptic]'))return;if(stepName&&!e.target.closest('.k-tile--edit')){if(!e.target.closest('#c31-cart')){e.preventDefault();e.stopImmediatePropagation();}stepName='';renderFlavors();}hideHint();},true);
 resetForm=function(){const pending=window.AnikinaLoyalty?.isPending()||window.CashierLoyaltyCorrections?.isPending();originals.resetForm();if(!pending){undo=[];stepName='';openSheet('');}sync();};
 setSeller=function(el,name){originals.setSeller(el,name);openSheet('');sync();};
 setPay=function(el,type){if(poDirect)return;
  // Explicitly leave a read-only card flow when choosing a service operation.
  // clear() invalidates its revision: a late reply cannot replace this choice.
  if(!['Безналичный','Наличный','Перевод','Смешанная'].includes(type)&&window.AnikinaLoyalty?.isActive()){
   if(uiSaveBarrier||closeCheckInFlight||AnikinaLoyalty.isPending()||window.CashierLoyaltyCorrections?.isPending()||!AnikinaLoyalty.clear())return;
  }
  originals.setPay(el,type);if(type==='Смешанная'&&opened!=='mixed')openSheet('mixed');else if(type!=='Смешанная'&&opened==='more')openSheet('');sync();
 };
 showModal=function(){openSheet('');originals.showModal();};
 switchTab=function(next){if(document.querySelector('[data-loyalty-locked],[data-correction-locked]')||closeCheckInFlight||uiSaveBarrier)return;openSheet('');tab=next;detail='';if(typeof detailWrap!=='undefined'){detailWrap.hidden=true;listWrap.hidden=false;header.hidden=!!search;searchBox.hidden=!search;}if(poDirect&&next==='kassa')poDirect.exit();originals.switchTab(next);$('screen-'+next).append(dock);sync();};
 // Presentation owns inert only; native bonus owners retain disabled.
 function restoreSavingControls(){if(closeCheckInFlight||uiSaveBarrier)return;kassa.querySelectorAll('[data-c31-saving-inert]').forEach(el=>{el.inert=el.dataset.c31SavingInert==='true';delete el.dataset.c31SavingInert;});}
 updateCart=function(){restoreSavingControls();originals.updateCart();grossText=$('total-sum').textContent;if(poDirect)poDirect.ordinary.sum=grossText;sync();};
 let feedbackSuppressed=false;let saveAttempt=null,successView=null,successUntil=0,successTimer,lastToast={serial:0,text:''};const showToastBase=showToast;showToast=function(text){feedbackSuppressed=Boolean(deleteSubmitting||$('delete-modal')?.classList.contains('show'));lastToast={serial:lastToast.serial+1,text:String(text)};const result=showToastBase(text);if(!feedbackSuppressed&&/^(Суммы не сходятся|Проверьте суммы смешанной оплаты|Уберите скрытый вкус|Из чека нужно убрать скрытый вкус|Этот вкус скрыт)/i.test(String(text)))feedback('needInput',{fromTouch:feedbackTouch});return result;};
 closeCheck=function(){if(poDirect)return Promise.resolve();if(!window.AnikinaBoot.canOperate()||uiSaveBarrier)return;const read=window.AnikinaLoyalty?.readState();if(read?.action&&!isLocked()&&!editNum){recoverCardRead();return Promise.resolve();}const attempt={names:Object.keys(cart).filter(n=>cart[n]>0),service:['Брак','Себе оплачено','Себе без оплаты'].includes(payType),brak:payType==='Брак',toastSerial:lastToast.serial,view:{qty:$('c31-cart').querySelector('.k-cnt').textContent,sum:$('total-sum').textContent,cardHTML:$('c31-card').innerHTML,cardHidden:$('c31-card').hidden,selfHidden:self.hidden,transferHidden:transfer?transfer.hidden:true,debtHidden:debtNote.hidden,debtHTML:debtNote.innerHTML}};saveAttempt=attempt;const operation=originals.closeCheck();uiSaveBarrier=true;sync();return Promise.resolve(operation).finally(()=>{uiSaveBarrier=false;const confirmed=lastToast.serial>attempt.toastSerial&&/^(Чек №.+ (сохранён|обновлён)|Чек закрыт\. Бонусы подтверждены\.)$/.test(lastToast.text)&&!Object.values(cart).some(n=>n>0)&&!window.AnikinaLoyalty?.isPending()&&!window.CashierLoyaltyCorrections?.isPending();saveAttempt=null;if(confirmed){successView=attempt.view;successUntil=performance.now()+260;close.textContent='Готово';close.hidden=false;clearTimeout(successTimer);successTimer=setTimeout(()=>{successUntil=0;sync();},270);}updateCart();if(confirmed){feedback(attempt.service?'service':'sale');KMotion.flash(close);KMotion.tilesOut([...grid.querySelectorAll('.k-tile')].filter(t=>attempt.names.includes(t.dataset.name)),{brak:attempt.brak});}});};
 function choosePay(type){const b=[...document.querySelectorAll('#pay-grid .pay-btn')].find(b=>b.textContent===type);if(b&&!b.hidden&&!b.disabled)setPay(b,type);}
 function proxyPay(type,label){const b=node('button','k-pay',label||type);b.dataset.pay=type;b.onclick=()=>{if(b.getAttribute('aria-disabled')==='true'){if(!seller){KMotion.shake($('c31-staff'));feedback('needInput',{fromTouch:feedbackTouch});}return;}choosePay(type);};return b;}
 function isLocked(){return uiSaveBarrier||closeCheckInFlight||loyaltyInitFailed||Boolean(document.querySelector('[data-loyalty-locked],[data-correction-locked]'))||Boolean($('cashier-auth-message')?.textContent);}
 const authMessageBase=cashierAuthMessage;cashierAuthMessage=function(message){authMessageBase(message);const el=$('cashier-auth-message');if(el&&el.parentElement!==notices)notices.prepend(el);if(message){el.classList.add('k-status','k-status--err');const text=String(message),end=text.indexOf('. ');if(end>=0){const title=node('b','');title.textContent=text.slice(0,end+1);el.replaceChildren(title,document.createTextNode(text.slice(end+2)));}sync();}else updateCart();};
 let previousSum='',previousQuantity='',previousEmpty=true,lastDiagnostic='';
 function sync(){
  if(poDirect&&tab!=='kassa')poDirect.exit();
  if(poDirect){
   const locked=isLocked();
   stepName='';hideHint();successView=null;
   dock.inert=false;dockRows.inert=false;
   dock.classList.remove('k-dock--success','k-dock--nav-only');
   dock.classList.add('k-dock--has');
   app.classList.remove('is-brak','c31-hidden-items');
   app.classList.toggle('c31-locked',locked);
   nav.querySelectorAll('button').forEach((b,i)=>{b.setAttribute('aria-current',b.id==='po-tab'?'page':'false');b.disabled=locked;});
   top.hidden=true;notices.hidden=!$('cashier-auth-message')?.textContent;
   poDirect.paint(locked);return;
  }
  const read=window.AnikinaLoyalty?.readState();
  readNotice.hidden=opened==='card'||!!window.CashierLoyaltyCorrections?.isEditing()||!read?.message || !Object.values(cart).some(q=>q>0);
  readNotice.querySelector('p').textContent=read?.message || '';
  readNotice.querySelector('button').textContent=read?.actionLabel||'Повторить проверку';
  readNotice.querySelector('button').hidden=!read?.action;
  discard.hidden=Boolean(editNum)||!Object.values(cart).some(q=>q>0);
  discard.disabled=isLocked();

   const service=['Себе оплачено','Себе без оплаты','Брак'].includes(payType);
   if(lastEditNum!==editNum){undo=[];stepName='';lastEditNum=editNum;}
   dock.inert=Boolean(opened);app.classList.toggle('is-brak',payType==='Брак');dock.classList.toggle('k-dock--nav-only',tab!=='kassa');fade.style.bottom='var(--k-current-dock)';
   const staff=$('c31-staff');staff.classList.toggle('k-who--need',!seller);staff.querySelector('.k-who__av').textContent=seller?seller.slice(0,1):'?';staff.querySelector('b').textContent=seller||'Кто продаёт?';const tag=$('c31-operation-tag');tag.hidden=!service;tag.classList.toggle('k-tag--brak',payType==='Брак');tag.querySelector('b').textContent=payType==='Брак'?'Брак · списание':'Себе · не в выручку';$('c31-point').hidden=service;
   ctx.classList.toggle('has-pill',!$('c31-queue').hidden||!$('c31-promo').hidden);
   // Keep the confirmed receipt presentation while its rows collapse; native cart is already empty.
   if(tab==='kassa'&&successView&&successUntil>performance.now()&&!Object.values(cart).some(n=>n>0)&&!isLocked()){
    dock.classList.add('k-dock--success');dock.classList.remove('k-dock--has');dockRows.inert=true;
    $('c31-cart').querySelector('.k-cnt').textContent=successView.qty;$('total-sum').textContent=successView.sum;$('c31-sum').classList.remove('k-sum--off');
    if($('c31-card').innerHTML!==successView.cardHTML)$('c31-card').innerHTML=successView.cardHTML;$('c31-card').hidden=successView.cardHidden;
    self.hidden=successView.selfHidden;if(transfer)transfer.hidden=successView.transferHidden;debtNote.hidden=successView.debtHidden;debtNote.innerHTML=successView.debtHTML;
    const row=dock.querySelector('.k-dock__r2');row.querySelectorAll('button:not(#close-btn)').forEach(b=>b.remove());row.className='k-dock__r2 c31-success-row';
    close.hidden=false;if(close.textContent!=='Готово')close.textContent='Готово';close.classList.remove('k-close--wait','k-close--self','k-close--brak');close.classList.add('k-close--done');close.setAttribute('aria-busy','false');
    nav.querySelectorAll('button').forEach(b=>b.disabled=false);ctx.querySelectorAll('button').forEach(b=>b.disabled=false);app.classList.remove('c31-locked');editbar.hidden=!editNum;top.hidden=true;
    previousSum=money(0);previousQuantity='0 шт.';previousEmpty=true;return;
   }
   successView=null;dock.classList.remove('k-dock--success');close.classList.remove('k-close--done');
   const qty=CashierProductGroups.totalUnits(CashierProductGroups.groupItems(cartQuantityItems()))+' шт.',empty=!Object.values(cart).some(n=>n>0),locked=isLocked();const needsRows=!empty||closeCheckInFlight||uiSaveBarrier||window.AnikinaLoyalty?.isPending()||window.CashierLoyaltyCorrections?.isPending();dock.classList.toggle('k-dock--has',tab==='kassa'&&needsRows);dockRows.inert=tab!=='kassa'||!needsRows;$('c31-cart').querySelector('.k-cnt').textContent=qty;$('c31-cart').disabled=empty||locked;$('c31-cart').classList.toggle('k-ib--open',opened==='cart');$('c31-undo').disabled=!undo.length||locked;
   if(empty){$('total-sum').textContent=money(0);$('total-qty').textContent='';}$('c31-sum').classList.toggle('k-sum--off',empty);total.innerHTML=`<span>К оплате · ${escHtml(qty)}</span><b>${escHtml($('total-sum').textContent)}</b>`;sheets.cart.querySelector('.k-sheet__head b').textContent='Чек · '+qty;
   const selected=$('loyalty-panel').classList.contains('is-selected')||$('loyalty-panel').classList.contains('is-unconfirmed');$('c31-card').classList.toggle('k-ib--card',selected);$('c31-card').classList.toggle('k-ib--open',opened==='card'&&!selected);$('c31-card').innerHTML=selected?$('loyalty-card').value.replace(/\D/g,''):icon('card')+(empty?' Карта':'');$('c31-card').hidden=service||Boolean(editNum&&!window.CashierLoyaltyCorrections?.isEditing()&&!window.CashierLoyaltyCorrections?.canAttach(journalChecksWithQueue().find(x=>String(x.num)===String(editNum))));$('cart-total-label').hidden=!selected&&!window.CashierLoyaltyCorrections?.isEditing();cardTotal.querySelector('b').textContent=grossText;if(selected&&$('loyalty-due').textContent!=='—'&&!$('loyalty-payment').hidden){$('total-sum').textContent=$('loyalty-due').textContent;$('cart-total-label').textContent='к оплате';}
   const r2=dock.querySelector('.k-dock__r2');r2.querySelectorAll('button:not(#close-btn)').forEach(b=>b.remove());close.hidden=!payType;
   if(!payType){r2.className='k-dock__r2';['Безналичный','Наличный','Перевод'].forEach(type=>{const b=proxyPay(type,{'Безналичный':'Безнал','Наличный':'Наличные'}[type]);b.setAttribute('aria-disabled',String(empty||!seller||locked));r2.append(b);});const b=selected?proxyPay('Смешанная'):node('button','k-pay','Ещё');b.setAttribute('aria-disabled',String(empty||!seller||locked));if(!selected)b.onclick=()=>{if(empty||!seller||locked){if(!seller){KMotion.shake(staff);feedback('needInput',{fromTouch:feedbackTouch});}return;}openSheet('more');};r2.append(b);}
   else{r2.className='k-dock__r2 k-dock__r2--go';const b=node('button','k-chosen'+(payType==='Брак'?' k-chosen--brak':''),`${escHtml(payType==='Безналичный'?'Безнал':payType==='Наличный'?'Наличные':payType)} <span aria-hidden="true">✕</span>`);b.onclick=()=>{payType='';renderPayBtns();updateCart();};b.disabled=locked;r2.prepend(b);if(!locked&&!selected&&!window.CashierLoyaltyCorrections?.isEditing()){if(payType==='Брак')close.textContent='Списать брак · '+Object.values(cart).reduce((a,b)=>a+b,0)+' шт';else if(payType==='Себе без оплаты')close.textContent=OWNERS.has(seller)?'Записать · '+$('total-sum').textContent:'Записать в долг';else if(payType==='Себе оплачено')close.textContent='Записать · '+$('total-sum').textContent;else if(close.disabled&&payType==='Перевод'&&!transferKind)close.textContent='Выберите, куда перевели';else if(close.disabled&&payType==='Смешанная')close.textContent='Суммы не сходятся';else close.textContent=editNum?'Сохранить изменения':'Закрыть чек';}if(selected&&close.disabled)r2.classList.add('c31-wait');}
   if(closeCheckInFlight)close.textContent='Сохраняю...';close.classList.toggle('k-close--brak',payType==='Брак');const waiting=uiSaveBarrier||closeCheckInFlight||Boolean(document.querySelector('[data-loyalty-locked],[data-correction-locked]'));close.classList.toggle('k-close--wait',waiting);close.setAttribute('aria-busy',String(waiting));if(waiting){r2.classList.add('c31-wait');r2.querySelectorAll('button:not(#close-btn)').forEach(b=>b.hidden=true);close.hidden=false;if(window.CashierLoyaltyCorrections?.isPending())close.textContent='Ожидаем подтверждение правки';else if(window.AnikinaLoyalty?.isPending())close.textContent='Ожидаем результат покупки';}
   if(locked&&$('cashier-auth-message')?.textContent){if(!close.disabled)close.disabled=true;close.hidden=false;close.textContent='Продажи недоступны';r2.classList.add('c31-wait');r2.querySelectorAll('button:not(#close-btn)').forEach(b=>b.hidden=true);}
   else if(!waiting&&close.disabled){const reason=$('loyalty-preview-note').textContent,status=$('loyalty-status').textContent;const readError=window.AnikinaLoyalty?.readState().error;if(readError){close.textContent='Не удалось проверить бонусы';r2.classList.remove('c31-wait');}else if(!reason&&/Проверяем/.test($('loyalty-card-confirm').textContent))close.textContent='Проверяем карту';else if(/не нашли/.test(status))close.textContent='Проверьте номер карты';else if(/выше лимита|целое число/.test(reason))close.textContent='Проверьте списание';else if(reason&&!$('loyalty-preview-note').hidden)close.textContent='Проверяем расчёт';else if(payType==='Перевод'&&!transferKind)close.textContent='Выберите, куда перевели';}
   else if(!waiting&&!locked&&!close.disabled&&selected&&!window.CashierLoyaltyCorrections?.isEditing())close.textContent=editNum?'Сохранить изменения':'Закрыть чек';
   if(!waiting&&!locked&&!empty&&seller&&payType&&!editNum&&read?.action){close.disabled=false;close.textContent=read.actionLabel;r2.classList.remove('c31-wait');}
   const diagnostic={stage:'ui',phase:'state',code:read?.waiting?'READ_WAIT':read?.action?'READ_RECOVERY':read?.error?'READ_ERROR':waiting?'FINANCIAL_PENDING':locked?'LOCKED':close.disabled?'NOT_READY':'READY',hasItems:!empty,hasSeller:!!seller,hasPayment:!!payType,hasCard:!!window.AnikinaLoyalty?.isActive(),disabled:close.disabled};const diagnosticKey=JSON.stringify(diagnostic);if(diagnosticKey!==lastDiagnostic){lastDiagnostic=diagnosticKey;window.CashierConnection?.record?.(diagnostic);}
   const chosenClose=r2.querySelector('.k-chosen span');if(chosenClose)chosenClose.innerHTML=icon('close',14);
   if(!moreBody.children.length){[['Смешанная','Наличные с оплатой картой или переводом']].forEach(([type,note])=>{const b=proxyPay(type);b.className='k-menu';b.innerHTML='<b>'+type+'</b><small>'+note+'</small>';moreBody.append(b);});moreBody.append(node('div','k-menu-group','СЕБЕ И БРАК · НЕ В ВЫРУЧКУ'));[['Себе оплачено','Сотрудник платит сам'],['Себе без оплаты','В долг сотруднику'],['Брак','Списание, 0 ₽']].forEach(([type,note])=>{const b=proxyPay(type);b.className='k-menu';b.innerHTML='<b>'+type+'</b><small>'+note+'</small>';moreBody.append(b);});}moreBody.querySelectorAll('button').forEach(b=>b.setAttribute('aria-disabled',String(empty||!seller||locked)));r2.querySelectorAll('button').forEach(b=>{if(b.textContent==='Ещё')b.classList.toggle('c31-more-open',opened==='more');});
   self.className='self-clarify k-dock__sub';self.hidden=payType!=='Себе оплачено';self.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('active'))));if(transfer){transfer.className='self-clarify k-dock__sub';transfer.hidden=payType!=='Перевод';transfer.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('active'))));}debtNote.hidden=!['Себе без оплаты','Брак'].includes(payType);debtNote.innerHTML=payType==='Брак'?'<b>Списание</b> · 0 ₽, считаем штуки':OWNERS.has(seller)?'Для владельца · без долга':'Будет записано как <b>долг сотрудника</b>. Не выручка.';close.classList.toggle('k-close--self',payType==='Себе оплачено'||payType==='Себе без оплаты');
   editbar.hidden=!editNum;refreshEditor();editbar.querySelector('span').textContent='Исправление '+(journalChecksWithQueue().find(x=>String(x.num)===String(editNum))?CashierReceiptDetails.receiptLabel(journalChecksWithQueue().find(x=>String(x.num)===String(editNum))):'чека');top.hidden=tab==='kassa';
   const queue=readOperationQueue();$('c31-queue').hidden=!queue.length;$('c31-queue').textContent='↑ '+queue.length+' ждёт отправки';const promo=activePromotion(payType);$('c31-promo').hidden=!promo;$('c31-promo').textContent=promo?'Акция −'+Number(promo.discountPercent)+'%':'';let promoSum=$('c31-sum-promo');if(!promoSum){promoSum=node('span','k-badge k-badge--promo');promoSum.id='c31-sum-promo';$('c31-sum').prepend(promoSum);if(!$('c31-dock-r2-style')){const st=document.createElement('style');st.id='c31-dock-r2-style';st.textContent='#c31-sum-promo{font-size:12px!important;font-weight:500!important;color:#A3A19B!important;background:none!important;border:0!important;padding:0!important;letter-spacing:0!important;line-height:1.2!important;margin-bottom:3px}#loyalty-scan,#loyalty-manual-toggle{display:none!important}.c31-active .loyalty.c31-manual:not(.is-selected):not(.is-unconfirmed) .loyalty-links{display:grid!important;grid-template-columns:1fr;margin:12px 0 0}';document.head.append(st);}}const dockInfo=selected?window.AnikinaLoyalty?.dockSummary?.():null,pct=promo?Number(promo.discountPercent):0,hasItems=Object.values(cart).some(q=>q>0),cartDiscount=promo&&!selected?Object.entries(cart).reduce((a,[n,q])=>a+(q>0?(getPrice(n,payType)-effectivePrice(n,payType))*q:0),0):0;let dockBadge='';if(dockInfo&&dockInfo.redeemMinor>0)dockBadge='бонусы −'+money(dockInfo.redeemMinor/100);else if(dockInfo&&dockInfo.discountMinor>0)dockBadge='−'+(dockInfo.percent||pct)+'% · '+money(dockInfo.discountMinor/100);else if(promo&&!selected)dockBadge=!hasItems?'−'+pct+'%':cartDiscount>0.004?'−'+pct+'% · '+money(Math.round(cartDiscount*100)/100):'';promoSum.hidden=!dockBadge;promoSum.textContent=dockBadge;$('c31-sum').classList.toggle('c31-promoted',!!dockBadge);if(selected)$('cart-total-label').hidden=!!dockBadge;sheets.cart.classList.toggle('c31-cart-promo',!!promo);
   nav.querySelectorAll('button').forEach((b,i)=>{b.setAttribute('aria-current',['kassa','journal','stats','restock'][i]===tab?'page':'false');b.disabled=locked;});ctx.querySelectorAll('button').forEach(b=>b.disabled=locked);$('c31-card').disabled=locked;app.classList.toggle('c31-locked',locked);
   document.querySelectorAll('.cart-item').forEach(row=>{row.classList.add('k-line');row.querySelectorAll('.c-btn').forEach(b=>b.classList.add('c31-step'));if(!row.dataset.c31Ready){row.dataset.c31Ready='true';row.append(row.querySelector('.ci-price'));const name=row.dataset.itemName,quantity=cart[name],label=row.querySelector('.ci-name');const title=node('b','',escHtml(name)+'<span class="c31-line-qty"> × '+Number(quantity)+'</span>');label.prepend(title);[...label.childNodes].filter(n=>n.nodeType===3).forEach(n=>n.remove());label.append(node('small','',money(effectivePrice(name,payType))+' за шт'));}});
   sheets.mixed.querySelector('.c31-mixed-total').textContent='К оплате '+($('mixed-payment').dataset.due||$('total-sum').textContent);
   const unavailable=Object.keys(cart).filter(n=>cart[n]>0&&!activeFlavors().includes(n));hiddenNotice.hidden=!unavailable.length||Boolean(editNum);hiddenNotice.textContent=unavailable.length?'Вкус скрыт. Уберите из чека: '+unavailable.join(', '):'';app.classList.toggle('c31-hidden-items',!hiddenNotice.hidden);if(unavailable.length&&!editNum&&!locked){if(!close.disabled)close.disabled=true;if(payType)close.textContent='Уберите скрытый вкус';}
   const auth=$('cashier-auth-message');if(auth&&auth.parentElement!==notices)notices.prepend(auth);notices.hidden=!([...notices.children].some(el=>!el.hidden&&getComputedStyle(el).display!=='none'));
   if((saveAttempt&&empty)||(successUntil>performance.now()&&empty)){close.hidden=false;if(successUntil>performance.now()){if(close.textContent!=='Готово')close.textContent='Готово';close.classList.remove('k-close--wait');}}
   if(!empty){if(previousSum!==$('total-sum').textContent)KMotion.tick($('c31-sum'));if(previousQuantity!==qty)KMotion.bump($('c31-cart').querySelector('.k-cnt'));}previousSum=$('total-sum').textContent;previousQuantity=qty;previousEmpty=empty;
   decorateSellers();decorateLoyalty();const pushFallback=$('c31-push-fallback'),promoFallback=$('c31-promo-fallback');if(pushFallback)pushFallback.hidden=Boolean($('cashier-push-setup').textContent);if(promoFallback){promoFallback.hidden=Boolean($('promotion-status').textContent);promoFallback.textContent=promotionConfig?'Сейчас нет':'Информация об акции пока не обновлена';}
   kassa.querySelectorAll('button,input,textarea').forEach(el=>{if(el.closest('#loyalty-pending,#loyalty-correction-pending,#c31-confirm-sheet'))return;if(closeCheckInFlight||uiSaveBarrier){if(!el.hasAttribute('data-c31-saving-inert'))el.dataset.c31SavingInert=String(el.inert);if(!el.inert)el.inert=true;}});
 }
 // Journal: local-only search; identity/actions remain the original receipt handlers.
 const journal=$('screen-journal');journal.querySelector('.sec-label').hidden=true;const header=node('div','k-head',`<div><h2>Журнал</h2><small>Последние 100 чеков</small></div><div class="c31-head-actions"><button class="k-chip k-chip--icon" id="c31-search-open" aria-label="Поиск">${icon('search')}</button></div>`);header.querySelector('.c31-head-actions').append($('journal-refresh'));journal.prepend(header);
 const searchBox=node('div','k-head k-search',`<div class="k-search__field">${icon('search')}<input id="c31-search-input" placeholder="№ чека, заявки, имя или карта" autocomplete="off"><button class="k-x" id="c31-search-clear" aria-label="Очистить">${icon('close')}</button></div><button class="k-link" id="c31-search-cancel">Отмена</button>`);searchBox.hidden=true;journal.append(searchBox);
 const listWrap=node('div','k-list');listWrap.append($('journal-spinner'),$('journal-list'));journal.append(listWrap);const detailWrap=node('div','k-rcpt');detailWrap.hidden=true;journal.append(detailWrap);
 $('c31-search-open').onclick=()=>{header.hidden=true;searchBox.hidden=false;$('c31-search-input').focus();renderJournal();};$('c31-search-input').oninput=e=>{search=e.target.value;renderJournal();};$('c31-search-input').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur();}};$('c31-search-clear').onclick=()=>{$('c31-search-input').value=search='';renderJournal();};$('c31-search-cancel').onclick=()=>{search='';searchBox.hidden=true;header.hidden=false;document.activeElement?.blur();renderJournal();};
 const norm=s=>String(s||'').toLocaleLowerCase('ru').replaceAll('ё','е');
 const refNumber=j=>j.preorderId && /^\d{1,32}$/.test(String(j.preorderRequestNumber||''))?String(j.preorderRequestNumber):'';
 function matches(check){const q=norm(search).trim();if(!q)return true;const digits=q.replace(/^№\s*/,'');return (/^\d+$/.test(digits)&&(String(check.receiptNumber||'').startsWith(digits)||refNumber(check).startsWith(digits)))||norm(check.seller).trim().replace(/\s+/g,' ').startsWith(q.replace(/\s+/g,' '))||norm(check.seller).split(/\s+/).some(w=>w.startsWith(q))||(/^\d{4,}$/.test(digits)&&String(check.loyalty?.cardCode||check.loyalty?.cardSuffix||'').endsWith(digits));}
 function highlight(text){const escaped=escHtml(text),q=escHtml(norm(search).trim());if(!q)return escaped;const at=norm(escaped).indexOf(q);return at<0?escaped:escaped.slice(0,at)+'<mark>'+escaped.slice(at,at+q.length)+'</mark>'+escaped.slice(at+q.length);}
 function badges(j,includeType=true){const serviceType=['Себе оплачено','Себе без оплаты','Брак'].includes(j.pay);return [
  j.loyaltyPending||CashierLoyaltyCorrections.receiptPending(j)?'<span class="k-mark k-mark--recon">Ожидает сверки</span>':'',
  j.pending?'<span class="k-mark k-mark--queue">↑ ожидает отправки</span>':'',
  serviceType&&includeType?'<span class="k-mark'+(j.pay==='Брак'?' k-mark--brak':'')+'">'+escHtml(j.pay)+'</span>':'',
  j.loyalty?'<span class="k-mark">'+icon('card',13)+highlight(String(j.loyalty.cardCode||j.loyalty.cardSuffix||'—'))+'</span>':'',
  j.preorderId?'<span class="k-mark k-preorder">Предзаказ'+(refNumber(j)?' · Заявка № '+highlight(refNumber(j)):'')+'</span>':'',
  j.edited?'<span class="k-mark k-mark--quiet">изменён</span>':'',
  j.promotionId?'<span class="k-mark k-mark--quiet">Акция −'+Number(j.promotionDiscountPercent)+'%</span>':''].join('');}
 // cashier-transfer-kind-20261114: where a «Перевод» went, in the journal and in the receipt.
 const transferLabel=j=>j.pay==='Перевод'&&j.transferKind==='link'?' · по ссылке':j.pay==='Перевод'&&j.transferKind==='card'?' · на карту Анне':'';
 function yeAuto(j){return j.isYandexEda && j.comment==='Заказ Яндекс Еды внесён автоматически.'}
 function yandexJournalDot(j){
  if(j.pay!=='Яндекс')return '';
  // The cashier API marks imported receipts independently of seller assignment.
  const imported=j.isYandexEda===true;
  const title=imported?'Яндекс Еда · Добавлено автоматически':'Яндекс Еда · Внесено вручную';
  const color=imported?'var(--k-amber,#FFA21A)':'#3182E8';
  return '<span class="k-ye-dot" role="img" aria-label="'+title+'" title="'+title+'" style="width:8px;height:8px;border-radius:50%;background:'+color+';flex:none"></span>';
 }
 function journalRow(j){const serviceType=['Себе оплачено','Себе без оплаты','Брак'].includes(j.pay);return '<button class="k-row" data-check="'+escHtml(j.num)+'"><span class="k-row__a"><span class="k-row__id"><b>'+highlight(CashierReceiptDetails.receiptLabel(j))+'</b><time>'+escHtml(j.time)+'</time>'+yandexJournalDot(j)+badges(j)+'</span><b class="k-row__sum">'+money(j.sum)+'</b></span><span class="k-row__b"><span class="k-row__who">'+highlight(j.seller||(j.isYandexEda?(yeAuto(j)?'Автоматически':'Продавец не выбран'):''))+(serviceType?'':' · '+escHtml(j.pay+transferLabel(j)))+'</span><span class="k-row__qty">'+escHtml(CashierProductGroups.quantityLabel(j.productGroupCounts || CashierProductGroups.groupItems(j.items)))+'</span></span></button>';}
 renderJournal=function(){const checks=journalChecksWithQueue().filter(matches),help=!searchBox.hidden&&!search.trim();$('journal-spinner').style.display='none';let content='';
  if(help)content='<div class="k-search__help"><b>Ищем среди чеков на телефоне</b><span>№ чека или заявки — «409»<br>Сотрудник — «Мар»<br>Карта — последние 4 цифры, «5671»</span><small>Последние 100 чеков и чеки, ждущие отправки.</small></div>';
  else if(!searchBox.hidden)content='<p class="k-search__note"><span>Найдено '+checks.length+'</span><span>из 100 последних</span></p>'+(checks.length?'<div class="k-jgroup">'+checks.map(journalRow).join('')+'</div>':'');
  else{const groups=new Map();for(const j of checks){if(!groups.has(j.date))groups.set(j.date,[]);groups.get(j.date).push(j);}content=[...groups].map(([date,rows])=>'<div class="k-day"><span title="'+escHtml(date)+'">'+escHtml(dayLabel(date))+'</span><span>'+receiptCount(rows.length)+'</span></div><div class="k-jgroup">'+rows.map(journalRow).join('')+'</div>').join('');}
  if(!checks.length&&!help)content+='<div class="k-empty">'+icon('search',32)+'<b>'+(search?'Ничего не найдено':'Чеков пока нет')+'</b>'+(search?'<span>Искали среди последних 100 чеков на телефоне.<br>Более старые чеки здесь не видны.</span><button class="k-btn" id="c31-reset-search">Очистить поиск</button>':'')+'</div>';
  $('journal-list').innerHTML=content;$('journal-list').querySelectorAll('[data-check]').forEach(b=>b.onclick=()=>showDetail(b.dataset.check));$('c31-reset-search')?.addEventListener('click',()=>$('c31-search-clear').click());if(detail)showDetail(detail);
 };
 let journalScroll=0;
// Independent of the cart, the current shift's seller and the pre-order modal.
function sellerControl({row,point,request,refresh,notice}) {
  if (row?.isYandexEda !== true) return null;
  const receiptNumber=String(row.receiptNumber);
  const el=(tag,cls,label)=>{
    const node=document.createElement(tag);
    node.className=cls;
    if(label!==undefined) node.textContent=label;
    return node;
  };
  const button=(label,cls,fn)=>{
    const b=el('button',cls,label);
    b.type='button';
    b.onclick=e=>{e.stopPropagation();fn()};
    return b;
  };
  const open=button(row.seller?.trim()?'Изменить продавца':yeAuto(row)?'Указать продавца':'Выбрать продавца','ji-edit',show);
  if (!/^[1-9]\d{0,18}$/.test(receiptNumber) || row.pay!=='Яндекс') open.disabled=true;
  function show() {
    if (document.getElementById('ye-seller-modal')) return;
    const dlg=el('dialog',''),sheet=el('div','po-sheet'),body=el('div','po-body'),
      foot=el('div','po-footer'),msg=el('p','po-notice'),list=el('div','po-issuer-list');
    const title='Яндекс · Чек № '+receiptNumber;
    dlg.id='ye-seller-modal';
    dlg.setAttribute('aria-label',title);
    msg.setAttribute('role','status');
    let busy=false,version,chosen,pending;
    const close=button('Закрыть','po-btn po-light po-full',()=>dlg.close());
    const apply=button('Сохранить','po-btn po-dark po-full',()=>pending ? load() : save());
    function lock(value){
      busy=value;
      dlg.toggleAttribute('aria-busy',value);
      close.disabled=apply.disabled=value;
      for(const b of list.children) b.disabled=value;
    }
    const matches=res=>res?.ok===true && res.receiptNumber===receiptNumber && res.point===point;
    async function load(){
      if(busy) return;
      lock(true);
      msg.textContent='Проверяем продавца…';
      list.replaceChildren();
      apply.hidden=true;
      try {
        const res=await request({method:'GET',point,receiptNumber});
        if(res?.code==='FORBIDDEN'){msg.textContent='У этой кассы нет доступа к Яндексу. Обратитесь к владельцу точки.';return}
        if(!matches(res)) throw Error();
        version=res;
        chosen=res.sellerId;
        msg.textContent=(pending?'Проверьте результат. ':'')+(res.sellerId===null
          ? (yeAuto(row)?'Чек добавлен автоматически. Если нужно, укажите продавца.':'Продавец не выбран. Укажите, кто передал заказ курьеру.')
          : 'Продавец в чеке · '+res.sellerName);
        pending=null;
        if(!res.canEdit){msg.textContent+=' · Включён в выплату';return}
        apply.textContent='Сохранить';
        if(!res.allowedSellers.length){
          msg.textContent+=' Нет доступных продавцов этой точки.';
          return;
        }
        for(const s of res.allowedSellers){
          const pick=button('','po-btn po-light po-full',()=>{
            if(busy) return;
            chosen=s.id;
            for(const other of list.children) other.setAttribute('aria-pressed',String(other===pick));
            apply.disabled=chosen===res.sellerId;
            apply.textContent=apply.disabled?'Сохранить':'Назначить · '+s.name;
          });
          pick.append(el('b','',s.name));
          pick.setAttribute('aria-pressed',String(chosen===s.id));
          list.append(pick);
        }
        apply.hidden=false;
      } catch {
        msg.textContent='Не удалось проверить продавца. Проверьте связь и откройте чек ещё раз.';
      } finally {lock(false);apply.disabled=true}
    }
    async function save(){
      if(busy || chosen===version.sellerId) return;
      lock(true);
      try {
        pending={expectedSellerId:version.sellerId,expectedRevision:version.revision,
          sellerId:chosen,requestId:crypto.randomUUID()};
        const res=await request({method:'POST',point,receiptNumber,body:pending});
        if(!matches(res) || res.requestId!==pending.requestId || res.sellerId!==chosen ||
           res.revision!==version.revision+1) {
          msg.textContent=res?.code==='FORBIDDEN'?'Нет доступа к Яндексу. Обратитесь к владельцу точки.':res?.uncertain===false?'Изменение отклонено. Обновите данные.':
            'Результат неизвестен. Сверьте продавца.';
          apply.textContent='Проверить продавца';
          return;
        }
        dlg.close();
        try {await refresh()} catch {notice('Продавец сохранён. Обновите журнал.')}
      } catch {
        msg.textContent='Результат неизвестен. Сверьте продавца.';
        apply.textContent='Проверить продавца';
      } finally {
        lock(false);
        if(pending) list.replaceChildren();
      }
    }
    body.append(el('h3','',title),msg,list);
    foot.append(apply,close);
    sheet.append(body,foot);
    dlg.append(sheet);
    dlg.oncancel=e=>{if(busy)e.preventDefault()};
    dlg.onclose=()=>dlg.remove();
    document.body.append(dlg);
    dlg.showModal();
    load();
  }
  return open;
}


 function showDetail(num){const j=journalChecksWithQueue().find(x=>String(x.num)===String(num));if(!j)return;if(!detail)journalScroll=listWrap.scrollTop;detail=num;detailWrap.dataset.poCheck=String(num);listWrap.hidden=true;header.hidden=true;searchBox.hidden=true;detailWrap.hidden=false;
  const label=CashierReceiptDetails.receiptLabel(j),date=dayLabel(j.date),context=date.startsWith('Сегодня')?'Сегодня':date.startsWith('Вчера')?'Вчера':date;
  detailWrap.innerHTML='<div class="k-rcpt__head"><button class="k-chip" id="c31-back"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>Журнал</button></div><div class="k-rcpt__body"><div class="k-rcpt__title"><h2>Чек '+escHtml(label)+'</h2><span>'+escHtml(context+' · '+j.time+(j.isYandexEda&&!j.seller?(yeAuto(j)?' · Автоматически':' · Продавец не выбран'):' · Продаёт '+j.seller))+'</span></div><div class="k-rcpt__card"><div class="k-rcpt__pay"><span>'+escHtml(j.pay+(j.selfPay?' · '+j.selfPay:'')+transferLabel(j))+'</span><b>'+(j.listTotal>j.sum?'<s>'+money(j.listTotal)+'</s>':'')+money(j.sum)+'</b></div><div class="k-rcpt__marks">'+badges(j,false)+'</div>'+(mixedPaymentLabel(j)?'<div class="k-rcpt__note">'+escHtml(mixedPaymentLabel(j))+'</div>':'')+'</div>'+CashierProductGroups.renderReceiptContents(j.items || [])+(j.loyalty?'<div class="k-rcpt__card">'+CashierReceiptDetails.receiptLoyaltyHtml(j)+'</div>':'')+(j.comment&&!yeAuto(j)?'<div class="k-rcpt__card"><div class="k-rcpt__h">Комментарий</div><span>'+escHtml(j.comment)+'</span></div>':'')+(CashierLoyaltyCorrections.canChange(j)?'<button class="k-btn" id="c31-edit">Редактировать</button><div class="k-danger-zone"><span>Ошибочный чек можно отменить.<br>Нужно подтверждение'+(j.loyalty?' и причина':'')+'.</span><button class="k-btn k-btn--danger-outline" id="c31-delete">Удалить чек…</button></div>':'<p>Сначала завершите сверку.</p>')+'</div>';
  if(j.isYandexEda){
   detailWrap.querySelector('#c31-edit')?.remove();
   detailWrap.querySelector('.k-danger-zone')?.remove();
   if(typeof window.yeRequest==='function'){
    const select=sellerControl({row:j,point:CASHIER_ACCESS_POINT,request:window.yeRequest,notice:showToast,refresh:()=>loadRemoteData(true)});
    select.className=yeAuto(j)&&!j.seller?'k-btn k-btn--light':'k-btn';
    detailWrap.querySelector('.k-rcpt__body').append(select);
   }
  }
  $('c31-back').onclick=()=>{detail='';detailWrap.hidden=true;listWrap.hidden=false;header.hidden=!!search;searchBox.hidden=!search;renderJournal();listWrap.scrollTop=journalScroll;};$('c31-edit')?.addEventListener('click',()=>{if(editNum&&String(editNum)===String(j.num)&&editSaleKey===j.saleKey){switchTab('kassa');return}
   if(editNum||cartQuantityItems().length||$('comment-input').value.trim()||AnikinaLoyalty.isActive()||
      window.CashierLoyaltyCorrections?.isEditing()||isLocked())
    return showToast('В кассе открыт чек. Завершите его перед правкой другого чека.');
   const current=journalChecksWithQueue().filter(x=>String(x.num)===String(j.num));
   if(current.length!==1||current[0].saleKey!==j.saleKey||current[0].revision!==j.revision||current[0].preorderId)
    return showToast('Чек изменился. Обновите журнал.');
   undo=[];editCheck(j.num);
   if(editNum&&String(editNum)===String(j.num)&&editSaleKey===j.saleKey)
    editorIdentity={num:String(j.num),key:j.saleKey,revision:j.revision};
   sync();});$('c31-delete')?.addEventListener('click',()=>openDeleteCheckModal(j.num));
 }
 function receiptCount(count){const n=count%100;return count+' '+(n>=11&&n<=14?'чеков':count%10===1?'чек':count%10>=2&&count%10<=4?'чека':'чеков');}
 function dayLabel(value){const match=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);if(!match)return value;const date=new Date(Number(match[3]),Number(match[2])-1,Number(match[1])),today=new Date(),yesterday=new Date(today);yesterday.setDate(today.getDate()-1);const context=date.toDateString()===today.toDateString()?'Сегодня · ':date.toDateString()===yesterday.toDateString()?'Вчера · ':'';return context+date.toLocaleDateString('ru-RU',{day:'numeric',month:'long',...(date.getFullYear()!==today.getFullYear()?{year:'numeric'}:{})});}
 const itogi=C32Itogi.init({app,periodBody,periodSheet:sheets.period,defectsBody,openSheet,originals});
 function syncPeriod(){itogi.syncPeriod();}
 // Presentation only: keep module text and availability authoritative.
 function decorateSellers(){document.querySelectorAll('#seller-row .seller-btn').forEach(b=>{const add=b.classList.contains('add-btn'),name=add?'Добавить сотрудника':b.querySelector('.c31-seller-name')?.textContent||b.textContent;b.setAttribute('aria-label',name);if(!b.querySelector('.k-avatar'))b.innerHTML='<span class="k-avatar" aria-hidden="true">'+escHtml(add?'+':name.slice(0,1))+'</span><span class="c31-seller-name">'+escHtml(name)+'</span><span class="c31-seller-check" aria-hidden="true">'+icon('check',16)+'</span>';});}
 function decorateLoyalty(){
  window.AnikinaLoyalty?.syncEntry?.();const status=$('loyalty-status'),note=$('loyalty-preview-note'),unconfirmed=$('loyalty-panel').classList.contains('is-unconfirmed');
  const badStatus=/не нашли|не зарегистрирована|не удалось|не подтвержд|ошиб/i.test(status.textContent),badNote=/выше лимита|уменьшите|не удалось|не подтверд|ошиб|целое число/i.test(note.textContent);
  status.classList.toggle('c31-error',badStatus);note.classList.toggle('c31-error',badNote);$('loyalty-card').classList.toggle('c31-error',badStatus);$('loyalty-amount').classList.toggle('c31-error',badNote);cardClose.hidden=false;const manual=!$('loyalty-manual').hidden;$('loyalty-panel').classList.toggle('c31-manual',manual);{const links=$('loyalty-panel').querySelector('.loyalty-links');if(links&&status.nextElementSibling!==links)status.after(links);}
  if(unconfirmed){$('loyalty-limit-value').textContent='—';$('loyalty-max').textContent='Максимум';}
  const p=$('loyalty-pending'),c=$('loyalty-correction-pending');[[p,'Бонусная покупка','loyalty-pending-message'],[c,'Исправление чека','loyalty-correction-pending-note']].forEach(([el,title,id])=>{if(!el.querySelector('.c31-state-heading')){el.prepend(node('h3','c31-state-heading',title));el.querySelector('p').before(node('small','c31-pending-context'));}const context=el.querySelector('.c31-pending-context'),card=$('loyalty-card').value.replace(/\D/g,''),amount=$('loyalty-amount').value;context.textContent=el===p&&card?'Карта '+card+(amount?' · списание '+amount+' ₽':''):'';const message=$(id),neutral=el===p&&!$('loyalty-cancel-attempt').hidden;message.classList.add('k-status');message.classList.toggle('k-status--err',!neutral&&/неизвест|не удалось|поврежд|не подтвержд/i.test(message.textContent));message.classList.toggle('k-status--warn',!neutral&&!message.classList.contains('k-status--err'));message.classList.toggle('k-status--info',neutral);});
 }
 [['cashier-push-setup','c31-push-fallback','Состояние уведомлений не подтверждено'],['promotion-status','c31-promo-fallback','Информация об акции пока не обновлена']].forEach(([id,fallback,text])=>{const note=node('small','',text);note.id=fallback;$(id).after(note);});
 const deleteTitle=$('delete-title');deleteTitle.prepend(node('i','c31-warning-icon','!'));[['delete-reason-input','Причина удаления']].forEach(([id,label])=>{const el=$(id),wrap=node('label','c31-delete-label');el.before(wrap);wrap.append(node('span','',label),el);});const deleteReasonLabel=$('delete-reason-input').parentElement.querySelector('span');
 const conflict=node('section','c31-conflict k-card k-card-bad','<b>Чек изменён на другом устройстве</b><p></p><button class="k-btn">Открыть журнал</button>');conflict.hidden=true;notices.append(conflict);conflict.querySelector('button').onclick=()=>{conflict.hidden=true;switchTab('journal');};
 const toast=$('toast');app.append(toast);toast.classList.add('k-toast');new MutationObserver(()=>{if(!toast.classList.contains('show')||toast.querySelector('i'))return;const text=toast.textContent,kind=/не обновл|недоступ|изменена|другом устройстве|ошиб|не удалось|неизвест|такая заявка ОМОТИ уже есть/i.test(text)?'warning':/телефоне.*отправ|ждёт отправки/i.test(text)?'upload':/Нет связи|сверк/i.test(text)?'reload':'check';toast.dataset.c31Kind=kind;if(!feedbackSuppressed){if(/^(Суммы не сходятся|Проверьте суммы смешанной оплаты|Уберите скрытый вкус|Из чека нужно убрать скрытый вкус|Этот вкус скрыт)/i.test(text)){}else if(/^Чек сохранён на телефоне/.test(text))feedback('savedOffline');else if(kind==='warning')feedback('error');else if(!saveAttempt&&/^(Чек №.+ (сохранён|обновлён)|Чек закрыт\. Бонусы подтверждены\.)$/.test(text)&&!Object.values(cart).some(q=>q>0)&&!window.AnikinaLoyalty?.isPending()&&!window.CashierLoyaltyCorrections?.isPending())feedback('sale');}toast.innerHTML='<i aria-hidden="true">'+icon(kind,16)+'</i><b>'+escHtml(text)+'</b>';clearTimeout(showToast.t);showToast.t=setTimeout(()=>toast.classList.remove('show'),2000);if(text==='Чек уже изменён на другом устройстве. Откройте его заново из журнала.'){conflict.querySelector('p').textContent=text;conflict.hidden=false;}}).observe(toast,{childList:true,attributes:true,attributeFilter:['class']});

 function decorateRefresh(){const button=$('journal-refresh');if(button.querySelector('svg'))return;const label=button.textContent.replace(/^↻\s*/,'');button.innerHTML=icon('reload',16)+'<span>'+escHtml(label)+'</span>';}
 new MutationObserver(decorateRefresh).observe($('journal-refresh'),{childList:true});decorateRefresh();
 const sizeJournalNotice=()=>app.style.setProperty('--c31-journal-notice-h',toast.getBoundingClientRect().height+'px');if(window.ResizeObserver)new ResizeObserver(sizeJournalNotice).observe(toast);else window.addEventListener('resize',sizeJournalNotice);sizeJournalNotice();
 function decorateDelete(){deleteReasonLabel.textContent=$('delete-reason-input').required||/^обяз|\(обяз/i.test($('delete-reason-input').placeholder)?'Причина удаления (обязательно)':'Причина удаления';}
 new MutationObserver(decorateDelete).observe($('delete-reason-input'),{attributes:true,attributeFilter:['placeholder']});decorateDelete();
 // These error renderers keep the original retry buttons and their handlers.
 function decorateAsync(){for(const el of [$('journal-list')]){const retry=el.querySelector('button[onclick]');if(retry&&/Нет связи/.test(el.textContent)&&!el.querySelector('.c31-network-error')){const box=node('div','k-empty c31-network-error','<i>'+icon('reload',24)+'</i><b>Нет связи</b>');retry.className='k-btn';retry.removeAttribute('style');el.replaceChildren(box);box.append(retry);}}const found=$('journal-list').querySelector('.c31-search-note');if(found&&!found.querySelector('span')){const parts=found.textContent.split(' · ');found.innerHTML=parts.map(part=>'<span>'+escHtml(part)+'</span>').join('');}const empty=$('journal-list').querySelector('.k-empty:not(.c31-network-error)'),svg=empty?.querySelector(':scope>svg');if(svg){const badge=node('i','c31-empty-icon');svg.before(badge);badge.append(svg);}}
 new MutationObserver(decorateAsync).observe($('journal-list'),{childList:true});


 const qrInstruction=$('registration-qr-preview').querySelector('p');if(qrInstruction)$('registration-qr-preview').after(qrInstruction);
 for(const name of ['selectWeek','selectMonth','selectAll']){window[name]=function(...args){originals[name](...args);openSheet('');itogi.periodSelected();};}
 // Viewport is the sole keyboard geometry source; no fixed keyboard height in production.
 let initialHeight=innerHeight;
 function keyboard(){const vv=window.visualViewport,h=Math.max(0,innerHeight-(vv?.height||innerHeight)-(vv?.offsetTop||0)),editing=document.activeElement?.matches('input:not([type=checkbox]),textarea');app.classList.toggle('is-kb-open',Boolean(editing&&h>100));app.style.setProperty('--k-kb-h',h+'px');document.body.style.setProperty('--k-kb-h',h+'px');if(editing)requestAnimationFrame(()=>{
    const el=document.activeElement,body=el?.closest('.k-sheet__body,.po-body,.delete-card');
    if(!body)return;
    const r=el.getBoundingClientRect(),b=body.getBoundingClientRect();
    const bottom=Math.min(b.bottom,(vv?.height||innerHeight)+(vv?.offsetTop||0))-10;
    if(r.bottom>bottom)body.scrollTop+=r.bottom-bottom;
    else if(r.top<b.top+10)body.scrollTop+=r.top-b.top-10;
   });}
 window.visualViewport?.addEventListener('resize',keyboard);window.visualViewport?.addEventListener('scroll',keyboard);document.addEventListener('focusin',keyboard);document.addEventListener('focusout',()=>setTimeout(keyboard,0));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(opened)openSheet('');else if(stepName){stepName='';renderFlavors();}}if(e.key==='Tab'&&opened){const focus=[...sheets[opened].querySelectorAll('button,input,textarea')].filter(x=>!x.disabled&&x.getClientRects().length);if(!focus.length)return;if(e.shiftKey&&document.activeElement===focus[0]){e.preventDefault();focus.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===focus.at(-1)){e.preventDefault();focus[0].focus();}}});
 let touchStart;Object.values(sheets).forEach(el=>{el.querySelector('.k-sheet__head').addEventListener('touchstart',e=>touchStart=e.touches[0].clientY,{passive:true});el.querySelector('.k-sheet__head').addEventListener('touchend',e=>{if(e.changedTouches[0].clientY-touchStart>60)openSheet('');},{passive:true});});
 // Keep the actual flavor scroll viewport above the native correction panel.
 // Padding alone leaves apparently visible tiles underneath an intercepting panel.
 function measureCorrectionSpace(){const panel=$('loyalty-correction-preview'),height=panel&&!panel.hidden?panel.getBoundingClientRect().height:0;grid.style.marginBottom=height?'calc(var(--k-current-dock) + '+(Math.ceil(height)+16)+'px)':'';grid.style.paddingBottom=height?'8px':'';}
 const correctionSizeObserver=new ResizeObserver(measureCorrectionSpace);correctionSizeObserver.observe($('loyalty-correction-preview'));measureCorrectionSpace();
 const measureDock=()=>{const height=Math.round(dock.getBoundingClientRect().height);if(height>0){app.style.setProperty('--k-current-dock',height+'px');document.documentElement.style.setProperty('--k-current-dock',height+'px');}measureCorrectionSpace();};new ResizeObserver(measureDock).observe(dock,{box:'border-box'});window.addEventListener('resize',measureDock,{passive:true});
 $('c31-report-point').onclick=()=>openSheet('point');
 // Existing async status updates can change locks/text without updateCart.
 let scheduled=false;new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;sync();});}}).observe(close,{attributes:true,attributeFilter:['disabled','data-loyalty-locked','data-correction-locked']});

 const retryQueueBase=retryOperationQueue;retryOperationQueue=function(...args){const before=readOperationQueue();const result=retryQueueBase(...args);if(before.length)Promise.resolve(result).then(()=>{try{if(!readOperationQueue().length&&before.every(op=>op.payload?.action==='save_check'))feedback('queueSent');}catch(_){}},()=>{});return result;};
 let cardWasSelected=false,lastFeedbackNotice=null,statsRetry=false,previousAuth='';
 const observeOutcomes=()=>{try{
  const panel=$('loyalty-panel'),selected=panel.classList.contains('is-selected');if(selected&&!cardWasSelected)feedback('cardFound');cardWasSelected=selected;
  const auth=$('cashier-auth-message'),authText=auth?.textContent||'';if(authText!==previousAuth&&authText&&/Продажи недоступны/.test(authText)&&!auth.hidden)feedback('error');previousAuth=authText;
  const notice=$('cashier-notice');if(notice?.classList.contains('visible')&&getComputedStyle(notice).display!=='none'&&notice.getBoundingClientRect().height>0){const id=String(currentCashierNoticeId||'')+'|'+$('cashier-notice-text').textContent;if(id!==lastFeedbackNotice){lastFeedbackNotice=id;feedback('notice');}}
  if(statsRetry&&$('stats-spinner').querySelector('.k-itogi-error')){statsRetry=false;feedback('error');}if(statsRetry&&$('stats-content').style.display!=='none'&&!$('stats-spinner').querySelector('.k-itogi-error')&&$('stats-spinner').style.display==='none')statsRetry=false;
 }catch(_){}};
 new MutationObserver(observeOutcomes).observe(app,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','style']});
 document.addEventListener('click',event=>{if(event.target.closest('#stats-spinner button'))statsRetry=true;},true);
 // A native disabled close button still exposes pointerdown: only echo its visible validation.
 document.addEventListener('pointerdown',event=>{if(event.target.closest('#close-btn')&&/Суммы не сходятся|Уберите скрытый вкус/.test(close.textContent))feedback('needInput',{fromTouch:event.isTrusted});},{capture:true,passive:true});
 // stock-groups-20261114: вкладка «Остатки» — только просмотр (решение владельца 14.11.2026). Данные, разделы и строки —
 // встроенный код HTML (renderAnikinaStock/loadAnikinaStock); здесь — шапка, «Обновить», оформление C3.1.
 // Вкладок теперь пять (Касса, Журнал, Итоги, Остатки и «Оплата» из sbp-link): колонок столько, сколько видимых кнопок,
 // подписи под значком — как в четырёх вкладках Новогодней и Советской.
 if(!$('k-stock-view-style')){const st=document.createElement('style');st.id='k-stock-view-style';st.textContent=['.k-nav.k-nav--auto{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px}.k-nav--auto button{flex-direction:column;gap:3px;font-size:11.5px;line-height:1;letter-spacing:-.01em;white-space:nowrap;min-width:0}.k-nav--auto button svg{width:18px;height:18px;flex:none}','.k-stock{background:var(--k-bg)}.k-stock .k-stock__list{gap:10px;padding-top:2px}','.k-stock .stock-status{margin:0;border-radius:16px;background:var(--k-surface);padding:11px 13px;font-size:13px;line-height:1.42;color:var(--k-ink-2)}.k-stock .stock-status.is-error{color:var(--k-danger-text)}.k-stock .stock-status[hidden]{display:none}','.k-stock .stock-list{display:flex;flex-direction:column;gap:10px}.k-stock .stock-group{margin:0}','.k-stock .stock-group-title{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:0;padding:6px;font-size:12.5px;font-weight:700;color:var(--k-muted-2);letter-spacing:.02em}.k-stock .stock-group-title small{font-size:12.5px;font-weight:600;letter-spacing:0}','.k-stock .stock-rows{background:var(--k-surface);border-radius:14px;overflow:hidden}.k-stock .stock-row{position:relative;display:flex;align-items:center;gap:10px;min-height:48px;padding:0 14px 0 13px;box-sizing:border-box}','.k-stock .stock-row+.stock-row::before{content:"";position:absolute;left:13px;right:0;top:0;height:1px;background:var(--k-line-soft)}','.k-stock .stock-name{flex:1;min-width:0;font-size:14.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.k-stock .stock-qty{flex:none;font-size:15px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}.k-stock .stock-qty.is-zero,.k-stock .stock-qty.is-unknown{color:var(--k-muted-2)}'].join('');document.head.append(st);}
 const stockScreen=$('screen-restock');
 if(stockScreen){
  stockScreen.classList.add('k-stock');
  const stockHead=node('div','k-head','<div><h2>Остатки</h2><small id="c31-stock-sub">Только просмотр</small></div><div class="c31-head-actions"></div>'),stockRefresh=node('button','k-chip',icon('reload',16)+'<span>Обновить</span>'),stockList=node('div','k-list k-stock__list');
  stockRefresh.type='button';stockRefresh.id='c31-stock-refresh';stockRefresh.onclick=()=>loadAnikinaStock();stockHead.querySelector('.c31-head-actions').append(stockRefresh);
  stockList.append($('anikina-stock-status'),$('anikina-stock-list'));stockScreen.append(stockHead,stockList);
  const renderStockBase=renderAnikinaStock;renderAnikinaStock=function(){renderStockBase();$('c31-stock-sub').textContent=anikinaStockLoading?'Обновляю…':anikinaStockAt?'Обновлено '+anikinaStockAt+' · только просмотр':'Только просмотр';stockRefresh.disabled=anikinaStockLoading;stockRefresh.setAttribute('aria-busy',String(anikinaStockLoading));};
  renderAnikinaStock();
 }
 document.body.classList.add('c31-active');app.classList.add('k-app');KMotion.init(app);measureDock();app.querySelector('.topbar').hidden=true;renderSellers();renderPayBtns();updateCart();syncPeriod();
 syncNative=sync;
 window.C31UI=Object.freeze({openSheet,showDetail,get state(){return {tab,service:['Брак','Себе оплачено','Себе без оплаты'].includes(payType),opened,stepName,undo:undo.length,search,busy:uiSaveBarrier||closeCheckInFlight};}});
 window.AnikinaBoot.uiReady('anikina-boot-20261015-r1');
})();

;(function(){
 'use strict';
 if(window.__poBoot||!window.AnikinaBoot)return;
 window.__poBoot=true;
 const $=id=>document.getElementById(id);
 const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const rub=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽';
 const qty=o=>o.items.reduce((s,i)=>s+i.qty,0);
 const total=o=>Math.round((o.items.reduce((s,i)=>s+i.lineSum,0)-(o.bonus||0))*100)/100;
 const gross=o=>Math.round((total(o)+(o.bonus||0))*100)/100;
 const clone=v=>JSON.parse(JSON.stringify(v));
 const plus=day=>new Date(Date.parse(day+'T00:00:00Z')+86400000).toISOString().slice(0,10);
 const ru=day=>day.split('-').reverse().join('.');
 const dateText=day=>new Date(day+'T12:00Z').toLocaleDateString('ru-RU',{day:'numeric',month:'short',timeZone:'UTC'});
 const sourceDate=s=>/^\d\d\.\d\d\.\d{4}$/.test(s)?s.split('.').reverse().join('-'):s;
 const button=(act,txt,cls='po-light',extra='')=>`<button type="button" class="po-btn ${cls}" data-po="${act}" ${extra}>${txt}</button>`;
 const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${({bag:'<path d="M5 7h14l2 14H3L5 7Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',arrow:'<path d="m9 6 6 6-6 6"/>',back:'<path d="m15 6-6 6 6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',check:'<path d="m5 13 4 4L19 7"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',edit:'<path d="M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4"/>',plus:'<path d="M12 5v14M5 12h14"/>'})[name]}</svg>`;
 const lines=(o,editable=false)=>o.items.map((i,n)=>`<div class="po-line"><span>${safe(i.name)}${editable?'':` <em>× ${i.qty}</em>`}</span>${editable?`<div class="po-steps">${button('minus','−','po-round',`data-n="${n}" aria-label="Убрать ${safe(i.name)}"`)}<b>${i.qty}</b>${button('plus','+','po-round',`data-n="${n}" aria-label="Добавить ${safe(i.name)}"`)}</div>`:`<b>${rub(i.lineSum)}</b>`}</div>`).join('');
 const endpoint=CASHIER_CHECKS_API+'?view=preorders';
 const applyingKey='omoti_anikina_preorder_pending_v1';
 const stockChoice=o=>o.status!=='accepted'||!!o.stockDecisionRequired;
 const editItems=o=>!o.officeBound&&!o.stockDecisionRequired&&!o.converted&&!o.hasCard&&o.status==='accepted'&&!o.paid;
 let saved13=null;
 function stash13(){
   if(action==='new'&&edit) {
    saved13={};
    for(const k of ['customer','phone','requestNumber','time','timeEnd','day','note','timeMode','pickupChoice','pickupMarked','method','transferKind'])if(edit[k]!==undefined)saved13[k]=edit[k];
   }
   return mode||saved13?{form:saved13}:null;
 }
 function showReserve13(){
  for(const row of document.querySelectorAll('#cart-items .cart-item')){
   const name=row.dataset.itemName,info=cashierKnownAssortment[name];
   const held=data.reserve.find(x=>(info?.catalogItemId&&x.catalogItemId===info.catalogItemId)||stockLookupKey(x.name)===stockLookupKey(name));
   let hint=row.querySelector('.reserve13');
   if(!(held?.qty>0)||poDirect){hint?.remove();continue}
   const qty=anikinaStockQty(name);
   if(!hint){hint=document.createElement('small');row.querySelector('.ci-name').append(hint)}
   const risk=qty!=null&&!anikinaStockError&&Number(cart[name])>qty;
   hint.className='reserve13'+(risk?' risk':'');
   hint.textContent='В резерве '+held.qty+' шт.'+(risk?' · можно задеть чужой заказ':'');
  }
 }
 let data={day:nskTodayIso(),orders:[],reserve:[]}, mode=false, filter='today', details=0, edit=null, action='', opts={}, last=null, ready=false;
 let busy=false, loading=false, requestSeq=0, loadError='';
 const lockPayment=()=>['new','convert'].includes(pending()?.action);
 // Seal just the new card-at-issue request until the server confirms the result.
 // Keep the existing per-shop recovery key. Older interfaces cannot accidentally
 // perform a plain issue with this envelope (it carries no id/amount or status).
 async function issueKey(create){
  const fresh=create&&await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  return new Promise((resolve,reject)=>{
   const op=indexedDB.open(applyingKey+'_keys',1);
   op.onerror=op.onblocked=()=>reject(Error('Ключ недоступен'));
   op.onupgradeneeded=()=>op.result.createObjectStore('keys');
   op.onsuccess=()=>{
    const db=op.result;
    let result;
    try{
     const tx=db.transaction('keys',create?'readwrite':'readonly'),store=tx.objectStore('keys'),req=store.get('v1');
     tx.onabort=tx.onerror=()=>reject(Error('Хранилище недоступно'));
     tx.oncomplete=()=>result?resolve(result):reject(Error('Ключ недоступен'));
     req.onsuccess=()=>{result=req.result||fresh;if(!req.result&&fresh)store.add(fresh,'v1')};
    }catch{reject(Error('Ключ недоступен'))}finally{db.close()}
   };
  });
 }
 function issueCipher(id,iv){
  return {name:'AES-GCM',iv,additionalData:new TextEncoder().encode(applyingKey+':'+id)};
 }
 async function sealIssue(p){
  const key=await issueKey(true),iv=crypto.getRandomValues(new Uint8Array(12));
  const box=await crypto.subtle.encrypt(issueCipher(p.requestId,iv),key,new TextEncoder().encode(JSON.stringify(p)));
  const sealed={action:'issue',requestId:p.requestId,sealed:{iv:[...iv],box:[...new Uint8Array(box)]}};
  if(JSON.stringify(await unsealIssue(sealed))!==JSON.stringify(p))throw Error('Ключ недоступен');
  return sealed;
 }
 async function unsealIssue(p){
  const bytes=await crypto.subtle.decrypt(issueCipher(p.requestId,new Uint8Array(p.sealed.iv)),await issueKey(false),new Uint8Array(p.sealed.box));
  const original=JSON.parse(new TextDecoder().decode(bytes));
  if(!original.cardNumber||original.requestId!==p.requestId||original.action!=='issue')throw Error('Запрос недоступен');
  return original;
 }

 function pending(){
  try{return JSON.parse(localStorage.getItem(applyingKey)||'null')}catch{return null}
 }
 function remember(p){
  const payload=JSON.stringify(p);
  try{
   if(localStorage.getItem(applyingKey))return false;
   localStorage.setItem(applyingKey,payload);
   return localStorage.getItem(applyingKey)===payload;
  }catch{return false}
 }
 function clear(p){
  try{if(pending()?.requestId===p.requestId)localStorage.removeItem(applyingKey)}catch{}
 }
 function key(){return 'po-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')}
 function validateResponse(json){
  if(json?.ok!==true||!Array.isArray(json.orders)||!/^\d{4}-\d{2}-\d{2}$/.test(json.day))return false;
  return json.orders.every(o=>o&&Number.isSafeInteger(o.id)&&o.id>0&&Array.isArray(o.items)&&validPickup(o)&&
    /^\d{4}-\d{2}-\d{2}$/.test(o.day)&&(!o.time||/^\d{2}:\d{2}(:\d{2})?$/.test(o.time))&&
    o.items.every(i=>i&&Number(i.qty)>0&&Number.isFinite(Number(i.lineSum))));
 }
 function accept(json){
  if(!validateResponse(json))throw Error('Не удалось проверить результат');
  data={...json,reserve:Array.isArray(json.reserve)?json.reserve:[],orders:json.orders.map(o=>({
   ...o,timeMode:modeOf(o),timeEnd:o.timeEnd||'',time:(o.time||'').slice(0,5),note:o.note||'',customer:o.customer||'',phone:o.phone||'',
   bonus:Number(o.bonus||0),log:Array.isArray(o.log)?o.log:[],items:o.items.map(i=>({...i,qty:Number(i.qty),price:Number(i.price??(i.lineSum/i.qty)),lineSum:Number(i.lineSum)}))
  }))};
  loadError=''; loading=false;lastVisibleRead=countAt=performance.now();badge(data.orders.filter(open).length);
 }
 async function request(p,check){
  const res=await fetchWithTimeout(endpoint+(check?'&requestId='+encodeURIComponent(check):''),p?
   {method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(p)}:
   {cache:'no-store'},p?35000:12000);
  const json=await res.json();
  if(!res.ok||json?.ok!==true){
   const err=Error(typeof json?.error==='string'?json.error:'Не удалось получить ответ от кассы.');
   err.rejected=!!p&&res.status>=400&&res.status<500&&json?.ok===false&&json.uncertain===false;err.code=json.code;err.status=res.status;
   throw err;
  }
  return json;
 }
 function statusView(){
  return '<div class="po-heading"><div><small>ОМОТИ · Аникина</small><h1>Заказы</h1></div></div>'+
   (loading?'<p role="status">Загружаем заказы…</p>':'<p role="alert">'+safe(loadError)+'</p>'+button('reload','Обновить','po-light po-full'));
 }
 async function loadOrders(id=0,auto=true){
  const prev=poDirect?.origin.top??$('po-scroll').scrollTop;
  if(busy||dlg.open)return;
  if(!saved13&&!cartQuantityItems().length)mode=false;
  if(!tray.classList.contains('active'))switchTab('orders');
  if(C31UI.state.tab!=='orders')return;
  if(pending()){loadError='Уточните результат предыдущего запроса.';display();return resolveView()}
  const seq=++requestSeq;
  loading=true;loadError='';display();
  try{
   const json=await request();
   if(requestSeq!==seq)return;
   accept(json);
   if(auto)filter=data.orders.some(o=>group(o)==='today')?'today':data.orders.some(o=>group(o)==='tomorrow')?'tomorrow':data.orders.some(o=>group(o)==='late')?'late':data.orders.some(o=>group(o)==='later')?'later':'today';
   details=find(id)?Number(id):0;
   if(id&&!details)showToast('Откройте свежий список заказов. Запись недоступна.');
  }catch(e){if(requestSeq===seq){countError(e);loadError=e.status===403?e.message:'Не удалось загрузить заказы. Проверьте соединение и обновите список.'}}
  finally{if(requestSeq===seq){
   loading=false;
   const o=!loadError&&find(details);
   if(o&&open(o)){details=0;display();if(C31UI.state.tab==='orders')directOrder(o)}
   else{display();$('po-scroll').scrollTop=auto?0:prev}
  }}
 }
 function resolveView(){
  if(!pending()){closeModal();return loadOrders()}

  modal('Проверить предзаказ','<p>Касса ещё не получила подтверждение. Не вводите заказ и оплату повторно.</p><p>Проверим запись на сервере. Если подтверждения нет, повторим только исходный запрос с тем же номером.</p>','resolve','Проверить результат');
 }
 function sameBasket(p){
  const rows=list=>JSON.stringify(list.map(x=>[x.name,x.qty]).sort((a,b)=>a[0].localeCompare(b[0])));
  return !editNum&&rows(p.items)===rows(cartQuantityItems())&&String(p.seller)===String(seller);
 }
 function lock(value){
  busy=value;
  ++requestSeq;
  loading=false;
  dlg.toggleAttribute('aria-busy',value);
  if(dlg.open){
   dlg.querySelector('.po-sheet').inert=value;
   const b=dlg.querySelector('.po-footer .po-amber');
   if(b){if(value){b.dataset.before=b.textContent;b.textContent='Проверяем…'}else if(b.dataset.before)b.textContent=b.dataset.before;}
  }else if(value){
   modal('Предзаказ','<p role="status">Проверяем запись…</p>','','');
   dlg.querySelector('.po-sheet').inert=true;
  }
 }
 async function send(p,retry=false){
  if(busy)return;
  if(!retry){
   if(pending())return resolveView();
   if(['issue','pay','edit','cancel','basket185'].includes(p.action)&&!await checkBeforeWrite(p))return;
   p.requestId=key();
   if(p.action==='issue'&&p.cardNumber){
    lock(true);
    try{
     if(!remember(await sealIssue(p)))throw Error();
    }catch{
     lock(false);closeModal();
     return showToast('Не удалось сохранить защиту от повтора. Выдача не отправлена.');
    }
   }else if(!remember(p))return fail('Не удалось сохранить защиту от повтора. Запрос не отправлен.');
  }
  if(!busy)lock(true);
  let result;
  try{
   if(retry)result=await request(null,p.requestId);
   if(!result?.resultId&&p.sealed){
    try{p=await unsealIssue(p)}
    catch{lock(false);return fail('Не удалось восстановить запрос. Не проводите оплату или выдачу заново. Свяжитесь с владельцем.')}
   }
   if(!result?.resultId)result=await request(p);
   if(!Number.isSafeInteger(result.resultId)||result.resultId<=0)throw Error('Нет подтверждения');
   accept(result);
  }catch(err){
   lock(false);
   if(err.rejected){
    clear(p);
    if(err.code==='STOP_115')return rejected184(p.id);
    if(p.action==='issue'&&p.cardNumber&&err.code==='LOYALTY_CARD_NOT_REGISTERED'&&poDirect?.order?.id===p.id)
     return rejectedNumber(p);
    if(!retry&&err.status===409&&p.action==='edit'&&edit){
     refreshAfterDialog=true;return fail(err.message+' Изменения не сохранены. Сверьте данные перед повтором.');
    }
    if(retry||err.status===409||(p.action==='issue'&&p.cardNumber)||['ready','pack','back'].includes(p.action)){
     closeModal();await loadOrders(0,false);showToast(err.message);
    }else if(p.action==='issue'&&!poDirect?.order?.paid){closeModal();showToast(err.message)}else fail(err.message);
   }else{countError(err);resolveView()}
   return;
  }
  lock(false);
  closeModal();
  if(p.action==='convert')finishConvert(p);
  if(p.action==='new'){mode=false;saved13=null;edit=null;if(sameBasket(p))resetForm()}
  clear(p);
  const saved=find(result.resultId);
  if(p.action==='cancel'&&saved?.status==='cancelled'){
   returnToQueue('Заказ отменён · '+(ticketNumber(saved)||label(saved)));
  }else if(p.action==='issue'&&saved?.status==='issued'){
   if(!retry&&saved.id===p.id&&saved.issuingSeller===p.issuingSeller&&issueNames().includes(p.issuingSeller)
      &&issuer()===p.issuingSeller)
    confirmedIssuer(p.issuingSeller);
   const applied=(p.sealed||p.cardNumber)&&saved.hasCard;
   returnToQueue('Заказ выдан · '+(ticketNumber(saved)||label(saved))+(applied?' · Карта применена':''));
  }else if(saved&&open(saved)&&['edit','pay','planChange','basket185'].includes(p.action))directOrder(saved);
  else if(saved&&open(saved)){filter=group(saved);showOrders();showToast('Предзаказ сохранён.')}
  else showOrders(result.resultId);
  if(!find(result.resultId))showToast('Запись сохранена. Обновите список заказов.');
  if(['new','issue','cancel','convert'].includes(p.action)){
   const sync=()=>{dataLoaded=false;return loadRemoteData(true)};
   if(historyLoadPromise)historyLoadPromise.finally(sync);else sync();
  }
 }

 // Background reads must never replace the open order, active checkout or pending operation.
 let countBusy=false, countAt=-Infinity;
 function badge(count){
  preorderCount=count;
  if(Number.isSafeInteger(count))count+=yeCount;
  const el=$('po-count');if(!el)return;
  const stale=count===null, hidden=count===undefined;
  el.hidden=hidden;
  el.toggleAttribute('data-stale',stale);
  el.toggleAttribute('data-empty',count===0);
  el.textContent=hidden?'':stale?'?':count>99?'99+':String(count);
  jump.setAttribute('aria-label',stale?'Заказы. Обновите список':hidden?'Заказы':'Заказы. Активных заказов '+count);
 }
 function countError(err){
  badge(!cashierAuthPromise||[401,403].includes(err?.status)||$('cashier-auth-message')?.textContent?undefined:null);
 }
 async function refreshCount(force=false){
  if(document.hidden||!ready||window.AnikinaBoot?.state!=='ready'||busy||loading||dlg.open||
     C31UI.state.tab==='orders'||poDirect||countBusy||performance.now()-countAt<(force?2500:90000)||pending())return;
  // Only piggyback on cashier authentication. Never register or retry a device for a counter.
  const auth=cashierAuthPromise;
  if(!auth||$('cashier-auth-message')?.textContent){badge();return}
  const seq=requestSeq;
  let timer;
  countBusy=true;
  try{
   const token=await auth;
   if(auth!==cashierAuthPromise||seq!==requestSeq||busy||loading||dlg.open||pending()||document.hidden)return;
   if(!token||$('cashier-auth-message')?.textContent){badge();return}
   countAt=performance.now();
   const controller=new AbortController();
   timer=setTimeout(()=>controller.abort(),12000);
   void yeInbox.refresh();
   const res=await fetch(endpoint+'&count=1' ,{method:'GET',headers:{Authorization:'Bearer '+token},
    cache:'no-store',signal:controller.signal});
   if(!res.ok){
    const denied=res.status===503&&res.headers.get('x-omoti-auth-required')==='1';
    throw Object.assign(Error('Число заказов недоступно'),{status:denied?403:res.status});
   }
   const json=await res.json();
   if(seq!==requestSeq)return;
   if(auth!==cashierAuthPromise||$('cashier-auth-message')?.textContent){badge();return}
   if(json?.ok!==true||!Number.isSafeInteger(json.count)||json.count<0)throw Error('Заказы не обновлены');
   badge(json.count);
  }catch(err){if(seq===requestSeq)countError(err)}
  finally{clearTimeout(timer);countBusy=false}
 }
// No background reads while hidden, editing, posting or recovering a write.
 let pollBusy=false,lastVisibleRead=-Infinity,refreshAfterDialog=false;
 const visibleOrders=()=>C31UI.state.tab==='orders'&&!details&&!loadError||!!poDirect&&C31UI.state.tab==='kassa';
 function sameReceipt(a,b){
  return !!a&&!!b&&a.id===b.id&&a.revision===b.revision&&Number.isSafeInteger(b.revision)&&a.status===b.status&&
   typeof b.paid==='boolean'&&a.paid===b.paid&&a.total===b.total&&a.method===b.method&&a.transferKind===b.transferKind&&
   a.origin?.receiptNumber===b.origin?.receiptNumber&&a.hasCard===b.hasCard&&verifiedCode(a)===verifiedCode(b)&&
   // The bank and loyalty coordinator can complete independently of the order revision.
   a.stop115===b.stop115&&a.deliveryHold===b.deliveryHold&&a.delivery178===b.delivery178&&a.stop115===b.stop115&&a.freightPending163===b.freightPending163&&a.activeLink===b.activeLink&&a.bonus===Number(b.bonus||0)&&a.bonusPlan?.state===b.bonusPlan?.state&&
   a.bonusPlan?.redeem===b.bonusPlan?.redeem&&a.bonusPlan?.earn===b.bonusPlan?.earn;
 }
 function refreshReceipt(json){
  const before=poDirect?.order,chosen=issuer(),wasSuggested=poDirect?.suggested,code=poDirect?.card?.cardNumber;
  const scroll=$('po-scroll'),top=scroll.scrollTop,tools=scroll.querySelector('.po-more')?.open;
  accept(json);
  if(!before){
   display();
   if(tools&&scroll.querySelector('.po-more'))scroll.querySelector('.po-more').open=true;
   scroll.scrollTop=top;
   return;
  }
  const o=find(before.id);
  if(!o||!open(o)){
   returnToQueue(o?.status==='issued'?'Заказ уже выдан.':o?.status==='cancelled'?'Заказ отменён.':'Проверьте заказ в списке.');
   return;
  }
  if(waitText(o)){
   showOrders();
   if(C31UI.state.tab==='orders'&&!poDirect&&!dlg.open)paymentInfo(o);
   return;
  }
  directOrder(o);
  if(poDirect?.order!==o){showOrders();return}
  if(chosen&&!wasSuggested&&issueNames().includes(chosen))selectIssuer(chosen);
  const message=!before.paid&&o.paid?'Оплата уже учтена. К получению 0 ₽.':'Заказ изменился. Проверьте сумму и состав.';
  if(code&&!isCard(o)){
   action='late-card';edit=null;opts={draft:{cardNumber:code}};
   cardEntry(o);fail(message+' Проверьте карту ещё раз.');
  }else showToast(message);
 }
 // Refresh only the read-only status sheet. Never interrupt forms, a write or its recovery.
 function paymentSheet(){return dlg.open&&!poDirect&&C31UI.state.tab==='orders'?dlg.querySelector('[data-po-wait]'):null}
 async function refreshVisible(force=false){
  if(ready&&visibleOrders()&&C31UI.state.tab==='orders'&&!busy&&!loading&&!dlg.open&&!document.hidden)void yeInbox.refresh();
  const sheet=paymentSheet(),confirm184=dlg.open&&poDirect&&['issue','pay','plan96'].includes(action);
  if(!visibleOrders()||pollBusy||busy||loading||!ready||(dlg.open&&!sheet&&!confirm184)||document.hidden||pending()||
    $('cashier-auth-message')?.textContent||!cashierAuthPromise||!navigator.onLine)return;
  const at=performance.now(),since=at-lastVisibleRead;
  if(since<(force?800:data.orders.some(open)?15000:55000))return;
  const seq=requestSeq,focus=poDirect;
  pollBusy=true;lastVisibleRead=at;
  try{
   const json=await request();
   if(seq!==requestSeq||focus!==poDirect||!visibleOrders()||busy||loading||document.hidden||pending()||sheet!==paymentSheet()||(dlg.open&&!sheet&&!confirm184))return;
   if(!validateResponse(json))throw Error();
   countAt=performance.now();badge(json.orders.filter(open).length);
   if(focus){
    const next=json.orders.find(o=>o.id===focus.order.id);
    if(confirm184){
     if(!dlg.open||!['issue','pay','plan96'].includes(action)||!next?.stop115)return;
     closeModal();
    }
    if(sameReceipt(focus.order,next)&&(!issuer()||json.allowedSellers?.includes(issuer()))){
     if(JSON.stringify(focus.order.pickupInfo)!==JSON.stringify(next.pickupInfo)){
      focus.order.pickupInfo=next.pickupInfo;
      focus.identity();
     }
     return;
    }
   }else if(json.day===data.day&&data.orders.length===json.orders.length&&
    data.orders.every((o,i)=>sameReceipt(o,json.orders[i])&&JSON.stringify(o.pickupInfo)===JSON.stringify(json.orders[i].pickupInfo))&&JSON.stringify(data.allowedSellers)===JSON.stringify(json.allowedSellers))return;
   refreshReceipt(json);
   if(sheet){
    const current=find(Number(sheet.dataset.poWait));
    if(!current||!open(current)){
     closeModal();showToast(current?.status==='issued'?'Заказ уже выдан.':current?.status==='cancelled'?'Заказ отменён.':'Проверьте заказ в списке.');
    }else if(action==='stop184'&&!current.stop115){
     modal('Заказ обновлён','<p data-po-wait="'+current.id+'">'+(ticketNumber(current)||label(current))+'</p><p>Сверьте заказ и оплату перед выдачей. Не принимайте деньги повторно.</p>','refresh184','Открыть заказ');
    }else paymentInfo(current);
   }
  }catch(e){if(seq===requestSeq&&focus===poDirect&&visibleOrders())countError(e)}
  finally{pollBusy=false}
 }
 // No write or pending envelope until the latest server revision has been
 // checked. The server still locks the row on POST. Recovery keeps its request.
 async function checkBeforeWrite(p){
  const had=dlg.open,previous=find(p.id),focus=poDirect;
  if(!previous||previous.revision!==p.revision)return fail('Обновите заказ перед продолжением.');
  lock(true);
  let json;
  try{
   if(previous.stop115)return lock(false),rejected184(p.id);
   if(available96(previous)&&(p.action==='pay'||p.action==='issue'||p.action==='edit'&&p.paid)){
    const q=(await request({action:'planQuote',id:p.id,revision:p.revision})).quote;
    if(!q||previous.bonusPlan.redeem>q.maximumMinor){
     lock(false);return fail('Изменился баланс. До оплаты откройте карту и выберите новый расчёт.');
    }
   }
   json=await request();
   if(!validateResponse(json))throw Error();
  }catch(e){
   lock(false);
   if(e.code==='STOP_115')return rejected184(p.id);
   if(!had)closeModal();
   return fail((e.rejected?e.message:'Не удалось проверить заказ и бонусы. Проверьте соединение.')+' Выдача не отправлена. Не принимайте оплату повторно.');
  }
  lock(false);
  if(focus!==poDirect||document.hidden||pending()||!open(previous)||find(p.id)!==previous){
   if(!had)closeModal();return fail('Проверьте заказ перед продолжением.');
  }
  const fresh=json.orders.find(o=>o.id===p.id);
  if(p.action==='issue'&&sameReceipt(previous,fresh)&&JSON.stringify(previous.pickupInfo)!==JSON.stringify(fresh.pickupInfo)){
   previous.pickupInfo=fresh.pickupInfo;
   closeModal();focus.identity();
   showToast('Данные получения изменились. Сверьте заказ ещё раз.');return false;
  }
  if(p.action==='issue'&&issuer()!==p.issuingSeller){
   closeModal();syncNative();showToast('Выбор продавца изменился. Уточните, кто выдаёт заказ.');return false;
  }
  if(!sameReceipt(previous,fresh)||p.action==='issue'&&!json.allowedSellers?.includes(p.issuingSeller)){
   if(edit&&p.action==='edit'){
    refreshAfterDialog=true;
    return fail((fresh?.paid?'Оплата уже учтена. ':'Заказ изменился. ')+'Правки не отправлены. Сверьте данные и откройте заказ заново.');
   }
   closeModal();refreshReceipt(json);return false;
  }
  lastVisibleRead=performance.now();
  if(!had)closeModal();
  return true;
 }

 function resume(){
  if(!ready||busy||(dlg.open&&!paymentSheet())||window.AnikinaBoot?.state!=='ready')return;
  if(pending()){resolveView();return}
  if(visibleOrders())refreshVisible(true);
  else if(C31UI.state.tab==='orders'){if(!loading)loadOrders(details,false)}
  else refreshCount(true);
 }

 const app=document.querySelector('.app');
 const tray=document.createElement('section'),dlg=document.createElement('dialog'),bar=document.createElement('div'),jump=document.createElement('button');

 const open=o=>['accepted','packing','ready'].includes(o.status);
 const today=()=>data.day,tomorrow=()=>plus(today());
 const when=d=>d===today()?'Сегодня':d===tomorrow()?'Завтра':dateText(d);
 const group=o=>!open(o)?'archive':o.day<today()?'late':o.day===today()?'today':o.day===tomorrow()?'tomorrow':'later';
 const find=id=>data.orders.find(o=>o.id===Number(id));
 const link=n=>data.orders.find(o=>o.origin && String(o.origin.num)===String(n));
 const label=o=>o.origin?`Чек № ${safe(o.origin.receiptNumber||o.origin.num)}`:`Заказ № ${o.id}`;
 const payText=o=>o.status==='cancelled'?(o.refund?'Возвращено':'Отменён'):o.paid?'Оплачено':'К оплате';
 const step=o=>({accepted:'Принят',packing:'Принят',ready:'Готов',issued:'Выдан',cancelled:'Отменён'})[o.status];
 const pickupOptions=[['day','Время не указано'],['asap','Как можно скорее'],['at','Ко времени'],['after','После'],['before','До'],['range','Интервал']];
 const modeOf=o=>o.timeMode||(o.time?'at':'day');
 const withTime=m=>['at','before','after','range'].includes(m);
 const clockOK=t=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t);
 function validPickup(o){
  const m=modeOf(o),start=(o.time||'').slice(0,5),end=o.timeEnd||'';
  return pickupOptions.some(([key])=>key===m)&&(withTime(m)?clockOK(start):!start)&&
   (m==='range'?clockOK(end)&&end>start:!end);
 }
 function pickupText(o){
  const m=modeOf(o),t=safe(o.time);
  if(m==='range')return t+'–'+safe(o.timeEnd);
  return m==='asap'?'Как можно скорее':m==='day'?(o.pickupInfo?.source&&o.note?'Без точного времени':'Время не указано'):(m==='after'?'После ':m==='before'?'До ':'К ')+t;
 }
 const pickupSort=o=>o.day+(modeOf(o)==='asap'?'!':(o.time||'99'));
 function pickupFields(o){
  const m=modeOf(o);
  return `<div class="po-pickup">
   <label>Время выдачи<select name="timeMode" aria-label="Условие выдачи">${pickupOptions.map(([v,t])=>`<option value="${v}"${m===v?' selected':''}>${t}</option>`).join('')}</select></label>
   <div class="po-clocks" ${withTime(m)?'':'hidden'}>
    <label><span id="po-clock-title">${m==='range'?'С':m==='before'?'До':m==='after'?'После':'К'}</span><input type="time" name="time" value="${safe(o.time)}" aria-label="Время выдачи"></label>
    <label ${m==='range'?'':'hidden'}>До<input type="time" name="timeEnd" value="${safe(o.timeEnd)}" aria-label="Конец интервала"></label>
   </div></div>`;
 }
 function clearClockWarning(){
  const alert=dlg.querySelector('.po-error');
  if(alert&&/^(Укажите начало и конец интервала|Укажите время выдачи)/.test(alert.textContent))alert.hidden=true;
 }
 function changePickup(m){
  clearClockWarning();
  edit.timeMode=m;
  const clocks=dlg.querySelector('.po-clocks');
  clocks.hidden=!withTime(m);
  clocks.lastElementChild.hidden=m!=='range';
  clocks.querySelector('#po-clock-title').textContent=m==='range'?'С':m==='before'?'До':m==='after'?'После':'К';
 }
 const requestNo=o=>/^\d{1,32}$/.test(String(o.requestNumber??''))?String(o.requestNumber):'';
 const requestLabel=o=>requestNo(o)?'Заявка № '+requestNo(o):'';
 const sourceTitle=o=>requestLabel(o)||label(o);
 const isCard=o=>!!o.hasCard||o.bonus>0;
 const verifiedCode=o=>o.hasCard&&typeof o.cardNumber==='string'&&/^\d{1,16}$/.test(o.cardNumber)?o.cardNumber:'';
 const cardMark='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/></svg>';
 const planText=o=>({planned:o.bonusPlan?.redeem?'К списанию '+rub(o.bonusPlan.redeem/100):'Начисление при оплате',working:'Проверяем бонусы',review:'Сверить бонусы',cancelled:'Без списания'}[o.bonusPlan?.state]||'');
 const assembly178=o=>o.delivery178&&!o.stop115&&!o.deliveryHold&&open(o);
 const advance178=o=>assembly178(o)?o.status==='accepted'?'pack':o.status==='packing'?'ready':'':'';
 const waitText=o=>o.stop115?'Выдача приостановлена офисом':assembly178(o)&&!o.activeLink&&!(o.paid&&o.bonusPlan)&&(advance178(o)||!o.paid||o.freightPending163)?
  (o.status==='ready'?'Готово':'Собираем')+' · пока не выдавать':o.freightPending163&&!o.stop115?(o.paid?'Ждём оплату доставки':'Ждём оплату десертов и доставки'):o.deliveryHold&&o.paid?'Офис проверяет оплату курьера':o.activeLink?(o.activeLink==='closing'?'Проверяем отмену СБП':o.activeLink==='review'?'Сверить оплату':o.activeLink==='creating'?'Создаём ссылку':'Ждём оплату СБП'):o.paid&&o.bonusPlan?planText(o):'';
 function cardState(o){
  if(planText(o))return planText(o);
  if(!isCard(o))return 'Без бонусной карты';
  if(o.status==='cancelled'){
   if(o.bonusReversal==='completed')return o.bonus>0?'Возвращено '+rub(o.bonus):'Начисление проверено';
   if(o.bonusReversal==='pending')return 'Проверяем возврат';
   return 'Сверить бонусы';
  }
  return o.bonus>0?'Списано '+rub(o.bonus):'Без списания';
 }
 function cardSummary(o){
  if(!isCard(o))return '<span class="po-card-nil">Без бонусной карты</span>';
  const n=verifiedCode(o);
  return '<span class="po-card-ref">'+cardMark+'<span>'+(n?'Карта '+n:open(o)?'Карта в заказе':'Бонусная карта')+'</span></span><span class="po-card-state">'+cardState(o)+'</span>';
 }
 function identity(o){
  const n=requestLabel(o);
  return (n?'<div class="po-source-ref">'+n+'</div>':'')+'<div class="po-card-summary">'+cardSummary(o)+'</div>';
 }
 function numberSuggestion(o){
  const guess=String(o.customer||'').trim().match(/^№?\s*(\d{1,8})$/);
  return o.id&&!requestNo(o)&&guess?guess[1]:'';
 }
 function requestField(o){
  if(o.id&&find(o.id)?.officeBound)return '<p>Заявка № '+safe(o.requestNumber||'—')+'</p>';
  const hint=numberSuggestion(o);
  return '<div class="po-source-field"><label>№ заявки OMOTI<input name="requestNumber" type="text" inputmode="numeric" autocomplete="off" placeholder="Из сообщения или «Заявок»" value="'+safe(o.requestNumber)+'"></label>'+
   (hint?button('move-number','Перенести № '+hint+' из имени','po-light','data-value="'+hint+'"'):'')+'</div>';
 }
 function moveNumber(b){
  if(!edit||!dlg.open||action!=='edit')return;
  const n=dlg.querySelector('[name=requestNumber]'),who=dlg.querySelector('[name=customer]');
  const hint=numberSuggestion(edit);
  if(!n||!who||!hint||hint!==b.dataset.value||n.value.trim())return;
  n.value=edit.requestNumber=hint;who.value=edit.customer='';b.hidden=true;
  who.focus();
 }
 const visibleWho=o=>{
  const who=String(o.customer||'').trim();
  if(who&&who===requestNo(o))return '';
  if(numberSuggestion(o))return safe(who);
  return who?safe(who):!requestNo(o)&&o.phone?safe(o.phone):'';
 };
// Legacy copies sometimes kept the request number in the customer field.
 // Display only. Never change identity, receipt data or the edit form.
 let byTime=false;
 const ticketNumber=o=>requestLabel(o)||(numberSuggestion(o)?'Заявка № '+numberSuggestion(o):'');
 const ticketContact=o=>{
  const raw=String(o.customer||'').trim();
  const who=!numberSuggestion(o)&&raw&&raw!==requestNo(o)?raw:(o.pickupInfo?.name||'');
  const phone=String(o.phone||o.pickupInfo?.phone||'').trim();
  const same=!!phone&&who.replace(/\D/g,'')===phone.replace(/\D/g,'')&&!/[a-zа-яё]/i.test(who);
  return [same?'':safe(who),safe(phone).replaceAll(' ',' ')];
 };
 const ticketWho=o=>ticketContact(o).filter(Boolean).join(' · ');
 const kindText=k=>k==='delivery'?'Доставка':k==='pickup'?'Самовывоз':'';
 const storedKind=o=>o.pickupInfo?.kind?'':/^Получение · (Самовывоз|Доставка)(?: · |$)/.exec(o.note||'')?.[1]||'';
 const cleanNote=o=>!storedKind(o)?String(o.note||'').trim():String(o.note||'').replace(/^Получение · (Самовывоз|Доставка)(?: · |$)/,'').trim();
 const pickupKind=o=>o.delivery178?'Доставка':storedKind(o)||kindText(o.pickupInfo?.kind)||'Уточнить получение';
 const fulfillment=o=>[pickupKind(o),safe(o.pickupInfo?.source)].filter(Boolean).join(' · ');
 const orderContact=o=>ticketWho(o)||'Уточнить контакт';
 function latestAmendment(o){
  const found=[...(o.log||[])].reverse().find(x=>/^\d\d\.\d\d \d\d:\d\d · Изменён · .+ · Заявки · (Евгений|Аня)$/.test(x));
  if(!found)return '';
  return found.split(' · ').slice(2,-2).join(' · ');
 }
 function amendedLabel(o){
  const change=latestAmendment(o);
  if(!change)return '';
  const shown=change.length>95?change.slice(0,92)+'…':change;
  return '<span class="po-order-comment po-amended"><b>Изменён</b> · '+safe(shown)+'</span>'
 }
 function activeTicket(o){
  const [name,phone]=ticketContact(o),note=cleanNote(o);
  const number=ticketNumber(o),code=verifiedCode(o);
  const card=code?'Карта '+code:isCard(o)?'Карта в заказе':'Без карты';
  const channel=safe(o.pickupInfo?.source);
  const time=modeOf(o)==='day'?(o.pickupInfo?.source&&o.note?pickupText(o):'Без времени'):'<b>'+pickupText(o)+'</b>';
  const flag=waitText(o)?'<span class="po-flag">'+(o.paid?(o.deliveryHold||o.freightPending163?'Десерты оплачены · ':'Оплачено · '):'')+waitText(o)+'</span>':o.paid?'<span class="po-flag po-done">'+(assembly178(o)&&o.status==='ready'?'Можно выдавать':'Оплачено')+'</span>':
   '<span class="po-flag">К оплате '+rub(due(o))+'</span>';
  return `<button data-po="detail" data-id="${o.id}" class="po-item po-ticket po-active-ticket po-pickup">
   <span class="po-recipient"><span class="po-contact"><strong>${name||phone||'Уточнить контакт'}</strong>${name&&phone?'<span>'+phone+'</span>':''}</span>${flag}</span>
   <span class="po-fulfillment"><span>${pickupKind(o)} · ${time}${channel?'<span class="po-channel"> · '+channel+'</span>':''}</span><b>${qty(o)} шт.</b></span>
   ${amendedLabel(o)}
   ${note?'<span class="po-order-comment">'+safe(note)+'</span>':''}
   <span class="po-references"><span>${number?number+' · ':''}${label(o)}</span><span class="po-pickup-card">${cardMark}${card}</span></span>
  </button>`;
 }

 function activeList(sorted){
  function section(name,orders,sum,after=false){
   if(!orders.length)return '';
   return `<h2 class="po-group${after?' po-after':''}">${name} <span>${orders.length}</span>${sum?`<strong>${byTime?'<small>К оплате</small> ':''}${rub(sum)}</strong>`:''}</h2>
   <div class="po-tickets">${orders.map(activeTicket).join('')}</div>`;
  }
  const days=[...new Set(sorted.map(o=>o.day))];
  return days.map((d,i)=>{
   const orders=sorted.filter(o=>o.day===d),dueOrders=orders.filter(o=>!o.paid),paid=orders.filter(o=>o.paid);
   const units=orders.reduce((s,o)=>s+qty(o),0),money=dueOrders.reduce((s,o)=>s+due(o),0);
   const date=new Date(d+'T12:00Z').toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'});
   const toggle=byTime?cardMark+' По оплате':icon('clock',16)+' По времени';
   return `<div class="po-context"><span>${date} · ${units} шт.</span>${i?'':button('sort',toggle,'po-sort')}</div>`+
     (byTime?section('По времени',orders,money):
      section('К оплате',dueOrders,money)+section(paid.some(o=>o.freightPending163)?'Десерты оплачены':'Оплачено',paid,0,dueOrders.length>0));
  }).join('');
 }

 function orderCard(o){
  if(open(o))return activeTicket(o);
  const [name,phone]=ticketContact(o),note=cleanNote(o),number=ticketNumber(o);
  const code=verifiedCode(o),card=code?'Карта '+code:isCard(o)?'Карта в заказе':'Без карты';
  const channel=safe(o.pickupInfo?.source),kind=storedKind(o)||kindText(o.pickupInfo?.kind);
  const time=modeOf(o)==='day'?(o.pickupInfo?.source&&o.note?pickupText(o):'Без времени'):'<b>'+pickupText(o)+'</b>';
  const issued=o.status==='issued';
  const settlement=issued?(o.paid?'Оплачено':'Сумма чека'):o.refund?'Возврат денег':o.paid?'Сверить оплату':'Не оплачен ·';
  const review=o.bonusPlan?.state==='review'||!o.bonusPlan&&!issued&&isCard(o)&&o.bonusReversal!=='completed';
  const flag=step(o);
  return `<button data-po="detail" data-id="${o.id}" class="po-item po-ticket po-active-ticket po-pickup po-archive">
   <span class="po-recipient"><span class="po-contact"><strong>${name||phone||'Контакт не указан'}</strong>${name&&phone?'<span>'+phone+'</span>':''}</span><span class="po-flag${issued?' po-done':''}">${flag}</span></span>
   <span class="po-fulfillment"><span>${kind?kind+' · ':''}${time}${channel?'<span class="po-channel"> · '+channel+'</span>':''}</span><b>${qty(o)} шт.</b></span>
   ${amendedLabel(o)}
   ${note?'<span class="po-order-comment">'+safe(note)+'</span>':''}
   <span class="po-fulfillment"><span class="po-settlement">${settlement} <b>${rub(due(o))}</b></span>${review?'<span class="po-review">'+cardState(o)+'</span>':o.bonus>0?'<span class="po-channel">'+(issued?'Списано ':o.bonusReversal==='completed'?'Вернули ':'')+Number(o.bonus).toLocaleString('ru-RU')+' б.</span>':''}</span>
   <span class="po-references"><span>${number?number+' · ':''}${label(o)}</span><span class="po-pickup-card">${cardMark}${card}</span></span>
  </button>`;
 }
 const orderRows=sorted=>{
  const days=[...new Set(sorted.map(o=>o.day))];
  return days.map(d=>{
   const orders=sorted.filter(o=>o.day===d);
   const count=orders.length;
   const ending=count%100>=11&&count%100<=14?'ов':count%10===1?'':count%10>=2&&count%10<=4?'а':'ов';
   return `<div class="k-day"><span>${new Date(d+'T12:00Z').toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'})}</span><span>${count} заказ${ending}</span></div>
    <div class="po-tickets">${orders.map(orderCard).join("")}</div>`}).join('')
 };
 const blank=(o)=>o?.customer?safe(o.customer):label(o);
 const isEligible=j=>j&&/^[a-zA-Z0-9_|:.-]{8,240}$/.test(j.saleKey||'')&&!j.preorderId&&!j.items?.some(bundle)&&!j.pending&&!j.loyaltyPending&&!j.edited&&!j.promotionId&&['Безналичный','Наличный','Перевод'].includes(j.pay)&&j.items?.length&&j.sum>0;
 function returnToQueue(message){
  const origin=poDirect?.origin;
  filter=origin?.tab||(filter==='archive'?'today':filter);
  showOrders();
  $('po-scroll').scrollTop=origin?.top||0;
  showToast(message);
 }
 function showOrders(id=0){
  details=Number(id);const o=find(details);if(o)filter=group(o);
  if(!tray.classList.contains('active'))switchTab('orders');
  display();drawerTop();
 }
 function drawerTop(){if($('po-scroll'))$('po-scroll').scrollTop=0;}
// Embedded by the register only with an authenticated point-scoped handler.
// No sale, provider, cart, notification or storage operations.
function ordersSellers({point,request,afterSave=()=>{},onCount=()=>{},readName=()=>"",today=()=>"",redraw}){
 if(!['anikina','novogodnyaya','sovetskaya'].includes(point)||typeof request!=='function')throw Error('Missing register');
 let current=null,shown=false,loading=false,saving=false,slot,entry,info='',serial=0,accessDenied=false;
 const expanded=new Set();
 let choosing='';
 const el=(tag,css,text)=>{
  const n=document.createElement(tag);n.className=css;if(text!==undefined)n.textContent=text;return n;
 };
 const btn=(css,text,fn)=>{
  const b=el('button','po-btn '+css,text);b.type='button';b.onclick=event=>{event.stopPropagation();fn()};return b;
 };
 const id=x=>typeof x==='string'&&/^[1-9]\d{0,18}$/.test(x);
 function valid(x){
  return x?.ok===true && x.point===point && Number.isSafeInteger(x.count) && x.count>=0 &&
   Array.isArray(x.orders)&&x.orders.length===Math.min(x.count,25)&&Array.isArray(x.allowedSellers)&&
   new Set(x.allowedSellers.map(s=>s.id)).size===x.allowedSellers.length &&
   new Set(x.orders.map(o=>o.receiptNumber)).size===x.orders.length &&
   x.allowedSellers.every(s=>id(s.id)&&typeof s.name==='string'&&s.name.trim()&&s.name.length<=120)&&
   x.orders.every(o=>id(o.receiptNumber)&&typeof o.eatsId==='string'&&o.eatsId.length>0&&o.eatsId.length<=160&&
     /^\d{4}-\d{2}-\d{2}$/.test(o.day)&&/^\d{2}:\d{2}$/.test(o.time)&&Number.isSafeInteger(o.totalMinor)&&o.totalMinor>0);
 }
 async function refresh(){
  if(saving||loading)return;
  loading=true;accessDenied=false;const seq=++serial;
  try{
   const data=await request({method:'GET',point,receiptNumber:null});
   if(seq===serial)accessDenied=data?.code==='FORBIDDEN';
   if(!valid(data))throw Error();
   if(seq===serial){if(JSON.stringify(current)!==JSON.stringify(data))current=data;onCount(data.count)}
  }catch{if(seq===serial)current=null}
  finally{if(seq===serial){loading=false;paint()}}
 }
 async function assign(o,s){
  if(saving||!shown||!current?.orders.includes(o)||!current.allowedSellers.includes(s))return;
  choosing='';expanded.delete(o.receiptNumber);
  serial++;loading=false;saving=true;info='Сохраняем…';paint();
  try{
   const requestId=crypto.randomUUID();
   const r=await request({method:'POST',point,receiptNumber:o.receiptNumber,
    body:{requestId,expectedSellerId:null,expectedRevision:0,sellerId:s.id}});
   if(r?.code==='FORBIDDEN'){info='Назначение отклонено. Нет доступа к Яндексу.';return}
   if(r?.code==='SELLER_CHANGED'){info='Продавца уже выбрали на другой кассе.';return}
   if(!r?.ok||r.uncertain||r.point!==point||r.receiptNumber!==o.receiptNumber||
    r.sellerId!==s.id||r.revision!==1||r.requestId!==requestId) throw Error();
   info='Чек № '+o.receiptNumber+' · '+s.name;
   try{await afterSave(r,s.name)}catch{info+=' · Обновите журнал'}
  }catch{info='Ответ не получен. Проверьте назначение в журнале.'}
  finally{
   // Reconcile from the server after a lost reply. Never resubmit or decrement optimistically.
   current=null;saving=false;paint();await refresh();
  }
 }
 function preferred(){
  let name='';
  try{name=readName()}catch{}
  const match=current?.allowedSellers.filter(s=>s.name===name);
  return match?.length===1?match[0]:null;
 }
 const money=n=>(n/100).toLocaleString('ru-RU')+' ₽';
 function timing(o){
  const day=today(),diff=(Date.parse(day)-Date.parse(o.day))/86400000;
  const label=diff===0?'Сегодня':diff===1?'Вчера':o.day.split('-').reverse().join('.');
  return label+' в '+o.time;
 }
 function composition(card,o){
  const items=o.items;
  if(!Array.isArray(items)||!items.length||!items.every(i=>i&&typeof i.name==='string'&&i.name.trim()&&
   Number.isSafeInteger(i.qty)&&i.qty>0&&Number.isSafeInteger(i.sumMinor)&&i.sumMinor>0)||
   items.reduce((sum,i)=>sum+i.sumMinor,0)!==o.totalMinor){
   card.append(el('div','ye-missing','Состав доступен в журнале'));return;
  }
  const qty=items.reduce((sum,i)=>sum+i.qty,0);
  const label=i=>i.name+(i.qty>1?' × '+i.qty:'');
  const summary=btn('ye-summary','',()=>{
   if(full.hidden)expanded.add(o.receiptNumber);
   else expanded.delete(o.receiptNumber);
   slot.yeSignature=null;update();
  });
  const shown=items.length>3?2:items.length;
  const preview=el('span','ye-preview',items.slice(0,shown).map(label).join(' · '));
  const lead=el('b','',qty+' шт.');
  summary.append(lead,preview);
  if(items.length>3)summary.append(el('span','ye-extra','ещё '+(items.length-shown)));
  const full=el('div','ye-full');
  full.id='ye-items-'+o.receiptNumber;
  summary.setAttribute('aria-controls',full.id);
  for(const item of items){
   const line=el('div','ye-line');
   line.append(el('span','',item.name),el('span','',item.qty+' шт.'),el('b','',money(item.sumMinor)));
   full.append(line);
  }
  function update(){
   const opened=expanded.has(o.receiptNumber);
   full.hidden=!opened;
   summary.setAttribute('aria-expanded',String(opened));
   summary.setAttribute('aria-label',(opened?'Скрыть':'Показать')+' состав чека № '+o.receiptNumber+' · '+qty+' шт.');
   preview.hidden=opened;
   const extra=summary.querySelector('.ye-extra');if(extra)extra.hidden=opened;
   lead.textContent=(opened?'Состав · ':'')+qty+' шт.';
  }
  update();card.append(summary,full);
 }
 function controls(card,o,selected){
  const available=current.allowedSellers;
  if(!available.length)return;
  const actions=el('div','ye-actions');
  if(selected){
   const main=btn('po-amber ye-mine','Это мой заказ · '+selected.name,()=>{
    if(preferred()?.id!==selected.id){info='Имя изменилось. Проверьте продавца.';paint();return}
    assign(o,selected);
   });
   main.disabled=saving;
   actions.append(main);
  }
  if(!selected||available.length>1){
   const isPicking=choosing===o.receiptNumber;
   const choose=btn(selected?'po-light ye-other':isPicking?'po-light ye-other ye-close':'po-amber ye-other',
    isPicking?(selected?'Закрыть':'Скрыть список'):selected?'Другой продавец':'Выбрать продавца',()=>{
     choosing=isPicking?'':o.receiptNumber;
     paint();
     const active=slot.querySelector('[data-ye-receipt="'+o.receiptNumber+'"]');
     active?.querySelector('.ye-other')?.focus({preventScroll:true});
     if(!isPicking)active?.querySelector('.ye-actions')?.scrollIntoView({block:'nearest'});
    });
   choose.disabled=saving;
   choose.setAttribute('aria-expanded',String(isPicking));
   actions.append(choose);
   if(isPicking){
    const choices=el('div','ye-choices');
    choices.setAttribute('role','group');
    choices.setAttribute('aria-label','Выберите продавца для чека № '+o.receiptNumber);
    for(const s of available){
     if(s===selected)continue;
     const pick=btn('po-light',s.name,()=>assign(o,s));
     pick.disabled=saving;
     pick.setAttribute('aria-label','Чек № '+o.receiptNumber+' · '+s.name);
     choices.append(pick);
    }
    actions.append(choices);
   }
  }
  card.append(actions);
 }
 function ticket(o,selected){
  const card=el('article','po-ticket po-active-ticket po-pickup');
  card.dataset.yeReceipt=o.receiptNumber;
  const title=el('div','po-recipient'),ref=el('div','po-fulfillment ye-ref');
  const time=el('strong','',timing(o));
  time.setAttribute('aria-label','Передан курьеру · '+time.textContent);
  title.append(time,el('b','',money(o.totalMinor)));
  const code=el('span','', 'Яндекс № '+o.eatsId.slice(0,-4));
  code.append(el('b','',o.eatsId.slice(-4)));
  ref.append(code,el('span','', 'Чек № '+o.receiptNumber));
  card.append(title,ref);
  composition(card,o);
  controls(card,o,selected);
  return card;
 }
 function paint(){
  if(!entry?.isConnected)return;
  const count=current?.count??(loading||saving?'…':'?');
  entry.replaceChildren('Яндекс ',el('span','',String(count)));
  entry.setAttribute('aria-label','Яндекс. Без продавца '+count);
  entry.setAttribute('aria-pressed',String(shown));
  entry.classList.toggle('on',shown);
  entry.toggleAttribute('data-pending',!!current?.count);
  if(!shown||!slot?.isConnected)return;
  // Keep the focused control and the expanded lines on an unchanged poll.
  const signature=JSON.stringify([current,preferred()?.id,today(),saving,info,choosing,[...expanded]]);
  if(slot.yeSignature===signature&&current){
   const reload=slot.querySelector('.po-date button');if(reload)reload.disabled=saving||loading;
   return;
  }
  slot.yeSignature=signature;
  slot.replaceChildren();
  const header=el('div','po-date'),reload=btn('','Обновить',()=>{info='';refresh()});
  reload.disabled=saving||loading;
  header.append(el('b','',current?.count?'Чеки без продавца':'Яндекс Еда'),reload);
  slot.append(header);
  if(info){const msg=el('div','po-notice',info);msg.setAttribute('role','status');slot.append(msg)}
  if(!current){if(!saving)slot.append(el('div','po-empty',loading?'Обновляем…':accessDenied?'У этой кассы нет доступа к Яндексу. Обратитесь к владельцу точки.':'Не удалось загрузить список. Проверьте связь и нажмите «Обновить».'));return}
  if(!current.count){slot.append(el('div','po-empty','Нет чеков без продавца'));return}
  if(!current.allowedSellers.length)slot.append(el('div','po-notice','На точке нет доступных продавцов.'));
  if(current.count>current.orders.length)slot.append(el('small','','Показаны первые '+current.orders.length+' чеков'));
  const tickets=el('div','po-tickets');
  const selected=preferred();
  const shownIds=new Set(current.orders.map(o=>o.receiptNumber));
  if(!shownIds.has(choosing))choosing='';
  for(const id of expanded)if(!shownIds.has(id))expanded.delete(id);
  for(const o of current.orders)tickets.append(ticket(o,selected));
  slot.append(tickets);
 }
 function mount(scroll){
  const tabs=scroll?.querySelector('.po-tabs');
  if(!tabs||tabs.querySelector('[data-ye]'))return;
  entry=btn('','Яндекс',()=>{
   if(!shown){shown=true;info='';redraw()}else{info='';refresh()}
  });
  entry.dataset.ye='orders';
  tabs.append(entry);
  for(const t of tabs.querySelectorAll('[data-tab]')){
   t.addEventListener('click',()=>{shown=false;info='';choosing='';expanded.clear()});
   if(shown){t.classList.remove('on');t.setAttribute('aria-pressed','false')}
  }
  if(shown){
   while(tabs.nextSibling)tabs.nextSibling.remove();
   slot=el('section','ye-inbox');tabs.after(slot);
  }
  paint();void refresh();
 }
 return Object.freeze({mount,refresh,close:()=>{shown=false;info='';choosing='';expanded.clear()},isOpen:()=>shown});
}

 let yeCount=0,preorderCount;
 const yeInbox=ordersSellers({point:CASHIER_ACCESS_POINT,request:window.yeRequest,redraw:display,
  onCount:n=>{yeCount=n;badge(preorderCount)},today:nskTodayIso,
  readName:()=>{
   const stored=localStorage.getItem(LAST_SELLER_KEY+'_issuer_v1');
   return stored===null?loadRememberedSeller():JSON.parse(stored)?.name;
  },
  afterSave:(r,name)=>{storeDeviceIssuer(name);return loadRemoteData(true)}});
 function display(){
  const o=find(details);
  tray.querySelector('#po-scroll').innerHTML=(loading||loadError)?statusView():o?detail(o):list();

  yeInbox?.mount($('po-scroll'));
  updateControls();annotate();
 }
 function list(){
  const sorted=data.orders.filter(o=>group(o)===filter).sort((a,b)=>pickupSort(a).localeCompare(pickupSort(b))||a.id-b.id);
  const number=sorted.length,amount=sorted.reduce((s,o)=>s+(!o.paid&&open(o)?due(o):0),0);
  const units=sorted.reduce((s,o)=>s+qty(o),0);
  const tabs=[['today','Сегодня'],['tomorrow','Завтра'],['later','Позже'],['late','Просрочены'],['archive','Архив']].filter(([k])=>['today','tomorrow','archive',filter].includes(k)||data.orders.some(o=>group(o)===k));

  return `<div class="po-heading"><div><small>ОМОТИ · Аникина</small><h1>Заказы</h1></div>${button('new',icon('plus')+'Принять','po-dark')}</div>
  <div class="po-tabs">${tabs.map(([k,t])=>button('filter',t+` <span>${data.orders.filter(o=>group(o)===k).length}</span>`,k===filter?'on':'',`data-tab="${k}" aria-pressed="${k===filter}"`)).join('')}</div>
  ${number&&filter!=='archive'?activeList(sorted):number?`<div class="po-summary"><div><small>${filter==='archive'?'Заказов':'К выдаче'}</small><strong>${filter==='archive'?number:units+' шт.'}</strong></div><div><small>${filter==='archive'?'Выдано на':'К оплате при выдаче'}</small><strong>${rub(filter==='archive'?sorted.reduce((s,o)=>s+(o.status==='issued'?due(o):0),0):amount)}</strong></div></div>`:`<div class="po-empty">${icon('bag',30)}<b>Здесь пока нет заказов</b></div>`}
  ${filter==='archive'?orderRows(sorted):''}
  <details class="po-more"><summary id="po-tools-toggle">Другие действия ${icon('arrow',14)}</summary><div class="po-tools">${button('reserve',icon('bag')+'Резерв по вкусам'+icon('arrow',16),'po-tool')}${button('reload','Обновить'+icon('arrow',16),'po-tool')}</div></details>`;
 }
 function detail(o){
  const active=false;
  return `<div class="po-heading">${button('list',icon('back')+'Заказы','po-light')}${active?button('edit',icon('edit')+(o.officeBound?'Данные заказа':'Изменить'),'po-light'):''}</div>
  <div class="po-intro"><small>Аникина · ${label(o)}${ticketNumber(o)?' · '+ticketNumber(o):''}</small><h1>${ticketWho(o)||label(o)}</h1>${verifiedCode(o)?'<p>Карта '+verifiedCode(o)+'</p>':''}</div>
  <div class="po-card"><div class="po-row"><b>${o.status==='ready'?'Готов к выдаче':step(o)}</b><b>${when(o.day)} · ${pickupText(o)}</b></div>${o.note?`<p>${safe(o.note)}</p>`:''}<div class="po-money"><div><small>${active?(o.paid?'Получено':'К оплате при выдаче'):o.refund?'Возвращено':'Сумма заказа'}</small><strong>${rub(due(o))}</strong></div>${o.paid?`<span>${safe(o.method)}<br>${dateText(o.paidOn)}</span>`:''}</div>
  </div>
  <div class="po-card"><div class="po-row po-headline"><b>Состав заказа</b><b>${qty(o)} шт.</b></div>${lines(o)}${o.bonus?`<div class="po-line"><span>Списано бонусов</span><b>−${o.bonus}</b></div>`:''}<div class="po-line"><b>Итого</b><b>${rub(due(o))}</b></div></div>
  ${o.status==='issued'&&o.issuingSeller?'<div class="po-footnote">Выдал заказ · '+safe(o.issuingSeller)+'</div>':''}
  <div class="po-footnote">${o.status==='cancelled'?(o.stockDecision==='discard'?'Собранное отмечено как брак.':'Резерв снят.')+(o.bonusPlan?' Карта не менялась.':o.hasCard?(o.bonusReversal==='completed'?' Результат по карте в истории заказа.':o.bonusReversal==='pending'?' Идёт проверка бонусов. Не возвращайте их вручную.':' Сверьте бонусы с владельцем. Не повторяйте операцию.'):''):o.status==='issued'?'Резерв закрыт. Продажа учтена один раз.':o.converted?'Товары уже вычтены по чеку. Повторного списания нет.':'Товар зарезервирован до выдачи.'}</div>
  <details class="po-history"><summary>История заказа</summary>${o.log.map(e=>`<p>${safe(e)}</p>`).join('')}</details>
  `;
 }
 function modal(title,body,save,cta,extras=''){
  const pos=dlg.open?dlg.querySelector('.po-body')?.scrollTop||0:0;
  dlg.innerHTML=`<div class="po-sheet"><div class="po-row po-modalhead"><h2 id="po-modal-title">${title}</h2>${button('close',icon('close'),'po-round','aria-label="Закрыть"')}</div>
  <div class="po-body">${body}</div><div class="po-footer"><div class="po-error" hidden role="alert"></div>${extras}${save?button(save,cta,'po-amber po-full'):''}</div></div>`;
  if(!dlg.open){last=document.activeElement;dlg.showModal()}
  dlg.querySelector('.po-body').scrollTop=pos;
 }
 function closeModal(){if(busy)return;if(action==='new'&&edit&&mode){stash13();AnikinaBoot.save()}if(dlg.open)dlg.close();dlg.replaceChildren();edit=null;action='';opts={};last?.focus?.({preventScroll:true});}
 function fail(text){
  if(!dlg.open){showToast(text);return false}
  const el=dlg.querySelector('.po-error');el.hidden=false;el.textContent=text;return false;
 }
 function choices(key,options,selected){
  return `<div class="po-options" role="group">${options.map(([v,t])=>button('choose',t,v===selected?'on':'',`data-key="${key}" data-val="${safe(v)}" aria-pressed="${v===selected}"`)).join('')}</div>`;
 }
 const methods=[['Безналичный','Безнал'],['Наличный','Наличные'],['Перевод','Перевод']];
 function paymentChoices(o){
  return choices('paid',[['no','При получении'],['yes','Оплачен']],o.paid==null?'':o.paid?'yes':'no')+
  (o.paid?`<div class="po-field">Как получили ${rub(due(o))}?</div>${choices('method',methods,o.method)}${transferFields(o)}`:'');
 }
 function form(){
  const o=edit,existing=Boolean(o.id),convert=Boolean(o.origin)&&!existing;
  const allowItems=existing&&editItems(find(o.id))&&!o.paid&&!activePromotion('Безналичный')&&!!promotionConfig?.assortment;
  const fix=convert?`<div class="po-notice">В чеке выбран способ оплаты «${safe(o.origin.pay)}». Деньги уже получили? Номер чека и бонусы сохранятся. Повторного списания товара не будет.</div>`:'';
  const dateChoice=choices('day',[[today(),'Сегодня'],[tomorrow(),'Завтра'],['other','Другая дата']],!opts.customDay&&[today(),tomorrow()].includes(o.day)?o.day:'other');
  const customer=`<div class="po-fields"><label>Клиент<input maxlength="44" name="customer" placeholder="Имя" value="${safe(o.customer)}" autocomplete="off"></label>
  <label>Телефон<input type="tel" name="phone" maxlength="24" placeholder="Необязательно" value="${safe(o.phone)}" autocomplete="off"></label></div>`;
  const itemControls=allowItems?`<select name="add" aria-label="Добавить вкус"><option value="">＋ Добавить вкус</option>${activeFlavors().filter(name=>!bundle({name})).map(name=>`<option value="${safe(name)}">${safe(name)}</option>`).join('')}</select>`:'';
  const caption=o.origin?`Чек № ${safe(o.origin.receiptNumber||o.origin.num)}`:'Аникина';
  const paymentLocked=existing&&find(o.id).paid;
  if(o.pickupChoice===undefined){
   o.pickupChoice=storedKind(o)||kindText(o.pickupInfo?.kind)||(existing?'':'Самовывоз');
   if(storedKind(o)){o.note=cleanNote(o);o.pickupMarked=true}
  }
  modal(existing?(o.officeBound?'Данные заказа':'Изменить заказ'):convert?'Перевести в предзаказ':'Новый предзаказ',`
   <div class="po-intotal"><div class="po-row"><b>${caption} · ${qty(o)} шт.</b><strong>${rub(due(o))}</strong></div>
   ${o.bonus?`<small>Товар ${rub(gross(o))} · ${o.origin?'Уже списано':'Списать'} ${o.bonus} бонусов</small>`:''}</div>
   <div class="po-row po-field"><b>Дата выдачи</b><span id="po-date-caption">${dateText(o.day)}</span></div>${dateChoice}
   ${opts.customDay||![today(),tomorrow()].includes(o.day)?`<label class="po-date">Выбрать дату<input type="date" name="day" min="${today()}" value="${safe(o.day)}"></label>`:''}
   ${pickupFields(o)}
   <div class="po-field">Получение</div>${o.pickupInfo?.kind?'<p>'+fulfillment(o)+'</p>':choices('pickupChoice',[['Самовывоз','Самовывоз'],['Доставка','Доставка']],o.pickupChoice)}
   <div class="po-field"><b>Оплата</b></div>${fix}
   ${paymentLocked?`<p class="po-note">Оплачен · ${safe(o.method)} · ${rub(due(o))}</p>`:paymentChoices(o)}
   ${action==='new'&&o.hasCard?'<div class="po-notice">Бонусы изменятся при оплате. До этого сумма согласована, но бонусы ещё не списаны.</div>':''}${customer}${requestField(o)}
   <label>Комментарий<input type="text" name="note" placeholder="Например, две коробки" maxlength="140" value="${safe(o.note)}"></label>
   <details class="po-dlines" ${opts.items?'open':''}><summary>Состав · ${qty(o)} шт.</summary>${lines(o,allowItems)}${itemControls}${o.converted||convert?'<small>Состав сохранён из исходного чека.</small>':o.hasCard||paymentLocked?'<small>Сумма зафиксирована. Изменение состава затронет оплату или бонусы.</small>':''}</details>`,
   'save',existing?'Сохранить изменения':convert?'Перевести в предзаказ':'Оформить предзаказ');
 }
 const bundle=i=>!!i.bundleSnapshot||!!cashierKnownAssortment[i.name]?.bundleDefinition||['bundle','set','moti_set'].includes(i.itemType);
 const validMethod=p=>!p.paid||!!p.method&&(p.method!=='Перевод'||['link','card'].includes(p.transferKind));
 function transferFields(p){
  if(p.method!=='Перевод')return '';
  const variants=Array.from(document.querySelectorAll('#transfer-clarify [data-transfer-kind]'),el=>[el.dataset.transferKind,safe(el.textContent)]);
  return '<div class="po-field">Куда перевели?</div>'+choices('transferKind',variants,p.transferKind);
 }
 const payloadItems=o=>o.items.map(i=>({name:i.name,qty:i.qty,catalogItemId:i.catalogItemId||cashierKnownAssortment[i.name]?.catalogItemId||undefined}));
 const due=o=>o.total!==undefined&&o.total!==null?Number(o.total):total(o);
 function fromCart(){
  if(!mode||editNum||C31UI.state.busy||AnikinaLoyalty.isPending())return;
  if(pending())return resolveView();
  if(!AnikinaBoot.canOperate())return;
  if(!seller)return C31UI.openSheet('staff');
  if(!promotionConfig?.assortment)return showToast('Сначала дождитесь загрузки каталога.');
  if(activePromotion('Безналичный'))return showToast('Для акции оформите обычный чек. Предзаказ со скидкой пока недоступен.');
  const items=cartQuantityItems().map(i=>{
   const price=effectivePrice(i.name,'Безналичный');
   return {...i,price,lineSum:price*i.qty};
  });
  if(!items.length||items.some(x=>x.qty<1||!Number.isFinite(x.price)||x.price<=0||!activeFlavors().includes(x.name)))return showToast('Проверьте выбранные вкусы.');
  if(items.some(bundle))return showToast('Готовые наборы пока доступны только в обычном чеке.');
  const health=AnikinaLoyalty.readState();
  if(health.waiting||health.error||health.action)return showToast('Завершите проверку карты и суммы.');
  const quote=AnikinaLoyalty.preorderQuote();
  if(AnikinaLoyalty.isActive()&&!quote)return showToast('Завершите проверку карты.');
  data.day=nskTodayIso();
  const o={items,customer:'',phone:'',time:'',note:$('comment-input')?.value||'',day:tomorrow(),paid:false,method:'',transferKind:transferKind||'',status:'accepted',seller,bonus:quote?.bonus||0,hasCard:!!quote};
  if(saved13)Object.assign(o,saved13);
  if(quote)o.total=quote.dueMinor/100;
  if(due(o)<=0)return showToast('Проверьте сумму заказа.');
  opts={quote};action='new';edit=o;mode=true;form();AnikinaBoot.save();
 }
 function convert(num){
  const j=journalChecksWithQueue().find(x=>String(x.num)===String(num));
  if(link(num)||j?.preorderId)return loadOrders(link(num)?.id||j.preorderId);
  if(!isEligible(j))return showToast('Этот чек нельзя перенести.');
  if(pending())return resolveView();
  const bonus=Number(j.loyalty?.redeemMinor||0)/100;
  const items=j.items.map(i=>({...i,price:i.listPrice,lineSum:bonus?i.listSum:i.sum}));
  data.day=nskTodayIso();
  const next=sourceDate(j.date);
  edit={origin:{num:j.num,receiptNumber:j.receiptNumber,pay:j.pay,saleKey:j.saleKey,checkRevision:j.revision},items,
   customer:'',phone:'',time:'',note:j.comment||'',day:next>=today()?next:tomorrow(),paid:null,method:j.pay,transferKind:j.transferKind||'',
   status:'accepted',seller:j.seller,bonus,total:j.sum,hasCard:!!j.loyalty};
  action='convert';opts={};form();
 }
 function formatPay(p,o){
  p.paid=!!o.paid;
  p.method=o.paid?o.method:'';
  if(o.paid&&o.method==='Перевод')p.transferKind=o.transferKind;
 }
 function persist(o){
  if(!(o.id&&find(o.id)?.paid)&&!validMethod(o))return fail('Укажите, куда перевели оплату.');
  const p={action,day:o.day,requestNumber:o.requestNumber,time:o.time,timeMode:o.timeMode,timeEnd:o.timeEnd,note:o.note.trim(),customer:o.customer.trim(),phone:o.phone.trim(),seller:o.seller};
  if(o.pickupChoice&&(action==='new'||action==='convert'||o.pickupMarked)){
   p.note=['Получение',o.pickupChoice,p.note].filter(Boolean).join(' · ');
   if(p.note.length>140)return fail('Сократите комментарий на '+(p.note.length-140)+' симв. для сохранения способа получения.');
  }
  formatPay(p,o);
  if(action==='new'){
   if(!AnikinaBoot.canOperate()||editNum||C31UI.state.busy||AnikinaLoyalty.isPending()||!sameBasket(o))return fail('Проверьте корзину и снова откройте оформление.');
   const q=AnikinaLoyalty.preorderQuote();
   if(JSON.stringify(q)!==JSON.stringify(opts.quote)||AnikinaLoyalty.isActive()&&!q)return fail('Расчёт карты изменился. Вернитесь к чеку и проверьте сумму.');
   p.num=nextCheckNum();p.saleKey=newSaleKey(p.num);p.items=payloadItems(o);p.total=due(o);
   if(q){p.expectedTotalMinor=q.expectedTotalMinor;p.bonus=q.bonus;p.cardNumber=q.cardNumber}
  }else if(action==='convert'){
   const raw=editorCheck();
   if(!canConvert(raw)||!matchesEditor(raw)||!window.AnikinaBoot.canOperate()||C31UI.state.busy||
      $('cashier-auth-message')?.textContent||String(raw.num)!==String(o.origin.num))
    return fail('Состав или состояние чека изменились. Проверьте чек заново.');
   if(!isEligible(raw)||raw.revision!==o.origin.checkRevision||raw.saleKey!==o.origin.saleKey||raw.sum!==due(o))return fail('Чек изменился. Откройте его заново.');
   p.num=o.origin.num;p.saleKey=o.origin.saleKey;p.checkRevision=o.origin.checkRevision;p.total=due(o);
  }else{
   const before=find(o.id);
   if(!before||!open(before))return fail('Заказ уже закрыт.');
   p.id=o.id;p.revision=o.revision;
   if(editItems(before)&&JSON.stringify(payloadItems(before))!==JSON.stringify(payloadItems(o))){p.items=payloadItems(o);p.total=total(o)}
  }
  return send(p);
 }
 function advance(op){
  const o=find(details);if(!o||!open(o))return;
  if(lateFor(o)&&op!=='issue')return fail('Сначала уберите выбранную карту.');
  const p={action:op,id:o.id,revision:o.revision};
  if(op==='issue'){
   if(!issuer())return issuerSheet(true);
   p.issuingSeller=issuer();
  }else p.seller=seller||o.seller;
  if(op==='issue'||op==='pay'){
   if(op==='pay'&&o.paid)return;
   if(op==='issue'){
    if(poDirect?.order!==o||C31UI.state.tab!=='kassa'||!window.AnikinaBoot.canOperate()||C31UI.state.busy||
       $('cashier-auth-message')?.textContent||AnikinaLoyalty.isPending()||window.CashierLoyaltyCorrections?.isPending())
     return fail('Обновите список заказов перед выдачей.');
    p.expectedStatus=o.status;p.expectedTotalMinor=Math.round(Number(o.total)*100);
    const draft=lateFor(o);
    if(draft){
     const q=draft.quote;
     if(o!==cardOrder()||!quoteOK(o,q,q.redeemMinor))return fail('Проверьте карту и сумму перед выдачей.');
     Object.assign(p,{cardNumber:draft.cardNumber,redeemMinor:q.redeemMinor,expectedEarnMinor:q.earnMinor,
      expectedDueMinor:q.dueMinor,receiptFingerprint:q.receiptFingerprint});
    }
    if(!issuer()||issuer()!==p.issuingSeller)return fail('Выберите продавца текущей смены.');
    if(!Number.isSafeInteger(p.expectedTotalMinor)||p.expectedTotalMinor<=0)return fail('Проверьте сумму заказа.');
   }
   if(!o.paid){
    if(!methods.some(([m])=>m===opts.method))return fail('Выберите способ оплаты.');
    formatPay(p,{...opts,paid:true});
    if(!validMethod(p))return fail('Укажите, куда перевели оплату.');
   }
  }else if(op==='cancel'){
   if(o.paid&&!opts.refunded)return fail('Сначала подтвердите возврат оплаты.');
   if(stockChoice(o)&&!opts.stock)return fail('Укажите, куда возвращается товар.');
   if(!opts.reason?.trim())return fail('Укажите причину отмены.');
   if(o.hasCard&&o.reversalSupported)p.bonusReversal=true;
   p.reason=opts.reason.trim();p.stock=opts.stock||'return';p.refunded=!!opts.refunded;
  }
  return send(p);
 }
 async function reserve(){
  const m=data.reserve.map(v=>[v.name,Number(v.qty)]).sort((a,b)=>b[1]-a[1]);
  modal('Резерв по вкусам','<p>Аникина · На все даты · '+m.reduce((s,[,q])=>s+q,0)+' шт.</p>'+
   '<div id="po-stock" role="status">'+(m.length?'Сверяем остатки…':'')+'</div>'+
   m.map(([name,q])=>'<div class="po-line"><span>'+safe(name)+'</span><b>'+q+' шт.</b></div>').join('')+
   '<p>Здесь только заказы, которые ещё ждут выдачи.</p>','close','Готово');
  if(!m.length)return;
  const panel=$('po-stock'),missing=[];
  let incomplete=false;
  try{
   const fresh=loadAnikinaStock();if(!fresh)throw Error('busy');
   await fresh;
   if(anikinaStockError||!Array.isArray(anikinaStockItems))throw Error('unavailable');
   for(const v of data.reserve){
    const row=anikinaStockItems.find(item=>item.catalogItemId&&v.catalogItemId&&String(item.catalogItemId)===String(v.catalogItemId));
    if(row?.qty==null||!Number.isFinite(Number(row.qty))){incomplete=true;continue}
    const needed=Math.max(0,-Number(row.qty));
    if(needed>0)missing.push(safe(v.name)+' · '+needed+' шт.');
   }
  }catch{incomplete=true}
  if(!dlg.open||!panel.isConnected)return;
  panel.innerHTML=(missing.length?'<div class="po-notice"><b>Нужно довезти</b><br>'+missing.join('<br>')+'</div>':'')+(incomplete?'<p>Не все остатки удалось сверить. Проверьте наличие на точке.</p>':'');
 }

 function saveForm(){
  if(!edit||!['new','convert','edit'].includes(action))return;
  for(const field of dlg.querySelectorAll('input[name]'))if(['customer','phone','time','timeEnd','day','note','requestNumber'].includes(field.name))edit[field.name]=field.value;
  const o=clone(edit);
  o.requestNumber=String(o.requestNumber||'').trim().replace(/^№\s*/,'');
  if(o.requestNumber&&!/^\d{1,32}$/.test(o.requestNumber)){
   dlg.querySelector('input[name=requestNumber]')?.focus();return fail('Введите номер заявки цифрами, до 32 знаков.');
  }
  o.timeMode=dlg.querySelector('select[name=timeMode]').value;
  if(!withTime(o.timeMode))o.time='';
  if(o.timeMode!=='range')o.timeEnd='';
  if(!validPickup(o))return fail(o.timeMode==='range'?'Укажите начало и конец интервала в один день. Конец должен быть позже начала.':'Укажите время выдачи.');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(o.day)||o.day<today())return fail('Укажите дату выдачи, начиная с сегодняшнего дня.');
  if(!o.items.length||!qty(o)||due(o)<=0)return fail('Добавьте товары в заказ.');
  if(o.paid==null)return fail('Подтвердите, получили ли вы деньги.');
  if(o.paid&&!o.method)return fail('Выберите способ оплаты.');
  if(!o.customer.trim()&&!o.requestNumber&&!o.phone.trim()&&!o.converted&&action!=='convert'){dlg.querySelector('input[name=customer]')?.focus();return fail('Укажите имя, номер заявки или телефон.')}
  if(o.phone.trim()&&!/^[\d ()+-]+$/.test(o.phone.trim()))return fail('Проверьте телефон.');
  if(o.phone.trim()&&o.phone.replace(/\D/g,'').length<7)return fail('Укажите номер телефона целиком.');
  if(o.origin&&link(o.origin.num)&&link(o.origin.num).id!==o.id)return fail('Чек уже переведён в предзаказ.');
  return persist(o);
 }

 // A read-only receipt and dedicated dock. Never populate the ordinary cart or call its sale handlers.
 function checkout(o,issuing){
  const totalText=rub(due(o)),chosen=methods.find(([v])=>v===opts.method);
  const methodButtons=methods.map(([v,t])=>`<button type="button" class="k-pay" data-po="choose" data-key="method" data-val="${v}">${t}</button>`).join('');
  const transfers=opts.method==='Перевод'?Array.from(document.querySelectorAll('#transfer-clarify [data-transfer-kind]'),
   el=>`<button type="button" class="k-pay" data-po="choose" data-key="transferKind" data-val="${safe(el.dataset.transferKind)}" aria-pressed="${opts.transferKind===el.dataset.transferKind}">${safe(el.textContent)}</button>`).join(''):'';
  const confirm=issuing?'Получено · Выдать':'Подтвердить оплату';
  const checked=validMethod({...opts,paid:true});
  const row=chosen?`<button type="button" class="k-chosen" data-po="clear-method" aria-label="Сменить способ оплаты">${chosen[1]}${icon('close',14)}</button>
    <button type="button" class="k-close po-amber" data-po="commit" ${checked?'':'disabled'}>${confirm}</button>`:methodButtons;
  const dock=`<div class="po-checkout-dock"><div class="po-row po-checkout-sum">
   <span>${issuing?'К оплате':'Предоплата'}</span><strong>${totalText}</strong></div>
   ${transfers?`<div class="po-transfer" role="group" aria-label="Куда перевели?">${transfers}</div>`:''}
   <div class="k-dock__r2 ${chosen?'k-dock__r2--go':'po-methods'}" role="group" aria-label="Способ оплаты">${row}</div>
   </div>`;
  const body=`<div data-po-checkout><div class="po-row"><b>${blank(o)}</b><span>${qty(o)} шт.</span></div>
   <p>${label(o)} · ${when(o.day)} · ${pickupText(o)}</p>
   ${issuing&&o.day>today()?'<p class="po-notice">При досрочной выдаче продажа попадёт в сегодняшний день.</p>':''}
   ${!issuing?'<p class="po-notice">Отметьте только полученную оплату. Заказ останется в работе до выдачи.</p>':''}
   ${lines(o)}
   ${o.bonusPlan?`<div class="po-line"><span>Бонусная карта</span><b>${planText(o)}</b></div>`:o.bonus?`<div class="po-line"><span>Списано бонусов</span><b>−${rub(o.bonus)}</b></div>`:o.hasCard?'<div class="po-line"><span>Бонусная карта</span><b>Без списания</b></div>':''}
   ${o.note?`<p>${safe(o.note)}</p>`:''}</div>`;
  modal(issuing?'Расчёт при выдаче':'Клиент уже оплатил',body,'','',dock);
  dlg.querySelector('.po-sheet').classList.add('po-checkout');
  if(chosen){
   const next=dlg.querySelector(checked?'[data-po="commit"]':'[data-key="transferKind"]');
   next?.focus({preventScroll:true});
  }
 }
 function decision(){
  const o=find(details);if(!o||!open(o))return;
  const who=`<div class="po-row"><b>${blank(o)}</b><b>${rub(due(o))}</b></div><p>${qty(o)} шт. · ${dateText(o.day)} · ${pickupText(o)}</p>`;
  if(action==='cancel'){
   const packaged=stockChoice(o);
   modal('Отмена заказа',who+
    (packaged?`<div class="po-field">Что с товаром?</div>${choices('stock',[['return','Вернуть в продажу'],['discard','В брак']],opts.stock)}`:'<p class="po-notice">Резерв будет снят. Товары снова станут доступны.</p>')+
    (o.bonusPlan?'<div class="po-notice">Бонусы ещё не списаны. При отмене карта не изменится.</div>':o.hasCard?`<div class="po-notice">${o.reversalSupported?'Касса вернёт списанные бонусы и проверит начисление. Не возвращайте бонусы вручную. Результат появится в истории заказа.':'Перед отменой сверьте бонусы с владельцем.'}</div>`:'')+
    (o.paid?`<label class="po-tick"><input type="checkbox" name="refunded" ${opts.refunded?'checked':''}>Возврат ${rub(due(o))} подтверждён</label><small>Возврат проведите отдельно. Отметьте только после возврата денег.</small>`:'')+
    `<label>Причина<input name="reason" maxlength="100" placeholder="Например, клиент передумал" value="${safe(opts.reason)}"></label>`,
    'commit','Подтвердить отмену');
  }else{
   const issuing=action==='issue';
   if(!issuing){if(!o.paid)checkout(o,false);return}
   const draft=lateFor(o),name=orderContact(o);
   const method=methods.find(([m])=>m===opts.method)?.[1];
   const channel=opts.method==='Перевод'?(opts.transferKind==='link'?' по ссылке':' на карту'):'';
   const dueNow=rub(amountNow(o));
   const payment=o.paid?'Оплачено '+rub(due(o))+' · К получению 0 ₽':
     'К получению '+dueNow+' · '+safe(method)+channel;
   const composition=o.items.map(i=>'<div class="po-line"><span>'+safe(i.name)+'</span><b>× '+i.qty+'</b></div>').join('');
   modal('Выдача заказа', (o.note?'<p>'+safe(o.note)+'</p>':'')+
    '<div class="po-row"><b>'+(ticketNumber(o)||label(o))+'</b><b>'+qty(o)+' шт.</b></div>'+
    '<p>'+safe(CASHIER_POINT)+' · '+when(o.day)+' · '+pickupText(o)+'</p><p><b>'+name+'</b><br>'+fulfillment(o)+'</p>'+
    '<p class="po-issuer-confirm">Выдаёт <b>'+safe(issuer())+'</b></p>'+
    '<div class="po-notice">'+payment+(!o.paid&&opts.method==='Безналичный'?'<br>Подтвердите только после успешной оплаты на терминале. Повторная оплата не нужна.':'')+'</div>'+
    (o.day>today()?'<p class="po-notice">Досрочная выдача. Продажа пройдёт сегодня.</p>':'')+
    (draft?cardLine('Карта',draft.cardNumber)+unverifiedWarning(draft.quote)+
      (draft.quote.redeemMinor?cardLine('К списанию',rub(draft.quote.redeemMinor/100)):'')+
      cardLine('К начислению',earned(draft.quote)):'')+composition,
    'commit',o.paid?'Подтвердить выдачу':opts.method==='Безналичный'?'Учесть оплату и выдать':'Получить '+dueNow+' и выдать');
  }
 }
 const journalPay=o=>o.status==='cancelled'?payText(o):o.paid?'Оплачено · '+o.method:'При выдаче';
 function annotate(){
  const card=document.querySelector('#screen-journal .k-rcpt');
  if(!card||card.hidden)return;
  const num=card.dataset.poCheck;
  if(!num)return;
  const j=journalChecksWithQueue().find(r=>String(r.num)===num);
  const o=(j?.preorderId?data.orders.find(x=>String(x.id)===String(j.preorderId)&&String(x.origin?.receiptNumber)===String(j.receiptNumber)):link(num))||(j?.preorderId?{id:Number(j.preorderId),day:sourceDate(j.date),paid:true,status:'issued',method:j.pay}:null),root=card.querySelector('.k-rcpt__body');
  if(!root)return;
  const old=root.querySelector('.po-convert');
  const labelKey=String(num)+(o?o.status+o.id+o.paid+o.day+o.method:'');
  if(old?.dataset.key===labelKey)return;
  old?.remove();
  if(!o)return;
  const el=document.createElement('div');el.className='po-convert';el.dataset.key=labelKey;
  el.innerHTML=button('detail',`Заказ · ${step(o)} · ${dateText(o.day)}`+icon('arrow'),'po-dark po-full',`data-id="${o.id}"`);
  root.querySelector('.k-rcpt__card')?.after(el);
  if(o){
   const pay=root.querySelector('.k-rcpt__pay span');if(pay)pay.textContent=journalPay(o);
   root.querySelector('#c31-edit')?.setAttribute('hidden','');
   root.querySelector('.k-danger-zone')?.setAttribute('hidden','');
  }
 }
 function updateControls(){
  const c=C31UI.state;
  if(editNum||c.service)mode=false;
  if($('cashier-auth-message')?.textContent)badge();
  const active=mode&&!editNum;
  bar.hidden=!active;app.classList.toggle('po-taking',active);
  const old=$('po-next');
  if(old)old.hidden=!active;
  $('po-to-pre').hidden=!!(poDirect||editNum||c.busy||c.service||!!(payType&&!['Безналичный','Наличный','Перевод'].includes(payType))||AnikinaLoyalty.isPending())||!cartQuantityItems().length;
  const cartLabel=active?'К оформлению':'Оформить предзаказ';
  if($('po-to-pre').textContent!==cartLabel)$('po-to-pre').textContent=cartLabel;
  const inOrders=c.tab==='orders'||!!poDirect;
  jump.classList.toggle('po-active',inOrders);
  jump.setAttribute('aria-selected',inOrders?'true':'false');
  if(inOrders)jump.setAttribute('aria-current','page');else jump.removeAttribute('aria-current');
 }
 // Native Cashier view: a projection of the existing receipt. Nothing is put into cart or its retry queue.
 // A quote belongs to one open order revision and never enters the ordinary receipt.
 const cardLine=(k,v)=>'<div class="po-line"><span>'+k+'</span><b>'+v+'</b></div>';
 const cardCodeOK=n=>typeof n==='string'&&/^\d{1,16}$/.test(n)&&Number(n)>0&&Number.isSafeInteger(Number(n));
 const earned=q=>Number(q.earnMinor/100).toLocaleString('ru-RU');
 function earnText(q){
  const form=new Intl.PluralRules('ru').select(q.earnMinor/100);
  return earned(q)+' '+(form==='one'?'бонус':form==='few'?'бонуса':'бонусов');
 }
 const lateFor=o=>poDirect?.order===o?poDirect.card:null;
 const atRegister=o=>lateFor(o)?.quote.dueMinor/100;
 const amountNow=o=>lateFor(o)?atRegister(o):due(o);
 const needsCheck=q=>!!q?.registrationUnconfirmed;
 const unverifiedWarning=q=>needsCheck(q)?'<p class="po-notice">Карта пока не подтверждена. Сверьте номер с клиентом. Проверим при выдаче.</p>':'';
 function paySummary(o){
  const card=lateFor(o);
  if(!card)return identity(o);
  return (requestNo(o)?'<div class="po-source-ref">'+requestLabel(o)+'</div>':'')+lateDetails(o,card);
 }
 function lateDetails(o,card){
  const q=card.quote;
  return cardLine('Карта',card.cardNumber)+unverifiedWarning(q)+
   cardLine(o.paid?'Оплачено':'Сумма чека',rub(q.totalMinor/100))+
   (q.redeemMinor?cardLine('К списанию',rub(q.redeemMinor/100)):'')+
   (q.roundingMinor?cardLine('Округление','−'+rub(q.roundingMinor/100)):'')+
   (!o.paid?cardLine('К оплате',rub(q.dueMinor/100)):'')+
   cardLine('Ставка карты',Number(q.accrualPercent).toLocaleString('ru-RU')+'%')+
   cardLine('К начислению',earnText(q));
 }
 function cardDock(o){
  const draft=lateFor(o);
  let title='',state='',canAdd=false;
  if(isCard(o)){
   const n=verifiedCode(o);
   title=n?'Карта '+n:'Карта в заказе';
   state=cardState(o)+(available96(o)?icon('arrow',14):'');
  }else if(draft){
   title='Карта '+draft.cardNumber;
   state=draft.quote.redeemMinor?'К списанию '+rub(draft.quote.redeemMinor/100):'К начислению '+earned(draft.quote);
  }else{
   canAdd=true;
   title='Без карты';
   state=(o.paid?'Начислить бонусы':'Добавить карту')+icon('arrow',14);
  }
  return '<span>'+cardMark+(canAdd?title:'<b>'+title+'</b>')+'</span><span class="po-result'+(canAdd?' po-action':'')+'">'+state+'</span>'+
   (needsCheck(draft?.quote)?'<span class="po-action po-warn">Карта пока не подтверждена. Сверьте номер.</span>':'');
 }
 function cardOrder(){
  const o=poDirect?.order;
  if(!o||o!==find(details)||!open(o)||isCard(o)||C31UI.state.tab!=='kassa'||C31UI.state.busy||
   !window.AnikinaBoot.canOperate()||$('cashier-auth-message')?.textContent||
   AnikinaLoyalty.isPending()||window.CashierLoyaltyCorrections?.isPending())return null;
  return o;
 }
 function available96(o){
  return o&&!o.paid&&!o.converted&&!o.stop115&&!o.activeLink&&!o.deliveryHold&&open(o)&&o.bonusPlan?.state==='planned';
 }
 async function pick96(o){
  if(busy||pending()||o!==poDirect?.order||o!==find(details)||!available96(o))return;
  action='plan96';opts={};edit=null;
  modal('Бонусная карта','Проверяем баланс…');
  lock(true);
  let q;
  try{q=(await request({action:'planQuote',id:o.id,revision:o.revision})).quote}
  catch(e){lock(false);if(e.code==='STOP_115')return rejected184(o.id);return fail(e.rejected?e.message:'Не удалось проверить баланс. Повторите проверку.')}
  lock(false);
  if(!dlg.open||action!=='plan96'||o!==poDirect?.order||o!==find(details))return;
  if(!q?.proof||!Number.isSafeInteger(q.balanceMinor)||!Number.isSafeInteger(q.maximumMinor))return fail('Обновите заказ перед продолжением.');
  opts={q96:q,id:o.id,revision:o.revision};
  const line=cardLine('Баланс',rub(q.balanceMinor/100))+cardLine('Сейчас к оплате',rub(o.total));
  const buttons=button('card-earn96','Копить · '+rub(q.earn.dueMinor/100),'po-light')+
    (q.maximumMinor?button('card-spend96','Списать '+rub(q.maximumMinor/100)+' · оплатить '+rub(q.spend.dueMinor/100),'po-light'):'Списание недоступно');
  modal('Бонусная карта','<div class="po-late-card">'+line+'<div class="po-card-actions">'+buttons+'</div></div>');
 }
 function select96(a){
  const o=poDirect?.order,q=opts.q96;
  if(busy||pending()||!dlg.open||!q||!available96(o)||o!==find(details)||o.id!==opts.id||o.revision!==opts.revision)return;
  const v=a==='card-earn96'?q.earn:a==='card-spend96'&&q.maximumMinor?q.spend:null;
  if(!v)return;
  if(o.bonusPlan.redeem===v.redeemMinor)return closeModal();
  return send({action:'planChange',id:o.id,revision:o.revision,proof:q.proof,redeemMinor:v.redeemMinor,expectedDueMinor:v.dueMinor,expectedEarnMinor:v.earnMinor});
 }


 function chooseCard(o){
  if(pending())return resolveView();
  if(available96(o))return pick96(o);
  if(isCard(o))return orderInfo(o);
  if(o!==cardOrder())return fail('Обновите список заказов перед проверкой карты.');
  action='late-card';edit=null;opts={};
  if(poDirect.card){opts.draft=poDirect.card;return reviewCard(o)}
  cardEntry(o);
 }
 function cardEntry(o){
  modal(o.paid?'Начислить бонусы':'Добавить карту',
   '<div class="po-late-card">'+cardLine(o.paid?'Оплачено':'К оплате',rub(due(o)))+
   '<label>Номер бонусной карты<input name="lateCode" inputmode="numeric" autocomplete="off" type="text" placeholder="Введите номер карты" maxlength="32" value="'+(opts.draft?.cardNumber||'')+'"></label>'+
   (o.paid?'<p>Заказ оплачен. Можно только начислить бонусы при выдаче.</p>':'<p>Проверим баланс и доступное списание. Пока бонусы не изменятся.</p>')+
   '</div>','card-check','Проверить карту');
  dlg.querySelector('[name=lateCode]').focus();
 }
 function rejectedNumber(p){
  setCard(null);
  const o=cardOrder();if(!o||o.id!==p.id)return;
  action='late-card';edit=null;opts={};
  modal('Карта не подтверждена',
   '<div class="po-late-card"><p>Бонусы не проведены. Проверьте номер или вернитесь к выдаче без карты.</p>'+
   '<label>Номер бонусной карты<input name="lateCode" inputmode="numeric" autocomplete="off" type="text" maxlength="32" value="'+safe(p.cardNumber)+'"></label></div>',
   'card-check','Проверить карту',button('close','Продолжить без карты','po-light po-full'));
 }
 function reviewCard(o){
  const card=opts.draft,q=card.quote;
  const buttons=(o.paid||needsCheck(q)||!q.maximumMinor?'':button('card-redeem',q.redeemMinor?'Изменить списание':'Списать бонусы','po-light'))+
    (q.redeemMinor?button('card-zero','Без списания','po-light'):'')+button('card-edit','Другой номер','po-light');
  const footer=poDirect.card?button('discard-quote','Убрать карту','po-link danger'):'';
  modal(o.paid?'Начислить бонусы':'Бонусная карта',
   '<div class="po-late-card">'+lateDetails(o,card)+
   (o.paid||needsCheck(q)?'':cardLine('Баланс',rub(q.balanceMinor/100)))+
   '<p class="po-bottom-note">'+(o.paid?'Сумма чека не изменится. ':'')+
   'Бонусы проведём только при выдаче. При выходе из заказа выбор карты сбросится.</p>'+
   '<div class="po-card-actions">'+buttons+'</div></div>',
   'card-apply',o.paid?'Выбрать карту':q.redeemMinor?'К оплате '+rub(q.dueMinor/100):'Только копить',footer);
  dlg.querySelector('.po-body').scrollTop=0;
 }
 function enterRedeem(o){
  const {quote:q}=opts.draft;
  if(o.paid||needsCheck(q)||!q.maximumMinor)return;
  modal('Списать бонусы','<div class="po-late-card">'+cardLine('Сумма чека',rub(q.totalMinor/100))+
   cardLine('Доступно к списанию',rub(q.maximumMinor/100))+
   '<label>Сколько списать<div class="po-value"><input name="lateSpend" inputmode="numeric" autocomplete="off" type="text" maxlength="12" value="'+(q.redeemMinor?q.redeemMinor/100:'')+'">'+
   button('card-max','Максимум','po-light po-limit')+'</div></label></div>','card-calc','Пересчитать');
  dlg.querySelector('[name=lateSpend]').focus();
 }
 function quoteOK(o,q,redeem){
  return !!q&&['totalMinor','dueMinor','earnMinor','redeemMinor','maximumMinor'].every(k=>Number.isSafeInteger(q[k])&&q[k]>=0)&&
    (needsCheck(q)?q.maximumMinor===0&&redeem===0:Number.isSafeInteger(q.balanceMinor)&&q.balanceMinor>=0)&&
    q.totalMinor===Math.round(o.total*100)&&q.redeemMinor===redeem&&q.redeemMinor<=q.maximumMinor&&
    Number.isSafeInteger(q.roundingMinor??0)&&(q.roundingMinor??0)>=0&&(q.roundingMinor??0)<100&&
    q.dueMinor>0&&q.totalMinor-q.redeemMinor-(q.roundingMinor??0)===q.dueMinor&&(!o.paid||(!redeem&&q.totalMinor===q.dueMinor))&&
    Number.isFinite(q.accrualPercent)&&q.accrualPercent>=0&&q.accrualPercent<=100&&
    typeof q.receiptFingerprint==='string'&&/^[a-f0-9]{64}$/.test(q.receiptFingerprint);
 }
 async function quoteCard(o,cardNumber,redeemMinor){
  if(!cardCodeOK(cardNumber))return fail('Проверьте номер карты. Введите от 1 до 16 цифр.');
  if(o.paid&&redeemMinor)return fail('После оплаты списание недоступно.');
  const p={action:'cardQuote',id:o.id,revision:o.revision,expectedStatus:o.status,
   expectedTotalMinor:Math.round(o.total*100),cardNumber,redeemMinor};
  lock(true);
  let q;
  try{
   q=(await request(p)).quote;
  }catch(e){
   lock(false);
   return fail(e.status&&e.status<500?e.message:'Не удалось проверить карту. Повторите проверку.');
  }
  lock(false);
  if(o!==cardOrder()||!dlg.open||action!=='late-card')return;
  if(!quoteOK(o,q,redeemMinor))return fail('Сумма изменилась или расчёт не подтверждён. Обновите заказы.');
  opts.draft={quote:q,cardNumber};
  reviewCard(o);
 }
 function setCard(value){
  if(!poDirect)return;
  poDirect.card=value;
  delete poDirect.payment.method;delete poDirect.payment.transferKind;
  closeModal();syncNative();
 }
 function lateClick(a){
  if(action==='plan96')return select96(a);
  if(action!=='late-card'||!dlg.open)return;
  if(pending())return resolveView();
  const o=cardOrder();if(!o)return fail('Обновите список заказов перед выдачей.');
  if(a==='card-check')return quoteCard(o,dlg.querySelector('[name=lateCode]').value.trim(),0);
  if(a==='discard-quote')return setCard(null);
  if(!opts.draft)return;
  const {cardNumber,quote:q}=opts.draft;
  if(a==='card-edit')return cardEntry(o);
  if(a==='card-apply'&&quoteOK(o,q,q.redeemMinor))return setCard(opts.draft);
  if(!o.paid){
   if(a==='card-redeem')return enterRedeem(o);
   if(a==='card-zero')return quoteCard(o,cardNumber,0);
   if(a==='card-max'){dlg.querySelector('[name=lateSpend]').value=q.maximumMinor/100;return}
   if(a==='card-calc'){
    const value=dlg.querySelector('[name=lateSpend]').value.trim();
    if(!/^\d+$/.test(value)||Number(value)*100>q.maximumMinor)return fail('Введите целое число от 0 до '+q.maximumMinor/100+'.');
    return quoteCard(o,cardNumber,Number(value)*100);
   }
  }
 }
 function beforeLeave(e){
  if(!poDirect?.card||dlg.open||busy||pending())return;
  const target=e.target.closest('#c31-dock .k-nav button,#po-direct [data-po=list]');
  if(!target)return;
  e.stopImmediatePropagation();e.preventDefault();
  action='discard-card';opts={target};
  modal('Выйти из заказа?','<p>Выбранная карта не сохранится. Бонусы ещё не проведены.</p>','leave-card','Выйти без карты',button('close','Остаться','po-light po-full'));
 }

 function orderInfo(o){
  const who=orderContact(o);
  const date=when(o.day)+' · '+pickupText(o);
  const bonus=paySummary(o);
  const others=lateFor(o)?'<p>Чтобы изменить заказ, принять предоплату или отменить заказ, уберите выбранную карту в кассе.</p>':`<details class="po-history po-other"><summary>Другие действия</summary>
   ${!o.paid?button('pay','Клиент уже оплатил','po-light po-full'):''}
   ${button('cancel','Отменить заказ','po-link danger')}</details>`;
  modal(label(o),`<div class="po-direct-info"><div class="po-row"><b>${who}</b>${lateFor(o)?'':button('edit',icon('edit',16)+(o.officeBound?'Данные заказа':'Изменить'),'po-light')}</div>
   <p>${date} · ${fulfillment(o)}</p>
   ${latestAmendment(o)?`<p class="po-notice po-amended"><b>Изменён</b> · ${safe(latestAmendment(o))}</p>`:''}
   ${cleanNote(o)?`<p class="po-notice">${safe(cleanNote(o))}</p>`:''}
   <div class="po-line"><b>Состав заказа</b><b>${qty(o)} шт.</b></div>${lines(o)}${bonus}
   ${lateFor(o)?'':`<div class="po-line"><b>${o.paid?'Оплачено':'К оплате'}</b><b>${rub(due(o))}</b></div>`}
   ${o.paid?`<p>${safe(o.method)} · ${dateText(o.paidOn)}. К получению 0 ₽.</p>`:''}
   <details class="po-history"><summary>История заказа</summary>${o.log.map(e=>`<p>${safe(e)}</p>`).join('')}</details>
   ${lateFor(o)?'':controls185(o)}${others}</div>`,'','');
 }
 // One saved seller for ordinary sales and preorder issues on this device and point.
 // Never infer an issuer from an order, a history edit or another point.
 function deviceIssuer(){
  const name=loadRememberedSeller();
  return name&&issueNames().includes(name)?name:'';
 }
 function confirmedIssuer(name){
  if(editNum)return;
  // Never reuse a former employee, or replace a seller on an unfinished sale.
  const next=sellers.includes(name)?name:'';
  rememberSeller(next);
  if(!cartQuantityItems().length&&!payType){
   seller=next;
   renderSellers();
  }
 }
 window.addEventListener('storage',e=>{
  if(e.key!==null&&e.key!==LAST_SELLER_KEY+'_issuer_v1'&&e.key!==LAST_SELLER_KEY)return;
  if(e.key!==LAST_SELLER_KEY+'_issuer_v1'&&!editNum){
   rememberedSeller=loadRememberedSeller();
   if(!cartQuantityItems().length&&!payType&&!busy&&!pending()){
    seller=rememberedSeller;renderSellers();
    if(!poDirect)updateCart();
   }
  }
  if(yeInbox.isOpen())yeInbox.refresh();
  if(!poDirect?.suggested||busy||pending())return;
  const name=deviceIssuer();
  if(poDirect.issuingSeller===name)return;
  if(dlg.open&&action==='issue'){closeModal();showToast('Выбор продавца изменился. Проверьте выдачу.')}
  poDirect.issuingSeller=name;syncNative();
 });
 function issueNames(){
  const raw=data.allowedSellers;
  if(!Array.isArray(raw))return [];
  return [...new Set(raw.filter(name=>typeof name==='string'&&name&&name.trim()===name&&name.length<=120))];
 }
 function issuer(){
  const name=poDirect?.issuingSeller;
  if(!name||poDirect.suggested&&name!==deviceIssuer())return '';
  return name&&issueNames().includes(name)?name:'';
 }
 function renderIssuer(el,locked){
  const current=issueNames().includes(seller)?seller:'';
  const chosen=issuer();
  const pick=(name,label,body)=>'<button type="button" data-po="'+name+'" aria-label="'+safe(label)+'">'+body+'</button>';
  const list=pick('issuer',chosen?'Сменить выдающего продавца':'Выбрать продавца текущей смены',
   (chosen?'Изменить':current?'Другой':'Выбрать')+icon('arrow',14));
  el.innerHTML=chosen?'<span>Выдаёт <b>'+safe(chosen)+'</b></span>'+list:
   '<span>Кто выдаёт?</span>'+(current?pick('issuer-current','Выдаёт '+current,'<b>'+safe(current)+'</b>'):'')+list;
  el.querySelectorAll('button').forEach(button=>button.disabled=locked);
 }
 function issuerSheet(review=false){
  if(!poDirect||busy||pending())return;
  action='choose-issuer';edit=null;opts={review};
  const names=issueNames(),chosen=issuer();
  const list=names.map((name,i)=>button('issuer-pick',
   '<b>'+safe(name)+'</b>'+(name===seller?'<small>В кассе</small>':'')+(name===chosen?icon('check'):''),
   'po-light po-full','data-index="'+i+'" aria-pressed="'+(name===chosen)+'"')).join('');
  modal('Кто выдаёт заказ?',list?
   '<p>'+safe(CASHIER_POINT)+' · Продавец текущей смены</p><div class="po-issuer-list">'+list+'</div>':
   '<p class="po-notice">Нет списка продавцов этой точки. Вернитесь в «Заказы» и обновите список. Если имён по-прежнему нет, обратитесь к владельцу.</p>','','');
 }
 function selectIssuer(name,review=false){
  if(!poDirect||busy||pending()||!issueNames().includes(name))return;
  poDirect.issuingSeller=name;
  poDirect.suggested=false;
  if(!review&&dlg.open)closeModal();
  syncNative();
  // Only a user gesture can open the final review. Choosing a name never posts.
  if(review)reviewIssue();
 }
 function reviewIssue(){
  const o=poDirect?.order;
  if(!o||o!==find(details)||!issuer()||busy||pending())return;
  const payment=poDirect.payment;
  if(!o.paid&&!validMethod({...payment,paid:true}))return;
  action='issue';edit=null;opts=o.paid?{}:{...payment};decision();
  dlg.querySelector('.po-body').scrollTop=0;
  // A second tap on the last seller must not land on the newly opened submit button.
  const submit=dlg.querySelector('[data-po=commit]');
  if(submit){submit.disabled=true;setTimeout(()=>{if(submit.isConnected)submit.disabled=false},320)}
 }

 function controls185(o){
  if(!o.officeBound||!open(o)||o.stop115)return '';
  if(o.paid)return '<p>Оплата уже учтена. Для замены свяжитесь с офисом.</p>';
  if(o.activeLink||o.deliveryHold||o.converted)return '';
  return button('basket185','Изменить состав','po-light po-full','data-id="'+o.id+'"');
 }
 let draft185;
 function basket185(o){
  if(o.stop115||o.paid||o.activeLink||o.deliveryHold||pending())return;
  action='basket185';details=o.id;
  draft185={id:o.id,revision:o.revision,items:o.items.map(({name,catalogItemId,qty})=>({name,catalogItemId,qty}))};
  paint185(o);
 }
 function paint185(o){
  const list=draft185.items;
  modal('Изменить состав',
   '<p>'+label(o)+' · Сейчас '+rub(due(o))+'</p>'+
   list.map((i,n)=>'<div class="po-line"><span>'+safe(i.name)+'</span><span style="display:flex;align-items:center;gap:8px">'+button('less185','−','po-round','data-n="'+n+'"')+i.qty+button('more185','+','po-round','data-n="'+n+'"')+'</span></div>').join('')+
   '<select id="flavor185" aria-label="Добавить вкус"><option value="">Добавить вкус</option>'+activeFlavors().filter(name=>cashierKnownAssortment[name]?.catalogItemId&&!bundle({name})).map(name=>'<option>'+safe(name)+'</option>').join('')+'</select>'+
   '<p>Если терминал уже принял деньги, не меняйте состав. Сначала сверьте оплату.</p>',
   'preview185','Сверить итог',button('close','Отмена','po-link'));
 }
 async function calculate185(o){
  if(!draft185.items.length)return fail('Добавьте хотя бы один вкус.');
  lock(true);
  try{
   const {estimate:q}=await request({...draft185,action:'quote185'});
   const describe=rows=>rows.map(i=>'<div class="po-line"><span>'+safe(i.name)+' · '+rub(i.price)+(i.available!=null?' · свободно '+(i.precision==='exact'?'':'от ')+i.available:'')+'</span><b>× '+i.qty+'</b></div>').join('');
   const delta=q.due-q.old;
   draft185.binding=q.binding;
   const body='<b>Было · '+rub(q.old/100)+'</b>'+describe(q.before)+'<b>Новый состав</b>'+describe(q.after)+
    '<p>Разница '+(delta>0?'+':'')+rub(delta/100)+'</p>'+
    '<b>Новый итог · '+rub(q.due/100)+'</b>'+(o.hasCard?'<p>'+(q.mode==='spend'?'Списать максимум · '+q.redeem/100:'Копить')+' · начислить '+q.earn/100+'</p>':'')+
    (q.physical?'<label class="po-tick"><input type="checkbox" id="return185">Собрать заново. Состав сверен. Убранные товары можно вернуть в продажу</label>':'')+
    '<p>Только если деньги ещё не получены. Сохранение не проводит оплату.</p>';
   modal('Сверить изменения',body,'apply185','Сохранить · '+rub(q.due/100),button('back185','Назад','po-link'));
   dlg.querySelector('.po-body').scrollTop=0;
  }catch(e){fail(e.message)}finally{lock(false)}
 }
 dlg.addEventListener('change',e=>{
  if(e.target.id!=='flavor185'||!e.target.value||!draft185||busy)return;
  const name=e.target.value,catalogItemId=cashierKnownAssortment[name]?.catalogItemId;
  if(!catalogItemId)return;
  const i=draft185.items.find(x=>x.catalogItemId===catalogItemId);
  if(i)i.qty++;else draft185.items.push({catalogItemId,name,qty:1});
  paint185(find(draft185.id));
 });
 function stopped184(o){
  details=0;
  action='stop184';opts={};
  modal('Выдача приостановлена офисом',
   '<p data-po-wait="'+o.id+'">'+(ticketNumber(o)||label(o))+' · '+rub(due(o))+'</p>'+
   '<p class="po-notice">Свяжитесь с офисом. Не принимайте оплату повторно. После сверки обновите заказ.</p>'+lines(o),
   'refresh184','Обновить заказ');
 }
 function rejected184(id){
  const o=find(id);
  closeModal();showOrders();
  if(o&&C31UI.state.tab==='orders'&&!poDirect){
   stopped184({...o,stop115:o.stop115||'unknown'});
   lastVisibleRead=-Infinity;void refreshVisible(true);
  }
  else showToast('Выдача приостановлена. Не принимайте оплату повторно. Обновите заказ.');
  return false;
 }
 function paymentInfo(o){
  if(o.stop115)return stopped184(o);
  const title=assembly178(o)?waitText(o)||'Можно выдавать':o.freightPending163||o.deliveryHold&&o.paid?waitText(o):o.paid?'Оплачено':waitText(o)||'Оплата при получении';
  const readyToOpen=o.paid&&!waitText(o);
  const planned=!o.paid&&o.bonusPlan?.redeem?'К списанию бонусами '+rub(o.bonusPlan.redeem/100)+'. ':'';
  const next=advance178(o);
  const guidance=assembly178(o)?(o.paid?'Десерты оплачены. ':'Десерты ещё не оплачены. ')+(o.delivery178==='quoted'?'Ждём оплату доставки. ':'')+
   (o.activeLink?'Не принимайте оплату повторно. ':o.paid&&o.bonusPlan?planText(o)+'. ':'')+safe(o.note||''):o.freightPending163?(o.paid?'Десерты оплачены. ':'Десерты ещё не оплачены. ')+safe(o.note)+' · Можно собрать. Выдача после обеих оплат.':o.deliveryHold&&o.paid?'Моти оплачены. Офис проверяет оплату курьера. Не принимайте оплату повторно и не выдавайте заказ до подтверждения.':o.activeLink?(o.activeLink==='review'?'Сверьте платёж с менеджером. Не принимайте деньги повторно.':'Не принимайте оплату повторно. Статус обновится после ответа банка.'):
   o.paid?(o.bonusPlan?.state==='review'?'Сверьте бонусы с владельцем. Доплата не нужна.':
    o.bonusPlan?'Проверяем бонусы. Доплата не нужна.':(o.bonus?'Списано бонусами '+rub(o.bonus)+'. ':'')+'Доплата не нужна.'):
    'Ссылка больше не активна. Проверьте сумму в заказе перед расчётом.';
  modal(title,'<p data-rev178="'+o.revision+'" data-po-wait="'+o.id+'">'+label(o)+' · '+rub(due(o))+'</p><p class="po-notice">'+planned+guidance+'</p>'+controls185(o)+lines(o),next||(readyToOpen?'view-paid':''),next==='pack'?'Принять в сборку':next==='ready'?'Отметить готовность':'Открыть заказ');
 }
 function directOrder(o){
  if(!o||!open(o)||busy||loading||dlg.open)return;
  if(waitText(o))return paymentInfo(o);
  if(pending())return resolveView();
  if(!window.AnikinaBoot.canOperate()||C31UI.state.busy||editNum||AnikinaLoyalty.isPending()||
     window.CashierLoyaltyCorrections?.isPending()||$('cashier-auth-message')?.textContent)
   return showToast('Сначала завершите текущую операцию в кассе.');
  if(!o.items.length||!Number.isFinite(o.total)||o.total<=0||!Number.isSafeInteger(o.revision)||
     o.items.some(i=>typeof i.name!=='string'||!i.name||!Number.isSafeInteger(i.qty)||i.qty<=0))
   return showToast('Проверьте состав и сумму. Обновите список заказов.');
  const origin=poDirect?.origin||{tab:group(o),top:tray.classList.contains('active')?$('po-scroll').scrollTop:0};
  mode=false;
  if(C31UI.state.tab!=='kassa')switchTab('kassa');
  if(C31UI.state.tab!=='kassa')return;
  details=o.id;filter=group(o);
  const screen=$('screen-kassa'),head=$('po-direct'),grid=$('flavors-grid'),dock=$('c31-dock');
  const row=dock.querySelector('.k-dock__r2'),cartButton=$('c31-cart'),sum=$('total-sum'),caption=$('cart-total-label');
  const original=poDirect?.ordinary||{sum:sum.textContent,label:caption.textContent,scroll:grid.scrollTop};
  const counts=Object.create(null),known=new Map();
  for(const name of activeFlavors()){
   const id=cashierKnownAssortment[name]?.catalogItemId;
   if(id)known.set(id,name);
  }
  for(const i of o.items){
   const name=known.get(i.catalogItemId)||i.name;
   counts[name]=(counts[name]||0)+i.qty;
  }
  const time=' · '+pickupText(o);
  const note=(o.day>today()&&!o.paid?'<small>При выдаче сейчас продажа пройдёт сегодня</small>':'')+(cleanNote(o)?`<small class="full-note92">${safe(cleanNote(o))}</small>`:'');


  function identity(){
  const customer=fulfillment(o);
  const paidLine=o.paid?'<small>Оплачено · '+rub(due(o))+'</small>':'';
  const title=`<b class="po-order-identity">${ticketNumber(o)||label(o)}</b>${icon('arrow',16)}<em>${when(o.day)}${time}${customer?' · '+customer:''}</em><small class="po-active-card"><b class="po-order-identity">${orderContact(o)}</b></small>${paidLine}${latestAmendment(o)?'<small><b>Изменён</b> · '+safe(latestAmendment(o))+'</small>':''}${note}`;
  head.innerHTML=button('list',icon('back',16)+'Заказы','po-light')+
    `<button type="button" data-po="info" aria-label="Подробнее · ${ticketNumber(o)||label(o)}">${title}</button>`;
  }
  identity();head.hidden=false;screen.dataset.poOrder=String(o.id);
  $('po-bonus')?.remove();
  const bonusRow=document.createElement('button');
  bonusRow.type='button';bonusRow.id='po-bonus';bonusRow.dataset.po='card';
  dock.querySelector('.k-dock__r1').before(bonusRow);
  $('po-issuer')?.remove();
  const issuerRow=document.createElement('div');
  issuerRow.id='po-issuer';issuerRow.setAttribute('role','group');issuerRow.setAttribute('aria-label','Продавец на выдаче');
  bonusRow.after(issuerRow);
  const payment={};
  let painted='';
  function paint(locked){
   const selected=methods.find(([m])=>m===payment.method);
   const draft=lateFor(o);
   sum.textContent=rub(o.paid?0:amountNow(o));caption.hidden=false;caption.textContent=o.paid?'К получению':'К оплате';
   $('c31-sum').classList.remove('k-sum--off','c31-promoted');
   cartButton.querySelector('.k-cnt').textContent=qty(o)+' шт.';
   cartButton.disabled=false;cartButton.classList.remove('k-ib--open');
   const sig=[payment.method,payment.transferKind,locked,issuer(),seller,draft?.cardNumber,draft?.quote.redeemMinor,draft?.quote.earnMinor,draft?.quote.registrationUnconfirmed].join('|');
   if(painted===sig)return;
   painted=sig;
   bonusRow.innerHTML=cardDock(o);bonusRow.disabled=locked;
   renderIssuer(issuerRow,locked);
   row.querySelectorAll('button:not(#close-btn)').forEach(b=>b.remove());
   $('po-transfer')?.remove();
   row.className='k-dock__r2 '+(o.paid?'po-paid':selected?'k-dock__r2--go':'po-methods');
   const payButton=(v,t)=>`<button type="button" class="k-pay" data-po="choose" data-key="method" data-val="${v}">${t}</button>`;
   if(o.paid)row.insertAdjacentHTML('beforeend','<button type="button" class="k-close" data-po="issue">'+(draft&&draft.quote.earnMinor?'Выдать и начислить '+earnText(draft.quote):'Выдать заказ')+'</button>');
   else if(!selected)row.insertAdjacentHTML('beforeend',methods.map(m=>payButton(...m)).join(''));
   else{
    if(payment.method==='Перевод'){
     const variants=Array.from(document.querySelectorAll('#transfer-clarify [data-transfer-kind]'),
      el=>`<button type="button" data-po="choose" data-key="transferKind" data-val="${safe(el.dataset.transferKind)}" aria-pressed="${payment.transferKind===el.dataset.transferKind}">${safe(el.textContent)}</button>`).join('');
     row.insertAdjacentHTML('beforebegin',`<div class="k-dock__sub" id="po-transfer" role="group" aria-label="Куда перевели?">${variants}</div>`);
    }
    const ok=validMethod({...payment,paid:true});
    row.insertAdjacentHTML('beforeend',`<button type="button" class="k-chosen" data-po="clear-method" aria-label="Сменить способ оплаты">${selected[1]}${icon('close',14)}</button>
     <button type="button" class="k-close" data-po="commit" ${ok?'':'disabled'}>${ok?'Получить и выдать':'Куда перевели?'}</button>`);
   }
   if(locked)dock.querySelectorAll('.k-dock__rows [data-po]').forEach(b=>b.disabled=true);
  }
  function exit(){
   bonusRow.remove();
   issuerRow.remove();
   poDirect=null;delete screen.dataset.poOrder;head.hidden=true;head.replaceChildren();
   $('po-transfer')?.remove();row.querySelectorAll('[data-po]').forEach(b=>b.remove());
   sum.textContent=original.sum;caption.textContent=original.label;
   renderFlavors();grid.scrollTop=original.scroll;
  }
  poDirect={order:o,counts,ordinary:original,payment,paint,exit,origin,identity,
   issuingSeller:deviceIssuer(),suggested:true};
  const cash=dock.querySelector('.k-nav .tab-btn');
  if(cash){cash.classList.remove('active');cash.setAttribute('aria-selected','false')}
  renderFlavors();syncNative();updateControls();grid.scrollTop=0;
 }
 function directClick(el,a){
  const {order:o,payment}=poDirect;
  if(a==='issuer')return issuerSheet(!issuer()&&(o.paid||validMethod({...payment,paid:true})));
  if(a==='issuer-current')return selectIssuer(seller,o.paid||validMethod({...payment,paid:true}));
  if((a==='issue'||a==='commit')&&!issuer())return issuerSheet(true);
  if(a==='card')return chooseCard(o);
  if(a==='list'){loadOrders(0,false);return}
  if(a==='info'){orderInfo(o);return}
  if(a==='choose'){
   const k=el.dataset.key,v=el.dataset.val;
   if(k==='method'&&methods.some(([m])=>m===v)){payment.method=v;delete payment.transferKind}
   else if(k==='transferKind'&&payment.method==='Перевод'&&['link','card'].includes(v))payment.transferKind=v;
   syncNative();return;
  }
  if(a==='clear-method'){delete payment.method;delete payment.transferKind;syncNative();return}
  if(a==='commit'&&!o.paid){
   if(!validMethod({...payment,paid:true}))return;
   return reviewIssue();
  }
  if(a==='issue'&&o.paid)return reviewIssue();
 }


 // Conversion always targets the persisted receipt selected in Journal, never the cart underneath.
 function editorCheck(){
  if(!editNum||!editSaleKey)return null;
  const matches=journalChecksWithQueue().filter(x=>String(x.num)===String(editNum));
  const j=matches.length===1?matches[0]:null;
  return j&&j.saleKey===editSaleKey?j:null;
 }
 function matchesEditor(j){
  if(!j||String(j.num)!==String(editNum)||j.saleKey!==editSaleKey||
     seller!==j.seller||payType!==j.pay||editDate!==j.date||editTime!==j.time||
     $('comment-input').value!==(j.comment||'')||
     (payType==='Перевод'&&transferKind!==(j.transferKind||'')))return false;
  const v=window.CashierLoyaltyCorrections?.view?.();
  if(v?.pending||v?.busy||v?.cardChanging||v?.attaching||AnikinaLoyalty.isPending())return false;
  if(j.loyalty){
   if(v?.editing?.saleKey!==j.saleKey||v.redeemMinor!==Number(j.loyalty.redeemMinor||0)||
      $('loyalty-correction-reason')?.value?.trim())return false;
  }else if(v?.editing||AnikinaLoyalty.isActive())return false;
  const rows=list=>{
   const counts=new Map();
   for(const item of list)counts.set(item.name,(counts.get(item.name)||0)+Number(item.qty));
   return JSON.stringify([...counts].sort(([a],[b])=>a<b?-1:a>b?1:0));
  };
  return rows(j.items)===rows(cartQuantityItems());
 }
 function canConvert(j){
  return isEligible(j)&&!link(j.num)&&CashierLoyaltyCorrections.canChange(j)&&
    (!editorIdentity||(String(j.num)===editorIdentity.num&&j.saleKey===editorIdentity.key&&j.revision===editorIdentity.revision));
 }
 function paintConvert(){
  const b=$('po-edit-convert');if(!b)return;
  if(!editNum)editorIdentity=null;
  const j=editorCheck();
  b.hidden=!canConvert(j)||!!poDirect;
  b.dataset.num=b.hidden?'':String(editNum);
  b.disabled=busy||C31UI.state.busy||!!$('cashier-auth-message')?.textContent||
   AnikinaLoyalty.isPending()||!!window.CashierLoyaltyCorrections?.isPending();
 }
 function startConvert(num){
  const j=editorCheck();
  if(pending())return resolveView();
  if(!window.AnikinaBoot.canOperate()||C31UI.state.tab!=='kassa'||C31UI.state.busy||busy||
     $('cashier-auth-message')?.textContent||!canConvert(j)||String(j.num)!==String(num))
   return showToast('Проверьте чек. Откройте его заново из журнала.');
  if(!matchesEditor(j))return showToast('В чеке есть изменения. Перед переводом верните исходные данные.');
  convert(j.num);
 }
 function finishConvert(p){
  const j=editorCheck();
  if(!j||j.saleKey!==p.saleKey||String(j.num)!==String(p.num)||j.revision!==p.checkRevision||!matchesEditor(j))return;
  resetForm();
 }


 function install(){
  if(ready||!window.C31UI||!$('c31-dock'))return;
  ready=true;
  window.showReserve13=()=>{
    showReserve13();
    Promise.resolve(loadAnikinaStock()).then(showReserve13);
    if(!busy&&!pending())request().then(json=>{if(validateResponse(json)){data.reserve=json.reserve||[];showReserve13()}}).catch(()=>{});
  };
  new MutationObserver(showReserve13).observe($('cart-items'),{childList:true});
  window.orderDraft13=stash13;
  window.clearOrder13=()=>{mode=false;saved13=null;window.restoreOrder13=null};
  window.applyOrder13=()=>{
    if(!window.restoreOrder13)return;
    saved13=window.restoreOrder13.form||null;window.restoreOrder13=null;mode=true;queueMicrotask(updateControls);
  };
  window.applyOrder13();
  for(const evt of ['input','change','click'])dlg.addEventListener(evt,()=>{if(action==='new')queueMicrotask(()=>AnikinaBoot.save())},true);
  const directStyle=document.createElement('style');directStyle.id='po-direct-style';
  directStyle.textContent="/* C3.2. Only the cashier tab while it represents a saved preorder. */\n#po-edit-convert[hidden]{display:none!important}\n#po-edit-convert {\n  order:-3;flex:none;margin:0 var(--k-gutter) 8px;min-height:44px;\n  display:flex;align-items:center;justify-content:center;gap:8px;\n  color:var(--k-ink);background:var(--k-tile);font:600 14px/1.2 var(--k-font)\n}\n#po-edit-convert:active{opacity:.75}\n#po-direct[hidden],#screen-kassa[data-po-order] :is(.k-topline,.k-editrow,#po-mode,#po-next,#close-btn,#c31-card,#c31-sum-promo,#self-clarify,#transfer-clarify,.k-dock__line),\n#screen-kassa[data-po-order] .k-notices>:not(#cashier-auth-message),\n#screen-kassa[data-po-order] .k-notices:not(:has(#cashier-auth-message:not(:empty))) {display:none!important}\n#po-direct {\n  order:-4;flex:none;margin:calc(var(--k-safe-t) + var(--k-top-y)) var(--k-gutter) 8px;\n  display:flex;align-items:stretch;gap:6px;min-width:0;\n}\n#po-direct .po-btn {padding:0 10px;font-size:13px;gap:3px;white-space:nowrap;min-height:44px}\n#po-direct [data-po=info] {\n  flex:1;min-width:0;border:0;border-radius:14px;text-align:left;background:var(--k-amber-tint);\n  color:var(--k-ink);padding:8px 10px;display:grid;grid-template-columns:1fr auto;\n  align-items:center;gap:3px 6px;font:600 13px/1.26 var(--k-font)\n}\n#po-direct [data-po=info] :is(b,span,em,small){min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n#po-direct [data-po=info] b{font-weight:700}#po-direct [data-po=info] em{white-space:normal;overflow-wrap:anywhere}#po-direct [data-po=info] small.po-active-card b{white-space:normal;overflow-wrap:anywhere}\n#po-direct [data-po=info] svg{color:var(--k-amber-text)}\n#po-direct [data-po=info] :is(em,small){grid-column:1/-1;font-style:normal}\n#po-direct [data-po=info] small{font-size:12px;color:var(--k-muted);display:-webkit-box;white-space:normal;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}\n#po-direct [data-po=info]:active{opacity:.75}\n#screen-kassa[data-po-order] .k-count:disabled{opacity:1;cursor:default;-webkit-text-fill-color:currentColor}\n#screen-kassa[data-po-order] .k-tile__hit{cursor:default}\n#screen-kassa[data-po-order] .k-dock__r2.po-methods{grid-template-columns:repeat(3,minmax(0,1fr))}\n#screen-kassa[data-po-order] .k-dock__r2.po-paid{grid-template-columns:1fr}\n#screen-kassa[data-po-order] .k-dock__r2 .k-close{white-space:normal;line-height:1.15;min-width:0;text-align:center;padding:0 6px}\n#screen-kassa[data-po-order] #po-transfer{grid-template-columns:1fr 1fr}\n#screen-kassa[data-po-order] #po-transfer button{min-width:0;padding:0 4px;line-height:1.14}\n#screen-kassa[data-po-order] #cart-total-label{color:var(--k-dock-sub-text)}\n#po-modal .po-direct-info{overflow-wrap:anywhere}\n#po-modal .po-direct-info .po-history{margin:6px 0}\n#po-modal .po-direct-info .po-other{border-top:1px solid var(--k-line-soft)}\n#po-modal .po-direct-info .po-line b{flex:none}\n@media(max-width:360px) {\n  #po-direct .po-btn{padding:0 6px;font-size:12px}\n  #po-direct [data-po=info]{font-size:12px;padding:7px 8px}\n  #screen-kassa[data-po-order] .k-dock__r2 button{font-size:13px}\n  #screen-kassa[data-po-order] .k-chosen{padding:0 10px}\n}\n";document.head.append(directStyle);
  const directHead=document.createElement('div');directHead.id='po-direct';directHead.hidden=true;
  $('screen-kassa').prepend(directHead);
  const convertButton=document.createElement('button');convertButton.type='button';
  convertButton.id='po-edit-convert';convertButton.className='po-btn';convertButton.dataset.po='convert';
  convertButton.innerHTML=icon('bag')+'Перевести чек в предзаказ';
  document.querySelector('#screen-kassa .k-editrow').after(convertButton);
  refreshEditor=paintConvert;paintConvert();
  const nav=document.querySelector('#c31-dock .k-nav');
  jump.id='po-tab';jump.dataset.po='orders';jump.setAttribute('role','tab');
  jump.innerHTML=`${icon('bag')}Заказы`;nav.append(jump);
  jump.insertAdjacentHTML('beforeend','<i id="po-count" aria-hidden="true" hidden></i>');
  tray.id='screen-orders';tray.setAttribute('class','screen');
  tray.innerHTML='<div id="po-scroll"></div>';app.append(tray);
  dlg.id='po-modal';dlg.setAttribute('aria-labelledby','po-modal-title');app.append(dlg);
  dlg.addEventListener('cancel',e=>{e.preventDefault();closeModal()});
  dlg.addEventListener('click',e=>{if(e.target===dlg&&!edit&&!action)closeModal()});
  bar.id='po-mode';bar.hidden=true;bar.innerHTML=`<b>${icon('bag')}Предзаказ</b>${button('leave','Обычная продажа','po-light')}`;document.querySelector('.k-topline').after(bar);
  $('c31-discard-draft').insertAdjacentHTML('beforebegin','<button type="button" class="k-btn k-btn--light" data-po="from-cart" id="po-to-pre">Оформить предзаказ</button>');
  directStyle.textContent+=' #po-direct [data-po=info] small.full-note92{display:block;white-space:pre-wrap;overflow-wrap:anywhere;max-height:6em;overflow:auto;-webkit-line-clamp:unset}';
 const tools=document.createElement('div');tools.className='po-cart-tools';
  $('po-to-pre').before(tools);tools.append($('po-to-pre'),$('c31-discard-draft'));
  document.querySelector('#c31-dock .k-dock__r2').insertAdjacentHTML('afterend','<button type="button" class="po-btn po-amber po-full" id="po-next" hidden data-po="next">Оформить предзаказ</button>');
  const checkActive=()=>{
   /* Keep the current cart mode across tab changes. */
   updateControls();
  };
  new MutationObserver(checkActive).observe($('c31-dock'),{attributes:true,attributeFilter:['class']});
  new MutationObserver(checkActive).observe($('screen-kassa'),{attributes:true,attributeFilter:['class']});
  new MutationObserver(checkActive).observe($('c31-cart-sheet'),{attributes:true,attributeFilter:['class']});
  new MutationObserver(checkActive).observe($('cart-items'),{childList:true});
  new MutationObserver(()=>{annotate();for(const b of document.querySelectorAll('#journal-list [data-check]')){
   const o=link(b.dataset.check);
   if(o&&open(o)){
    const who=b.querySelector('.k-row__who'),label=(open(o)?'Предзаказ · ':o.status==='issued'?'Выдан · ':'')+journalPay(o);
    if(who&&who.textContent!==label)who.textContent=label;
   }
  }}).observe($('screen-journal'),{childList:true,subtree:true,attributes:true,attributeFilter:['data-po-check']});
  document.addEventListener('click',beforeLeave,true);
  document.addEventListener('click',onClick);
  document.addEventListener('click',e=>{
   if(poDirect&&e.target.closest('#c31-cart,#c31-discard-draft,#close-btn,#po-to-pre,#po-next')){
    e.preventDefault();e.stopImmediatePropagation();
    if(!busy&&!dlg.open&&e.target.closest('#c31-cart'))orderInfo(poDirect.order);
    return;
   }
   if(e.target.closest('#close-btn,#c31-discard-draft')&&(busy||lockPayment())){e.preventDefault();e.stopImmediatePropagation();if(!busy)resolveView();return}
   if(mode&&e.target.closest('#close-btn,#c31-discard-draft')){
    if(e.target.closest('#close-btn')){e.preventDefault();e.stopImmediatePropagation();fromCart()}
    else {window.clearOrder13();updateControls()}
   }
  },true);
  dlg.addEventListener('input',e=>{
   const el=e.target,n=el.name;
   if(!n)return;
   if(['time','timeEnd','day','customer','phone','note','requestNumber'].includes(n)&&edit)edit[n]=el.value;
   if((n==='customer'||n==='requestNumber')&&edit){
    const b=dlg.querySelector('[data-po=move-number]');
    if(b)b.hidden=!!String(edit.requestNumber||'').trim()||b.dataset.value!==numberSuggestion(edit);
   }
   if(n==='requestNumber'){
    const alert=dlg.querySelector('.po-error');
    if(alert?.textContent?.startsWith('Введите номер заявки'))alert.hidden=true;
   }
   if(n==='time'||n==='timeEnd')clearClockWarning();
   if(n==='reason')opts.reason=el.value;
   if(n==='refunded')opts.refunded=el.checked;
  });
  dlg.addEventListener('change',e=>{
   const el=e.target;
   if(!edit)return;
   if(el.name==='timeMode')changePickup(el.value);
   if(el.name==='day'&&el.value){
    edit.day=el.value;opts.customDay=true;
    const caption=dlg.querySelector('#po-date-caption');
    if(caption)caption.textContent=dateText(edit.day);
   }
   if(el.name==='add'&&el.value){
    const i=edit.items.find(i=>i.name===el.value||i.catalogItemId&&i.catalogItemId===cashierKnownAssortment[el.value]?.catalogItemId);
    const price=effectivePrice(el.value,'Безналичный');
    if(i){i.qty++;i.lineSum=Math.round(i.qty*i.price*100)/100}
    else edit.items.push({name:el.value,qty:1,price,lineSum:price});
    delete edit.total;opts.items=true;form();
   }
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()});
  window.addEventListener('pageshow',resume);
  window.addEventListener('online',resume);
  window.addEventListener('focus',()=>{if(visibleOrders())refreshVisible(true)});
  setInterval(()=>refreshVisible(),20000);
  dlg.addEventListener('close',()=>{
   if(refreshAfterDialog){refreshAfterDialog=false;lastVisibleRead=-Infinity;refreshVisible(true)}
  });
  // A slow startup may finish after pageshow. These checks share the same 90-second cooldown.
  for(const ms of [300,1800,6000])setTimeout(()=>refreshCount(),ms);
  // Align the next visible check with the last completed update, including foreground requests.
  function tick(){refreshCount().finally(()=>setTimeout(tick,Math.max(15000,90000-(performance.now()-countAt))))}
  setTimeout(tick,90000);
  window.addEventListener('storage',e=>{if(e.key===applyingKey&&!busy&&!dlg.open&&pending())resolveView()});
  if(pending())setTimeout(()=>{if(pending()&&!dlg.open&&!busy)resolveView()},200);
  display();
 }
 function onClick(e){
  const el=e.target.closest('[data-po]');
  if(!el||el.disabled||!el.isConnected)return;
  const a=el.dataset.po;
  e.preventDefault();
  if(busy)return;
  if(a==='basket185')return basket185(find(Number(el.dataset.id)));
  if(action==='basket185'&&draft185){
   const o=find(draft185.id);
   if(a==='more185'||a==='less185'){
    const i=draft185.items[Number(el.dataset.n)];
    if(i)i.qty+=a==='more185'?1:-1;
    draft185.items=draft185.items.filter(v=>v.qty>0);return paint185(o)
   }
   if(a==='back185')return paint185(o);
   if(a==='preview185')return calculate185(o);
   if(a==='apply185'){
    const check=dlg.querySelector('#return185');
    if(check&&!check.checked)return fail('Сначала сверьте собранный товар.');
    if(o.stop115||o.paid)return fail('Сначала сверьте заказ.');
    if(!confirm('Сумму согласовали, оплату ещё не принимали, в том числе на терминале?'))return;
    return send({...draft185,action:'basket185',unpaid:true,confirmed:true,returned:!!check});
   }
  }
  if(a==='pack'||a==='ready'){
   const sheet=paymentSheet(),o=sheet&&find(Number(sheet.dataset.poWait));
   if(!o||!dlg.contains(el)||advance178(o)!==a||o.revision!==Number(sheet.dataset.rev178))return;
   return send({action:a,id:o.id,revision:o.revision});
  }
  if(a==='refresh184'&&dlg.open&&dlg.contains(el)){
   const id=Number(paymentSheet()?.dataset.poWait);
   if(!id||pending())return;
   closeModal();return loadOrders(id,false);
  }

  if(a==='view-paid'){
   const sheet=paymentSheet(),o=sheet&&find(Number(sheet.dataset.poWait));
   if(!o||!open(o)||!o.paid||waitText(o)||!dlg.contains(el))return;
   closeModal();loadOrders(o.id,false);return;
  }
  if(a==='resolve'){const saved=pending();if(saved)return send(saved,true);closeModal();return loadOrders()}
  if(poDirect&&!dlg.open&&el.closest('#screen-kassa')&&['list','info','card','choose','clear-method','issue','commit','issuer-current','issuer'].includes(a)){
   directClick(el,a);return;
  }
  if(a==='issuer-pick'&&dlg.open&&action==='choose-issuer'&&dlg.contains(el)){
   selectIssuer(issueNames()[Number(el.dataset.index)],opts.review===true);return;
  }
  if(a==='leave-card'&&action==='discard-card'){
   const target=opts.target;setCard(null);
   if(target?.isConnected)target.click();return;
  }
  if(a==='discard-quote'||a.startsWith('card-')){lateClick(a);return}
  if(a==='orders'||a==='reload'){loadOrders(0,!poDirect);return}
  if(a==='detail'&&el.closest('.po-convert')){loadOrders(el.dataset.id);return}
  if(a==='list'){showOrders();return}
  if(a==='sort'){byTime=!byTime;display();drawerTop();return}
  if(a==='filter'){filter=el.dataset.tab;display();drawerTop();return}
  if(a==='detail'){
   const o=find(el.dataset.id);if(o&&open(o))directOrder(o);else showOrders(el.dataset.id);
   return;
  }
  if(a==='new'){
   if(editNum||C31UI.state.busy||AnikinaLoyalty.isPending())return showToast('Сначала завершите текущую операцию');
   if(cartQuantityItems().length)return modal('В кассе открыт чек','<p>В чеке уже есть товары. Продолжить с ними или вернуться к продаже?</p>','reuse','Использовать этот чек',button('regular','Вернуться к продаже','po-light po-full'));
   switchTab('kassa');
   if(C31UI.state.tab!=='kassa')return;
   if(payType&& !['Безналичный','Наличный','Перевод'].includes(payType))return showToast('Завершите текущую операцию.');
   mode=true;updateControls();return;
  }
  if(a==='regular'||a==='reuse'){
   closeModal();switchTab('kassa');if(C31UI.state.tab!=='kassa')return;
   if(a==='reuse'&&payType&&!['Безналичный','Наличный','Перевод'].includes(payType))return showToast('Сначала завершите текущую операцию');
   mode=a==='reuse';if(!mode)window.clearOrder13();AnikinaBoot.save();updateControls();return;
  }
  if(a==='leave'){window.clearOrder13();AnikinaBoot.save();updateControls();return}
  if(a==='from-cart'){
   C31UI.openSheet('');
   mode=true;fromCart();updateControls();return;
  }
  if(a==='next'){fromCart();return}
  if(a==='move-number'){moveNumber(el);return}
  if(a==='journal'){switchTab('journal');if(C31UI.state.tab==='journal'&&$('c31-search-clear'))$('c31-search-clear').click();return}
  if(a==='convert'&&el===$('po-edit-convert')){startConvert(el.dataset.num);return}
  if(a==='close'){closeModal();return}
  if(a==='clear-method'&&['issue','pay'].includes(action)){opts={};decision();return}
  if(a==='edit'&&poDirect&&open(find(details))){opts={};action='edit';edit=clone(find(details));form();return}
  if(a==='choose'){
   const k=el.dataset.key,v=el.dataset.val;
   if(edit){
    if(k==='pickupChoice'&&['Самовывоз','Доставка'].includes(v)){edit.pickupChoice=v;edit.pickupMarked=true}
    if(k==='paid')edit.paid=v==='yes';
    if(k==='method')edit.method=v;if(k==='transferKind')edit.transferKind=v;
    if(k==='day'){opts.customDay=v==='other';if(!opts.customDay)edit.day=v;}
    opts.items=dlg.querySelector('details')?.open;
    form();
    if(k==='day'&&v==='other'){const inp=dlg.querySelector('[name="day"]');inp.focus();try{inp.showPicker()}catch{}}
   }else{if(k==='method')delete opts.transferKind;opts[k]=v;decision()}
   return;
  }
  if(a==='plus'||a==='minus'){
   if(!edit)return;
   const i=edit.items[Number(el.dataset.n)];
   if(i){i.qty+=a==='plus'?1:-1;i.lineSum=Math.round(i.price*i.qty*100)/100;}
   edit.items=edit.items.filter(i=>i.qty>0);delete edit.total;opts.items=true;form();return;
  }
  if(a==='save'){saveForm();return}
  if(['issue','pay','cancel'].includes(a)){action=a;edit=null;opts={};decision();return}
  if(a==='commit'&&dlg.open&&['issue','pay','cancel'].includes(action)){advance(action);return}
  if(a==='reserve'){reserve();return}
 }
 if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',install);else install();
 window.addEventListener('load',install);
})();

})();
