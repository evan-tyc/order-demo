import { renderSpecGroupsHTML } from '../shared/phoneChrome.js';

export function renderFryerTab(state, { compactItems, orderSpecGroups }) {
  const is046Frying = state.custStep === 'Step04Frying';
  return `
        ${is046Frying ? `
          <div class="card-brand-border" style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="t-order-no">#046</span>
                <span class="pill pill-amber">剛入鍋・已付款</span>
              </div>
              <span class="t-timer-num">03:45</span>
            </div>
            ${renderSpecGroupsHTML(orderSpecGroups)}
            <div class="t-item-line">${compactItems}</div>
            <button class="cta-btn cta-btn-green" type="button" data-action="merch-fryer-done">✓ 起鍋完成（推播叫號）</button>
          </div>
        ` : `
          <div class="card-subtle" style="text-align:center;display:flex;flex-direction:column;gap:4px;">
            <div class="t-card-title">目前無進行中主線訂單</div>
            <div class="t-meta">待顧客完成付款或櫃檯確認收現後自動排入油鍋</div>
          </div>
        `}

        <div class="section-label">待炸佇列（${1 + state.posQueue.length} 單）</div>
        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="t-card-title">#047 • 排隊第 1 位</span>
            <span class="pill pill-green">LINE Pay 已付</span>
          </div>
          <div class="t-sub">招牌現炸脆皮臭豆腐 × 1、泡菜豆包 × 1（酥一點 / 微辣 / 素食不加）</div>
        </div>
        ${state.posQueue.map((order, idx) => `
          <div class="card" style="display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="t-card-title">${order.orderNo} • 排隊第 ${idx + 2} 位</span>
                <span class="pill pill-amber">現場代點</span>
              </div>
              <span class="pill ${order.paymentMethod === 'LINEPay' ? 'pill-green' : 'pill-brand'}">${order.paymentMethod === 'LINEPay' ? 'LINE Pay 已付' : '現金已收'}</span>
            </div>
            <div class="t-sub">${order.summary} • NT$ ${order.totalPrice}</div>
          </div>
        `).join('')}
      `;
}
