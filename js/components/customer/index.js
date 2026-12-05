import { computeTotals } from '../../utils/order.js';
import {
  toggleCustTypeMode,
  openCustOverlay,
  closeCustOverlay,
  selectCustomerAuth,
  enterCustomerMenu,
  goToCustomerHome,
  toggleCustomerExpandedItem,
  adjustCustomerQty,
  setCustomerSpec,
  goToCustomerCheckout,
  pickPaymentMethod,
  payWithLinePay,
  payWithCash,
  restartCustomerFlow
} from '../../state.js';
import { statusBarHTML } from '../shared/phoneChrome.js';
import { renderClosedView, renderStep01 } from './stepHome.js';
import { renderStep02 } from './stepMenu.js';
import { renderStep03 } from './stepCheckout.js';
import {
  renderStep04Cash,
  renderStep04Frying,
  renderStep05Ready,
  renderStep05Done
} from './stepTicket.js';

let lastViewKey = null;

export function renderCustomerPhone(state, { $custPhone, $capCust }) {
  const totals = computeTotals(state.qty, state.soldOut);
  const step = state.custStep;
  const isClosedBrowsing =
    state.storeStatus !== 'open' &&
    ['Step01', 'Step02', 'Step02SoldOut', 'Step03LinePay', 'Step03Cash'].includes(step);

  let view = { headerHTML: '', bodyHTML: '', bottomHTML: '' };

  if (isClosedBrowsing) {
    view = renderClosedView(state);
  } else if (step === 'Step01') {
    view = renderStep01(state);
  } else if (step === 'Step02' || step === 'Step02SoldOut') {
    view = renderStep02(state, totals);
  } else if (step === 'Step03LinePay' || step === 'Step03Cash') {
    view = renderStep03(state, totals);
  } else if (step === 'Step04Cash') {
    view = renderStep04Cash(state, totals);
  } else if (step === 'Step04Frying') {
    view = renderStep04Frying(state);
  } else if (step === 'Step05Ready') {
    view = renderStep05Ready(state);
  } else if (step === 'Step05Done') {
    view = renderStep05Done(state);
  }

  const overlayHTML = state.custOverlay === 'dinein' ? `
      <div class="sheet-backdrop">
        <div class="sheet-card">
          <div class="sheet-handle"></div>
          <div class="sheet-title">目前內用座位已滿</div>
          <div class="sheet-desc">為避免久候，現階段僅開放「外帶自取」快速取餐。點擊下方按鈕即可立即外帶點餐！</div>
          <button class="cta-btn" type="button" data-action="close-cust-overlay">改用外帶自取點餐</button>
        </div>
      </div>` : '';

  const toastHTML = state.custToast ? `<div class="phone-toast">${state.custToast}</div>` : '';

  const viewKey = isClosedBrowsing
    ? 'Closed'
    : step === 'Step02' || step === 'Step02SoldOut'
      ? 'Step02'
      : step === 'Step03LinePay' || step === 'Step03Cash'
        ? 'Step03'
        : step;
  const prevBody = $custPhone.querySelector('.phone-body');
  const prevScrollTop = prevBody && viewKey === lastViewKey ? prevBody.scrollTop : 0;

  $custPhone.innerHTML = `${statusBarHTML()}${view.headerHTML}<div class="phone-body">${view.bodyHTML}</div>${view.bottomHTML}${overlayHTML}${toastHTML}`;
  if (prevScrollTop > 0) {
    const nextBody = $custPhone.querySelector('.phone-body');
    if (nextBody) nextBody.scrollTop = prevScrollTop;
  }
  lastViewKey = viewKey;
  $capCust.textContent = step;
}

export function bindCustomerEvents($custPhone) {
  $custPhone.addEventListener('click', (e) => {
    if (e.target.classList.contains('sheet-backdrop')) {
      closeCustOverlay();
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const act = btn.dataset.action;

    if (act === 'toggle-cust-type') {
      toggleCustTypeMode();
    } else if (act === 'seg-dinein') {
      openCustOverlay('dinein');
    } else if (act === 'close-cust-overlay') {
      closeCustOverlay();
    } else if (act === 'auth-line') {
      selectCustomerAuth(false);
    } else if (act === 'auth-guest') {
      selectCustomerAuth(true);
    } else if (act === 'enter-menu' || act === 'back-step02') {
      enterCustomerMenu();
    } else if (act === 'back-step01') {
      goToCustomerHome();
    } else if (act === 'toggle-item') {
      if (e.target.closest('.stepper')) return;
      toggleCustomerExpandedItem(btn.dataset.item);
    } else if (act === 'qty') {
      adjustCustomerQty(btn.dataset.item, Number(btn.dataset.delta));
    } else if (act === 'spec') {
      setCustomerSpec(btn.dataset.item, btn.dataset.key, btn.dataset.val);
    } else if (act === 'go-pay') {
      goToCustomerCheckout();
    } else if (act === 'pick-linepay') {
      pickPaymentMethod('linepay');
    } else if (act === 'pick-cash') {
      pickPaymentMethod('cash');
    } else if (act === 'pay-linepay') {
      payWithLinePay();
    } else if (act === 'pay-cash') {
      payWithCash();
    } else if (act === 'restart-flow') {
      restartCustomerFlow();
    }
  });
}
