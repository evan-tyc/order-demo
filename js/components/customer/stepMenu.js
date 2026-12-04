import { MENU_ITEMS } from '../../data/menu.js';
import { getSoldOutCount } from '../../utils/order.js';
import { custTypeToggleHTML } from '../shared/phoneChrome.js';
import { renderMenuCardsHTML } from '../shared/menuCards.js';

export function renderStep02(state, { totalQty, totalPrice, qtys }) {
  const soldOutCount = getSoldOutCount(state.soldOut);
  const isSoldOut = soldOutCount > 0;
  const soldOutNames = MENU_ITEMS.filter(m => state.soldOut[m.key]).map(m => `「${m.name}」`).join('、');

  const headerHTML = `
        <div class="cust-header">
          <button class="back-btn" type="button" data-action="back-step01">‹ 返回</button>
          <span class="cust-header-title">選擇餐點</span>
          <div class="cust-header-right">
            ${isSoldOut ? `<span class="pill pill-red">● ${soldOutCount} 項售罄</span>` : ''}
            ${custTypeToggleHTML(state.custTypeMode)}
          </div>
        </div>`;

  const menuCardsHTML = renderMenuCardsHTML({
    qtyMap: qtys,
    expandedItem: state.expandedItem,
    soldOut: state.soldOut,
    specsMap: state.specs,
    isPos: false
  });

  const bodyHTML = `
        ${isSoldOut ? `<div class="alert-banner alert-banner-red">${soldOutNames}已售罄${soldOutCount < 3 ? '，其餘品項仍可正常點餐' : ''}</div>` : ''}
        ${menuCardsHTML}
      `;

  const bottomHTML = `
        <div class="bottom-bar">
          <div class="summary-row">
            <span>合計 ${totalQty} 份餐點${isSoldOut ? '（已排除售罄品項）' : ''}</span>
            <span class="t-price-lg">NT$ ${totalPrice}</span>
          </div>
          <button class="cta-btn" type="button" data-action="go-pay" ${totalQty === 0 ? 'disabled' : ''}>前往確認付款 ➔</button>
          <div class="home-indicator"></div>
        </div>`;

  return { headerHTML, bodyHTML, bottomHTML };
}
