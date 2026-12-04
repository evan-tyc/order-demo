export function renderPickupTab(state, { compactItems, orderSpecGroups }) {
  const waitingPickupListHTML = `
        <div class="section-label">待領餐清單</div>
        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="t-card-title">#043 • 訪客（無推播）</span>
            <span class="pill pill-red">久候 08:30</span>
          </div>
          <div class="t-sub">泡菜豆包 × 1（正常炸 / 不辣 / 素食不加） • NT$ 60</div>
        </div>
      `;

  if (state.merchTab === 'Tab3PickupReady') {
    const is046Ready = state.custStep === 'Step05Ready';
    const pickupSpecText = orderSpecGroups
      .map(g => (orderSpecGroups.length > 1 && g.label ? `${g.label}（${g.tags.join(' / ')}）` : g.tags.join(' • ')))
      .join('；');
    return `
          <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="t-card-title">出餐台 A / 叫號廣播</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="pill pill-green">● 待取 ${is046Ready ? 2 : 1} 組</span>
              <span class="pill pill-brand">保溫燈正常</span>
            </div>
          </div>

          ${is046Ready ? `
            <div class="card-green-border" style="display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:6px;">
                  <span class="t-order-no">#046</span>
                  <span class="pill pill-amber">已出餐 00:15</span>
                </div>
                <span class="pill pill-green">${state.isGuest ? '訪客取餐' : 'LINE 會員'}</span>
              </div>
              <div class="t-item-line">${compactItems}</div>
              <div class="t-sub">${pickupSpecText}（外帶自取）</div>
              <div class="btn-row">
                <button class="btn-sm btn-sm-outline" style="flex:1;" type="button" data-action="merch-recall">重新叫號</button>
                <button class="btn-sm btn-sm-outline" style="flex:1;" type="button" data-action="merch-push">LINE 推播</button>
              </div>
              <button class="cta-btn cta-btn-green" type="button" data-action="merch-verify-pickup">✓ 完成核銷交餐</button>
            </div>
          ` : `
            <div class="card-subtle" style="text-align:center;">
              <div class="t-card-title">目前無已起鍋主線訂單</div>
            </div>
          `}

          ${waitingPickupListHTML}
        `;
  }

  return `
          <div class="card" style="background:var(--green-bg);border-color:var(--green);">
            <div class="t-sub-green" style="font-weight:900;">✓ #046 已核銷交餐</div>
          </div>

          <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="t-card-title">出餐台 A / 叫號廣播</span>
            <span class="pill pill-brand">● 待取 1 組 • 保溫正常</span>
          </div>

          ${waitingPickupListHTML}
        `;
}
