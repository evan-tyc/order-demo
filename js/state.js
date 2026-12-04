import { MENU_ITEMS, INITIAL_DAILY_LEDGER } from './data/menu.js';
import {
  loadCustTypeMode,
  saveCustTypeMode,
  loadMerchTypeMode,
  saveMerchTypeMode
} from './services/storage.js';
import {
  createDefaultSpecs,
  createDefaultPosDraft,
  hasActiveOrder046,
  getMenuStep,
  getFastPosTab,
  formatOrderNo,
  computeTotals,
  formatOrderSummary,
  createOrder046Snapshot
} from './utils/order.js';

let viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1280;
let userPickedViewMode = false;

function createInitialState() {
  return {
    custStep: 'Step01',
    merchTab: 'Tab1Idle',
    qty: { tofu: 1, doubao: 0, kimchi: 0 },
    soldOut: { tofu: false, doubao: false, kimchi: false },
    storeStatus: 'open', // 'open' | 'closing' | 'closed'
    isGuest: false,
    waitingCount: 3,
    expandedItem: 'tofu',
    specs: createDefaultSpecs(),
    posOrderNumber: 48,
    ...createDefaultPosDraft(),
    posQueue: [],
    custOverlay: null, // null | 'dinein'
    merchOverlay: null, // null | 'control' | 'close-confirm' | 'settlement'
    merchSnackbar: null,
    fryerUnread: false,
    dailyLedger: { ...INITIAL_DAILY_LEDGER },
    order046Snapshot: null,
    custToast: null,
    merchToast: null,
    viewMode: viewportWidth <= 900 ? 'single' : 'dual',
    activePhone: 'customer',
    toolbarHidden: false,
    unreadCust: false,
    unreadMerch: false,
    custTypeMode: loadCustTypeMode(),
    merchTypeMode: loadMerchTypeMode()
  };
}

let state = createInitialState();
const listeners = new Set();
const flashListeners = new Set();
const toastTimers = { cust: null, merch: null };
let snackbarTimer = null;

function isSingleViewState() {
  return state.viewMode === 'single' || viewportWidth <= 900;
}

function notify(flashTarget = null) {
  if (flashTarget && isSingleViewState() && state.activePhone !== flashTarget) {
    if (flashTarget === 'customer') state.unreadCust = true;
    if (flashTarget === 'merchant') state.unreadMerch = true;
  }
  for (const listener of listeners) {
    listener(state);
  }
  if (flashTarget) {
    for (const listener of flashListeners) {
      listener(flashTarget);
    }
  }
}

function finalizeClosingIfDone() {
  if (state.storeStatus === 'closing' && !hasActiveOrder046(state.custStep)) {
    state.storeStatus = 'closed';
    state.merchOverlay = 'settlement';
  }
}

function clearMerchSnackbarState() {
  clearTimeout(snackbarTimer);
  snackbarTimer = null;
  state.merchSnackbar = null;
}

function setToast(who, msg) {
  const isCust = who === 'customer';
  const stateKey = isCust ? 'custToast' : 'merchToast';
  const timerKey = isCust ? 'cust' : 'merch';
  state[stateKey] = msg;
  clearTimeout(toastTimers[timerKey]);
  toastTimers[timerKey] = setTimeout(() => {
    state[stateKey] = null;
    toastTimers[timerKey] = null;
    notify();
  }, 2200);
}

function showToast(who, msg, flashTarget = null) {
  setToast(who, msg);
  notify(flashTarget);
}

function showMerchSnackbar(config, duration = 4000, flashTarget = null) {
  clearTimeout(snackbarTimer);
  state.merchSnackbar = config;
  snackbarTimer = setTimeout(() => {
    state.merchSnackbar = null;
    snackbarTimer = null;
    notify();
  }, duration);
  notify(flashTarget);
}

