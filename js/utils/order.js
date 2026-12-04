import { MENU_ITEMS, DEFAULT_FRY } from '../data/menu.js';

export function createDefaultSpecs() {
  return {
    tofu: { fry: DEFAULT_FRY, spice: '小辣', garlic: '正常蒜' },
    doubao: { fry: DEFAULT_FRY, spice: '微辣', garlic: '正常蒜' }
  };
}

export function createDefaultPosDraft(soldOut = { tofu: false, doubao: false, kimchi: false }) {
  return {
    posQty: {
      tofu: soldOut.tofu ? 0 : 1,
      doubao: 0,
      kimchi: 0
    },
    posExpandedItem: !soldOut.tofu ? 'tofu' : (!soldOut.doubao ? 'doubao' : null),
    posPaymentMethod: 'Cash',
    posSpecs: createDefaultSpecs()
  };
}

export function getSoldOutCount(soldOut) {
  return Object.values(soldOut).filter(Boolean).length;
}

export function hasActiveOrder046(custStep) {
  return ['Step04Cash', 'Step04Frying', 'Step05Ready'].includes(custStep);
}

export function getSettlementStats(dailyLedger) {
  const cashAmount = dailyLedger.baseCashAmount + dailyLedger.extraCashAmount;
  const cashCount = dailyLedger.baseCashCount + dailyLedger.extraCashCount;
  const linePayAmount = dailyLedger.baseLinePayAmount + dailyLedger.extraLinePayAmount;
  const linePayCount = dailyLedger.baseLinePayCount + dailyLedger.extraLinePayCount;
  return {
    cashAmount,
    cashCount,
    linePayAmount,
    linePayCount,
    totalAmount: cashAmount + linePayAmount,
    totalCount: cashCount + linePayCount
  };
}

export function getMenuStep(soldOut) {
  return getSoldOutCount(soldOut) > 0 ? 'Step02SoldOut' : 'Step02';
}

export function getFastPosTab(soldOut) {
  return getSoldOutCount(soldOut) > 0 ? 'Tab4SoldOut' : 'Tab4FastPOS';
}

export function formatOrderNo(num) {
  return `#${String(num).padStart(3, '0')}`;
}

export function formatFryShort(fry) {
  return fry.startsWith('正常') ? '正常炸' : '酥一點';
}

export function computeTotals(rawQtys, soldOut) {
  const qtys = {};
  let totalQty = 0;
  let totalPrice = 0;
  for (const item of MENU_ITEMS) {
    const q = soldOut[item.key] ? 0 : (rawQtys[item.key] || 0);
    qtys[item.key] = q;
    totalQty += q;
    totalPrice += q * item.price;
  }
  return { totalQty, totalPrice, qtys };
}

export function formatOrderSummary(qtys, specsMap, soldOut) {
  const parts = [];
  for (const item of MENU_ITEMS) {
    const q = qtys[item.key];
    if (soldOut[item.key] || !(q > 0)) continue;
    if (item.hasCustom) {
      const s = specsMap[item.key];
      parts.push(`${item.name}（${formatFryShort(s.fry)} / ${s.spice} / ${s.garlic}）× ${q}`);
    } else {
      parts.push(`${item.name} × ${q}`);
    }
  }
  return parts.length ? parts.join('、') : '尚未選擇餐點';
}

export function formatCompactItems(qtys, soldOut) {
  const items = MENU_ITEMS
    .filter(item => !soldOut[item.key] && qtys[item.key] > 0)
    .map(item => `${item.name}\u00A0×\u00A0${qtys[item.key]}`);
  return items.join(' • ') || `${MENU_ITEMS[0].name}\u00A0×\u00A01`;
}

export function getOrderSpecGroups(qtys, specsMap, soldOut, ignoreSoldOut = false) {
  const groups = [];
  for (const item of MENU_ITEMS) {
    if (!item.hasCustom) continue;
    if ((ignoreSoldOut || !soldOut[item.key]) && qtys[item.key] > 0) {
      const s = specsMap[item.key];
      groups.push({ label: item.shortName, tags: [formatFryShort(s.fry), s.spice, s.garlic] });
    }
  }
  if (!groups.length) {
    groups.push({ label: null, tags: ['免炸', '固定風味'] });
  }
  return groups;
}

export function createOrder046Snapshot(qty, specs, soldOut) {
  const totals = computeTotals(qty, soldOut);
  return {
    totalPrice: totals.totalPrice,
    summary: formatOrderSummary(qty, specs, soldOut),
    compactItems: formatCompactItems(qty, soldOut),
    specGroups: getOrderSpecGroups(totals.qtys, specs, soldOut, true)
  };
}

export function calculateStageScale(innerWidth, innerHeight, toolbarHidden, isSingle) {
  const availW = innerWidth - 40;
  const availH = innerHeight - (toolbarHidden ? 36 : 96) - (isSingle ? 52 : 0);
  const targetW = isSingle ? 402 : 860;
  const targetH = 910;
  const scale = Math.min(1, availW / targetW, availH / targetH);
  const finalScale = Math.max(0.45, scale);
  return {
    scale: finalScale,
    marginBottom: -Math.ceil(targetH * (1 - finalScale))
  };
}
