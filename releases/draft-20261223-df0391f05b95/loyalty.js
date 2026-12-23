/* Saved receipt display. History never consults today's set recipe or prices. */
(function () {
  'use strict';
  const count = value => value !== null && value !== undefined && value !== '' && Number.isSafeInteger(Number(value)) && Number(value) >= 0 ? Number(value) : null;
  const money = minor => count(minor) === null ? '—' : new Intl.NumberFormat('ru-RU', { maximumFractionDigits:2 }).format(Number(minor) / 100) + ' ₽';
  const pendingStates = new Set(['prepared','sending','unknown','pending','reconciling','needs_review','external_confirmed','provider_confirmed']);

  function quantity(items) {
    const result = { mochiQty:0, mooncakeQty:0, otherQty:0, incomplete:false };
    for (const item of Array.isArray(items) ? items : []) {
      const qty = count(item.qty);
      if (qty === null) { result.incomplete = true; continue; }
      const type = String(item.itemType || '');
      if (item.catalogItemId === 'cat_munkeyki' || /^(мункейки|мункейк)$/i.test(String(item.name || '').trim()) || type === 'mooncake') {
        result.mooncakeQty += qty; continue;
      }
      // The API's mochiQty is the saved quantity for the whole line, not per set.
      if (count(item.mochiQty) !== null) { result.mochiQty += Number(item.mochiQty); if (!Number(item.mochiQty)) result.otherQty += qty; continue; }
      const snapshot = item.bundleSnapshot;
      if (snapshot || type === 'set') {
        const parts = snapshot && Array.isArray(snapshot.components) ? snapshot.components : [];
        const partsValid = parts.length > 0 && parts.every(part => count(part.qty) !== null && Number(part.qty) > 0);
        const perSet = partsValid ? parts.reduce((sum, part) => sum + Number(part.qty), 0) : count(snapshot?.mochiQty);
        if (perSet === null || perSet <= 0) { result.incomplete = true; continue; }
        result.mochiQty += qty * perSet; continue;
      }
      if (type && !['mochi','flavor','moti_flavor'].includes(type)) result.otherQty += qty;
      else result.mochiQty += qty;
    }
    return result;
  }

  function quantityLabel(items) {
    const value = quantity(items), labels = [];
    if (value.mochiQty || (!value.mooncakeQty && !value.otherQty && !value.incomplete)) labels.push(value.mochiQty + ' моти');
    if (value.mooncakeQty) labels.push(value.mooncakeQty + ' мункейк' + (value.mooncakeQty % 10 === 1 && value.mooncakeQty % 100 !== 11 ? '' : value.mooncakeQty % 10 >= 2 && value.mooncakeQty % 10 <= 4 && ![12,13,14].includes(value.mooncakeQty % 100) ? 'а' : 'ов'));
    if (value.otherQty) labels.push(value.otherQty + ' других шт.');
    if (value.incomplete) labels.push('состав набора требует сверки');
    return labels.join(' · ');
  }

  function itemLabel(item) {
    if (item.bundleSnapshot || item.itemType === 'set') {
      const value = quantity([item]);
      return Number(item.qty || 0) + ' набор. · ' + (value.incomplete ? 'состав требует сверки' : value.mochiQty + ' моти');
    }
    return Number(item.qty || 0) + ' шт';
  }

  function receiptLoyaltyHtml(check) {
    if (!check.loyalty) return '';
    const saved = check.loyalty;
    const state = check.loyaltyCorrection?.state || check.loyaltyOperationState || saved.state;
    const pending = Boolean(check.loyaltyPending || pendingStates.has(state) || window.CashierLoyaltyCorrections?.receiptPending(check));
    const suffix = String(saved.cardSuffix || '').replace(/\D/g, '').slice(-4);
    const fullCode = /^\d{1,16}$/.test(String(saved.cardCode || '')) ? String(saved.cardCode) : '';
    const missing = count(saved.redeemMinor) === null || count(saved.earnMinor) === null;
    return '<div class="ji-loyalty"><div class="ji-loyalty-title">Бонусы' + (fullCode ? ' · карта ' + fullCode : suffix ? ' · карта •••• ' + suffix : '') + '</div>'
      + '<dl class="ji-bonus-values"><div><dt>Списано</dt><dd>' + money(saved.redeemMinor) + '</dd></div><div><dt>Начислено</dt><dd>' + money(saved.earnMinor) + '</dd></div></dl>'
      + (Number(saved.retainedEarnMinor || check.loyaltyCorrection?.forgivenMinor || saved.forgivenMinor || 0)>0 ? '<p class="ji-bonus-note">После правок у клиента оставлено '+money(saved.retainedEarnMinor || check.loyaltyCorrection?.forgivenMinor || saved.forgivenMinor)+' уже потраченных бонусов.</p>' : '')
      + (pending ? '<p class="ji-bonus-note" role="status">Ожидает сверки. Показаны последние сохранённые суммы.</p>'
        : missing ? '<p class="ji-bonus-note" role="status">Бонусные суммы не подтверждены. Нужна сверка с владельцем.</p>' : '')
      + '</div>';
  }

  function renderLoyaltySummary(json) {
    const target = document.getElementById('loyalty-stat-list');
    if (!target) return;
    const saved = json.loyaltySummary, legacy = json.retailDiscounts?.totals;
    const checks = saved ? count(saved.cardChecks) : count(legacy?.loyaltyChecks);
    const spent = saved ? count(saved.spentMinor) : count(legacy?.bonusRedeemed === undefined ? undefined : Math.round(Number(legacy.bonusRedeemed) * 100));
    const earned = saved ? count(saved.earnedMinor) : count(legacy?.bonusEarned === undefined ? undefined : Math.round(Number(legacy.bonusEarned) * 100));
    const pending = count(saved?.pendingCount), incomplete = Number(saved?.incompleteChecks || legacy?.incompleteChecks || 0);
    const activity=saved?.activity;
    const signedMoney=value=>Number.isSafeInteger(value) ? (value>0?'+':'')+new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(value/100)+' ₽' : '—';
    target.innerHTML = '<dl class="loyalty-summary-values"><div><dt>Чеки с картой</dt><dd>' + (checks === null ? '—' : checks) + '</dd></div>'
      + '<div><dt>Списано бонусами</dt><dd>' + money(spent) + '</dd></div><div><dt>Начислено бонусов</dt><dd>' + money(earned) + '</dd></div></dl>'
      + (pending > 0 ? '<p class="ji-bonus-note" role="status">Ожидают сверки: ' + pending + '. Незавершённые изменения ещё не включены в суммы.</p>' : '')
      + (checks === null || spent === null || earned === null || incomplete > 0 ? '<p class="ji-bonus-note" role="status">Часть бонусных данных требует сверки. Неизвестные суммы показаны как «—», не как ноль.</p>' : '')
      + (activity && Number(activity.changesCount)>0 ? '<p class="ji-bonus-note">Правок за период: '+Number(activity.changesCount)+' · отменено чеков: '+Number(activity.cancelledCount || 0)+'.<br>Изменение списаний: '+signedMoney(activity.spentAdjustmentMinor)+' · начислений: '+signedMoney(activity.earnedAdjustmentMinor)+'. Эти изменения показаны отдельно, не прибавлены к суммам чеков.'+(Number(activity.forgivenMinor)>0?'<br>У клиентов оставлено '+money(activity.forgivenMinor)+' уже потраченных бонусов.':'')+'</p>' : '');
  }

  function receiptLabel(check) {
    const number = String(check.receiptNumber || '');
    return /^[1-9]\d*$/.test(number) ? '№' + number : check.pending ? 'Новый чек' : 'Чек';
  }
  window.CashierReceiptDetails = Object.freeze({ quantity, quantityLabel, itemLabel, receiptLoyaltyHtml, renderLoyaltySummary, receiptLabel });
})();

/* Corrections of staff input mistakes. Separate durable identity; never the
 * ordinary offline queue and never a customer refund or payment transfer. */
