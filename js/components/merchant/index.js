import {
  computeTotals,
  formatCompactItems,
  getOrderSpecGroups,
  getSoldOutCount,
  hasActiveOrder046
} from '../../utils/order.js';
import {
  setMerchTypeMode,
  switchMerchantTab,
  openMerchantOverlay,
  closeMerchantOverlay,
  confirmCloseStore,
  reopenStore,
  toggleItemStock,
  cancelCashOrder,
  confirmCashOrder,
  gotoFryerFromSnackbar,
  markFryerDone,
  recallOrder046,
  pushOrder046Notify,
  verifyPickup,
  togglePosExpandedItem,
  adjustPosQty,
  setPosSpec,
  setPosPaymentMethod,
  clearPosDraft,
  submitPosOrder
} from '../../state.js';
import { statusBarHTML } from '../shared/phoneChrome.js';
import { renderAuditTab } from './auditTab.js';
import { renderFryerTab } from './fryerTab.js';
import { renderPickupTab } from './pickupTab.js';
import { renderFastPosTab } from './fastPosTab.js';
import { renderMerchantOverlay } from './overlays.js';

let lastActiveGroup = null;
let lastOverlay = null;

export function renderMerchantPhone(state, { $merchPhone, $capMerch }) {
  const { totalPrice, qtys } = computeTotals(state.qty, state.soldOut);
  const tab = state.merchTab;
  const snap = state.order046Snapshot;
  const orderPrice = snap ? snap.totalPrice : totalPrice;
  const compactItems = snap ? snap.compactItems : formatCompactItems(state.qty, state.soldOut);
  const orderSpecGroups = snap ? snap.specGroups : getOrderSpecGroups(qtys, state.specs, state.soldOut);
  const soldOutCount = getSoldOutCount(state.soldOut);
  const isStoreStopped = state.storeStatus !== 'open';

  let statusPillClass = 'open';
  let statusPillText = '營業中 ▾';
  if (state.storeStatus === 'closed') {
    statusPillClass = 'closed';
    statusPillText = '已打烊 ▾';
  } else if (state.storeStatus === 'closing') {
    statusPillClass = 'closing';
    statusPillText = `收尾中 (${hasActiveOrder046(state.custStep) ? 1 : 0}) ▾`;
  } else if (soldOutCount > 0) {
    statusPillClass = 'warning';
    statusPillText = `${soldOutCount}項售罄 ▾`;
  }

  const topBarHTML = `
      <div class="merch-topbar">
        <div class="printer-pill"><span class="printer-dot"></span>熱感機 24ms</div>
        <div class="merch-title">攤位後台</div>
        <button class="store-status-pill ${statusPillClass}" type="button" data-action="open-control-sheet">
          <span class="status-dot"></span>
          <span>${statusPillText}</span>
        </button>
      </div>`;

  let bodyHTML = '';
  if (tab === 'Tab1Idle' || tab === 'Tab1Cash046') {
    bodyHTML = renderAuditTab(state, { orderPrice, compactItems, orderSpecGroups });
  } else if (tab === 'Tab2Fryer046') {
    bodyHTML = renderFryerTab(state, { compactItems, orderSpecGroups });
  } else if (tab === 'Tab3PickupReady' || tab === 'Tab3PickupDone') {
    bodyHTML = renderPickupTab(state, { compactItems, orderSpecGroups });
  } else if (tab === 'Tab4FastPOS' || tab === 'Tab4SoldOut') {
    bodyHTML = renderFastPosTab(state, { soldOutCount, isStoreStopped });
  }

  const activeGroup =
    tab.startsWith('Tab1') ? 'audit' :
    tab.startsWith('Tab2') ? 'fryer' :
    tab.startsWith('Tab3') ? 'pickup' : 'fastpos';

  const tabBarHTML = `
      <div class="merch-tabbar">
        <div class="tab-items">
          <button class="tab-btn ${activeGroup === 'audit' ? 'active' : ''}" type="button" data-action="tab-audit">
            <span class="tab-label">待收審核</span>
            ${state.custStep === 'Step04Cash' ? '<span class="tab-badge"></span>' : ''}
          </button>
          <button class="tab-btn ${activeGroup === 'fryer' ? 'active' : ''}" type="button" data-action="tab-fryer">
            <span class="tab-label">油鍋排程</span>
            ${state.fryerUnread ? '<span class="tab-badge"></span>' : ''}
          </button>
          <button class="tab-btn ${activeGroup === 'pickup' ? 'active' : ''}" type="button" data-action="tab-pickup">
            <span class="tab-label">叫號交餐</span>
          </button>
          <button class="tab-btn ${activeGroup === 'fastpos' ? 'active' : ''}" type="button" data-action="tab-fastpos">
            <span class="tab-label">現場代點</span>
          </button>
        </div>
        <div class="home-indicator"></div>
      </div>`;

  const overlayHTML = renderMerchantOverlay(state, soldOutCount);

  const snackbarHTML = state.merchSnackbar ? `
      <div class="merch-snackbar" role="status" aria-live="polite">
        <div class="merch-snackbar-text">
          <div class="merch-snackbar-title">${state.merchSnackbar.title}</div>
          <div class="merch-snackbar-sub">${state.merchSnackbar.subtitle}</div>
        </div>
        <button class="merch-snackbar-btn" type="button" data-action="${state.merchSnackbar.action}">${state.merchSnackbar.actionLabel}</button>
      </div>` : '';
  const toastHTML = state.merchToast ? `<div class="phone-toast">${state.merchToast}</div>` : '';
  const isFastPosTab = tab === 'Tab4FastPOS' || tab === 'Tab4SoldOut';

  const prevBody = $merchPhone.querySelector('.merch-body');
  const prevBodyScrollTop = prevBody && activeGroup === lastActiveGroup ? prevBody.scrollTop : 0;
  const prevSheet = $merchPhone.querySelector('.sheet-card');
  const prevSheetScrollTop = prevSheet && state.merchOverlay && state.merchOverlay === lastOverlay
    ? prevSheet.scrollTop
    : 0;

  $merchPhone.innerHTML = `${statusBarHTML()}${topBarHTML}<div class="merch-body${isFastPosTab ? ' pos-compact' : ''}">${bodyHTML}</div>${tabBarHTML}${overlayHTML}${snackbarHTML}${toastHTML}`;
  if (prevBodyScrollTop > 0) {
    const nextBody = $merchPhone.querySelector('.merch-body');
    if (nextBody) nextBody.scrollTop = prevBodyScrollTop;
  }
  if (prevSheetScrollTop > 0) {
    const nextSheet = $merchPhone.querySelector('.sheet-card');
    if (nextSheet) nextSheet.scrollTop = prevSheetScrollTop;
  }
  lastActiveGroup = activeGroup;
  lastOverlay = state.merchOverlay;
  $capMerch.textContent = tab;
}

