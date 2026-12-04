import { MENU_ITEMS } from '../../data/menu.js';
import { computeTotals, formatOrderNo } from '../../utils/order.js';
import { renderMenuCardsHTML } from '../shared/menuCards.js';

export function renderFastPosTab(state, { soldOutCount, isStoreStopped }) {
  const isSoldOut = soldOutCount > 0;
  const allSoldOut = soldOutCount === MENU_ITEMS.length;
  const posTotals = computeTotals(state.posQty, state.soldOut);
  const orderNoStr = formatOrderNo(state.posOrderNumber);
  const soldOutNames = MENU_ITEMS.filter(m => state.soldOut[m.key]).map(m => m.shortName).join('、');
  const isLinePay = state.posPaymentMethod === 'LINEPay';

  const posCardsHTML = renderMenuCardsHTML({
    qtyMap: posTotals.qtys,
    expandedItem: state.posExpandedItem,
    soldOut: state.soldOut,
    specsMap: state.posSpecs,
    isPos: true
  });

  let ctaText = '';
  if (isStoreStopped) {
    ctaText = '已打烊・停止現場代點';
  } else if (allSoldOut) {
    ctaText = '目前全品項售罄';
  } else if (posTotals.totalQty === 0) {
    ctaText = '請先選擇至少 1 份餐點';
  } else if (isLinePay) {
    ctaText = `LINE Pay 派號 • ${posTotals.totalQty} 份 $${posTotals.totalPrice}`;
  } else {
    ctaText = `收現派號 • ${posTotals.totalQty} 份 $${posTotals.totalPrice}`;
  }

  return `
        ${isStoreStopped ? `<div class="alert-banner alert-banner-amber">${state.storeStatus === 'closing' ? '收尾中' : '已打烊'}・已停止接新單</div>` : ''}
        ${isSoldOut && !isStoreStopped ? `<div class="alert-banner alert-banner-red">已停售：${soldOutNames}（已同步顧客端）</div>` : ''}

        <div class="pos-header-bar">
          <div class="pos-order-meta">
            <span class="t-meta">待派單號</span>
            <span class="t-order-no-sm">${orderNoStr}</span>
          </div>
          ${posTotals.totalQty > 0 ? `<button class="pos-clear-btn" type="button" data-action="pos-clear">清空</button>` : ''}
        </div>

        ${posCardsHTML}

        <div class="card pos-checkout-card">
          <div class="pos-pay-row">
            <span class="t-meta" style="white-space:nowrap;">收款方式</span>
            <div class="segmented">
              <button class="seg-btn ${!isLinePay ? 'active' : ''}" type="button" data-action="pos-pay-method" data-val="Cash">現金</button>
              <button class="seg-btn ${isLinePay ? 'active' : ''}" type="button" data-action="pos-pay-method" data-val="LINEPay">LINE Pay</button>
            </div>
          </div>

          <button class="cta-btn ${isLinePay ? 'cta-btn-green' : ''}" type="button" data-action="pos-submit" ${isStoreStopped || allSoldOut || posTotals.totalQty === 0 ? 'disabled' : ''}>
            ${ctaText}
          </button>
        </div>
      `;
}