(function () {
  'use strict';
  const allowedPays = ['Безналичный','Наличный','Перевод','Смешанная'];
  const state = { editing:null, pending:null, busy:false, quote:null, key:'', generation:0, timer:null, error:'', storageBlocked:false, targetCardCode:'', cardChanging:false, attaching:false, reading:false, redeemMinor:0, cardReady:false };
  let hooks, storageKey;
  const $ = id => document.getElementById(id);
  const money = value => Number.isSafeInteger(Number(value)) ? new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(Number(value)/100)+' ₽' : '—';
  function isPending() { return Boolean(state.pending || state.storageBlocked); }
  function isEditing() { return Boolean(state.editing); }
  function receiptPending(check) { return isPending() && (!state.pending || String(check.saleKey || '')===state.pending.saleKey); }
  function canChange(check) { return !isPending() && !state.busy && (!check.loyalty || (!check.pending && !check.loyaltyPending && !['prepared','sending','unknown','pending','reconciling'].includes(check.loyaltyCorrection?.state))); }
  function input(kind='edit',check=state.editing) {
    return { ...(kind==='edit' ? hooks.input() : {}), correction:true, kind,
      saleKey:String(check.saleKey || ''), num:String(check.num), expectedRevision:Number(check.revision || check.loyalty?.revision || 0),
      reason:kind==='edit' ? $('loyalty-correction-reason').value.trim() : '', ...(kind==='edit'?{redeemMinor:state.redeemMinor}:{}),
      ...(state.attaching?{attachCard:true,editReceipt:true,cardCode:state.targetCardCode,redeemMinor:state.redeemMinor}:kind==='edit'&&state.cardChanging?{cardChange:true,cardCode:state.targetCardCode}:{}) };
  }
  function note(message) { $('loyalty-correction-note').textContent=message; $('loyalty-correction-note').hidden=!message; }
  function invalidate() { clearTimeout(state.timer); state.generation++; state.quote=null; state.key=''; state.error=''; state.reading=false; }
  function remember(identity) {
    const serialized=JSON.stringify(identity); localStorage.setItem(storageKey,serialized);
    if(localStorage.getItem(storageKey)!==serialized) throw Error('Не удалось сохранить защиту от повторной правки. Чек не отправлен.');
    state.pending=identity;
  }
  function pendingNote(message) {
    $('loyalty-correction-pending').hidden=false;
    $('loyalty-correction-pending-note').textContent=message;
    $('loyalty-correction-status').disabled=state.busy || state.storageBlocked;
    hooks.lock(true);
  }
  function forget() { localStorage.removeItem(storageKey); state.pending=null; state.storageBlocked=false; $('loyalty-correction-pending').hidden=true; hooks.lock(false); }
  function canAttach(check){return Boolean(check&&!check.loyalty&&!check.pending&&!check.loyaltyPending&&check.saleKey&&allowedPays.includes(check.pay)&&canChange(check));}
  function hasAttachmentDraft(check){try{const d=JSON.parse(localStorage.getItem(storageKey+'_draft')||'null');return canAttach(check)&&d?.attaching===true&&d.saleKey===check.saleKey&&d.revision===Number(check.revision||0);}catch(_){return false;}}
  function beginAttach(check){
    if(!canAttach(check)||window.AnikinaLoyalty?.isPending())return false;
    if(window.AnikinaLoyalty&&!window.AnikinaLoyalty.clear())return false;
    state.redeemMinor=0;state.cardReady=false;state.editing=check;state.attaching=true;state.cardChanging=true;state.targetCardCode='';invalidate();$('loyalty-correction-reason').value='';
    try{const d=JSON.parse(localStorage.getItem(storageKey+'_draft')||'null');if(d?.attaching&&d.saleKey===check.saleKey&&d.revision===Number(check.revision||0)){state.targetCardCode=String(d.targetCardCode||'');state.cardReady=!!state.targetCardCode;state.redeemMinor=Number(d.redeemMinor||0);}}catch(_){}
    return true;
  }
  function beginEdit(check) {
    if(!check.loyalty || !canChange(check) || window.AnikinaLoyalty?.isPending()) return false;
    if(window.AnikinaLoyalty && !window.AnikinaLoyalty.clear()) return false;
    state.redeemMinor=Number(check.loyalty.redeemMinor||0);state.cardReady=true;state.editing=check; state.attaching=false;state.targetCardCode='';state.cardChanging=false;invalidate(); $('loyalty-correction-reason').value='';
    try {const d=JSON.parse(localStorage.getItem(storageKey+'_draft')||'null');if(d?.saleKey===check.saleKey&&d.revision===Number(check.revision||0)){
      state.targetCardCode=String(d.targetCardCode||'');state.cardChanging=!!d.cardChanging;state.redeemMinor=Number(d.redeemMinor??state.redeemMinor);state.cardReady=!state.cardChanging||!!state.targetCardCode;$('loyalty-correction-reason').value=String(d.reason||'');
    }}catch(_){}
    return true;
  }
  function cancelEdit() {
    if(isPending() || state.busy) return;
    state.editing=null;state.attaching=false; state.cardChanging=false;state.targetCardCode='';invalidate();localStorage.removeItem(storageKey+'_draft'); $('loyalty-correction-preview').hidden=true;
    hooks.cancelEdit(); hooks.refresh();
  }
  function clearEdit() { if(isPending()) return false; state.editing=null;state.attaching=false;state.cardChanging=false;state.targetCardCode='';invalidate(); return true; }
  async function staleRevision(error) {
    if(error?.code!=='LOYALTY_REVISION_CONFLICT' || isPending()) return false;
    state.editing=null;state.attaching=false; invalidate(); hooks.cancelEdit();
    await hooks.reload(); hooks.notify('Чек уже изменён на другом устройстве. Откройте его заново из журнала.'); hooks.refresh();
    return true;
  }
  function quoteValid(result) {
    return result && Number.isSafeInteger(result.totalMinor) && Number.isSafeInteger(result.dueMinor)
      && Number.isSafeInteger(result.redeemMinor) && Number.isSafeInteger(result.earnMinor);
  }
  function renderQuote() {
    const original=state.editing;
    if(!original) return;
    const before13=Math.round(original.sum*100),diff13=state.quote?state.quote.dueMinor-before13:0;
    $('loyalty-correction-title').textContent='Исправление '+window.CashierReceiptDetails.receiptLabel(original);
    const suffix=String(original.loyalty?.cardSuffix || '').replace(/\D/g,'').slice(-4);
    $('loyalty-correction-card').textContent=state.attaching?'Добавляем карту к оплаченному чеку. Проверьте расчёт перед сохранением.':state.cardChanging?'Замена карты. Проверьте сумму и бонусы.':'Карта '+String(original.loyalty.cardCode||original.loyalty.cardSuffix||'—')+'. Для замены выберите «Изменить карту».';
    if(diff13)$('loyalty-correction-card').textContent+=' Было '+money(before13)+' → '+money(state.quote.dueMinor)+' ('+(diff13>0?'+':'−')+money(Math.abs(diff13))+'). Сверьте оплату.';
    $('loyalty-correction-values').innerHTML=state.quote
      ? '<div><span>К оплате</span><strong>'+money(state.quote.dueMinor)+'</strong></div><div><span>Списано бонусами</span><strong>'+money(state.quote.redeemMinor)+'</strong></div><div><span>Начислено бонусов</span><strong>'+money(state.quote.earnMinor)+'</strong></div>'
      : '<p class="ji-bonus-note">'+(state.error?'Расчёт не подтверждён.':state.reading?'Проверяем новый расчёт…':'Проверьте данные чека и номер карты.')+'</p>';
    if(state.quote) {
      $('cart-total-label').textContent='Сумма чека'; $('total-sum').textContent=money(state.quote.totalMinor);
      hooks.renderPayment(state.quote.dueMinor/100);
    }
    note(state.error || (state.quote?.forgivenMinor>0 ? 'Уже потраченные клиентом бонусы не спишутся повторно: '+money(state.quote.forgivenMinor)+'. Это будет записано в истории правки.' : ''));
  }
  function update() {
    if(!hooks) return;
    $('loyalty-correction-preview').hidden=true;
    $('loyalty-panel').hidden=isPending();
    if(state.editing) {
      $('loyalty-payment').hidden=true;
      document.querySelectorAll('#pay-grid .pay-btn').forEach(button=>{button.hidden=!allowedPays.includes(button.textContent);});
      const payload=input(), key=JSON.stringify(payload);
      try{localStorage.setItem(storageKey+'_draft',JSON.stringify({saleKey:state.editing.saleKey,revision:Number(state.editing.revision||0),reason:payload.reason,cardChanging:state.cardChanging,targetCardCode:state.targetCardCode,attaching:state.attaching,redeemMinor:state.redeemMinor}));}catch(_){}
      if(key!==state.key && !isPending() && !state.busy) {
        clearTimeout(state.timer); const generation=++state.generation;
        state.key=key; state.quote=null; state.error='';
        if(payload.items?.length && allowedPays.includes(payload.pay)&&(!state.cardChanging||(state.cardReady&&window.AnikinaLoyalty.cardNumber(state.targetCardCode)))&&Number.isSafeInteger(state.redeemMinor)&&state.redeemMinor>=0) {state.reading=true;state.timer=setTimeout(async()=>{
          try {
            const result=await hooks.request('quote',payload);
            if(generation!==state.generation) return;
            if(!quoteValid(result)) throw Error('Сервер не подтвердил расчёт. Правка не отправлена.');
            state.quote=result;
          } catch(error) { if(generation===state.generation && !(await staleRevision(error))) state.error=error.message || 'Не удалось проверить правку. Повторите расчёт.'; }
          finally { if(generation===state.generation) {state.reading=false;hooks.refresh();} }
        },250);}
      }
      renderQuote();renderStandard();
      $('close-btn').disabled=isPending() || state.busy || !state.quote || !hooks.ready(state.quote.dueMinor/100);
      $('close-btn').textContent=state.busy ? 'Проверяем правку…' : 'Сохранить изменения';
    }
    if(isPending()) { hooks.lock(true); $('loyalty-correction-status').disabled=state.busy || state.storageBlocked; }
  }
  function complete(result) {
    const identity=state.pending;
    if(identity?.kind==='delete' && result.result?.deleted!==true) throw Error('Сервер не подтвердил удаление. Проверьте статус этой правки.');
    forget(); state.editing=null;state.attaching=false;state.cardChanging=false;state.targetCardCode='';localStorage.removeItem(storageKey+'_draft');invalidate(); $('loyalty-correction-preview').hidden=true;
    hooks.completed(result,identity); hooks.refresh();
  }
  async function reconcileAfterError(error) {
    try {
      const result=await hooks.request('status',state.pending.attachCard?{...state.pending,readOnly:true}:state.pending);
      if(result.state==='completed') { complete(result); return {state:'completed'}; }
      if(['not_found','cancelled','failed'].includes(result.state)) {
        forget(); if(await staleRevision(error)) return {state:'rejected',message:error.message};
        state.error=error.message || 'Сервер отклонил правку. Проверьте чек и повторите.';
        hooks.notify(state.error); hooks.refresh(); return {state:'rejected',message:state.error};
      }
    } catch (_) { /* The identity remains durable on response loss. */ }
    pendingNote((error.message ? error.message+' ' : '')+'Не создавайте второй чек. Проверьте статус этой правки.');
    return {state:'pending',message:'Результат пока не подтверждён. Проверьте статус этой правки.'};
  }
  async function send(kind,check,reason) {
    if(state.busy || isPending() || (!check?.loyalty&&!state.attaching) || !canChange(check)) return {state:'blocked',message:'Сначала завершите сверку текущей бонусной операции.'};
    state.busy=true; hooks.refresh();
    try {
      const payload=input(kind,check); if(kind==='delete') payload.reason=String(reason || '').trim();
      const quote=await hooks.request('quote',payload);
      if(!quoteValid(quote)) throw Error('Сервер не подтвердил расчёт. Чек не изменён.');
      const confirmation=state.attaching
        ? 'Сохранить изменения '+window.CashierReceiptDetails.receiptLabel(check)+'?\nКарта: '+state.targetCardCode+'\nСписать бонусами: '+money(quote.redeemMinor)+'\nК оплате: '+money(quote.dueMinor)+'\nНачислить: '+money(quote.earnMinor)
        : payload.cardChange
        ? 'Исправить карту в чеке '+window.CashierReceiptDetails.receiptLabel(check)+'?\nС карты '+String(check.loyalty.cardCode||check.loyalty.cardSuffix||'')+': снять '+money(quote.earnMinor)+' начисления'+(quote.redeemMinor?' и вернуть '+money(quote.redeemMinor)+' списания':'')+'\nНа карту '+state.targetCardCode+': начислить '+money(quote.earnMinor)+(quote.redeemMinor?' и списать '+money(quote.redeemMinor):'')+'\nДата чека сохраняется.'
        : 'Сохранить исправление '+window.CashierReceiptDetails.receiptLabel(check)+'?\nК оплате: '+money(Math.round(check.sum*100))+' → '+money(quote.dueMinor)+'\nНачисление: '+money(quote.earnMinor)+'\nДата и номер чека: сохраняются';
      if(kind==='edit' && !(await window.C31Confirm(confirmation+((state.attaching||state.cardChanging)&&quote.dueMinor!==Math.round(check.sum*100)?'\nБыло '+money(Math.round(check.sum*100))+' → '+money(quote.dueMinor)+'. Сверьте оплату.':''))))return {state:'cancelled'};
      const changeKey=crypto.randomUUID();
      const identity={saleKey:payload.saleKey,num:payload.num,changeKey,kind,correction:true,...(state.attaching?{attachCard:true}:{})};
      const request={...payload,changeKey,expectedRevision:Number(quote.expectedRevision ?? payload.expectedRevision),expectedTotalMinor:quote.totalMinor,...(state.attaching?{receiptFingerprint:quote.receiptFingerprint,expectedEarnMinor:quote.earnMinor,expectedDueMinor:quote.dueMinor}: {})};
      if(state.attaching)identity.attachmentRequest=request;
      remember(identity); invalidate();
      pendingNote(kind==='delete' ? 'Отменяем ошибочный чек и сверяем бонусы. Не создавайте повторное удаление.' : 'Исправляем чек и сверяем бонусы. Не создавайте второй чек.');
      try {
        const result=await hooks.request('checkout',request);
        if(result.state==='completed') { complete(result); return {state:'completed'}; }
        else { pendingNote('Правка ещё не подтверждена. Проверьте её статус. Старый чек пока сохранён.'); return {state:'pending'}; }
      } catch(error) { return await reconcileAfterError(error); }
    } catch(error) { if(!(await staleRevision(error))) { state.error=error.message || 'Не удалось проверить правку. Чек не изменён.'; hooks.notify(state.error); } return {state:'rejected',message:error.message || state.error}; }
    finally { state.busy=false; hooks.refresh(); }
  }
  async function submit() { if(state.editing) return send('edit',state.editing); }
  async function remove(check,reason) { return send('delete',check,reason); }
  async function checkStatus() {
    if(!state.pending || state.busy || state.storageBlocked) return;
    state.busy=true; $('loyalty-correction-status').disabled=true;
    try {
      const result=await hooks.request('status',state.pending);
      if(result.state==='completed') complete(result);
      else if(['not_found','cancelled','failed'].includes(result.state)) { forget(); hooks.notify('Правка не была проведена. Исходный чек сохранён.'); await hooks.reload(); }
      else pendingNote('Результат ещё не подтверждён. Исходный чек пока сохранён. Проверьте статус позже.');
    } catch(error) { pendingNote(error.message || 'Нет связи. Повторите проверку статуса.'); }
    finally { state.busy=false; hooks.refresh(); }
  }
  function init(options) {
    hooks=options; storageKey='omoti_'+options.point+'_loyalty_correction_pending_v1';
    $('loyalty-correction-retry').addEventListener('click',()=>{invalidate();hooks.refresh();});
    $('loyalty-correction-cancel').addEventListener('click',cancelEdit);
    $('loyalty-correction-status').addEventListener('click',checkStatus);
    $('loyalty-correction-reason').addEventListener('input',()=>hooks.refresh());
    $('comment-input').addEventListener('input',()=>{if(state.editing)hooks.refresh();});
    try {
      const saved=JSON.parse(localStorage.getItem(storageKey)||'null');
      if(saved!==null && (!saved || typeof saved.saleKey!=='string' || !saved.saleKey || typeof saved.num!=='string' || typeof saved.changeKey!=='string' || !/^[0-9a-f-]{36}$/i.test(saved.changeKey) || !['edit','delete'].includes(saved.kind))) throw Error('Invalid correction identity');
      if(saved) { state.pending=saved; pendingNote('Есть незавершённая правка бонусного чека. Проверьте статус, прежде чем продолжать.'); }
    } catch (_) { state.storageBlocked=true; pendingNote('Не удалось прочитать сохранённый статус правки. Не очищайте данные браузера: нужна сверка с владельцем.'); }
    update();
  }
  function view(){return {cardReady:state.cardReady,editing:state.editing,quote:state.quote,error:state.error,reading:state.reading,pending:isPending(),busy:state.busy,cardChanging:state.cardChanging,targetCardCode:state.targetCardCode,attaching:state.attaching,redeemMinor:state.redeemMinor};}
  function setCardTarget(number){if(isPending()||state.busy||!state.editing)return;state.cardChanging=true;state.cardReady=true;state.targetCardCode=String(number).replace(/\D/g,'').slice(0,16);invalidate();hooks.refresh();}
  function cancelCardChange(){if(isPending()||state.busy||state.attaching)return;state.cardChanging=false;state.targetCardCode='';invalidate();hooks.refresh();}

  function standardAction(action,value){
    if(!state.editing||state.busy||isPending())return;
    if(action==='input'){state.cardReady=false;state.targetCardCode=String(value).replace(/\D/g,'').slice(0,16);state.cardChanging=true;state.redeemMinor=0;}
    if(action==='select'){
      const code=window.AnikinaLoyalty.cardNumber(value);
      if(!code){state.error='Проверьте полный номер под штрихкодом карты.';renderStandard();return;}
      if(!state.attaching&&code===String(state.editing.loyalty?.cardCode||'')){state.cardChanging=false;state.targetCardCode='';state.cardReady=true;invalidate();hooks.refresh();return;}
      setCardTarget(code);return;
    }
    if(action==='redeem')state.redeemMinor=window.AnikinaLoyalty.cents(value);
    if(action==='max')state.redeemMinor=state.quote?.maximumMinor??0;
    if(action==='retry'){invalidate();hooks.refresh();return;}
    if(action==='clear'){
      if(state.attaching){clearEdit();localStorage.removeItem(storageKey+'_draft');window.AnikinaLoyalty.clear();hooks.refresh();return;}
      state.cardChanging=false;state.targetCardCode='';state.cardReady=true;state.redeemMinor=Number(state.editing.loyalty.redeemMinor||0);
    }
    invalidate();hooks.refresh();
  }
  function renderStandard(){
    if(!state.editing)return;
    const code=state.cardChanging?state.targetCardCode:String(state.editing.loyalty?.cardCode||''),q=state.quote,ready=!!code&&state.cardReady;
    const transfer=state.cardChanging&&!state.attaching;
    const blocked=state.busy||isPending(),status=state.error||(!Number.isSafeInteger(state.redeemMinor)?'Введите целое число бонусных рублей.':state.reading?'Проверяем бонусы…':!ready?'Введите номер карты.':'');
    $('loyalty-panel').classList.toggle('is-selected',ready&&!!q&&!q.registrationUnconfirmed);
    $('loyalty-panel').classList.toggle('is-unconfirmed',ready&&!!q?.registrationUnconfirmed);
    const foundName=window.AnikinaLoyalty.editName(state.editing,code);
    $('loyalty-card-summary').textContent=ready?(foundName?foundName+' · карта ':'Карта ')+code:'Мои Места · необязательно';
    $('loyalty-card-title').textContent=ready?(q?.registrationUnconfirmed?'Карта введена':'Карта выбрана'):'Карта клиента';
    if(document.activeElement!==$('loyalty-card'))$('loyalty-card').value=code;
    if(ready){$('loyalty-manual').hidden=false;$('loyalty-manual-toggle').setAttribute('aria-expanded','true');}
    $('loyalty-card-confirm').disabled=blocked||state.reading;$('loyalty-card-confirm').textContent=state.reading?'Проверяем…':'Найти';
    $('loyalty-scan').disabled=blocked;$('loyalty-clear').hidden=!ready;$('loyalty-clear').textContent=state.attaching?'Убрать карту':'Оставить исходную карту';
    $('loyalty-card-check')?.toggleAttribute('hidden',!ready);
    $('loyalty-status').textContent=status;$('loyalty-status').hidden=!status;
    $('loyalty-payment').hidden=!ready;
    $('loyalty-balance-text').textContent=q?money(q.cardBalanceMinor??q.balanceMinor):'—';
    $('loyalty-limit-value').textContent=q?money(q.maximumMinor):'—';
    $('loyalty-limit-text').textContent=transfer?'Замена карты переносит прежние бонусы. Изменить списание можно после сохранения замены.':q?.registrationUnconfirmed?'Для новой карты доступно начисление без списания.':'Не больше 30% суммы чека.';
    $('loyalty-max').disabled=blocked||transfer||!q||!q.maximumMinor||!!q.registrationUnconfirmed;
    $('loyalty-max').textContent=q?'Максимум · '+money(q.maximumMinor):'Максимум';
    $('loyalty-amount').disabled=blocked||transfer||!ready||!!q?.registrationUnconfirmed;
    if(document.activeElement!==$('loyalty-amount'))$('loyalty-amount').value=Number.isSafeInteger(state.redeemMinor)?String(state.redeemMinor/100):'';
    $('loyalty-due').textContent=q?money(q.dueMinor):'—';
    $('loyalty-earn').hidden=!q;$('loyalty-earn').textContent=q?'Начислим '+money(q.earnMinor):'';
    $('loyalty-preview-note').textContent=status;$('loyalty-preview-note').hidden=!status;
    $('loyalty-retry').hidden=!state.error;$('loyalty-rounding').hidden=!q?.roundingMinor;
    $('loyalty-personal-discount').hidden=true;
    if(q){$('total-sum').textContent=money(q.totalMinor);$('cart-total-label').textContent='Сумма чека';}
  }
  window.CashierLoyaltyCorrections=Object.freeze({standardAction,renderStandard,canAttach,hasAttachmentDraft,beginAttach,view,setCardTarget,cancelCardChange,init,update,beginEdit,clearEdit,cancelEdit,isPending,isEditing,receiptPending,canChange,submit,remove,checkStatus});
})();

