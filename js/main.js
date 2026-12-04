import { getState, subscribe, onSyncFlash } from './state.js';
import { renderCustomerPhone, bindCustomerEvents } from './components/customer/index.js';
import { renderMerchantPhone, bindMerchantEvents } from './components/merchant/index.js';
import { applyLayout, flashPhone, bindResizeLayout } from './components/stage/layout.js';
import { bindToolbarEvents } from './components/stage/toolbar.js';
import { initMobileFab } from './components/stage/mobileFab.js';

const dom = {
  $custPhone: document.getElementById('customer-phone'),
  $merchPhone: document.getElementById('merchant-phone'),
  $capCust: document.getElementById('cap-cust-step'),
  $capMerch: document.getElementById('cap-merch-tab'),
  $toolbar: document.getElementById('pres-toolbar'),
  $btnShowTb: document.getElementById('btn-show-tb'),
  $btnReset: document.getElementById('btn-reset'),
  $btnHideTb: document.getElementById('btn-hide-tb'),
  $stageWrap: document.getElementById('stage-wrap'),
  $dualStage: document.getElementById('dual-stage'),
  $switcher: document.getElementById('phone-switcher'),
  $switchCust: document.getElementById('switch-cust'),
  $switchMerch: document.getElementById('switch-merch'),
  $badgeCust: document.getElementById('badge-cust'),
  $badgeMerch: document.getElementById('badge-merch'),
  $btnModeDual: document.getElementById('btn-mode-dual'),
  $btnModeSingle: document.getElementById('btn-mode-single'),
  $btnCustStd: document.getElementById('btn-cust-std'),
  $btnCustLarge: document.getElementById('btn-cust-large'),
  $btnMerchLarge: document.getElementById('btn-merch-large'),
  $btnMerchEasy: document.getElementById('btn-merch-easy'),
  $mobileFab: document.getElementById('mobile-fab'),
  $mobileFabDot: document.getElementById('mobile-fab-dot'),
  $mobileSheet: document.getElementById('mobile-switch-sheet'),
  $mobileSheetStatus: document.getElementById('mobile-sheet-status'),
  $msCust: document.getElementById('ms-cust'),
  $msMerch: document.getElementById('ms-merch'),
  $msBadgeCust: document.getElementById('ms-badge-cust'),
  $msBadgeMerch: document.getElementById('ms-badge-merch'),
  $msReset: document.getElementById('ms-reset')
};

function render(currentState = getState()) {
  renderCustomerPhone(currentState, dom);
  renderMerchantPhone(currentState, dom);
  applyLayout(currentState, dom);
}

subscribe(render);
onSyncFlash(target => flashPhone(target, dom));

bindCustomerEvents(dom.$custPhone);
bindMerchantEvents(dom.$merchPhone);
bindToolbarEvents(dom);
initMobileFab(dom);
bindResizeLayout(dom, getState, () => render());

render();
