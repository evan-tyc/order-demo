import { renderSpecGroupsHTML } from '../shared/phoneChrome.js';

export function renderAuditTab(state, { orderPrice, compactItems, orderSpecGroups }) {
  const isCash046 = state.merchTab === 'Tab1Cash046';
  const fryingCount = 3 + (state.custStep === 'Step04Frying' ? 1 : 0) + state.posQueue.length;
  return `
        <div class="summary-strip" aria-label="訂單數量概覽">
          <div class="summary-stat">
            <span class="summary-stat-label">待收現</span>
            <span class="summary-stat-val ${isCash046 ? 'has-pending' : ''}">${isCash046 ? 1 : 0}</span>
          </div>
          <div class="summary-stat">
            <span class="summary-stat-label">線上已付</span>
            <span class="summary-stat-val">3</span>
          </div>
          <div class="summary-stat">
            <span class="summary-stat-label">油鍋中</span>
            <span class="summary-stat-val">${fryingCount}</span>
          </div>
        </div>

        ${isCash046 ? `
          <div class="card-brand-border" style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="t-order-no">#046</span>
                <span class="pill pill-amber-solid">新單・待付現</span>
              </div>
              <span class="t-meta-amber">剩餘 09:58</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="t-item-line">${compactItems}</span>
              <span class="t-price-lg">NT$ ${orderPrice}</span>
            </div>
            ${renderSpecGroupsHTML(orderSpecGroups)}
            <div class="btn-row">
              <button class="btn-sm btn-sm-outline" type="button" data-action="merch-cancel-cash">取消</button>
              <button class="btn-sm btn-sm-primary" type="button" data-action="merch-confirm-cash">確認收現（印單）</button>
            </div>
          </div>
        ` : `
          <div class="card-subtle" style="text-align:center;">
            <div class="t-card-title">目前無待收現訂單</div>
          </div>
        `}

        <div class="card" style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="t-order-no-sm">#047</span>
              <span class="pill pill-green">✓ LINE Pay 已付</span>
            </div>
            <span class="t-price-md">NT$ 140</span>
          </div>
          ${isCash046 ? `
            <div class="t-sub">招牌現炸脆皮臭豆腐 × 1、泡菜豆包 × 1（酥一點 / 微辣 / 素食不加） • 已入鍋</div>
          ` : `
            <div style="background:var(--brand-soft);border-radius:10px;padding:8px 10px;">
              <div class="t-sub-primary">招牌現炸脆皮臭豆腐 × 1 • 泡菜豆包 × 1</div>
              <div class="t-meta">酥一點 • 微辣 • 素食不加蒜</div>
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <span class="pill pill-brand">已入鍋</span>
            </div>
          `}
        </div>
      `;
}