/* Anikina loyalty. Only authenticated OMOTI API calls; no provider key in Pages.
 * Loyalty sales never enter the ordinary offline queue. A durable server intent
 * owns retries. The browser retains only the pending sale identity, never cards.
 * ZXing is loaded from the same site; camera frames stay in memory.
 */
(function () {
  'use strict';
  const CAP_PERCENT = 30;
  const PAYMENT_TYPES = ['Безналичный', 'Наличный', 'Перевод', 'Смешанная'];
  let PENDING_KEY = 'omoti_anikina_loyalty_pending_v1';
  const state = { card: '', cardHolderName: '', balance: null, scanning: false, generation: 0, stream: null, timer: null,
    revision: 0, lookup: false, lookupFailed: false, calculation: null, quoteKey: '', waitingKey: '', failedKey: '',
    quoteTimer: null, quoteError: '', pending: null, sending: false, storageBlocked: false, maximumSelected: false, priceBasis:null, registrationUnconfirmed:false };
  let decoderPromise, reader, fastReader, rowReader, decodeCanvas, lastFocus, hooks;
  const $ = id => document.getElementById(id);
  const rub = cents => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(cents / 100);
  function cardNumber(raw) {
    const text = String(raw).trim();
    // Keep the complete identifier; spaces on printed/copied cards are grouping only.
    if (!/^\d(?:[\d \u00a0\u202f]*\d)?$/.test(text)) return null;
    const digits = text.replace(/[ \u00a0\u202f]/g, '');
    return digits.length <= 16 && Number.isSafeInteger(Number(digits)) ? digits : null;
  }
  function cents(raw) {
    const text = String(raw).trim();
    if (!/^\d+$/.test(text)) return null;
    const value = Number(text) * 100;
    return Number.isSafeInteger(value) && value <= 100000000 ? value : null;
  }
  function quote(total, balance, requested) {
    const valid = [total, balance, requested].every(n => Number.isSafeInteger(n) && n >= 0);
    if (!valid || requested % 100) return null;
    const limit = Math.floor(Math.min(balance, Math.floor(total * CAP_PERCENT / 100)) / 100) * 100;
    return { limit, redeem: Math.min(requested, limit), due: Math.floor((total - Math.min(requested, limit))/100)*100, exceeded: requested > limit };
  }
  function eligible() { return !hooks.editing() && PAYMENT_TYPES.includes(hooks.payment()); }
  function canPrepare() { return !hooks.editing() && (!hooks.payment() || eligible()); }
  function isActive() { return !!(isPending() || state.card || $('loyalty-card').value.trim() || state.scanning || state.lookup); }
  function isPending() { return !!state.pending || state.storageBlocked; }
  function message(text) { $('loyalty-status').textContent = String(text||'').replace('«Повторить поиск»','«Найти карту»'); $('loyalty-status').hidden = !text; }
  function invalidate() {
    state.lookupController?.abort();state.lookupController=null;
    state.quoteController?.abort();state.quoteController=null;
    state.revision++; clearTimeout(state.quoteTimer); state.quoteTimer=null;
    state.calculation=null; state.quoteKey=''; state.waitingKey=''; state.failedKey=''; state.quoteError=''; state.quoteErrorCode=''; state.quoteShape=''; state.shown=null;
  }
  function validMoney(value) { return Number.isSafeInteger(value) && value >= 0; }
  function invalidRead(stage) {
    window.CashierConnection?.record?.({stage,phase:'error',code:'CASHIER_INVALID_RESPONSE'});
    return Object.assign(new Error('Сервер прислал неполный ответ. Повторите проверку карты.'),{code:'CASHIER_INVALID_RESPONSE'});
  }
  // The payment kind does not change card prices: a chosen Maximum survives picking the payment (no 0 → max flicker).
  function priceBasisKey() { return JSON.stringify([{ ...hooks.input(), pay:undefined },state.card,Math.round(hooks.total()*100)]); }
  // Promotion 10.11.2026: one check gets either the promotion discount or a bonus redemption.
  // The server reports the choice; without these fields (older server) nothing below changes.
  function promotionChoice(result) {
    return !!result && result.promotionExclusive===true && validMoney(result.redeemBasisTotalMinor)
      && validMoney(result.promotionDiscountMinor) && result.promotionDiscountMinor<=result.redeemBasisTotalMinor;
  }
  function promotionHint(result) {
    if (!promotionChoice(result)) return '';
    if (result.promotionWaived) return 'Скидка по акции −'+rub(result.promotionDiscountMinor)+' не применена: вместо неё списываются бонусы.';
    if (!validMoney(result.maximumMinor) || !result.maximumMinor) return '';
    return result.maximumMinor>result.promotionDiscountMinor
      ? 'Сейчас скидка по акции −'+rub(result.promotionDiscountMinor)+'. Бонусами можно списать до '+rub(result.maximumMinor)+' вместо неё.'
      : 'Сейчас скидка по акции −'+rub(result.promotionDiscountMinor)+' — выгоднее списания бонусов.';
  }
  // Before a payment is chosen the server still prices the check as «Безналичный» (the same prices for every
  // card payment), so the seller sees the confirmed sum at once. Closing still needs the chosen payment.
  const PREVIEW_PAY = 'Безналичный';
  function previewing() { return !hooks.editing() && !hooks.payment(); }
  function quoteInput() {
    // Learn the server cap before applying Maximum when the card changes price.
    const learned=state.priceBasis?.key===priceBasisKey();
    const input=hooks.input();
    const preview=previewing() ? { pay:PREVIEW_PAY, promotionId:typeof window.activePromotion==='function' ? (window.activePromotion(PREVIEW_PAY)?.id || '') : input.promotionId } : {};
    return { ...input, ...preview, cardCode:state.card, redeemMinor:state.maximumSelected&&!learned ? 0 : cents($('loyalty-amount').value || '0') };
  }
  function inputKey(input) { return JSON.stringify([input, Math.round(hooks.total()*100)]); }
  // The same check apart from the payment kind: card payments share prices, so the confirmed sums stay on screen.
  function quoteShape(input) { return JSON.stringify([{ ...input, pay:undefined, paymentBreakdown:undefined }, Math.round(hooks.total()*100)]); }
  function requestQuote(input,key) {
    const shape=quoteShape(input);
    state.quoteController?.abort();state.quoteController=null;
    state.waitingKey=key; const revision=++state.revision;
    clearTimeout(state.quoteTimer);
    state.quoteTimer=setTimeout(async () => {
      try {
        const controller=new AbortController();state.quoteController=controller;
        const result=await hooks.request('quote',input,{signal:controller.signal});
        if (revision!==state.revision || key!==inputKey(quoteInput())) return;
        if (!result || !['totalMinor','dueMinor','redeemMinor','balanceMinor','maximumMinor'].every(k=>validMoney(result[k]))
          || !(result.earnMinor===null || validMoney(result.earnMinor)) || typeof result.settlementEnabled!=='boolean'
          || !Number.isFinite(result.accrualPercent) || result.accrualPercent<0 || result.accrualPercent>100) throw invalidRead('quote');
        state.calculation=result; state.balance=result.balanceMinor; state.quoteKey=key; state.quoteShape=shape; state.quoteError='';
        state.priceBasis={key:priceBasisKey(),totalMinor:result.totalMinor,maximumMinor:result.maximumMinor,
          ...(promotionChoice(result)?{redeemBasisTotalMinor:result.redeemBasisTotalMinor,promotionTotalMinor:result.redeemBasisTotalMinor-result.promotionDiscountMinor}:{})};
      } catch(error) {
        if (revision!==state.revision) return;
        state.failedKey=key; state.quoteErrorCode=error.code; state.quoteError=error.message || 'Не удалось рассчитать бонусы.';
      } finally {
        if (revision===state.revision) { state.quoteController=null;state.waitingKey=''; hooks.refresh(); }
      }
    },250);
  }
  function update() {
    if (!hooks) return;
    if(hooks.editing()&&window.CashierLoyaltyCorrections?.isEditing()){window.CashierLoyaltyCorrections.renderStandard();return;}
    $('loyalty-clear').textContent='Убрать карту';
    // A confirmed card narrows payment choices. Never discard a pending financial intent.
    if (!isPending() && hooks.paymentOptions?.(state.card ? PAYMENT_TYPES : null)) {
      invalidate(); hooks.refresh(); return;
    }
    const basketTotal = Math.max(0, Math.round(hooks.total() * 100));
    const basis=state.priceBasis?.key===priceBasisKey() ? state.priceBasis : null;
    const total = basis && Number.isSafeInteger(basis.totalMinor) ? basis.totalMinor : basketTotal;
    const promo = basis && validMoney(basis.redeemBasisTotalMinor) && validMoney(basis.promotionTotalMinor) ? basis : null;
    const limitTotal = promo ? promo.redeemBasisTotalMinor : total;
    const maximum = state.card && canPrepare() ? quote(limitTotal,state.balance,0) : null;
    // Keep the explicit "maximum" choice within the new cap after a price/promotion change.
    // Manually entered redemption is never silently changed.
    if (state.maximumSelected && maximum && !isPending()) $('loyalty-amount').value=String(maximum.limit/100);
    const amount = cents($('loyalty-amount').value || '0');
    let local = maximum && amount!==null ? quote(limitTotal,state.balance,amount) : null;
    if (local && promo && amount===0) local = { ...local, due: Math.floor(promo.promotionTotalMinor/100)*100 };
    const input=quoteInput(), key=inputKey(input);
    // During a promotion the phone cannot know the server's choice: show only confirmed sums, let the server judge the cap.
    const promoContext=!!input.promotionId, promoUnknown=promoContext && !promo;
    const canQuote=state.card && (eligible() || previewing()) && total>0 && local && (!local.exceeded || promoUnknown) && !state.pending && !state.lookup && !state.refreshingContext;
    if(canQuote && key!==state.quoteKey && key!==state.waitingKey && key!==state.failedKey) requestQuote(input,key);
    const checked=canQuote && state.quoteKey===key ? state.calculation : null;
    // Display only: while a payment change is re-confirmed, keep the confirmed sums (closing still waits for «checked»).
    const shown=checked || (canQuote && state.calculation && state.quoteShape && state.quoteShape===quoteShape(input) ? state.calculation : null);
    state.shown=shown;
    $('loyalty-card-summary').textContent=state.card
      ? (state.cardHolderName ? state.cardHolderName+' · карта' : 'Карта')+' '+state.card
      : 'Мои Места · необязательно';
    $('loyalty-panel').classList.toggle('is-selected',!!state.card&&!state.registrationUnconfirmed);
    $('loyalty-panel').classList.toggle('is-unconfirmed',!!state.card&&state.registrationUnconfirmed);
    if($('loyalty-card-title')) $('loyalty-card-title').textContent=state.card ? state.registrationUnconfirmed ? 'Карта введена — проверим при покупке' : 'Карта выбрана' : 'Карта клиента';
    if($('loyalty-card-check')) $('loyalty-card-check').toggleAttribute('hidden',!state.card||state.registrationUnconfirmed);
    $('loyalty-clear').hidden=!isActive() || !!state.pending;
    $('loyalty-scan').disabled=state.lookup || !!state.pending || hooks.busy();
    $('loyalty-card-confirm').disabled=state.lookup || !!state.pending;
    $('loyalty-card-confirm').textContent=state.lookup ? 'Проверяем…' : state.lookupFailed ? 'Повторить поиск' : 'Найти';
    $('loyalty-payment').hidden=!state.card || total===0;
    $('cart-total-label').textContent=state.card ? 'Сумма чека' : 'К оплате';
    const limitValue=$('loyalty-limit-value');
    $('loyalty-balance-text').textContent=state.registrationUnconfirmed ? 'Бонусы пока недоступны' : state.balance===null ? '' : (limitValue ? '' : 'На карте ')+rub(Math.floor(state.balance/100)*100);
    if(limitValue) limitValue.textContent=maximum && !promoUnknown ? rub(maximum.limit) : '—';
    $('loyalty-limit-text').textContent=state.registrationUnconfirmed ? 'Первую покупку можно провести без списания. Карта будет проверена при покупке.' : maximum ? (limitValue ? (promo ? 'Не больше 30% суммы чека.' : 'Не больше 30% суммы после акции.') : 'Можно списать до '+rub(maximum.limit)+(promo ? ' · не больше 30% суммы чека' : ' · не больше 30% после акции')) : '';
    $('loyalty-max').textContent=maximum && !promoUnknown ? 'Максимум · '+rub(maximum.limit) : 'Максимум';
    $('loyalty-max').disabled=!maximum || promoUnknown || total===0 || !!state.pending || state.registrationUnconfirmed;
    $('loyalty-amount').disabled=!canPrepare() || !!state.pending || state.registrationUnconfirmed;
    // Cached HTML from checkout1 has no new hook/label; retain its safe payment guard.
    const dueLabel=$('loyalty-due-label');
    if(dueLabel) dueLabel.textContent='К оплате';
    $('loyalty-due').textContent=shown ? rub(shown.dueMinor) : promoContext ? '—' : local && !local.exceeded ? rub(local.due) : '—';
    $('loyalty-earn').hidden=!shown || shown.earnMinor===null;
    $('loyalty-earn').textContent=shown && shown.earnMinor!==null ? 'Начислим '+rub(shown.earnMinor)+' · '+shown.accrualPercent+'% от оплаты деньгами, округляем вверх' : '';
    const personal=$('loyalty-personal-discount');
    if(personal) {
      const personalText=shown && Number(shown.personalDiscount)>0 ? 'Скидка карты '+Number(shown.personalDiscount)+'% учтена в сумме чека.' : '';
      const promoText=promotionHint(shown);
      personal.hidden=!(personalText||promoText);
      personal.textContent=personalText||promoText;
    }
    if(shown) $('total-sum').textContent=rub(shown.totalMinor);
    $('loyalty-rounding').hidden=!shown || !shown.roundingMinor;
    const note=!canPrepare() ? 'Для этой операции бонусы недоступны. Уберите карту.'
      : amount===null ? 'Введите целое число бонусных рублей, например 50.'
      : local?.exceeded ? 'Сумма выше лимита. Уменьшите её или нажмите «Максимум».'
      : state.quoteError && state.failedKey===key ? state.quoteError
      : checked && !checked.settlementEnabled ? 'Проведение бонусных покупок ещё не включено.'
      : canQuote && !shown ? 'Проверяем расчёт…' : local?.exceeded && promoUnknown ? 'Проверяем расчёт…' : '';
    state.inputIssue=state.card && (amount===null || local?.exceeded) ? note : '';
    state.cardIssue=checked && !checked.settlementEnabled ? note : '';
    state.paymentIssue=checked && hooks.paymentIssue?.(checked.dueMinor/100)
      ? 'Проверьте обе суммы. Сверьте итог с суммой к оплате после бонусов.' : '';
    $('loyalty-preview-note').textContent=note; $('loyalty-preview-note').hidden=!note;
    $('loyalty-retry').hidden=!(state.quoteError && state.failedKey===key);
    if (isActive()) {
      const due=checked ? checked.dueMinor/100 : null;
      if (due!==null) hooks.renderPayment(due);
      $('close-btn').disabled=!!state.pending || state.sending || state.lookup || state.scanning || state.refreshingContext || hooks.busy()
        || !checked || !checked.settlementEnabled || !hooks.ready(due);
    }
    if(isPending()) hooks.lock(true);
  }
  function clear() {
    hidePhone();phoneEdit=null;
    if(isPending()) return false;
    stopCamera(); invalidate(); state.submitError='';state.inputIssue=''; state.card = ''; state.cardHolderName=''; state.balance=null; state.lookup=false; state.lookupFailed=false; state.maximumSelected=false; state.priceBasis=null; state.registrationUnconfirmed=false;
    $('loyalty-card').value=''; $('loyalty-amount').value='0';
    $('loyalty-manual').hidden=false; $('loyalty-manual-toggle').setAttribute('aria-expanded','true');
    message('');
    return true;
  }
  let hidePhone=()=>{},phoneEdit=null;
  function entryState(){
    const input=$('loyalty-card'),manual=$('loyalty-manual'),edit=window.CashierLoyaltyCorrections?.view?.();
    if(!input||!manual||manual.hidden||manual.classList.contains('phone-open')||!input.value.trim())return '';
    if(edit?.editing ? edit.cardReady : state.card&&state.card===cardNumber(input.value))return '';
    return (edit?.editing?edit.reading:state.lookup)?'Проверяем…':'Найти карту';
  }
  function syncEntry(){
    const b=document.querySelector('#c31-card-sheet .k-done');if(!b)return;
    const mode=entryState(),text=mode||'Готово';
    if(b.textContent!==text)b.textContent=text;
    b.disabled=mode==='Проверяем…';
  }
  function confirmEntry(){
    const mode=entryState();if(!mode)return false;
    if(mode==='Найти карту'){
      $('loyalty-card').blur();
      $('loyalty-card-confirm').click();
    }
    syncEntry();return true;
  }
  function enablePhone(point){
    window.addEventListener('keydown',e=>{
      if(e.target!==$('loyalty-card')||e.key!=='Enter')return;
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)confirmEntry();
    },true);
    window.addEventListener('input',e=>{if(e.target===$('loyalty-card'))queueMicrotask(syncEntry)},true);

    const manual=$('loyalty-manual'),label=manual.querySelector('label'),row=$('loyalty-card').parentElement;
    const style=document.createElement('style');
    style.textContent=`
#loyalty-manual #loyalty-card-confirm{display:none!important}
#loyalty-manual .loyalty-inline{grid-template-columns:1fr!important}
#loyalty-manual #loyalty-card{width:100%;flex:1}
#loyalty-panel .loyalty-heading{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 8px;align-items:start}
#loyalty-panel .loyalty-heading #loyalty-clear{grid-area:2/1/3/3;justify-self:start;min-height:36px;padding:4px 0}
#loyalty-panel .loyalty-heading .k-x{grid-area:1/2}
#loyalty-panel #loyalty-card-summary{overflow-wrap:anywhere}
#loyalty-manual .phone-switch{display:flex;align-items:center;justify-content:space-between;gap:4px;margin:0 0 5px}
#loyalty-manual .phone-switch label{margin:0;line-height:1.2}
#loyalty-manual #phone-toggle{display:block;color:inherit;background:var(--k-soft,#f3f2ef);border:0;border-radius:10px;font:inherit;font-weight:650;font-size:13px;min-height:40px;padding:8px 12px;white-space:nowrap;cursor:pointer}
#loyalty-manual #phone-toggle:active{opacity:.6}
#loyalty-manual.phone-open>.loyalty-inline,#loyalty-manual [hidden]{display:none!important}
#loyalty-manual .phone-entry{display:flex;align-items:center;gap:8px;background:white;border:2px solid #171717;border-radius:14px;padding:0 11px;color:#171717;font-size:18px;font-weight:700}
#loyalty-manual #phone-digits{min-width:0;flex:1;height:48px;padding:0;background:transparent;border:0;outline:none;box-shadow:none;color:inherit;font:inherit}
#loyalty-manual .phone-entry:focus-within{border-color:#d28300}
#loyalty-manual #phone-info{font-size:13px;line-height:1.4;margin:6px 0 0}
`;
    document.head.append(style);
    const head=document.createElement('div');head.className='phone-switch';manual.insertBefore(head,row);head.append(label);
    head.insertAdjacentHTML('beforeend','<button type="button" id="phone-toggle" aria-pressed="false">По телефону</button>');
    manual.insertAdjacentHTML('beforeend','<div id="phone-box" hidden><div class="phone-entry"><span>+7</span><input id="phone-digits" type="tel" inputmode="numeric" autocomplete="off" placeholder="10 цифр" aria-label="Телефон после +7" aria-describedby="phone-info"></div><p id="phone-info" role="status" hidden></p></div>');
    const toggle=$('phone-toggle'),box=$('phone-box'),field=$('phone-digits'),info=$('phone-info'),oldLabel=label.textContent;
    let pending=null;
    const note=text=>{info.hidden=!text;info.textContent=text};
    const stop=()=>{if(pending){clearTimeout(pending.timer);pending.controller.abort();pending=null}};
    hidePhone=()=>{
      stop();field.value='';note('');if(box.hidden)return;
      box.hidden=true;manual.classList.remove('phone-open');toggle.textContent='По телефону';toggle.setAttribute('aria-pressed','false');
      label.textContent=oldLabel;label.htmlFor='loyalty-card';syncEntry();
    };
    const locked=()=>isPending()||hooks.busy()||state.sending||state.lookup||state.scanning||window.CashierLoyaltyCorrections?.isPending?.();
    toggle.onclick=()=>{
      if(!box.hidden){hidePhone();$('loyalty-card').focus();return}
      if(locked())return;
      box.hidden=false;manual.classList.add('phone-open');toggle.textContent='По карте';toggle.setAttribute('aria-pressed','true');
      label.textContent='Телефон клиента';label.htmlFor='phone-digits';syncEntry();field.focus();
    };
    const corr=()=>window.CashierLoyaltyCorrections?.view?.();
    const normalize=raw=>{
      if(!/^[+\d\s()–—-]*$/.test(raw))return '';
      let digits=raw.replace(/\D/g,'');
      if(raw.includes('+')&&(!/^\s*\+7/.test(raw)||digits.length!==11||raw.split('+').length!==2))return '';
      if(digits.length===11&&/^[78]/.test(digits))digits=digits.slice(1);
      return digits;
    };
    const fallback='Карта не определена. Введите номер карты или покажите QR-код.';
    const failed='Не удалось проверить телефон. Введите номер карты или попробуйте ещё раз.';
    async function lookup(digits){
      if(locked()||box.hidden)return;
      const task={controller:new AbortController()},editing=corr()?.editing,previous=$('loyalty-card').value;
      const current=()=>pending===task&&!box.hidden&&!manual.hidden&&!locked()&&corr()?.editing===editing&&$('loyalty-card').value===previous&&field.value===digits&&!!field.getClientRects().length;
      pending=task;note('Ищем карту…');
      task.timer=setTimeout(()=>{if(task===pending){stop();note(failed)}},6500);
      try{
        const token=await cashierToken();
        if(!current())return;
        const response=await fetch('https://orders.omoti.ru/b2c-api/b2c/cashier/'+point+'/loyalty/card?by=phone',{
          method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
          body:JSON.stringify({phone:'+7'+digits}),cache:'no-store',redirect:'error',signal:task.controller.signal
        });
        if(!response.ok)throw Error();
        const result=await response.json();if(!current())return;
        const code=typeof result.cardCode==='string'?cardNumber(result.cardCode):null;
        if(!result.ok||!code){note(fallback);return}
        note('Проверяем карту…');
        const card=await hooks.request('card',{cardCode:code},{signal:task.controller.signal});
        if(!current())return;
        if(card.registrationUnconfirmed||String(card.cardCode)!==code||!validMoney(card.balanceMinor)){note(fallback);return}
        field.blur();hidePhone();
        if(editing)phoneEdit={editing,code,name:typeof card.cardHolderName==='string'?card.cardHolderName.trim().slice(0,200):''};
        await acceptCard(code,false,'0',card);
      }catch(error){if(current())note(['CARD_NOT_FOUND','LOYALTY_CARD_NOT_FOUND'].includes(error?.code)?fallback:failed)}
      finally{if(pending===task)stop()}
    }
    function changed(){
      stop();note('');
      const digits=normalize(field.value);
      if(digits.length>10||(!digits&&field.value.trim())){field.value='';note('Введите 10 цифр после +7.');return}
      if(field.value!==digits)field.value=digits;
      if(digits.length===10)void lookup(digits);
    }
    field.oninput=changed;
    field.onpaste=e=>{
      const text=e.clipboardData?.getData('text');if(!text)return;
      if(text.replace(/\D/g,'').length>=10){e.preventDefault();field.value=text;changed()}
    };
    field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!pending)changed()}};
    $('loyalty-card').addEventListener('input',hidePhone);
    $('registration-qr-open')?.addEventListener('click',hidePhone);
    $('loyalty-clear').addEventListener('click',hidePhone);
    window.addEventListener('pagehide',hidePhone);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)hidePhone()});
  }

  async function acceptCard(raw,fromScan=false,redeem='0',verified=null) {
    hidePhone();
    if(hooks.editing()&&window.CashierLoyaltyCorrections?.isEditing()){const code=cardNumber(raw);if(code)window.CashierLoyaltyCorrections.standardAction('select',code);return !!code;}
    if(state.pending || hooks.busy()) return false;
    const value = cardNumber(raw);
    if (!value) { message('Нужен цифровой номер карты. Проверьте цифры под штрихкодом.'); return false; }
    invalidate(); const revision=state.revision;
    state.card=''; state.cardHolderName=''; state.balance=null; state.lookup=true; state.lookupFailed=false; state.maximumSelected=false; state.priceBasis=null; state.registrationUnconfirmed=false; $('loyalty-card').value=value; $('loyalty-amount').value=String(redeem);
    message(fromScan ? 'Считан номер '+value+'. Проверяем карту…' : 'Проверяем карту…'); hooks.refresh();
    try {
      const controller=new AbortController();state.lookupController=controller;
      const result=verified||await hooks.request('card',{cardCode:value},{signal:controller.signal});
      if(revision!==state.revision) return false;
      if (!validMoney(result?.balanceMinor)) throw invalidRead('card');
      state.card=value; state.balance=result.balanceMinor;
      state.registrationUnconfirmed=result.registrationUnconfirmed===true;
      state.cardHolderName=typeof result.cardHolderName==='string' ? result.cardHolderName.trim().slice(0,200) : '';
      $('loyalty-manual').hidden=true; $('loyalty-manual-toggle').setAttribute('aria-expanded','false');
      message(''); return true;
    } catch(error) {
      if(revision===state.revision) {
        state.lookupFailed=true;
        // Keep the full scanned value visible for correction, without logging it.
        $('loyalty-manual').hidden=false;
        $('loyalty-manual-toggle').setAttribute('aria-expanded','true');
        message(error.code==='LOYALTY_CARD_NOT_FOUND'
          ? '«Мои Места» не нашли карту '+value+'. Сверьте полный номер с картой. Если он совпадает, нужна проверка карты в «Моих Местах».'
          : error.message || 'Не удалось проверить карту. Повторите или уберите карту.');
      }
      return false;
    } finally { if(revision===state.revision) {state.lookupController=null;state.lookup=false; hooks.refresh();} }
  }

  // Only user input is durable. Balances and quotes always come from a fresh read.
  function draftInput() { return {number:$('loyalty-card').value.slice(0,64),redeem:$('loyalty-amount').value.slice(0,20)}; }
  function restoreDraft(saved) {
    if(isPending() || !saved || typeof saved.number!=='string') return;
    const raw=saved.number.slice(0,64);
    if(!raw) return;
    $('loyalty-card').value=raw;
    $('loyalty-manual').hidden=false; $('loyalty-manual-toggle').setAttribute('aria-expanded','true');
    const redeem=typeof saved.redeem==='string' ? saved.redeem.slice(0,20) : '0';
    if(cardNumber(raw)) acceptCard(raw,false,redeem);
    else { message('Номер из черновика восстановлен. Дополните и проверьте его.'); hooks.refresh(); }
  }
  function readState() {
    const key=inputKey(quoteInput());
    const error=!isPending() && !state.lookup
      ? state.lookupFailed ? $('loyalty-status').textContent : state.failedKey===key ? state.quoteError : '' : '';
    const entered=$('loyalty-card').value.trim();
    const unverified=!!entered && !state.card && !state.lookup && !state.scanning;
    // Read-only recovery is an explicit action, never permission to submit a sale.
    const recoverable=!isPending() && !state.sending && !state.lookup && !state.scanning && !state.refreshingContext && !hooks.editing();
    const action=recoverable ? error || unverified ? cardNumber(entered) ? 'retry' : 'card' : state.inputIssue ? 'amount' : state.cardIssue ? 'review' : state.paymentIssue ? 'mixed' : '' : '';
    const actionLabel=action==='mixed'?'Проверить оплату':action==='review'?'Открыть карту':action==='amount'?'Проверить списание':action==='card'?'Исправить номер карты':unverified&&!error?'Проверить карту':'Повторить проверку';
    return {waiting:state.lookup || Boolean(state.waitingKey) || Boolean(state.refreshingContext),error,
      action,actionLabel,needsConfirmation:recoverable && unverified && !error,
      message:(state.lookupFailed&&error?.includes('Не удалось получить ответ по карте')?'Нет ответа по карте. Проверьте связь.':error) || state.inputIssue || state.cardIssue || state.paymentIssue || state.submitError || (unverified ? cardNumber(entered)
        ? 'Номер карты введён, но ещё не проверен. Нажмите «Проверить карту».'
        : 'Проверьте номер карты: нужны только цифры.' : '')};
  }
  async function retryRead() {
    if(isPending() || state.sending || state.lookup || state.refreshingContext || hooks.busy()) return;
    if(state.quoteErrorCode==='PROMOTION_CLIENT_UPDATE_REQUIRED' && hooks.refreshReadContext) {
      const revision=state.revision;state.refreshingContext=true;hooks.refresh();
      try { await hooks.refreshReadContext(); }
      catch (_) { /* Keep the old failure until the next explicit retry. */ }
      finally {state.refreshingContext=false;}
      if(revision!==state.revision || isPending()) {hooks.refresh();return;}
    }
    if(state.card) { invalidate(); hooks.refresh(); }
    else acceptCard($('loyalty-card').value);
  }
  function cancelLookup() {
    hidePhone();
    if(!state.lookup||isPending()||state.sending)return false;
    invalidate();state.lookup=false;state.lookupFailed=true;
    message('Поиск остановлен. Нажмите «Повторить поиск» или уберите карту.');
    hooks.refresh();return true;
  }
  function pendingMessage(text,canCancel=false) {
    $('loyalty-pending').hidden=false; $('loyalty-pending-message').textContent=text;
    $('loyalty-cancel-attempt').hidden=!canCancel;
  }
  function rememberPending(payload) {
    const identity={saleKey:payload.saleKey,num:String(payload.num)};
    localStorage.setItem(PENDING_KEY,JSON.stringify(identity));
    if(localStorage.getItem(PENDING_KEY)!==JSON.stringify(identity)) throw Error('Не удалось сохранить защиту от повтора. Покупка не отправлена.');
    state.pending=identity;
  }
  function forgetPending() {
    localStorage.removeItem(PENDING_KEY); state.pending=null; state.sending=false;
    $('loyalty-pending').hidden=true; hooks.lock(false);
  }
  function finish(result) {
    // Keep the identity if clearing storage fails; repeated status is read/reconcile only.
    forgetPending(); clear(); hooks.completed(result); hooks.refresh();
  }
  async function submit() {
    if(state.pending || state.sending || hooks.busy() || $('close-btn').disabled) return;
    const input=quoteInput(), key=inputKey(input), calculation=state.calculation;
    if(!calculation || state.quoteKey!==key || !calculation.settlementEnabled) return;
    const payload={...hooks.buildPayload(),cardCode:state.card,redeemMinor:input.redeemMinor,expectedTotalMinor:calculation.totalMinor};
    try { rememberPending(payload); state.submitError=''; } catch(error) { state.submitError='Не удалось сохранить защиту от повтора на телефоне. Покупка не отправлена. Не очищайте данные кассы; сообщите владельцу.';message(state.submitError);window.CashierConnection?.record?.({stage:'checkout',phase:'error',code:'LOCAL_STORAGE_WRITE_FAILED'});hooks.refresh();return; }
    state.sending=true; invalidate(); hooks.lock(true);
    pendingMessage('Проводим покупку. Не закрывайте кассу и не создавайте второй чек.');
    try {
      const result=await hooks.request('checkout',payload);
      if(result.state==='completed') finish(result);
      else pendingMessage('Нужно подтвердить результат покупки. Нажмите «Проверить статус».');
    } catch(error) {
      if(error.code==='LOYALTY_CARD_NOT_REGISTERED') {
        // This typed rejection guarantees no purchase at the provider. Use a
        // fresh receipt identity after the staff corrects the card number.
        const rejected=state.pending; forgetPending(); clear(); hooks.discardIdentity(rejected);
        $('loyalty-manual').hidden=false; $('loyalty-manual-toggle').setAttribute('aria-expanded','true');
        message('Карта не зарегистрирована. Проверьте полный номер или уберите карту, чтобы провести обычный чек. Чек и бонусы не изменены.');
      } else pendingMessage(error.message || 'Связь прервалась. Не создавайте второй чек — проверьте статус.');
    }
    finally {state.sending=false; $('loyalty-check-status').disabled=false; hooks.refresh();}
  }
  async function acknowledgeSavedStatus() {
    if(!state.pending || state.sending || state.storageBlocked) return;
    const identity=state.pending;
    state.sending=true; $('loyalty-check-status').disabled=true;
    try {
      const result=await hooks.request('status',{...identity,readOnly:true});
      if(state.pending!==identity || result.readOnly!==true) return;
      if(result.state==='completed') finish(result);
      else if(result.state==='cancelled') {forgetPending(); clear(); hooks.discardIdentity(identity); hooks.refresh();}
      // Unknown/prepared/confirmed/not_found remain blocked and user-controlled.
    } catch(_) { /* Keep the identity and explicit status button on any failure. */ }
    finally {state.sending=false; $('loyalty-check-status').disabled=state.storageBlocked; hooks.refresh();}
  }
  async function checkStatus() {
    if(!state.pending || state.sending) return;
    state.sending=true; $('loyalty-check-status').disabled=true;
    try {
      const result=await hooks.request('status',state.pending);
      if(result.state==='completed') finish(result);
      else if(result.state==='cancelled') {const identity=state.pending;forgetPending(); clear(); hooks.discardIdentity(identity); hooks.refresh();}
      else if(['not_found','prepared'].includes(result.state)) pendingMessage('Покупка ещё не отправлена в «Мои Места». Можно безопасно вернуться к чеку.',true);
      else pendingMessage('Результат пока не подтверждён. Не повторяйте покупку; проверьте статус позже или обратитесь к владельцу.');
    } catch(error) {pendingMessage(error.message || 'Нет связи. Повторите проверку статуса.');}
    finally {state.sending=false; $('loyalty-check-status').disabled=false; hooks.refresh();}
  }
  async function cancelAttempt() {
    if(!state.pending || state.sending) return;
    state.sending=true; $('loyalty-cancel-attempt').disabled=true;
    try {
      const result=await hooks.request('cancel',state.pending);
      if(result.state==='completed') finish(result);
      else if(result.state==='cancelled') {const identity=state.pending;forgetPending(); clear(); hooks.discardIdentity(identity); hooks.refresh();}
    } catch(error) {pendingMessage(error.message || 'Не удалось отменить попытку. Проверьте статус.');}
    finally {state.sending=false; $('loyalty-cancel-attempt').disabled=false; hooks.refresh();}
  }
  function loadDecoder() {
    if (window.ZXing) return Promise.resolve(window.ZXing);
    if (decoderPromise) return decoderPromise;
    decoderPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = './vendor/zxing-0.23.0.min.js';
      const timeout = setTimeout(() => { script.remove(); decoderPromise = null; reject(new Error('decoder')); }, 15000);
      script.onload = () => { clearTimeout(timeout); resolve(window.ZXing); };
      script.onerror = () => { clearTimeout(timeout); script.remove(); decoderPromise = null; reject(new Error('decoder')); };
      document.head.appendChild(script);
    });
    return decoderPromise;
  }
  // Rotation is explicit: the sample client card has a vertical Code 128 barcode.
  function decodeRows(ctx,width,height) {
    // CODE128 is one-dimensional. Read a few native-detail lines, not a whole
    // luminance matrix. Per-line threshold also handles a dim screen/low contrast.
    const ZX=window.ZXing;
    rowReader ||= new ZX.Code128Reader();
    let plausible=false;
    const pixels=ctx.getImageData(0,0,width,height).data;
    for(const fraction of [.5,.42,.58,.35,.65,.2,.8]) {
      const y=Math.min(height-1,Math.round(height*fraction));
      const luminance=new Uint8Array(width);let low=255,high=0;
      for(let x=0;x<width;x++) {
        const p=(y*width+x)*4,value=(pixels[p]*3+pixels[p+1]*4+pixels[p+2])>>>3;
        luminance[x]=value;low=Math.min(low,value);high=Math.max(high,value);
      }
      if(high-low<24) continue;
      for(const level of [.5,.42,.58,.3,.7]) {
        const threshold=low+(high-low)*level,row=new ZX.BitArray(width);let transitions=0,previous=false;
        for(let x=0;x<width;x++) {
          const black=luminance[x]<threshold;
          if(black) row.set(x);
          if(black!==previous) transitions++;
          previous=black;
        }
        // A CODE128 has many alternating bars. A wrong orientation/blank image
        // must not invoke the expensive full-matrix decoder on each center pass.
        if(transitions<16) continue;
        plausible=true;
        for(let direction=0;direction<2;direction++) {
          if(direction) row.reverse();
          try {return {value:rowReader.decodeRow(y,row,null).getText(),plausible:true};} catch(_) { /* Try the next line/threshold/direction. */ }
        }
      }
    }
    return {value:null,plausible};
  }
  function decodeFrame(source, rotate, centerOnly = false, skew = 0) {
    const ZX = window.ZXing;
    if (!reader) {
      reader = new ZX.MultiFormatReader();
      reader.setHints(new Map([[ZX.DecodeHintType.POSSIBLE_FORMATS, [ZX.BarcodeFormat.CODE_128]], [ZX.DecodeHintType.TRY_HARDER, true]]));
      fastReader = new ZX.MultiFormatReader();
      fastReader.setHints(new Map([[ZX.DecodeHintType.POSSIBLE_FORMATS, [ZX.BarcodeFormat.CODE_128]]]));
    }
    const w = source.videoWidth || source.naturalWidth || source.width;
    const h = source.videoHeight || source.naturalHeight || source.height;
    if (!w || !h) return null;
    // Keep native barcode detail in the aim area; periodically search the whole frame too.
    const side = Math.round(Math.min(w, h) * .8);
    const cw = centerOnly ? side : w, ch = centerOnly ? side : h;
    const scale = Math.min(1, (centerOnly ? 1600 : 1440) / Math.max(cw, ch));
    const sw = Math.round(cw * scale), sh = Math.round(ch * scale);
    const canvas = decodeCanvas || (decodeCanvas = document.createElement('canvas'));
    canvas.width = rotate ? sh : sw; canvas.height = rotate ? sw : sh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    // Correct modest hand-held tilt without discarding native barcode detail.
    // The centered crop and white margins keep CODE128 quiet zones intact.
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.translate(canvas.width/2,canvas.height/2);
    ctx.rotate((rotate ? Math.PI/2 : 0)+skew*Math.PI/180);
    ctx.drawImage(source, (w - cw) / 2, (h - ch) / 2, cw, ch, -sw/2, -sh/2, sw, sh);
    const rowResult=decodeRows(ctx,canvas.width,canvas.height);
    if(rowResult.value) return rowResult.value;
    if(centerOnly && !rowResult.plausible) return null;
    const activeReader = centerOnly ? fastReader : reader;
    try {
      const bitmap = new ZX.BinaryBitmap(new ZX.HybridBinarizer(new ZX.HTMLCanvasElementLuminanceSource(canvas)));
      return activeReader.decodeWithState(bitmap).getText();
    } catch (_) { return null; } finally { activeReader.reset(); }
  }
  let correctionScan=null,correctionScanError=null;
  function cameraFailure(text){const show=correctionScanError;closeCamera();if(show)show(text);else message(text);}
  function stopCamera() {
    correctionScan=null;correctionScanError=null;
    state.generation++; state.scanning = false;
    clearTimeout(state.timer); state.timer = null;
    if (state.stream) state.stream.getTracks().forEach(track => track.stop());
    state.stream = null;
    const video = $('loyalty-video');
    if (video) { video.onresize = null; video.pause(); video.srcObject = null; }
    if ($('loyalty-camera-guide')) $('loyalty-camera-guide').hidden = true;
    if (decodeCanvas) { decodeCanvas.width = 0; decodeCanvas.height = 0; }
    const dialog = $('loyalty-camera');
    if (dialog && dialog.open) dialog.close();
  }
  function closeCamera() { stopCamera(); hooks.refresh(); if (lastFocus) lastFocus.focus(); }
  async function startCamera() {
    if (state.scanning || hooks.busy() || state.pending || state.lookup) return;
    lastFocus = document.activeElement;
    const dialog = $('loyalty-camera');
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !dialog.showModal) {
      cameraFailure('Камера недоступна. Откройте кассу в Safari или Chrome либо введите номер карты.'); return;
    }
    state.scanning = true; const generation = ++state.generation;
    dialog.showModal(); $('loyalty-camera-note').textContent = 'Открываем камеру. Разрешите доступ, если браузер спросит.';
    hooks.refresh();
    try {
      await loadDecoder();
      if (generation !== state.generation) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      if (generation !== state.generation) { stream.getTracks().forEach(track => track.stop()); return; }
      state.stream = stream;
      const video = $('loyalty-video'); video.srcObject = stream; await video.play();
      if (generation !== state.generation) return;
      // Optional enhancement: unsupported/rejected focus settings must never stop scanning.
      try {
        const track = stream.getVideoTracks()[0];
        if (track.getCapabilities?.().focusMode?.includes('continuous')) {
          Promise.resolve(track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] })).catch(() => {});
        }
      } catch (_) { /* Camera defaults remain usable. */ }
      const alignGuide = () => {
        const w = video.videoWidth, h = video.videoHeight;
        if (!w || !h) return;
        const side = Math.min(w, h) * .8, guide = $('loyalty-camera-guide');
        $('loyalty-camera-view').style.setProperty('--camera-ratio', w / h);
        guide.style.width = (side / w * 100) + '%'; guide.style.height = (side / h * 100) + '%'; guide.hidden = false;
      };
      video.onresize = alignGuide; alignGuide();
      // One bounded pass per video frame. Search tilt in both barcode orientations,
      // with occasional full-frame recovery; repeat the successful mode to confirm.
      const modes=[[false,true,0],[true,true,0],[false,false,0],[true,false,0],
        [false,true,-12],[true,true,-12],[false,true,12],[true,true,12],
        [false,true,-24],[true,true,-24],[false,true,24],[true,true,24]];
      const started = Date.now(); let attempt = 0, previous = '', hits = 0, matchedAt = 0, preferred = null, lastFrame = -1, guidanceShown=false;
      $('loyalty-camera-note').textContent = 'Поместите весь штрихкод в рамку. Если изображение размыто, немного отодвиньте телефон.';
      const scan = () => {
        if (generation !== state.generation) return;
        if (Date.now() - started > 45000) { cameraFailure('Штрихкод не распознан. Попробуйте ещё раз или введите номер карты.'); return; }
        if(!hits && !guidanceShown && Date.now()-started>4000) {
          guidanceShown=true;
          $('loyalty-camera-note').textContent='Выровняйте штрихкод и держите его целиком в рамке. Если он размыт, немного отодвиньте телефон.';
        }
        // One decode per pass yields to the UI. Reuse the successful orientation for confirmation.
        if (video.readyState < 2 || video.currentTime === lastFrame) { state.timer = setTimeout(scan, 100); return; }
        lastFrame = video.currentTime;
        const mode = preferred !== null && Date.now() - matchedAt < 1500 ? preferred : attempt++ % modes.length;
        const value = decodeFrame(video,...modes[mode]);
        if (value && cardNumber(value)) {
          hits = value === previous && Date.now() - matchedAt < 1500 ? hits + 1 : 1;
          previous = value; matchedAt = Date.now(); preferred = mode;
          $('loyalty-camera-note').textContent='Штрихкод найден — удержите телефон на месте.';
          if (hits >= 2) { const receiver=correctionScan;closeCamera();if(receiver)receiver(value);else acceptCard(value,true);return; }
        }
        state.timer = setTimeout(scan, 100);
      };
      scan();
    } catch (error) {
      if (generation !== state.generation) return;
      cameraFailure(error.name === 'NotAllowedError' ? 'Доступ к камере запрещён. Разрешите его в настройках браузера или введите номер вручную.'
        : error.name === 'NotFoundError' ? 'Камера не найдена. Введите номер карты вручную.'
        : error.message === 'decoder' ? 'Не удалось загрузить сканер. Проверьте интернет и повторите или введите номер вручную.'
        : 'Не удалось открыть камеру. Закройте другое приложение с камерой и повторите или введите номер вручную.');
    }
  }
  function init(options) {
    hooks = options;
    // Preserve the Anikina key for existing pending purchases. Other cashiers
    // keep their own identities even on the same browser/provider POS.
    const point=options.point || 'anikina';
    if (!['anikina','novogodnyaya','sovetskaya'].includes(point)) throw Error('Unknown loyalty cashier');
    enablePhone(point);
    PENDING_KEY='omoti_'+point+'_loyalty_pending_v1';
    $('loyalty-panel').hidden = false;
    // Card scanning removed (owner, 10.11.2026): the number is typed, the entry field is open from the start.
    $('loyalty-scan').hidden=true; $('loyalty-manual-toggle').hidden=true;
    $('loyalty-manual').hidden=false; $('loyalty-manual-toggle').setAttribute('aria-expanded','true');
    $('loyalty-camera-close').addEventListener('click', closeCamera);
    $('loyalty-camera').addEventListener('cancel', event => { event.preventDefault(); closeCamera(); });
    $('loyalty-clear').addEventListener('click', () => { clear(); hooks.refresh(); });
    $('loyalty-card-confirm').addEventListener('click', () => acceptCard($('loyalty-card').value));
    $('loyalty-card').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); acceptCard(event.target.value); } });
    $('loyalty-card').addEventListener('input', () => {
      invalidate(); state.card = ''; state.cardHolderName=''; state.balance=null; state.lookup=false; state.lookupFailed=false; state.maximumSelected=false; state.priceBasis=null; state.registrationUnconfirmed=false; $('loyalty-amount').value = '0';
      message(''); hooks.refresh();
    });
    $('loyalty-manual-toggle').addEventListener('click', () => {
      const open=$('loyalty-manual').hidden;
      $('loyalty-manual').hidden=!open; $('loyalty-manual-toggle').setAttribute('aria-expanded',String(open));
      if(open) $('loyalty-card').focus();
    });
    $('loyalty-amount').addEventListener('input', () => {state.maximumSelected=false; invalidate(); hooks.refresh();});
    $('loyalty-retry').addEventListener('click', () => {invalidate(); hooks.refresh();});
    $('loyalty-max').addEventListener('click', () => {
      const basis=state.priceBasis?.key===priceBasisKey() ? state.priceBasis : null;
      const total=basis ? (validMoney(basis.redeemBasisTotalMinor) ? basis.redeemBasisTotalMinor : basis.totalMinor) : Math.round(hooks.total()*100);
      const result = quote(total, state.balance, 0);
      if (!canPrepare() || isPending() || !state.card || !result) return;
      state.maximumSelected=true; $('loyalty-amount').value = String(result.limit / 100); invalidate(); hooks.refresh();
    });
    $('loyalty-check-status').addEventListener('click',checkStatus);
    $('loyalty-cancel-attempt').addEventListener('click',cancelAttempt);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && state.scanning) closeCamera();
      if (!document.hidden) acknowledgeSavedStatus();
    });
    window.addEventListener('online',acknowledgeSavedStatus);
    window.addEventListener('pagehide', stopCamera);
    try {
      const saved=JSON.parse(localStorage.getItem(PENDING_KEY) || 'null');
      if(saved !== null && (!saved || typeof saved.saleKey!=='string' || !saved.saleKey || typeof saved.num!=='string' || !saved.num)) throw Error('Invalid saved identity');
      if(saved) {
        state.pending={saleKey:saved.saleKey,num:saved.num};
        pendingMessage('Есть незавершённая бонусная покупка. Сначала проверьте её статус.');
        hooks.lock(true);
      }
    } catch (_) {
      state.storageBlocked=true;
      pendingMessage('Не удалось прочитать сохранённый статус покупки. Не очищайте данные браузера: сначала нужна сверка с владельцем.');
      $('loyalty-check-status').disabled=true;
      hooks.lock(true);
    }
    update();
    if(state.pending) acknowledgeSavedStatus();
  }
  function dockSummary() {
    const shown=state.card ? state.shown : null;
    if (!shown) return null;
    const promotion=promotionChoice(shown) && !shown.promotionWaived;
    return { redeemMinor: validMoney(shown.redeemMinor) ? shown.redeemMinor : 0,
      discountMinor: promotion ? shown.promotionDiscountMinor : 0, percent: promotion ? Number(shown.promotionDiscountPercent) || null : null };
  }
  function preorderQuote() {
    const input=quoteInput(), q=state.calculation;
    if(!state.card || !q || state.quoteKey!==inputKey(input) || !q.settlementEnabled ||
       q.redeemMinor!==input.redeemMinor || state.lookup || state.refreshingContext ||
       state.scanning || state.sending || isPending()) return null;
    return {cardNumber:state.card, expectedTotalMinor:q.totalMinor, dueMinor:q.dueMinor, bonus:q.redeemMinor/100};
  }
  window.AnikinaLoyalty = Object.freeze({ confirmEntry,syncEntry,editName:(c,code)=>phoneEdit?.editing===c&&phoneEdit.code===code?phoneEdit.name:'', init, preorderQuote, dockSummary, update, clear, draftInput, restoreDraft, readState, retryRead, cancelLookup, stopCamera, isActive, isPending, submit, cardNumber, cents, quote, decodeFrame, loadDecoder, scanForCorrection(){} });
})();
