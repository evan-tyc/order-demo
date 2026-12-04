import { calculateStageScale } from '../../utils/order.js';
import { syncViewportWidth } from '../../state.js';
import { clampFabPosition, closeMobileSheet } from './mobileFab.js';

export function isMobileNative() {
  return window.innerWidth <= 768;
}

export function isSingleView(state) {
  return state.viewMode === 'single' || window.innerWidth <= 900;
}

export function updateUnreadUI(state, dom) {
  dom.$badgeCust.classList.toggle('hidden', !state.unreadCust);
  dom.$badgeMerch.classList.toggle('hidden', !state.unreadMerch);
  dom.$msBadgeCust.classList.toggle('hidden', !state.unreadCust);
  dom.$msBadgeMerch.classList.toggle('hidden', !state.unreadMerch);
  const hasUnreadForOther =
    (state.activePhone === 'customer' && state.unreadMerch) ||
    (state.activePhone === 'merchant' && state.unreadCust);
  dom.$mobileFabDot.classList.toggle('hidden', !hasUnreadForOther);
}

export function flashPhone(target, dom) {
  const el = target === 'customer' ? dom.$custPhone : dom.$merchPhone;
  el.classList.remove('sync-flash');
  void el.offsetWidth;
  el.classList.add('sync-flash');
}

export function applyLayout(state, dom) {
  const mobileNative = isMobileNative();
  const isSingle = isSingleView(state);
  const cols = dom.$dualStage.querySelectorAll('.phone-col');
  dom.$switcher.classList.toggle('hidden', !isSingle || mobileNative);

  cols.forEach(col => {
    const who = col.dataset.phone;
    col.classList.toggle('hidden-col', isSingle && state.activePhone !== who);
  });

  dom.$switchCust.classList.toggle('active', state.activePhone === 'customer');
  dom.$switchMerch.classList.toggle('active', state.activePhone === 'merchant');
  dom.$msCust.classList.toggle('active', state.activePhone === 'customer');
  dom.$msMerch.classList.toggle('active', state.activePhone === 'merchant');
  dom.$mobileSheetStatus.textContent = state.activePhone === 'customer' ? '目前：顧客手機' : '目前：店家後台';

  updateUnreadUI(state, dom);

  dom.$btnModeDual.classList.toggle('active', state.viewMode === 'dual');
  dom.$btnModeSingle.classList.toggle('active', state.viewMode === 'single');

  dom.$custPhone.dataset.typeMode = state.custTypeMode;
  dom.$merchPhone.dataset.typeMode = state.merchTypeMode;
  dom.$btnCustStd.classList.toggle('active', state.custTypeMode === 'standard');
  dom.$btnCustLarge.classList.toggle('active', state.custTypeMode === 'large');
  dom.$btnMerchLarge.classList.toggle('active', state.merchTypeMode === 'large');
  dom.$btnMerchEasy.classList.toggle('active', state.merchTypeMode === 'easy');

  dom.$toolbar.classList.toggle('hidden', state.toolbarHidden);
  dom.$btnShowTb.classList.toggle('hidden', !state.toolbarHidden);
  dom.$stageWrap.classList.toggle('toolbar-hidden', state.toolbarHidden);
  dom.$stageWrap.classList.toggle('single-mode', isSingle && !mobileNative && !state.toolbarHidden);

  const hasPhoneSheet =
    (state.activePhone === 'customer' && Boolean(state.custOverlay)) ||
    (state.activePhone === 'merchant' && Boolean(state.merchOverlay));
  dom.$mobileFab.classList.toggle('hidden', !mobileNative || hasPhoneSheet);
  if (!mobileNative) {
    closeMobileSheet(dom.$mobileSheet);
  }

  if (mobileNative) {
    document.documentElement.style.setProperty('--phone-scale', '1');
    dom.$dualStage.style.marginBottom = '';
    clampFabPosition(dom.$mobileFab);
  } else {
    const { scale, marginBottom } = calculateStageScale(
      window.innerWidth,
      window.innerHeight,
      state.toolbarHidden,
      isSingle
    );
    document.documentElement.style.setProperty('--phone-scale', scale.toFixed(3));
    dom.$dualStage.style.marginBottom = `${marginBottom}px`;
  }
}

export function bindResizeLayout(dom, getState, onFullRender) {
  let lastMobileNative = isMobileNative();
  window.addEventListener('resize', () => {
    syncViewportWidth(window.innerWidth);
    const nowMobile = isMobileNative();
    if (nowMobile !== lastMobileNative) {
      lastMobileNative = nowMobile;
      onFullRender();
    } else {
      applyLayout(getState(), dom);
    }
  });
}
