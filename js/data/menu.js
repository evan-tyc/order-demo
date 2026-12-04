export const MENU_ITEMS = [
  { key: 'tofu', name: '招牌現炸脆皮臭豆腐', shortName: '臭豆腐', price: 80, hasFry: true, hasCustom: true, badge: '主打', sub: '' },
  { key: 'doubao', name: '泡菜豆包', shortName: '豆包', price: 60, hasFry: true, hasCustom: true, badge: null, sub: '' },
  { key: 'kimchi', name: '單點泡菜', shortName: '泡菜', price: 40, hasFry: false, hasCustom: false, badge: null, sub: '免客製' }
];

export const FRY_OPTION_META = [
  { val: '正常（外酥內嫩）', title: '正常', sub: '外酥內嫩' },
  { val: '酥一點（金黃脆口）', title: '酥一點', sub: '金黃脆口' }
];

export const DEFAULT_FRY = FRY_OPTION_META[0].val;
export const SPICE_OPTIONS = ['不辣', '微辣', '小辣', '中辣', '大辣'];
export const GARLIC_OPTIONS = ['正常蒜', '多蒜', '素食不加'];

export const INITIAL_DAILY_LEDGER = {
  baseCashAmount: 2480,
  baseCashCount: 24,
  baseLinePayAmount: 3120,
  baseLinePayCount: 28,
  extraCashAmount: 0,
  extraCashCount: 0,
  extraLinePayAmount: 0,
  extraLinePayCount: 0,
  order046Settled: false
};
