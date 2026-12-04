export function statusBarHTML() {
  return `
      <div class="ios-status-bar">
        <span class="status-time">18:30</span>
        <div class="dynamic-island"></div>
        <div class="status-right"><span>5G</span><span class="battery-icon"></span></div>
      </div>
    `;
}

export function custTypeToggleHTML(custTypeMode) {
  const isLarge = custTypeMode === 'large';
  return `<button class="type-toggle-btn ${isLarge ? 'active' : ''}" type="button" data-action="toggle-cust-type" aria-pressed="${isLarge}" title="切換顧客端字體大小">${isLarge ? '大字 ON' : '大字'}</button>`;
}

export const EMPTY_BOTTOM_BAR_HTML = '<div class="bottom-bar bottom-bar-empty" style="padding-top:8px;"><div class="home-indicator"></div></div>';

export function renderSpecGroupsHTML(groups) {
  if (groups.length <= 1) {
    const tags = groups[0] ? groups[0].tags : ['免炸', '固定風味'];
    return `<div style="display:flex;gap:6px;flex-wrap:wrap;">${tags.map(t => `<span class="pill pill-brand spec-pill">${t}</span>`).join('')}</div>`;
  }
  return `
      <div style="display:flex;flex-direction:column;gap:5px;">
        ${groups.map(g => `
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="spec-group-label">${g.label}：</span>
            ${g.tags.map(t => `<span class="pill pill-brand spec-pill">${t}</span>`).join('')}
          </div>
        `).join('')}
      </div>`;
}
