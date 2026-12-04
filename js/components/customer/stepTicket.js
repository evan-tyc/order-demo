import { formatOrderSummary } from '../../utils/order.js';
import { custTypeToggleHTML, EMPTY_BOTTOM_BAR_HTML } from '../shared/phoneChrome.js';

export function renderStep04Cash(state, { totalPrice }) {
  const snap = state.order046Snapshot;
  const headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">待付款憑證</span>
          <div class="cust-header-right">
            <span class="pill pill-amber">保留 09:58</span>
            ${custTypeToggleHTML(state.custTypeMode)}
          </div>
        </div>`;
  const bodyHTML = `
        <div class="ticket-card">
          <span class="t-meta">您的取餐號碼</span>
          <div class="ticket-num">#046</div>
          <span class="pill pill-amber">待臨櫃付現（尚未下鍋）</span>
        </div>

        <div class="card-amber" style="display:flex;flex-direction:column;gap:4px;">
          <div class="t-sub-amber" style="font-weight:900;">請至櫃檯付現 NT$ ${snap ? snap.totalPrice : totalPrice}</div>
          <div class="t-sub">10 分鐘內完成付款即下鍋現炸</div>
        </div>

        <div class="barcode-box">
          <div class="barcode-bars"></div>
          <span class="t-meta">收現條碼 • #046</span>
        </div>
      `;
  return { headerHTML, bodyHTML, bottomHTML: EMPTY_BOTTOM_BAR_HTML };
}

export function renderStep04Frying(state) {
  const headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">取餐憑證</span>
          <div class="cust-header-right">
            <span class="pill pill-brand">● 製作中</span>
            ${custTypeToggleHTML(state.custTypeMode)}
          </div>
        </div>`;
  const bodyHTML = `
        <div class="ticket-card">
          <span class="t-meta">您的取餐號碼</span>
          <div class="ticket-num">#046</div>
          <span class="pill pill-green">✓ 已付款・現炸製作中</span>
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:10px;">
          <span class="t-meta">製作進度</span>
          <div class="progress-steps">
            <div class="prog-step done">
              <span class="prog-step-num">1. 備料排單</span>
              <span class="prog-step-state">✓ 已完成</span>
            </div>
            <div class="prog-step active">
              <span class="prog-step-num">2. 下鍋炸製</span>
              <span class="prog-step-state">● 進行中</span>
            </div>
            <div class="prog-step">
              <span class="prog-step-num">3. 醬汁打包</span>
              <span class="prog-step-state">待處理</span>
            </div>
          </div>
          <div class="t-notice-bar">
            ${state.isGuest ? '請留意現場叫號或此畫面更新' : '起鍋時將自動震動通知取餐'}
          </div>
        </div>

        <div class="barcode-box">
          <div class="barcode-bars"></div>
          <span class="t-meta">取餐掃描條碼 • #046</span>
        </div>
      `;
  return { headerHTML, bodyHTML, bottomHTML: EMPTY_BOTTOM_BAR_HTML };
}

export function renderStep05Ready(state) {
  const headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">電子取餐憑證</span>
          <div class="cust-header-right">
            <span class="pill pill-green">● 已起鍋可取餐</span>
            ${custTypeToggleHTML(state.custTypeMode)}
          </div>
        </div>`;
  const bodyHTML = `
        <div class="card" style="background:var(--green-bg);border-color:var(--green);text-align:center;display:flex;flex-direction:column;gap:4px;">
          <div class="t-ready-title">餐點好了！</div>
          <div class="t-sub-primary">請至櫃檯出示條碼領餐</div>
        </div>

        <div class="ticket-card" style="border-color:var(--green);">
          <span class="t-meta">取餐號碼</span>
          <div class="ticket-num" style="color:var(--green);">#046</div>
          <div class="barcode-bars" style="margin-top:4px;"></div>
        </div>
      `;
  return { headerHTML, bodyHTML, bottomHTML: EMPTY_BOTTOM_BAR_HTML };
}

export function renderStep05Done(state) {
  const snap = state.order046Snapshot;
  const headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">訂單已完成</span>
          <div class="cust-header-right">
            <span class="pill pill-green">✓ 已核銷</span>
            ${custTypeToggleHTML(state.custTypeMode)}
          </div>
        </div>`;
  const bodyHTML = `
        <div class="card" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;padding:24px 16px;">
          <div style="width:60px;height:60px;border-radius:50%;background:var(--green);color:#fff;font-size:30px;font-weight:900;display:flex;align-items:center;justify-content:center;">✓</div>
          <div class="t-hero-title">已完成領餐！</div>
          <div class="t-sub">單號 #046 已核銷交付，祝您享用！</div>
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div class="t-card-title">本次訂單</div>
          <div class="t-sub">${snap ? snap.summary : formatOrderSummary(state.qty, state.specs, state.soldOut)}</div>
          <div class="t-meta-green">✓ 18:42 已完成取餐</div>
        </div>
      `;
  const bottomHTML = `
        <div class="bottom-bar">
          <button class="cta-btn" type="button" data-action="restart-flow">返回首頁・再點一單</button>
          <div class="home-indicator"></div>
        </div>`;
  return { headerHTML, bodyHTML, bottomHTML };
}
