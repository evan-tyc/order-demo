import { formatOrderSummary } from '../../utils/order.js';
import { custTypeToggleHTML } from '../shared/phoneChrome.js';

export function renderStep03(state, { totalQty, totalPrice }) {
  const isLine = state.custStep === 'Step03LinePay';
  const headerHTML = `
        <div class="cust-header">
          <button class="back-btn" type="button" data-action="back-step02">‹ 修改餐點</button>
          <span class="cust-header-title">確認付款</span>
          <div class="cust-header-right">
            <span class="t-meta">3 / 5</span>
            ${custTypeToggleHTML(state.custTypeMode)}
          </div>
        </div>`;
  const bodyHTML = `
        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span class="t-card-title">訂單品項摘要（外帶自取）</span>
            <span class="t-price-lg">NT$ ${totalPrice}</span>
          </div>
          <div class="t-sub">• ${formatOrderSummary(state.qty, state.specs, state.soldOut)}</div>
        </div>

        <div class="section-label">選擇付款方式</div>

        <button class="${isLine ? 'card-green-border' : 'card'}" style="text-align:left;display:flex;flex-direction:column;gap:6px;" type="button" data-action="pick-linepay">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span class="t-option-title">LINE Pay 一鍵付款</span>
            <span class="pill pill-green">優先起鍋</span>
          </div>
          <div class="t-sub">線上付款，立即排單現炸免等。</div>
        </button>

        <button class="${!isLine ? 'card-brand-border' : 'card'}" style="text-align:left;display:flex;flex-direction:column;gap:6px;" type="button" data-action="pick-cash">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span class="t-option-title">現場付現（臨櫃取號）</span>
            <span class="pill pill-amber">櫃檯審核</span>
          </div>
          <div class="t-sub">取得單號後 10 分鐘內臨櫃付款才下鍋。</div>
        </button>
      `;
  const bottomHTML = isLine
    ? `
          <div class="bottom-bar">
            <button class="cta-btn cta-btn-green" type="button" data-action="pay-linepay" ${totalQty === 0 ? 'disabled' : ''}>LINE Pay 立即付款 ➔</button>
            <div class="home-indicator"></div>
          </div>`
    : `
          <div class="bottom-bar">
            <button class="cta-btn" type="button" data-action="pay-cash" ${totalQty === 0 ? 'disabled' : ''}>現場付現取號 (#046) ➔</button>
            <div class="home-indicator"></div>
          </div>`;

  return { headerHTML, bodyHTML, bottomHTML };
}
