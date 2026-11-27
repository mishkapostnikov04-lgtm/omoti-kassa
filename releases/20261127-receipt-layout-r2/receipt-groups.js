(() => {
  'use strict';
  // Product counts use sale units. The legacy mochi-equivalent count still drives its own calculations.
  const unknown = Object.freeze({id: null, name: 'Без группы', order: Number.MAX_SAFE_INTEGER});
  const forms = {
    moti: ['моти', 'моти', 'моти'],
    cakes: ['кейк', 'кейка', 'кейков'],
    mooncakes: ['мункейк', 'мункейка', 'мункейков'],
    sets: ['набор', 'набора', 'наборов']
  };

  function groupFor(item) {
    if (item.productGroup !== undefined) return item.productGroup || unknown;
    // A reused name can refer to another product in an old local check.
    if (!item.catalogItemId) return unknown;
    const byName = cashierKnownAssortment[item.name];
    const meta = byName?.catalogItemId === item.catalogItemId
      ? byName : Object.values(cashierKnownAssortment).find(entry => entry.catalogItemId === item.catalogItemId);
    return meta?.productGroup || unknown;
  }

  function groupItems(items) {
    const groups = new Map();
    for (const item of items || []) {
      const productGroup = groupFor(item);
      const key = productGroup.id ?? null;
      if (!groups.has(key)) groups.set(key, {...productGroup, qty: 0, sum: 0, items: []});
      const group = groups.get(key);
      group.qty += Number(item.qty || 0);
      group.sum += Number(item.sum || 0);
      group.items.push(item);
    }
    return [...groups.values()].sort((a, b) => Number(a.id == null) - Number(b.id == null) ||
      a.order - b.order || a.name.localeCompare(b.name, 'ru'));
  }

  function quantityLabel(groups) {
    return groups.map(({id, name, qty}) => {
      const inflections = Object.hasOwn(forms, id) ? forms[id] : null;
      if (!inflections) return name + ' ' + qty + ' шт.';
      const end = qty % 100;
      const form = end >= 11 && end <= 14 ? 2 : qty % 10 === 1 ? 0 : [2,3,4].includes(qty % 10) ? 1 : 2;
      return qty + ' ' + inflections[form];
    }).join(' · ');
  }

  function totalUnits(groups) {
    return groups.reduce((sum, group) => sum + group.qty, 0);
  }

  function renderGroups(groups, renderItem) {
    return groups.map(group =>
      '<section class="cashier-item-group"><h3 class="cashier-item-group__head">' +
      '<span>' + escHtml(group.name) + '</span><small>' + group.qty + ' шт.</small><b>' + money(group.sum) +
      '</b></h3>' + group.items.map(renderItem).join('') + '</section>'
    ).join('');
  }

  function renderReceiptContents(items) {
    const groups = groupItems(items);
    const quantity = totalUnits(groups) + ' шт.';
    const total = items.reduce((sum, item) => sum + Number(item.sum || 0), 0);
    const sections = groups.map(group => {
      const lines = group.items.map(item =>
        '<div class="k-rcpt__item"><span>' + escHtml(item.name) + '</span><span>' +
        escHtml(bundleQtyLabel(item)) + '</span><b>' + money(item.sum) + '</b></div>'
      ).join('');
      return '<section class="cashier-item-group"><h3 class="cashier-item-group__head"><span>' +
        escHtml(group.name) + ' <small>· ' + group.qty + ' шт.</small></span><b>' +
        money(group.sum) + '</b></h3>' + lines + '</section>';
    }).join('');
    return '<div class="k-rcpt__card k-rcpt__composition"><div class="k-rcpt__h"><span>Состав</span><span>' +
      escHtml(quantityLabel(groups) || quantity) + '</span></div><div class="k-rcpt__items">' +
      sections + '</div><div class="k-rcpt__total"><span>Итого <small>· ' + quantity +
      '</small></span><b>' + money(total) + '</b></div></div>';
  }

  function renderStats(totals) {
    const groups = totals.productGroupCounts;
    document.getElementById('s-qty').textContent = Array.isArray(groups) ? totalUnits(groups) : '—';
    document.getElementById('s-extra-qty').textContent = Array.isArray(groups)
      ? quantityLabel(groups) : 'Нет разбивки по группам';
  }

  window.CashierProductGroups = Object.freeze({groupItems, quantityLabel, totalUnits, renderGroups, renderReceiptContents, renderStats});
})();
