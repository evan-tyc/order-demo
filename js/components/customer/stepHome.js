import { custTypeToggleHTML } from '../shared/phoneChrome.js';

export function renderClosedView(state) {
  const headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">脆皮臭豆腐 • 線上點餐</span>
          <div class="cust-header-right">
            <span class="pill pill-red">已打烊</span>
            ${custTypeToggleHTML(state.custTypeMode)}
          </div>
        </div>`;
  const bodyHTML = `
        <div class="closed-hero-card">
          <div class="t-hero-title">今日已打烊</div>
          <div class="t-sub">
            感謝今日光臨！目前已停止線上接單與現場代點，明日 17:00 準時開鍋。
          </div>
          <span class="pill pill-red">停止接新單</span>
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div class="t-card-title">營業資訊</div>
          <div class="t-sub">• 營業時間：每日 17:00 – 23:30</div>
          <div class="t-sub">• 已下單之取餐憑證仍可正常查看與取餐</div>
        </div>
      `;
  const bottomHTML = `
        <div class="bottom-bar">
          <button class="cta-btn" type="button" disabled>今日已打烊・暫停點餐</button>
          <div class="footer-meta">店家恢復營業後將即時開放點餐</div>
          <div class="home-indicator"></div>
        </div>`;
  return { headerHTML, bodyHTML, bottomHTML };
}

export function renderStep01(state) {
  const headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">脆皮臭豆腐 • 線上點餐</span>
          <div class="cust-header-right">${custTypeToggleHTML(state.custTypeMode)}</div>
        </div>`;
  const bodyHTML = `
        <div class="card-amber" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span class="pill pill-amber-solid">攤位狀態：接單中</span>
          <span class="t-sub-primary">前方等待 <strong class="t-accent-num">${state.waitingCount}</strong> 組</span>
        </div>

        <div class="section-label">用餐型態選擇</div>
        <div class="segmented">
          <button class="seg-btn active" type="button">外帶自取（推薦）</button>
          <button class="seg-btn" type="button" data-action="seg-dinein">內用（目前客滿）</button>
        </div>

        <div class="section-label">登入與叫號通知方式</div>
        <button class="auth-card line" type="button" data-action="auth-line">
          <div class="line-badge">LINE</div>
          <div class="auth-info">
            <div class="auth-title-row">
              <span class="auth-title">LINE 帳號一鍵授權</span>
              <span class="pill pill-green">推薦</span>
            </div>
            <div class="auth-sub">起鍋震動通知・支援 LINE Pay</div>
          </div>
          <span class="chevron">›</span>
        </button>

        <button class="auth-card guest" type="button" data-action="auth-guest">
          <div class="guest-badge">訪客</div>
          <div class="auth-info">
            <div class="auth-title-row">
              <span class="auth-title">免登入快速訪客點餐</span>
            </div>
            <div class="auth-sub">免登入・憑畫面臨櫃取餐</div>
          </div>
          <span class="chevron">›</span>
        </button>
      `;
  const bottomHTML = `
        <div class="bottom-bar">
          <button class="cta-btn" type="button" data-action="enter-menu">進入菜單點餐 ➔</button>
          <div class="home-indicator"></div>
        </div>`;
  return { headerHTML, bodyHTML, bottomHTML };
}
