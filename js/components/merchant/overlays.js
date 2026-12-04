import { MENU_ITEMS } from "../../data/menu.js";
import { hasActiveOrder046, getSettlementStats } from "../../utils/order.js";

export function renderMerchantOverlay(state, soldOutCount) {
  if (state.merchOverlay === "control") {
    const statusPill =
      state.storeStatus === "closed"
        ? '<span class="pill pill-red">已打烊</span>'
        : state.storeStatus === "closing"
          ? '<span class="pill pill-amber">收尾中</span>'
          : '<span class="pill pill-green">● 營業中</span>';
    const allOut = soldOutCount === MENU_ITEMS.length;

    let closeSectionHTML = "";
    if (state.storeStatus === "open") {
      closeSectionHTML = `
          <button class="cta-btn cta-btn-red" type="button" data-action="request-close-store">一鍵打烊（停止接新單）</button>
        `;
    } else {
      const isClosing = state.storeStatus === "closing";
      closeSectionHTML = `
          ${
            isClosing
              ? `
            <div class="card-amber t-sub-amber">
              收尾中：尚有 #046 未完成，交餐後自動結算。
            </div>
          `
              : ""
          }
          <div class="btn-row">
            <button class="btn-sm btn-sm-outline" style="flex:1;" type="button" data-action="reopen-store">恢復營業</button>
            <button class="btn-sm btn-sm-primary" style="flex:1;" type="button" data-action="open-settlement">${isClosing ? "提前查看結算" : "查看今日結算"}</button>
          </div>
        `;
    }

    return `
      <div class="sheet-backdrop">
        <div class="sheet-card">
          <div class="sheet-handle"></div>
          <div class="sheet-header">
            <span class="sheet-title">攤位即時控管</span>
            <div class="sheet-header-actions">
              ${statusPill}
              <button class="sheet-close-btn" type="button" data-action="close-merch-overlay-only" aria-label="關閉攤位即時控管">
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
                </svg>
              </button>
            </div>
          </div>

          <div class="section-label" style="margin-bottom:-4px;">字級與操作模式</div>
          <div class="segmented" role="group" aria-label="店家字級與操作模式">
            <button class="seg-btn ${state.merchTypeMode === "large" ? "active" : ""}" type="button" data-action="set-merch-type" data-val="large">預設大字</button>
            <button class="seg-btn ${state.merchTypeMode === "easy" ? "active" : ""}" type="button" data-action="set-merch-type" data-val="easy">易讀易操作</button>
          </div>
          

          <div class="section-label" style="margin-bottom:-4px;">品項停售</div>
          <div class="control-list">
            ${MENU_ITEMS.map((item) => {
              const out = state.soldOut[item.key];
              return `
                <div class="control-item-row">
                  <div class="control-item-info">
                    <div class="control-item-name">${item.name} ($${item.price})</div>
                    <div class="control-item-status ${out ? "is-out" : "is-on"}">
                      ${out ? "● 已停售" : "● 供應中"}
                    </div>
                  </div>
                  <button class="btn-sm ${out ? "btn-sm-green" : "btn-sm-red"}" style="flex:0 0 auto;min-width:86px;" type="button" data-action="toggle-stock" data-item="${item.key}">
                    ${out ? "✓ 恢復" : "停售"}
                  </button>
                </div>
              `;
            }).join("")}
          </div>
          ${allOut && state.storeStatus === "open" ? `<div class="t-meta-amber">全品項已售罄，建議直接點下方一鍵打烊</div>` : ""}

          <div class="section-label" style="margin-top:2px;margin-bottom:-4px;">營業與打烊控管</div>
          ${closeSectionHTML}
        </div>
      </div>`;
  }

  if (state.merchOverlay === "close-confirm") {
    const hasActive = hasActiveOrder046(state.custStep);
    return `
      <div class="sheet-backdrop">
        <div class="sheet-card">
          <div class="sheet-handle"></div>
          <div class="sheet-title">確認要立即打烊嗎？</div>
          <div class="sheet-desc">將立即停止顧客點餐與現場代點。</div>
          ${
            hasActive
              ? `<div class="card-amber t-sub-amber">尚有 #046 進行中，完成交餐後將自動彈出今日結算。</div>`
              : `<div class="card t-sub-green" style="background:var(--green-bg);border-color:var(--green);">✓ 目前無進行中訂單，確認後將顯示今日結算。</div>`
          }
          <div class="btn-row">
            <button class="btn-sm btn-sm-outline" style="flex:1;" type="button" data-action="cancel-close-confirm">取消</button>
            <button class="cta-btn cta-btn-red" style="flex:1.4;" type="button" data-action="confirm-close-store">確認打烊</button>
          </div>
        </div>
      </div>`;
  }

  if (state.merchOverlay === "settlement") {
    const stats = getSettlementStats(state.dailyLedger);
    const isClosingPreview = state.storeStatus === "closing";
    return `
      <div class="sheet-backdrop">
        <div class="sheet-card">
          <div class="sheet-handle"></div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span class="sheet-title">今日打烊結算</span>
            <span class="pill ${isClosingPreview ? "pill-amber" : "pill-red"}">${isClosingPreview ? "收尾預覽" : "已打烊"}</span>
          </div>

          <div class="settlement-hero">
            <div class="t-meta">今日實收總額</div>
            <div class="settlement-hero-amount">NT$ ${stats.totalAmount.toLocaleString()}</div>
            <div class="t-meta-green">共成交 ${stats.totalCount} 筆訂單</div>
          </div>

          <div class="settlement-grid">
            <div class="settlement-stat-card">
              <div class="t-meta">現金實收</div>
              <div class="settlement-stat-val">NT$ ${stats.cashAmount.toLocaleString()}</div>
              <div class="t-meta">${stats.cashCount} 筆</div>
            </div>
            <div class="settlement-stat-card">
              <div class="t-meta">LINE Pay</div>
              <div class="settlement-stat-val" style="color:var(--green);">NT$ ${stats.linePayAmount.toLocaleString()}</div>
              <div class="t-meta">${stats.linePayCount} 筆</div>
            </div>
          </div>

          ${state.custStep === "Step04Cash" ? `<div class="t-meta-amber" style="text-align:center;">※ #046 尚未收現，未計入實收總額</div>` : ""}

          <div class="btn-row">
            <button class="btn-sm btn-sm-outline" style="flex:1;" type="button" data-action="reopen-store">恢復營業</button>
            <button class="cta-btn" style="flex:1.4;" type="button" data-action="close-merch-overlay-only">完成收攤</button>
          </div>
        </div>
      </div>`;
  }

  return "";
}
