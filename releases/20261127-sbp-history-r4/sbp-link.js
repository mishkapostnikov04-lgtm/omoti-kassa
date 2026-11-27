/* OMOTI · Аникина · вкладка «Оплата»: ссылка на оплату через СБП (торговый эквайринг Т-Банка).
   Отдельный модуль: если он не загрузится, вкладка остаётся скрытой, касса работает как раньше.
   Ключ банка только на сервере; касса отправляет сумму и читает ссылку/статус.
   Кассир отправляет ссылку на страницу заказа ОМОТИ. QR-код на кассе содержит ссылку банка. */
(function () {
  'use strict';
  var API = 'https://orders.omoti.ru/b2c-api/cashier-sbp/';
  var POINT = 'anikina';
  var CACHE_KEY = 'omoti_anikina_sbp_links_v1';
  var POLL_MS = 5000;
  var POLL_LIMIT_MS = 30 * 60 * 1000;
  var LIST_REFRESH_MS = 15000;
  var RETRY_MS = [3000, 10000, 30000, 60000];
  var screen = document.getElementById('screen-pay');
  var tabBtn = document.getElementById('tab-pay');
  if (!screen || !tabBtn || typeof window.fetchWithTimeout !== 'function') return;

  var STATUS = {
    creating: ['Создаём ссылку…', 'wait'],
    waiting: ['Ждём оплату', 'wait'],
    paid: ['Оплачено', 'ok'],
    declined: ['Не оплачено', 'bad'],
    failed: ['Ссылка не создана', 'bad'],
    cancelled: ['Отменена', 'bad'],
  };
  var ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';
  var RELOAD = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.2 6"/><path d="M20 4v7h-7"/></svg>';

  var current = null;
  var pending = null; // {requestId, amount, comment}: повтор того же запроса после сбоя сети
  var links = [];
  var today = null;
  var returnPosition = null;
  var historyRows = new Map();
  var listRevision = 0; // Запоздалый список не должен отменять более свежее изменение.
  var pollTimer = null, pollStarted = 0, listTimer = null, retryStep = 0;
  var busy = false, listLoading = false, confirmAction = '';

  screen.innerHTML =
    '<div class="k-head"><div><h2>Оплата</h2><small>Ссылка для клиента · СБП</small></div>' +
      '<div class="c31-head-actions"><button class="k-chip k-chip--icon" id="sbp-refresh" type="button" aria-label="Обновить список">' + RELOAD + '</button></div></div>' +
    '<div class="k-list sbp-body">' +
      '<form class="k-card sbp-form" id="sbp-form" novalidate>' +
        '<label class="k-label" for="sbp-amount">Сумма вместе с доставкой, ₽</label>' +
        '<input class="k-field k-field--money" id="sbp-amount" inputmode="decimal" autocomplete="off" placeholder="0 ₽" maxlength="12">' +
        '<label class="k-label" for="sbp-comment">Комментарий <span class="sbp-muted">(необязательно)</span></label>' +
        '<input class="k-field" id="sbp-comment" autocomplete="off" maxlength="200" placeholder="Например: Анна, доставка">' +
        '<p class="k-status k-status--err" id="sbp-form-error" role="alert" hidden></p>' +
        '<button class="k-btn k-btn--amber" id="sbp-create" type="submit">Создать ссылку</button>' +
      '</form>' +
      '<button class="k-chip sbp-back" id="sbp-back" type="button" hidden>← Назад к ссылкам</button>' +
      '<section class="k-card sbp-result" id="sbp-result" aria-live="polite" hidden>' +
        '<div class="sbp-result__top"><b class="sbp-amount" id="sbp-result-amount"></b><span class="sbp-badge" id="sbp-result-status"></span></div>' +
        '<p class="sbp-muted" id="sbp-result-comment" hidden></p>' +
        '<div id="sbp-result-link-box" hidden>' +
          '<div id="sbp-customer-actions" hidden>' +
          '<input class="k-field sbp-link" id="sbp-result-link" readonly aria-label="Ссылка на оплату">' +
          '<button class="k-btn" id="sbp-copy" type="button">Скопировать для клиента</button>' +
          '<button class="k-btn k-btn--light" id="sbp-share" type="button" hidden>Отправить…</button>' +
          '<textarea class="k-field" id="sbp-manual-copy" aria-label="Сообщение для клиента" rows="3" readonly hidden></textarea></div>' +
          '<div class="sbp-qr" id="sbp-qr" aria-label="QR-код для оплаты"></div>' +
          '<p class="k-status k-status--info sbp-note" id="sbp-note"></p>' +
        '</div>' +
        '<p class="k-status sbp-paid" id="sbp-result-paid" hidden></p>' +
        '<p class="k-status k-status--err" id="sbp-result-error" hidden></p>' +
        '<button class="k-btn k-btn--amber" id="sbp-receipt" type="button" hidden>Пробить чек</button>' +
        '<div class="sbp-actions"><button class="k-btn k-btn--light" id="sbp-check" type="button">Проверить оплату</button>' +
        '<button class="k-btn k-btn--light" id="sbp-new" type="button">Новая ссылка</button></div>' +
        '<button class="k-btn k-btn--danger-outline sbp-wide" id="sbp-cancel" type="button" hidden>Отменить ссылку</button>' +
        '<button class="k-btn k-btn--danger-outline sbp-wide" id="sbp-hide" type="button" hidden>Удалить из списка</button>' +
      '</section>' +
      '<p class="k-status k-status--warn" id="sbp-list-error" role="status" hidden></p>' +
      '<div class="sbp-today" id="sbp-today" hidden></div>' +
      '<div class="k-card__title sbp-history-title" id="sbp-history-title" hidden>Последние ссылки</div>' +
      '<div class="sbp-history" id="sbp-history"></div>' +
    '</div>';

  function $(id) { return document.getElementById(id); }
  function money(v) { var n = Number(v), whole = Math.round(n * 100) % 100 === 0; return n.toLocaleString('ru-RU', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }) + ' ₽'; }
  function time(v) { var d = new Date(v); return isNaN(d) ? '' : d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  function clock(v) { var d = new Date(v); return isNaN(d) ? '' : d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); }
  function show(el, text) { el.textContent = text || ''; el.hidden = !text; }
  function customerUrl(link) {
    if (!link || link.status !== 'waiting') return '';
    var match = /^https:\/\/orders\.omoti\.ru\/pay\/anikina\/#([1-9]\d*)\.[A-Za-z0-9_-]{43}$/.exec(link.customerUrl || '');
    return match && match[1] === String(link.id) ? link.customerUrl : '';
  }
  function clientText(link) {
    var url = customerUrl(link);
    return url ? 'Оплата заказа ОМОТИ — ' + money(link.amount).replace(/[\u00a0\u202f]/g, ' ') + '\n' + url : '';
  }
  function selectClientText(text) {
    if (!text || text !== clientText(current)) return;
    var manual = $('sbp-manual-copy');
    manual.value = text; manual.hidden = false; manual.focus(); manual.select();
    $('sbp-copy').textContent = 'Скопируйте выделенное сообщение';
  }
  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  function parseAmount(text) {
    var s = String(text || '').replace(/[\s₽]/g, '').replace(',', '.');
    if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return null;
    var n = Number(s);
    return n >= 10 && n <= 1000000 ? n : null;
  }
  function readCache() { try { var c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); return c && Array.isArray(c.links) ? c : null; } catch (e) { return null; } }
  function writeCache() { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), links: links, today: today })); } catch (e) {} }

  var OFFLINE = 'Нет связи с сервером. Проверьте интернет.';
  async function api(path, options) {
    var res;
    try { res = await window.fetchWithTimeout(API + path, Object.assign({ cache: 'no-store' }, options || {}), 20000); }
    catch (e) { throw new Error(e && e.stage && /[а-я]/i.test(e.message) ? e.message : OFFLINE); } // «Failed to fetch», timeout
    var data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok || !data || !data.ok) throw Object.assign(new Error((data && data.error) || 'Сервер не ответил. Проверьте интернет и попробуйте ещё раз.'), { data: data });
    return data;
  }
  function post(path, body) {
    return api(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ point: POINT }, body)) });
  }

  function renderQr(url) {
    var box = $('sbp-qr');
    box.innerHTML = '';
    if (!url || typeof window.qrcode !== 'function') { box.hidden = true; return; }
    try {
      var qr = window.qrcode(0, 'M'); qr.addData(url); qr.make();
      box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      box.hidden = false;
    } catch (e) { box.hidden = true; }
  }

  function resetConfirm() {
    confirmAction = '';
    $('sbp-cancel').textContent = 'Отменить ссылку';
    $('sbp-hide').textContent = 'Удалить из списка';
  }

  function renderCurrent() {
    var box = $('sbp-result');
    $('sbp-form').hidden = Boolean(current);
    box.hidden = !current;
    $('sbp-back').hidden = !current;
    if (!current) return;
    var st = STATUS[current.status] || ['', 'wait'], s = current.status;
    $('sbp-result-amount').textContent = money(current.amount);
    var badge = $('sbp-result-status'); badge.textContent = st[0]; badge.dataset.tone = st[1];
    show($('sbp-result-comment'), current.comment);
    var hasLink = Boolean(current.url) && s === 'waiting';
    $('sbp-result-link-box').hidden = !hasLink;
    var url = customerUrl(current);
    if ($('sbp-result-link').value !== url) {
      $('sbp-result-link').value = url;
      $('sbp-manual-copy').hidden = true;
      $('sbp-manual-copy').value = '';
      $('sbp-copy').textContent = 'Скопировать для клиента';
    }
    var qr = $('sbp-qr'), bankUrl = hasLink ? current.url : '';
    if (qr.dataset.url !== bankUrl) { renderQr(bankUrl); qr.dataset.url = bankUrl; }
    $('sbp-customer-actions').hidden = !url;
    $('sbp-share').hidden = !(url && navigator.share);
    $('sbp-note').textContent = url ? 'Отправьте сообщение клиенту. Когда придёт оплата, здесь появится «Оплачено» и кнопка «Пробить чек».' : 'Чтобы получить ссылку для клиента, обновите список при подключении к интернету.';
    show($('sbp-result-paid'), s === 'paid' ? 'Оплата получена' + (current.paidAt ? ' · ' + time(current.paidAt) : '') + '. Осталось пробить чек и выбрать вкусы.' : '');
    if (!$('sbp-result-error').dataset.sticky) {
      show($('sbp-result-error'), s === 'failed' ? current.message : s === 'declined' ? 'Клиент не оплатил или срок ссылки истёк. Создайте новую ссылку.' : s === 'cancelled' ? 'Ссылка отменена — оплатить по ней больше нельзя.' : '');
    }
    $('sbp-receipt').hidden = s !== 'paid';
    $('sbp-check').hidden = s !== 'waiting';
    $('sbp-new').className = s === 'waiting' ? 'k-btn k-btn--light' : s === 'paid' ? 'k-btn k-btn--light' : 'k-btn';
    $('sbp-cancel').hidden = s !== 'waiting';
    $('sbp-hide').hidden = s === 'waiting' || s === 'creating';
  }

  function renderToday() {
    var box = $('sbp-today');
    if (!today || current) { box.hidden = true; return; }
    box.hidden = false;
    box.textContent = today.count ? 'Сегодня оплачено по ссылкам: ' + today.count + ' · ' + money(today.amount) : 'Сегодня оплат по ссылкам ещё не было';
  }

  function byCreation(a, b) {
    return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) || Number(b.id) - Number(a.id);
  }

  function setText(el, value) {
    if (el.textContent !== value) el.textContent = value;
  }

  var scroller = screen.querySelector('.k-list');

  function renderHistory() {
    var list = $('sbp-history');
    var ids = new Set(links.map(function (link) { return link.id; }));
    var anchor, anchorTop;
    if (!current && !list.hidden && scroller.scrollTop > 0 && screen.classList.contains('active')) {
      var viewportTop = scroller.getBoundingClientRect().top;
      anchor = Array.from(list.children).find(function (row) {
        return ids.has(Number(row.dataset.id)) && row.getBoundingClientRect().bottom > viewportTop;
      });
      if (anchor) anchorTop = anchor.getBoundingClientRect().top;
    }
    historyRows.forEach(function (row, id) {
      if (!ids.has(id)) { row.remove(); historyRows.delete(id); }
    });
    var next = list.firstElementChild;
    links.forEach(function (link) {
      var row = historyRows.get(link.id);
      if (!row) {
        row = document.createElement('button');
        row.type = 'button'; row.className = 'sbp-row'; row.dataset.id = link.id;
        row.innerHTML = '<span class="sbp-row__main"><b></b><small></small></span><span class="sbp-badge"></span>';
        row.onclick = function () {
          var index = links.findIndex(function (item) { return item.id === link.id; });
          if (index < 0) return;
          returnPosition = { id: link.id, index: index, top: row.getBoundingClientRect().top - scroller.getBoundingClientRect().top };
          openDetails(links[index]);
        };
        historyRows.set(link.id, row);
      }
      setText(row.querySelector('b'), money(link.amount));
      setText(row.querySelector('small'), time(link.createdAt) + (link.comment ? ' · ' + link.comment : ''));
      var st = STATUS[link.status] || ['', 'wait'];
      var badge = row.querySelector('.sbp-badge');
      setText(badge, st[0]);
      if (badge.dataset.tone !== st[1]) badge.dataset.tone = st[1];
      if (row !== next) list.insertBefore(row, next);
      next = row.nextElementSibling;
    });
    list.hidden = Boolean(current) || !links.length;
    $('sbp-history-title').hidden = list.hidden;
    renderToday();
    if (anchor) scroller.scrollTop += anchor.getBoundingClientRect().top - anchorTop;
  }

  function upsert(link) {
    var index = links.findIndex(function (item) { return item.id === link.id; });
    if (index === -1 || links[index].status !== link.status) listRevision++;
    if (index === -1) { links.push(link); links.sort(byCreation); }
    else links[index] = link;
    writeCache();
  }

  function setCurrent(link) {
    current = link;
    delete $('sbp-result-error').dataset.sticky;
    resetConfirm();
    renderCurrent(); renderHistory(); schedulePoll(true);
  }

  function openDetails(link) {
    setCurrent(link);
    scroller.scrollTop = 0;
    $('sbp-back').focus({ preventScroll: true });
  }

  function backToHistory() {
    var position = returnPosition;
    var id = position ? position.id : current && current.id;
    returnPosition = null;
    setCurrent(null);
    var row = historyRows.get(id);
    if (!row && position && links.length) row = historyRows.get(links[Math.min(position.index, links.length - 1)].id);
    if (row) {
      if (position) scroller.scrollTop += row.getBoundingClientRect().top - scroller.getBoundingClientRect().top - position.top;
      else row.scrollIntoView({ block: 'nearest' });
      row.focus({ preventScroll: true });
    } else {
      scroller.scrollTop = 0;
      $('sbp-create').focus({ preventScroll: true });
    }
  }

  function visible() { return screen.classList.contains('active') && !document.hidden; }
  function schedulePoll(restart) {
    clearTimeout(pollTimer);
    if (restart) pollStarted = Date.now();
    if (!current || current.status !== 'waiting' || Date.now() - pollStarted > POLL_LIMIT_MS) return;
    pollTimer = setTimeout(function () { if (visible()) checkStatus(false); else schedulePoll(false); }, POLL_MS);
  }
  // Список обновляется сам, пока вкладка открыта и есть неоплаченные ссылки (статусы проверяет сервер).
  function scheduleList(delay) {
    clearTimeout(listTimer);
    var waiting = links.some(function (l) { return l.status === 'waiting' || l.status === 'creating'; });
    if (delay == null && !waiting) return;
    listTimer = setTimeout(function () { if (visible()) loadList(true); else scheduleList(delay); }, delay == null ? LIST_REFRESH_MS : delay);
  }

  async function checkStatus(manual) {
    if (!current) return;
    var id = current.id, statusAtRequest = current.status;
    if (manual) { $('sbp-check').disabled = true; $('sbp-check').textContent = 'Проверяем…'; }
    try {
      var data = await post('status', { id: id });
      var known = links.find(function (link) { return link.id === id; });
      if (!known || known.status !== statusAtRequest) return;
      upsert(data.link);
      if (current && current.id === id) {
        current = data.link;
        if (manual) show($('sbp-result-error'), '');
        renderCurrent();
      }
      renderHistory();
      if (known.status !== data.link.status) loadList(true); // итог дня и статусы в списке
    } catch (e) {
      if (manual && current && current.id === id) show($('sbp-result-error'), e.message);
    } finally {
      if (manual) { $('sbp-check').disabled = false; $('sbp-check').textContent = 'Проверить оплату'; }
      schedulePoll(false);
    }
  }

  async function loadList(quiet) {
    if (listLoading) return;
    listLoading = true;
    var revision = listRevision;
    var btn = $('sbp-refresh'); btn.disabled = true; btn.setAttribute('aria-busy', 'true');
    try {
      var data = await api('links?point=' + POINT);
      if (revision !== listRevision) { scheduleList(0); return; }
      links = (data.links || []).sort(byCreation); today = data.today || null; retryStep = 0;
      writeCache();
      if (current) {
        var fresh = links.find(function (link) { return link.id === current.id; });
        if (fresh) current = fresh;
        else backToHistory();
      }
      show($('sbp-list-error'), '');
      renderCurrent(); renderHistory(); schedulePoll(false); scheduleList();
    } catch (e) {
      var cache = readCache();
      if (!links.length && cache) { links = cache.links.sort(byCreation); today = cache.today || null; renderCurrent(); renderHistory(); }
      var delay = RETRY_MS[Math.min(retryStep, RETRY_MS.length - 1)]; retryStep++;
      show($('sbp-list-error'), e.message + (cache ? ' Показан список от ' + clock(cache.savedAt) + '.' : '') + ' Повторим через ' + Math.round(delay / 1000) + ' с.');
      scheduleList(delay);
      if (!quiet) btn.focus();
    } finally {
      listLoading = false; btn.disabled = false; btn.removeAttribute('aria-busy');
    }
  }

  async function cancelCurrent() {
    if (!current || current.status !== 'waiting') return;
    if (confirmAction !== 'cancel') { confirmAction = 'cancel'; $('sbp-cancel').textContent = 'Точно отменить? Нажмите ещё раз'; return; }
    var btn = $('sbp-cancel'), id = current.id; btn.disabled = true; btn.textContent = 'Отменяем…';
    try {
      var data = await post('cancel', { id: id });
      upsert(data.link);
      if (current && current.id === id) {
        current = data.link;
        if (!data.cancelled && data.link.status === 'paid') { $('sbp-result-error').dataset.sticky = '1'; show($('sbp-result-error'), 'Клиент уже оплатил — ссылка не отменена.'); }
      }
    } catch (e) {
      if (e.data && e.data.link) upsert(e.data.link);
      if (current && current.id === id) {
        if (e.data && e.data.link) current = e.data.link;
        $('sbp-result-error').dataset.sticky = '1'; show($('sbp-result-error'), e.message);
      }
    } finally {
      btn.disabled = false; resetConfirm(); renderCurrent(); renderHistory(); schedulePoll(false);
    }
  }

  async function hideCurrent() {
    if (!current) return;
    if (confirmAction !== 'hide') {
      confirmAction = 'hide';
      $('sbp-hide').textContent = current.status === 'paid' ? 'Оплаченная ссылка. Удалить из списка?' : 'Точно удалить? Нажмите ещё раз';
      return;
    }
    var btn = $('sbp-hide'), id = current.id; btn.disabled = true; btn.textContent = 'Удаляем…';
    try {
      await post('hide', { id: id });
      listRevision++;
      links = links.filter(function (l) { return l.id !== id; }); writeCache();
      if (current && current.id === id) backToHistory();
      else renderHistory();
      loadList(true);
    } catch (e) {
      if (current && current.id === id) {
        $('sbp-result-error').dataset.sticky = '1'; show($('sbp-result-error'), e.message);
      }
    } finally { btn.disabled = false; resetConfirm(); }
  }

  // «Пробить чек»: Касса с оплатой «Безналичный» и комментарием; вкусы выбирает продавец.
  function startReceipt() {
    if (!current || current.status !== 'paid') return;
    var locked = document.querySelector('[data-loyalty-locked],[data-correction-locked],[data-c31-saving-inert]') || (typeof editNum !== 'undefined' && editNum); // editNum — общая переменная кассы (правка старого чека)
    if (locked) { $('sbp-result-error').dataset.sticky = '1'; show($('sbp-result-error'), 'Сначала завершите чек, который сейчас открыт в «Кассе».'); return; }
    var note = 'Оплата по ссылке ' + money(current.amount);
    window.switchTab('kassa');
    if (!document.getElementById('screen-kassa').classList.contains('active')) return;
    var pay = Array.prototype.filter.call(document.querySelectorAll('#pay-grid .pay-btn'), function (b) { return b.textContent.trim() === 'Безналичный'; })[0];
    if (pay) pay.click();
    var c = document.getElementById('comment-input');
    if (c && c.value.indexOf(note) === -1) {
      c.value = c.value.trim() ? c.value.trim() + '; ' + note : note;
      c.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  $('sbp-form').addEventListener('submit', async function (event) {
    event.preventDefault();
    if (busy) return;
    var amount = parseAmount($('sbp-amount').value);
    var comment = $('sbp-comment').value.replace(/\s+/g, ' ').trim();
    if (amount === null) { show($('sbp-form-error'), 'Введите сумму от 10 до 1 000 000 ₽, например 1250 или 1250,50.'); $('sbp-amount').focus(); return; }
    show($('sbp-form-error'), '');
    if (!pending || pending.amount !== amount || pending.comment !== comment) pending = { requestId: uuid(), amount: amount, comment: comment };
    busy = true;
    var btn = $('sbp-create'); btn.disabled = true; btn.textContent = 'Создаём ссылку…';
    try {
      var data = await post('links', { amount: amount, comment: comment, requestId: pending.requestId });
      pending = null;
      $('sbp-amount').value = ''; $('sbp-comment').value = '';
      upsert(data.link);
      returnPosition = null;
      openDetails(data.link);
      scheduleList();
    } catch (e) {
      show($('sbp-form-error'), e.message);
      btn.textContent = 'Повторить';
      btn.disabled = false;
      busy = false;
      return;
    }
    btn.disabled = false; btn.textContent = 'Создать ссылку'; busy = false;
  });

  $('sbp-amount').addEventListener('input', function () { show($('sbp-form-error'), ''); if (!busy) $('sbp-create').textContent = 'Создать ссылку'; });
  $('sbp-check').onclick = function () { checkStatus(true); };
  $('sbp-back').onclick = backToHistory;
  $('sbp-new').onclick = function () { returnPosition = null; setCurrent(null); scroller.scrollTop = 0; $('sbp-amount').focus(); };
  $('sbp-cancel').onclick = cancelCurrent;
  $('sbp-hide').onclick = hideCurrent;
  $('sbp-receipt').onclick = startReceipt;
  $('sbp-refresh').onclick = function () { retryStep = 0; loadList(false); };
  $('sbp-copy').onclick = async function () {
    var text = clientText(current);
    if (!text) return;
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      selectClientText(text);
      return;
    }
    if (text !== clientText(current)) return;
    $('sbp-manual-copy').hidden = true;
    this.textContent = 'Скопировано ✓';
    setTimeout(function () { if ($('sbp-copy').textContent === 'Скопировано ✓') $('sbp-copy').textContent = 'Скопировать для клиента'; }, 2500);
  };
  $('sbp-share').onclick = async function () {
    var text = clientText(current);
    if (!text || !navigator.share) return;
    try { await navigator.share({ text: text }); }
    catch (e) { if (e.name !== 'AbortError') selectClientText(text); }
  };
  document.addEventListener('visibilitychange', function () {
    if (!visible()) return;
    if (current && current.status === 'waiting') checkStatus(false);
    loadList(true);
  });

  // Вкладка: интерфейс C3 сам выставляет aria-current по трём прежним вкладкам; здесь — только для «Оплаты».
  function markActive() {
    var active = screen.classList.contains('active');
    var want = active ? 'page' : 'false';
    if (tabBtn.getAttribute('aria-current') !== null && tabBtn.getAttribute('aria-current') !== want) tabBtn.setAttribute('aria-current', want);
    tabBtn.classList.toggle('active', active);
    tabBtn.setAttribute('aria-selected', active ? 'true' : 'false');
    if (tabBtn.parentElement && tabBtn.parentElement.classList.contains('k-nav')) {
      tabBtn.parentElement.classList.add('k-nav--4');
      if (!tabBtn.querySelector('svg path')) tabBtn.innerHTML = ICON + 'Оплата';
    }
  }
  new MutationObserver(markActive).observe(tabBtn, { attributes: true, attributeFilter: ['aria-current'] });
  // Интерфейс C3 переносит кнопки вкладок в нижнюю панель после загрузки; ждём переноса и отключаемся.
  if (!tabBtn.closest('.k-nav')) {
    var moved = new MutationObserver(function () { if (tabBtn.closest('.k-nav')) { moved.disconnect(); markActive(); } });
    moved.observe(document.body, { childList: true, subtree: true });
  }
  var opened = false;
  new MutationObserver(function () {
    markActive();
    if (screen.classList.contains('active')) {
      if (!opened) { opened = true; loadList(true); }
    } else { opened = false; clearTimeout(listTimer); resetConfirm(); }
  }).observe(screen, { attributes: true, attributeFilter: ['class'] });

  var cached = readCache();
  if (cached) { links = cached.links.sort(byCreation); today = cached.today || null; renderHistory(); }
  tabBtn.hidden = false;
  markActive();
})();
