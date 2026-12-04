import {
  MENU_ITEMS,
  FRY_OPTION_META,
  SPICE_OPTIONS,
  GARLIC_OPTIONS
} from '../../data/menu.js';

export function renderCustomOptions(itemKey, hasFry, specsMap, isPos = false) {
  const s = specsMap[itemKey];
  if (!s) return '';
  const action = isPos ? 'pos-spec' : 'spec';
  return `
      <div class="menu-options">
        ${hasFry ? `
          <div>
            <div class="opt-group-label">炸度</div>
            <div class="chip-row chip-grid-2">
              ${FRY_OPTION_META.map(opt => `
                <button class="chip chip-stacked ${s.fry === opt.val ? 'selected' : ''}" type="button" data-action="${action}" data-item="${itemKey}" data-key="fry" data-val="${opt.val}">
                  <span class="chip-title">${opt.title}</span>
                  <span class="chip-sub">${opt.sub}</span>
                </button>
              `).join('')}
            </div>
          </div>` : ''}
        <div>
          <div class="opt-group-label">辣度</div>
          <div class="chip-row chip-grid-5">
            ${SPICE_OPTIONS.map(opt => `<button class="chip ${s.spice === opt ? 'selected' : ''}" type="button" data-action="${action}" data-item="${itemKey}" data-key="spice" data-val="${opt}">${opt}</button>`).join('')}
          </div>
        </div>
        <div>
          <div class="opt-group-label">蒜泥</div>
          <div class="chip-row chip-grid-3">
            ${GARLIC_OPTIONS.map(opt => `<button class="chip ${s.garlic === opt ? 'selected' : ''}" type="button" data-action="${action}" data-item="${itemKey}" data-key="garlic" data-val="${opt}">${opt}</button>`).join('')}
          </div>
        </div>
      </div>`;
}

export function renderMenuCardsHTML({ qtyMap, expandedItem, soldOut, specsMap, isPos = false }) {
  const toggleAction = isPos ? 'pos-toggle-item' : 'toggle-item';
  const qtyAction = isPos ? 'pos-qty' : 'qty';
  return MENU_ITEMS.map(item => {
    const itemSoldOut = soldOut[item.key];
    const isExp = item.hasCustom && expandedItem === item.key && !itemSoldOut;
    const itemQty = qtyMap[item.key];
    if (itemSoldOut) {
      return `
          <div class="menu-card locked">
            <div class="menu-head">
              <div class="menu-head-top">
                <div class="menu-name-row">
                  <span class="menu-name" style="color:var(--text-secondary);">${item.name}</span>
                </div>
                <span class="pill pill-red">已售罄</span>
              </div>
              <div class="menu-head-bottom">
                <div class="menu-price">NT$ ${item.price}</div>
              </div>
            </div>
          </div>
        `;
    }
    const headTopHTML = `
        <div class="menu-head-top">
          <div class="menu-name-row">
            <span class="menu-name">${item.name}</span>
            ${item.badge ? `<span class="pill pill-amber">${item.badge}</span>` : ''}
          </div>
          ${item.hasCustom ? `<span class="menu-chevron" aria-hidden="true">${isExp ? '▾' : '▸'}</span>` : ''}
        </div>`;
    const headToggleAttrs = item.hasCustom
      ? ` data-action="${toggleAction}" data-item="${item.key}"`
      : '';
    return `
        <div class="menu-card ${isExp ? 'expanded' : ''}">
          <div class="menu-head${item.hasCustom ? ' menu-head-toggle' : ''}"${headToggleAttrs}>
            ${headTopHTML}
            <div class="menu-head-bottom">
              <div class="menu-price">NT$ ${item.price}${!item.hasCustom && item.sub ? ` • ${item.sub}` : ''}</div>
              <div class="stepper">
                <button class="step-btn" type="button" data-action="${qtyAction}" data-item="${item.key}" data-delta="-1">−</button>
                <span class="step-qty">${itemQty}</span>
                <button class="step-btn plus" type="button" data-action="${qtyAction}" data-item="${item.key}" data-delta="1">+</button>
              </div>
            </div>
          </div>
          ${isExp ? renderCustomOptions(item.key, item.hasFry, specsMap, isPos) : ''}
        </div>
      `;
  }).join('');
}
