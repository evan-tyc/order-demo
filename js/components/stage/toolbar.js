import {
  setCustTypeMode,
  setMerchTypeMode,
  setViewMode,
  selectActivePhone,
  resetFlow,
  setToolbarHidden,
  toggleToolbarHidden
} from '../../state.js';

export function bindToolbarEvents(dom) {
  dom.$btnCustStd.addEventListener('click', () => setCustTypeMode('standard'));
  dom.$btnCustLarge.addEventListener('click', () => setCustTypeMode('large'));
  dom.$btnMerchLarge.addEventListener('click', () => setMerchTypeMode('large'));
  dom.$btnMerchEasy.addEventListener('click', () => setMerchTypeMode('easy'));
  dom.$btnModeDual.addEventListener('click', () => setViewMode('dual', true));
  dom.$btnModeSingle.addEventListener('click', () => setViewMode('single', true));
  dom.$switchCust.addEventListener('click', () => selectActivePhone('customer'));
  dom.$switchMerch.addEventListener('click', () => selectActivePhone('merchant'));
  dom.$btnReset.addEventListener('click', () => resetFlow());
  dom.$btnHideTb.addEventListener('click', () => setToolbarHidden(true));
  dom.$btnShowTb.addEventListener('click', () => setToolbarHidden(false));

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'h' || e.key === 'H') {
      toggleToolbarHidden();
    }
  });
}