export function bindMerchantEvents($merchPhone) {
  $merchPhone.addEventListener('click', (e) => {
    if (e.target.classList.contains('sheet-backdrop')) {
      closeMerchantOverlay();
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const act = btn.dataset.action;

    if (act === 'set-merch-type') {
      const mode = btn.dataset.val;
      if (mode === 'large' || mode === 'easy') {
        setMerchTypeMode(mode);
      }
    } else if (act === 'tab-audit') {
      switchMerchantTab('audit');
    } else if (act === 'tab-fryer') {
      switchMerchantTab('fryer');
    } else if (act === 'tab-pickup') {
      switchMerchantTab('pickup');
    } else if (act === 'tab-fastpos') {
      switchMerchantTab('fastpos');
    } else if (act === 'open-control-sheet') {
      openMerchantOverlay('control');
    } else if (act === 'close-merch-overlay-only') {
      closeMerchantOverlay();
    } else if (act === 'request-close-store') {
      openMerchantOverlay('close-confirm');
    } else if (act === 'cancel-close-confirm') {
      openMerchantOverlay('control');
    } else if (act === 'confirm-close-store') {
      confirmCloseStore();
    } else if (act === 'open-settlement') {
      openMerchantOverlay('settlement');
    } else if (act === 'reopen-store') {
      reopenStore();
    } else if (act === 'toggle-stock') {
      toggleItemStock(btn.dataset.item);
    } else if (act === 'merch-cancel-cash') {
      cancelCashOrder();
    } else if (act === 'merch-confirm-cash') {
      confirmCashOrder();
    } else if (act === 'goto-fryer-from-snackbar') {
      gotoFryerFromSnackbar();
    } else if (act === 'merch-fryer-done') {
      markFryerDone();
    } else if (act === 'merch-recall') {
      recallOrder046();
    } else if (act === 'merch-push') {
      pushOrder046Notify();
    } else if (act === 'merch-verify-pickup') {
      verifyPickup();
    } else if (act === 'pos-toggle-item') {
      if (e.target.closest('.stepper')) return;
      togglePosExpandedItem(btn.dataset.item);
    } else if (act === 'pos-qty') {
      adjustPosQty(btn.dataset.item, Number(btn.dataset.delta));
    } else if (act === 'pos-spec') {
      setPosSpec(btn.dataset.item, btn.dataset.key, btn.dataset.val);
    } else if (act === 'pos-pay-method') {
      setPosPaymentMethod(btn.dataset.val);
    } else if (act === 'pos-clear') {
      clearPosDraft();
    } else if (act === 'pos-submit') {
      submitPosOrder();
    }
  });
}