function resetFlowState() {
  clearMerchSnackbarState();
  clearTimeout(toastTimers.cust);
  clearTimeout(toastTimers.merch);
  toastTimers.cust = null;
  toastTimers.merch = null;
  const keepView = {
    viewMode: state.viewMode,
    activePhone: state.activePhone,
    toolbarHidden: state.toolbarHidden,
    custTypeMode: state.custTypeMode,
    merchTypeMode: state.merchTypeMode
  };
  state = Object.assign(createInitialState(), keepView);
}

export function getState() {
  return state;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function onSyncFlash(listener) {
  flashListeners.add(listener);
  return () => flashListeners.delete(listener);
}

// Stage / Chrome Actions
export function setCustTypeMode(mode) {
  if (mode !== 'standard' && mode !== 'large') return;
  state.custTypeMode = mode;
  saveCustTypeMode(mode);
  notify();
}

export function toggleCustTypeMode() {
  setCustTypeMode(state.custTypeMode === 'standard' ? 'large' : 'standard');
}

export function setMerchTypeMode(mode) {
  if (mode !== 'large' && mode !== 'easy') return;
  state.merchTypeMode = mode;
  saveMerchTypeMode(mode);
  notify();
}

export function setViewMode(mode, isUserPick = true) {
  if (mode !== 'dual' && mode !== 'single') return;
  if (isUserPick) userPickedViewMode = true;
  state.viewMode = mode;
  notify();
}

export function syncViewportWidth(width) {
  viewportWidth = width;
  if (!userPickedViewMode) {
    state.viewMode = width <= 900 ? 'single' : 'dual';
  }
}

export function selectActivePhone(who) {
  if (who !== 'customer' && who !== 'merchant') return;
  state.activePhone = who;
  if (who === 'customer') state.unreadCust = false;
  if (who === 'merchant') state.unreadMerch = false;
  notify();
}

export function setToolbarHidden(hidden) {
  state.toolbarHidden = Boolean(hidden);
  notify();
}

export function toggleToolbarHidden() {
  setToolbarHidden(!state.toolbarHidden);
}

export function resetFlow() {
  resetFlowState();
  notify();
}

// Customer Actions
export function openCustOverlay(overlay) {
  state.custOverlay = overlay;
  notify();
}

export function closeCustOverlay() {
  state.custOverlay = null;
  notify();
}

export function selectCustomerAuth(isGuest) {
  state.isGuest = Boolean(isGuest);
  state.custStep = getMenuStep(state.soldOut);
  notify();
}

export function enterCustomerMenu() {
  state.custStep = getMenuStep(state.soldOut);
  notify();
}

export function goToCustomerHome() {
  state.custStep = 'Step01';
  notify();
}

export function toggleCustomerExpandedItem(item) {
  const meta = MENU_ITEMS.find(m => m.key === item);
  if (meta && meta.hasCustom && !state.soldOut[item]) {
    state.expandedItem = state.expandedItem === item ? null : item;
    notify();
  }
}

export function adjustCustomerQty(item, delta) {
  if (item in state.qty && !state.soldOut[item]) {
    state.qty[item] = Math.max(0, state.qty[item] + delta);
    notify();
  }
}

export function setCustomerSpec(item, key, val) {
  if (state.specs[item]) {
    state.specs[item][key] = val;
    notify();
  }
}

export function goToCustomerCheckout() {
  if (computeTotals(state.qty, state.soldOut).totalQty > 0) {
    state.custStep = 'Step03LinePay';
    notify();
  }
}

export function pickPaymentMethod(method) {
  state.custStep = method === 'cash' ? 'Step03Cash' : 'Step03LinePay';
  notify();
}

export function payWithLinePay() {
  if (computeTotals(state.qty, state.soldOut).totalQty === 0) return;
  state.order046Snapshot = createOrder046Snapshot(state.qty, state.specs, state.soldOut);
  if (!state.dailyLedger.order046Settled) {
    state.dailyLedger.extraLinePayAmount += state.order046Snapshot.totalPrice;
    state.dailyLedger.extraLinePayCount += 1;
    state.dailyLedger.order046Settled = true;
  }
  state.custStep = 'Step04Frying';
  state.merchTab = 'Tab2Fryer046';
  notify('merchant');
}

export function payWithCash() {
  if (computeTotals(state.qty, state.soldOut).totalQty === 0) return;
  state.order046Snapshot = createOrder046Snapshot(state.qty, state.specs, state.soldOut);
  state.custStep = 'Step04Cash';
  state.merchTab = 'Tab1Cash046';
  notify('merchant');
}

export function restartCustomerFlow() {
  if (state.storeStatus !== 'open') {
    state.custStep = 'Step01';
    state.dailyLedger.order046Settled = false;
    state.order046Snapshot = null;
    if (state.merchTab === 'Tab3PickupDone') {
      state.merchTab = 'Tab1Idle';
    }
    notify();
  } else {
    resetFlowState();
    notify('merchant');
  }
}

// Merchant Actions
export function switchMerchantTab(group) {
  clearMerchSnackbarState();
  if (group === 'audit') {
    state.merchTab = state.custStep === 'Step04Cash' ? 'Tab1Cash046' : 'Tab1Idle';
  } else if (group === 'fryer') {
    state.fryerUnread = false;
    state.merchTab = 'Tab2Fryer046';
  } else if (group === 'pickup') {
    state.merchTab = state.custStep === 'Step05Done' ? 'Tab3PickupDone' : 'Tab3PickupReady';
  } else if (group === 'fastpos') {
    state.merchTab = getFastPosTab(state.soldOut);
  }
  notify();
}

export function openMerchantOverlay(overlay) {
  state.merchOverlay = overlay;
  notify();
}

export function closeMerchantOverlay() {
  state.merchOverlay = null;
  notify();
}

export function confirmCloseStore() {
  if (hasActiveOrder046(state.custStep)) {
    state.storeStatus = 'closing';
    state.merchOverlay = null;
    showToast('merchant', '已停止接新單，完成 #046 後將自動結算', 'customer');
    return;
  }
  state.storeStatus = 'closed';
  state.merchOverlay = 'settlement';
  notify('customer');
}

export function reopenStore() {
  state.storeStatus = 'open';
  state.merchOverlay = null;
  if (!hasActiveOrder046(state.custStep) && state.custStep !== 'Step05Done') {
    state.dailyLedger.order046Settled = false;
    state.order046Snapshot = null;
  }
  showToast('merchant', '已恢復營業，顧客端重新開放點餐', 'customer');
}

export function toggleItemStock(item) {
  if (!item || !(item in state.soldOut)) return;
  state.soldOut[item] = !state.soldOut[item];
  if (state.soldOut[item]) {
    state.qty[item] = 0;
    if (state.expandedItem === item) state.expandedItem = null;
    state.posQty[item] = 0;
    if (state.posExpandedItem === item) state.posExpandedItem = null;
  }
  if (state.merchTab === 'Tab4FastPOS' || state.merchTab === 'Tab4SoldOut') {
    state.merchTab = getFastPosTab(state.soldOut);
  }
  if (state.custStep === 'Step02' || state.custStep === 'Step02SoldOut') {
    state.custStep = getMenuStep(state.soldOut);
    notify('customer');
    return;
  }
  if (state.soldOut[item] && (state.custStep === 'Step03LinePay' || state.custStep === 'Step03Cash')) {
    state.custStep = 'Step02SoldOut';
    showToast('customer', '部分品項已售罄，請重新確認餐點', 'customer');
    return;
  }
  notify();
}

export function cancelCashOrder() {
  state.merchTab = 'Tab1Idle';
  state.custStep = 'Step01';
  state.order046Snapshot = null;
  finalizeClosingIfDone();
  notify('customer');
}

export function confirmCashOrder() {
  if (!state.dailyLedger.order046Settled) {
    state.dailyLedger.extraCashAmount += (state.order046Snapshot
      ? state.order046Snapshot.totalPrice
      : computeTotals(state.qty, state.soldOut).totalPrice);
    state.dailyLedger.extraCashCount += 1;
    state.dailyLedger.order046Settled = true;
  }
  state.merchOverlay = null;
  state.merchTab = 'Tab1Idle';
  state.custStep = 'Step04Frying';
  state.fryerUnread = true;
  showMerchSnackbar({
    title: '✓ #046 已收現並印單',
    subtitle: '熱感機 24ms 出單・已入油鍋',
    actionLabel: '前往油鍋 ➔',
    action: 'goto-fryer-from-snackbar'
  }, 4000, 'customer');
}

export function gotoFryerFromSnackbar() {
  clearMerchSnackbarState();
  state.fryerUnread = false;
  state.merchTab = 'Tab2Fryer046';
  notify();
}

export function markFryerDone() {
  if (state.custStep !== 'Step04Frying') return;
  state.merchTab = 'Tab3PickupReady';
  state.custStep = 'Step05Ready';
  notify('customer');
}

export function recallOrder046() {
  showToast('merchant', '已透過現場喇叭廣播呼叫 #046 取餐');
}

export function pushOrder046Notify() {
  setToast('merchant', state.isGuest ? '訪客訂單未綁定 LINE，已改為現場叫號' : '已發送 LINE 起鍋震動通知給 #046');
  if (!state.isGuest) {
    setToast('customer', 'LINE 通知：您的 #046 脆皮臭豆腐已起鍋，請至櫃檯取餐！');
  }
  notify();
}

export function verifyPickup() {
  if (state.custStep !== 'Step05Ready') return;
  state.merchTab = 'Tab3PickupDone';
  state.custStep = 'Step05Done';
  finalizeClosingIfDone();
  notify('customer');
}

export function togglePosExpandedItem(item) {
  const meta = MENU_ITEMS.find(m => m.key === item);
  if (meta && meta.hasCustom && !state.soldOut[item]) {
    state.posExpandedItem = state.posExpandedItem === item ? null : item;
    notify();
  }
}

export function adjustPosQty(item, delta) {
  if (item in state.posQty && !state.soldOut[item]) {
    state.posQty[item] = Math.max(0, state.posQty[item] + delta);
    notify();
  }
}

export function setPosSpec(item, key, val) {
  if (state.posSpecs[item]) {
    state.posSpecs[item][key] = val;
    notify();
  }
}

export function setPosPaymentMethod(method) {
  if (method === 'Cash' || method === 'LINEPay') {
    state.posPaymentMethod = method;
    notify();
  }
}

export function clearPosDraft() {
  state.posQty = { tofu: 0, doubao: 0, kimchi: 0 };
  state.posExpandedItem = null;
  notify();
}

export function submitPosOrder() {
  if (state.storeStatus !== 'open') return;
  const posTotals = computeTotals(state.posQty, state.soldOut);
  if (posTotals.totalQty === 0) return;

  const orderNo = formatOrderNo(state.posOrderNumber);
  const isLinePay = state.posPaymentMethod === 'LINEPay';
  if (isLinePay) {
    state.dailyLedger.extraLinePayAmount += posTotals.totalPrice;
    state.dailyLedger.extraLinePayCount += 1;
  } else {
    state.dailyLedger.extraCashAmount += posTotals.totalPrice;
    state.dailyLedger.extraCashCount += 1;
  }

  state.posQueue.push({
    orderNo,
    summary: formatOrderSummary(state.posQty, state.posSpecs, state.soldOut),
    totalPrice: posTotals.totalPrice,
    paymentMethod: state.posPaymentMethod
  });

  state.posOrderNumber += 1;
  Object.assign(state, createDefaultPosDraft(state.soldOut));
  state.merchTab = 'Tab2Fryer046';
  const payLabel = isLinePay ? 'LINE Pay 已付' : '現金已收';
  showToast('merchant', `✓ 現場代點 ${orderNo}（${payLabel}）已排入油鍋排程`);
}
