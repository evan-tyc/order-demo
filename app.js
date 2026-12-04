(() => {
  'use strict';

  const PRICES = { tofu: 80, doubao: 60, kimchi: 40 };
  const MENU_ITEMS = [
    { key: 'tofu', name: '招牌現炸脆皮臭豆腐', shortName: '臭豆腐', price: 80, hasFry: true, hasCustom: true, badge: '主打', sub: '' },
    { key: 'doubao', name: '泡菜豆包', shortName: '豆包', price: 60, hasFry: true, hasCustom: true, badge: null, sub: '' },
    { key: 'kimchi', name: '單點泡菜', shortName: '泡菜', price: 40, hasFry: false, hasCustom: false, badge: null, sub: '免客製' }
  ];
  const FRY_OPTIONS = ['正常（外酥內嫩）', '酥一點（金黃脆口）'];
  const FRY_OPTION_META = [
    { val: FRY_OPTIONS[0], title: '正常', sub: '外酥內嫩' },
    { val: FRY_OPTIONS[1], title: '酥一點', sub: '金黃脆口' }
  ];
  const SPICE_OPTIONS = ['不辣', '微辣', '小辣', '中辣', '大辣'];
  const GARLIC_OPTIONS = ['正常蒜', '多蒜', '素食不加'];

  function createDefaultPosDraft(soldOut = { tofu: false, doubao: false, kimchi: false }) {
    return {
      posQty: {
        tofu: soldOut.tofu ? 0 : 1,
        doubao: 0,
        kimchi: 0
      },
      posExpandedItem: !soldOut.tofu ? 'tofu' : (!soldOut.doubao ? 'doubao' : null),
      posPaymentMethod: 'Cash',
      posSpecs: {
        tofu: { fry: FRY_OPTIONS[0], spice: '小辣', garlic: '正常蒜' },
        doubao: { fry: FRY_OPTIONS[0], spice: '微辣', garlic: '正常蒜' }
      }
    };
  }

  const CUST_TYPE_STORAGE_KEY = 'order_demo_cust_type_mode';
  const MERCH_TYPE_STORAGE_KEY = 'order_demo_merch_type_mode';

  function loadTypeMode(key, allowed, fallback) {
    try {
      const val = localStorage.getItem(key);
      return allowed.includes(val) ? val : fallback;
    } catch {
      return fallback;
    }
  }

  function saveTypeMode(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  function createInitialState() {
    return {
      custStep: 'Step01',
      merchTab: 'Tab1Idle',
      qtyTofu: 1,
      qtyDoubao: 0,
      qtyKimchi: 0,
      paymentMethod: 'LINEPay',
      soldOut: { tofu: false, doubao: false, kimchi: false },
      storeStatus: 'open', // 'open' | 'closing' | 'closed'
      isGuest: false,
      waitingCount: 3,
      expandedItem: 'tofu',
      specs: {
        tofu: { fry: FRY_OPTIONS[0], spice: '小辣', garlic: '正常蒜' },
        doubao: { fry: FRY_OPTIONS[0], spice: '微辣', garlic: '正常蒜' }
      },
      posOrderNumber: 48,
      ...createDefaultPosDraft(),
      posQueue: [],
      custOverlay: null, // null | 'dinein'
      merchOverlay: null, // null | 'control' | 'close-confirm' | 'settlement'
      merchSnackbar: null,
      fryerUnread: false,
      dailyLedger: {
        baseCashAmount: 2480,
        baseCashCount: 24,
        baseLinePayAmount: 3120,
        baseLinePayCount: 28,
        extraCashAmount: 0,
        extraCashCount: 0,
        extraLinePayAmount: 0,
        extraLinePayCount: 0,
        order046Settled: false
      },
      order046Snapshot: null,
      custToast: null,
      merchToast: null,
      viewMode: window.innerWidth <= 900 ? 'single' : 'dual',
      activePhone: 'customer',
      toolbarHidden: false,
      unreadCust: false,
      unreadMerch: false,
      custTypeMode: loadTypeMode(CUST_TYPE_STORAGE_KEY, ['standard', 'large'], 'standard'),
      merchTypeMode: loadTypeMode(MERCH_TYPE_STORAGE_KEY, ['large', 'easy'], 'large')
    };
  }

  function isMobileNative() {
    return window.innerWidth <= 768;
  }

  let state = createInitialState();
  let toastTimers = { cust: null, merch: null };
  let snackbarTimer = null;

  const $custPhone = document.getElementById('customer-phone');
  const $merchPhone = document.getElementById('merchant-phone');
  const $capCust = document.getElementById('cap-cust-step');
  const $capMerch = document.getElementById('cap-merch-tab');
  const $toolbar = document.getElementById('pres-toolbar');
  const $btnShowTb = document.getElementById('btn-show-tb');
  const $stageWrap = document.getElementById('stage-wrap');
  const $dualStage = document.getElementById('dual-stage');
  const $switcher = document.getElementById('phone-switcher');
  const $switchCust = document.getElementById('switch-cust');
  const $switchMerch = document.getElementById('switch-merch');
  const $badgeCust = document.getElementById('badge-cust');
  const $badgeMerch = document.getElementById('badge-merch');
  const $btnModeDual = document.getElementById('btn-mode-dual');
  const $btnModeSingle = document.getElementById('btn-mode-single');
  const $btnCustStd = document.getElementById('btn-cust-std');
  const $btnCustLarge = document.getElementById('btn-cust-large');
  const $btnMerchLarge = document.getElementById('btn-merch-large');
  const $btnMerchEasy = document.getElementById('btn-merch-easy');
  const $mobileFab = document.getElementById('mobile-fab');
  const $mobileFabDot = document.getElementById('mobile-fab-dot');
  const $mobileSheet = document.getElementById('mobile-switch-sheet');
  const $mobileSheetStatus = document.getElementById('mobile-sheet-status');
  const $msCust = document.getElementById('ms-cust');
  const $msMerch = document.getElementById('ms-merch');
  const $msBadgeCust = document.getElementById('ms-badge-cust');
  const $msBadgeMerch = document.getElementById('ms-badge-merch');
  const $msReset = document.getElementById('ms-reset');
  let lastMobileNative = isMobileNative();
  let userPickedViewMode = false;
  let fabPos = { customized: false, side: 'right', topRatio: 0.72 };

  function getSoldOutCount() {
    return Object.values(state.soldOut).filter(Boolean).length;
  }

  function hasActiveOrder046() {
    return ['Step04Cash', 'Step04Frying', 'Step05Ready'].includes(state.custStep);
  }

  function getSettlementStats() {
    const l = state.dailyLedger;
    const cashAmount = l.baseCashAmount + l.extraCashAmount;
    const cashCount = l.baseCashCount + l.extraCashCount;
    const linePayAmount = l.baseLinePayAmount + l.extraLinePayAmount;
    const linePayCount = l.baseLinePayCount + l.extraLinePayCount;
    return {
      cashAmount,
      cashCount,
      linePayAmount,
      linePayCount,
      totalAmount: cashAmount + linePayAmount,
      totalCount: cashCount + linePayCount
    };
  }

  function getTotals() {
    const tQty = state.soldOut.tofu ? 0 : state.qtyTofu;
    const dQty = state.soldOut.doubao ? 0 : state.qtyDoubao;
    const kQty = state.soldOut.kimchi ? 0 : state.qtyKimchi;
    const totalQty = tQty + dQty + kQty;
    const totalPrice =
      tQty * PRICES.tofu +
      dQty * PRICES.doubao +
      kQty * PRICES.kimchi;
    return { totalQty, totalPrice, tQty, dQty, kQty };
  }

  function getPosTotals() {
    const tQty = state.soldOut.tofu ? 0 : state.posQty.tofu;
    const dQty = state.soldOut.doubao ? 0 : state.posQty.doubao;
    const kQty = state.soldOut.kimchi ? 0 : state.posQty.kimchi;
    const totalQty = tQty + dQty + kQty;
    const totalPrice =
      tQty * PRICES.tofu +
      dQty * PRICES.doubao +
      kQty * PRICES.kimchi;
    return { totalQty, totalPrice, tQty, dQty, kQty };
  }

  function formatOrderSummaryFrom(qtys, specsMap) {
    const parts = [];
    if (!state.soldOut.tofu && qtys.tofu > 0) {
      const s = specsMap.tofu;
      const fryShort = s.fry.startsWith('正常') ? '正常炸' : '酥一點';
      parts.push(`招牌現炸脆皮臭豆腐（${fryShort} / ${s.spice} / ${s.garlic}）× ${qtys.tofu}`);
    }
    if (!state.soldOut.doubao && qtys.doubao > 0) {
      const s = specsMap.doubao;
      const fryShort = s.fry.startsWith('正常') ? '正常炸' : '酥一點';
      parts.push(`泡菜豆包（${fryShort} / ${s.spice} / ${s.garlic}）× ${qtys.doubao}`);
    }
    if (!state.soldOut.kimchi && qtys.kimchi > 0) {
      parts.push(`單點泡菜 × ${qtys.kimchi}`);
    }
    return parts.length ? parts.join('、') : '尚未選擇餐點';
  }

  function formatOrderSummary() {
    return formatOrderSummaryFrom(
      { tofu: state.qtyTofu, doubao: state.qtyDoubao, kimchi: state.qtyKimchi },
      state.specs
    );
  }

  function formatPosOrderSummary() {
    return formatOrderSummaryFrom(state.posQty, state.posSpecs);
  }

  function formatCompactItems() {
    const items = [];
    if (!state.soldOut.tofu && state.qtyTofu > 0) items.push(`招牌現炸脆皮臭豆腐\u00A0×\u00A0${state.qtyTofu}`);
    if (!state.soldOut.doubao && state.qtyDoubao > 0) items.push(`泡菜豆包\u00A0×\u00A0${state.qtyDoubao}`);
    if (!state.soldOut.kimchi && state.qtyKimchi > 0) items.push(`單點泡菜\u00A0×\u00A0${state.qtyKimchi}`);
    return items.join(' • ') || '招牌現炸脆皮臭豆腐\u00A0×\u00A01';
  }

  function getOrderSpecGroups(qtys, specsMap, ignoreSoldOut = false) {
    const groups = [];
    if ((ignoreSoldOut || !state.soldOut.tofu) && qtys.tofu > 0) {
      const s = specsMap.tofu;
      const fryShort = s.fry.startsWith('正常') ? '正常炸' : '酥一點';
      groups.push({ label: '臭豆腐', tags: [fryShort, s.spice, s.garlic] });
    }
    if ((ignoreSoldOut || !state.soldOut.doubao) && qtys.doubao > 0) {
      const s = specsMap.doubao;
      const fryShort = s.fry.startsWith('正常') ? '正常炸' : '酥一點';
      groups.push({ label: '豆包', tags: [fryShort, s.spice, s.garlic] });
    }
    if (!groups.length) {
      groups.push({ label: null, tags: ['免炸', '固定風味'] });
    }
    return groups;
  }

  function renderSpecGroupsHTML(groups) {
    if (groups.length <= 1) {
      const tags = groups[0] ? groups[0].tags : ['免炸', '固定風味'];
      return `<div style="display:flex;gap:6px;flex-wrap:wrap;">${tags.map(t => `<span class="pill pill-brand">${t}</span>`).join('')}</div>`;
    }
    return `
      <div style="display:flex;flex-direction:column;gap:5px;">
        ${groups.map(g => `
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="spec-group-label">${g.label}：</span>
            ${g.tags.map(t => `<span class="pill pill-brand">${t}</span>`).join('')}
          </div>
        `).join('')}
      </div>`;
  }

  function createOrder046Snapshot() {
    const totals = getTotals();
    return {
      totalQty: totals.totalQty,
      totalPrice: totals.totalPrice,
      summary: formatOrderSummary(),
      compactItems: formatCompactItems(),
      specGroups: getOrderSpecGroups({ tofu: totals.tQty, doubao: totals.dQty, kimchi: totals.kQty }, state.specs, true)
    };
  }

  function updateUnreadUI() {
    $badgeCust.classList.toggle('hidden', !state.unreadCust);
    $badgeMerch.classList.toggle('hidden', !state.unreadMerch);
    $msBadgeCust.classList.toggle('hidden', !state.unreadCust);
    $msBadgeMerch.classList.toggle('hidden', !state.unreadMerch);
    const hasUnreadForOther =
      (state.activePhone === 'customer' && state.unreadMerch) ||
      (state.activePhone === 'merchant' && state.unreadCust);
    $mobileFabDot.classList.toggle('hidden', !hasUnreadForOther);
  }

  function flashPhone(target) {
    const el = target === 'customer' ? $custPhone : $merchPhone;
    el.classList.remove('sync-flash');
    void el.offsetWidth;
    el.classList.add('sync-flash');
    const isSingle = state.viewMode === 'single' || window.innerWidth <= 900;
    if (isSingle && state.activePhone !== target) {
      if (target === 'customer') state.unreadCust = true;
      if (target === 'merchant') state.unreadMerch = true;
      updateUnreadUI();
    }
  }

  function showToast(who, msg) {
    if (who === 'customer') {
      state.custToast = msg;
      clearTimeout(toastTimers.cust);
      toastTimers.cust = setTimeout(() => { state.custToast = null; render(); }, 2200);
    } else {
      state.merchToast = msg;
      clearTimeout(toastTimers.merch);
      toastTimers.merch = setTimeout(() => { state.merchToast = null; render(); }, 2200);
    }
    render();
  }

  function clearMerchSnackbar() {
    clearTimeout(snackbarTimer);
    snackbarTimer = null;
    state.merchSnackbar = null;
  }

  function showMerchSnackbar(config, duration = 4000) {
    clearTimeout(snackbarTimer);
    state.merchSnackbar = config;
    snackbarTimer = setTimeout(() => {
      state.merchSnackbar = null;
      snackbarTimer = null;
      render();
    }, duration);
    render();
  }

  function statusBarHTML() {
    return `
      <div class="ios-status-bar">
        <span class="status-time">18:30</span>
        <div class="dynamic-island"></div>
        <div class="status-right"><span>5G</span><span class="battery-icon"></span></div>
      </div>
    `;
  }

  function custTypeToggleHTML() {
    const isLarge = state.custTypeMode === 'large';
    return `<button class="type-toggle-btn ${isLarge ? 'active' : ''}" type="button" data-action="toggle-cust-type" aria-pressed="${isLarge}" title="切換顧客端字體大小">${isLarge ? '大字 ON' : '大字'}</button>`;
  }

  function renderCustomerPhone() {
    const { totalQty, totalPrice, tQty, dQty, kQty } = getTotals();
    const snap = state.order046Snapshot;
    const step = state.custStep;
    const isClosedBrowsing = state.storeStatus !== 'open' && ['Step01', 'Step02', 'Step02SoldOut', 'Step03LinePay', 'Step03Cash'].includes(step);
    let headerHTML = '';
    let bodyHTML = '';
    let bottomHTML = '';

    if (isClosedBrowsing) {
      headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">脆皮臭豆腐 • 線上點餐</span>
          <div class="cust-header-right">
            <span class="pill pill-red">已打烊</span>
            ${custTypeToggleHTML()}
          </div>
        </div>`;
      bodyHTML = `
        <div class="closed-hero-card">
          <div class="t-hero-title">今日已打烊</div>
          <div class="t-body-sub">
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
      bottomHTML = `
        <div class="bottom-bar">
          <button class="cta-btn" type="button" disabled>今日已打烊・暫停點餐</button>
          <div class="footer-meta">店家恢復營業後將即時開放點餐</div>
          <div class="home-indicator"></div>
        </div>`;
    } else if (step === 'Step01') {
      headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">脆皮臭豆腐 • 線上點餐</span>
          <div class="cust-header-right">${custTypeToggleHTML()}</div>
        </div>`;
      bodyHTML = `
        <div class="card-amber" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span class="pill pill-amber-solid">攤位狀態：接單中</span>
          <span class="t-sub-primary">前方等待 <strong class="t-accent-num">${state.waitingCount}</strong> 組</span>
        </div>

        <div class="section-label">用餐型態選擇</div>
        <div class="segmented">
          <button class="seg-btn active" type="button" data-action="seg-takeout">外帶自取（推薦）</button>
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
      bottomHTML = `
        <div class="bottom-bar">
          <button class="cta-btn" type="button" data-action="enter-menu">進入菜單點餐 ➔</button>
          <div class="home-indicator"></div>
        </div>`;
    } else if (step === 'Step02' || step === 'Step02SoldOut') {
      const soldOutCount = getSoldOutCount();
      const isSoldOut = soldOutCount > 0;
      const soldOutNames = MENU_ITEMS.filter(m => state.soldOut[m.key]).map(m => `「${m.name}」`).join('、');
      const qtyMap = { tofu: tQty, doubao: dQty, kimchi: kQty };

      headerHTML = `
        <div class="cust-header">
          <button class="back-btn" type="button" data-action="back-step01">‹ 返回</button>
          <span class="cust-header-title">選擇餐點</span>
          <div class="cust-header-right">
            ${isSoldOut ? `<span class="pill pill-red">● ${soldOutCount} 項售罄</span>` : ''}
            ${custTypeToggleHTML()}
          </div>
        </div>`;

      const menuCardsHTML = renderMenuCardsHTML(qtyMap, state.expandedItem, false);

      bodyHTML = `
        ${isSoldOut ? `<div class="alert-banner alert-banner-red">${soldOutNames}已售罄${soldOutCount < 3 ? '，其餘品項仍可正常點餐' : ''}</div>` : ''}
        ${menuCardsHTML}
      `;

      bottomHTML = `
        <div class="bottom-bar">
          <div class="summary-row">
            <span>合計 ${totalQty} 份餐點${isSoldOut ? '（已排除售罄品項）' : ''}</span>
            <span class="summary-price">NT$ ${totalPrice}</span>
          </div>
          <button class="cta-btn" type="button" data-action="go-pay" ${totalQty === 0 ? 'disabled' : ''}>前往確認付款 ➔</button>
          <div class="home-indicator"></div>
        </div>`;
    } else if (step === 'Step03LinePay' || step === 'Step03Cash') {
      const isLine = step === 'Step03LinePay';
      headerHTML = `
        <div class="cust-header">
          <button class="back-btn" type="button" data-action="back-step02">‹ 修改餐點</button>
          <span class="cust-header-title">確認付款</span>
          <div class="cust-header-right">
            <span class="t-meta">3 / 5</span>
            ${custTypeToggleHTML()}
          </div>
        </div>`;
      bodyHTML = `
        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span class="t-card-title">訂單品項摘要（外帶自取）</span>
            <span class="summary-price">NT$ ${totalPrice}</span>
          </div>
          <div class="t-sub">• ${formatOrderSummary()}</div>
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
      bottomHTML = isLine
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
    } else if (step === 'Step04Cash') {
      headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">待付款憑證</span>
          <div class="cust-header-right">
            <span class="pill pill-amber">保留 09:58</span>
            ${custTypeToggleHTML()}
          </div>
        </div>`;
      bodyHTML = `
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
      bottomHTML = `<div class="bottom-bar bottom-bar-empty" style="padding-top:8px;"><div class="home-indicator"></div></div>`;
    } else if (step === 'Step04Frying') {
      headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">取餐憑證</span>
          <div class="cust-header-right">
            <span class="pill pill-brand">● 製作中</span>
            ${custTypeToggleHTML()}
          </div>
        </div>`;
      bodyHTML = `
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
      bottomHTML = `<div class="bottom-bar bottom-bar-empty" style="padding-top:8px;"><div class="home-indicator"></div></div>`;
    } else if (step === 'Step05Ready') {
      headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">電子取餐憑證</span>
          <div class="cust-header-right">
            <span class="pill pill-green">● 已起鍋可取餐</span>
            ${custTypeToggleHTML()}
          </div>
        </div>`;
      bodyHTML = `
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
      bottomHTML = `<div class="bottom-bar bottom-bar-empty" style="padding-top:8px;"><div class="home-indicator"></div></div>`;
    } else if (step === 'Step05Done') {
      headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">訂單已完成</span>
          <div class="cust-header-right">
            <span class="pill pill-green">✓ 已核銷</span>
            ${custTypeToggleHTML()}
          </div>
        </div>`;
      bodyHTML = `
        <div class="card" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;padding:24px 16px;">
          <div style="width:60px;height:60px;border-radius:50%;background:var(--green);color:#fff;font-size:30px;font-weight:900;display:flex;align-items:center;justify-content:center;">✓</div>
          <div class="t-hero-title">已完成領餐！</div>
          <div class="t-body-sub">單號 #046 已核銷交付，祝您享用！</div>
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div class="t-card-title">本次訂單</div>
          <div class="t-sub">${snap ? snap.summary : formatOrderSummary()}</div>
          <div class="t-meta-green">✓ 18:42 已完成取餐</div>
        </div>
      `;
      bottomHTML = `
        <div class="bottom-bar">
          <button class="cta-btn" type="button" data-action="restart-flow">返回首頁・再點一單</button>
          <div class="home-indicator"></div>
        </div>`;
    }

    const overlayHTML = state.custOverlay === 'dinein' ? `
      <div class="sheet-backdrop" data-backdrop="cust">
        <div class="sheet-card">
          <div class="sheet-handle"></div>
          <div class="sheet-title">目前內用座位已滿</div>
          <div class="sheet-desc">為避免久候，現階段僅開放「外帶自取」快速取餐。點擊下方按鈕即可立即外帶點餐！</div>
          <button class="cta-btn" type="button" data-action="close-cust-overlay">改用外帶自取點餐</button>
        </div>
      </div>` : '';

    const toastHTML = state.custToast ? `<div class="phone-toast">${state.custToast}</div>` : '';

    $custPhone.innerHTML = `${statusBarHTML()}${headerHTML}<div class="phone-body">${bodyHTML}</div>${bottomHTML}${overlayHTML}${toastHTML}`;
    $capCust.textContent = step;
  }

  function renderMenuCardsHTML(qtyMap, expandedItem, isPos = false) {
    const toggleAction = isPos ? 'pos-toggle-item' : 'toggle-item';
    const qtyAction = isPos ? 'pos-qty' : 'qty';
    return MENU_ITEMS.map(item => {
      const itemSoldOut = state.soldOut[item.key];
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
      const headTopHTML = item.hasCustom
        ? `
            <button class="menu-head-top menu-head-toggle" type="button" data-action="${toggleAction}" data-item="${item.key}">
              <div class="menu-name-row">
                <span class="menu-name">${item.name}</span>
                ${item.badge ? `<span class="pill pill-amber">${item.badge}</span>` : ''}
              </div>
              <span class="menu-chevron" aria-hidden="true">${isExp ? '▾' : '▸'}</span>
            </button>`
        : `
            <div class="menu-head-top">
              <div class="menu-name-row">
                <span class="menu-name">${item.name}</span>
                ${item.badge ? `<span class="pill pill-amber">${item.badge}</span>` : ''}
              </div>
            </div>`;
      return `
        <div class="menu-card ${isExp ? 'expanded' : ''}">
          <div class="menu-head">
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
          ${isExp ? renderCustomOptions(item.key, item.hasFry, isPos) : ''}
        </div>
      `;
    }).join('');
  }

  function renderCustomOptions(itemKey, hasFry, isPos = false) {
    const s = isPos ? state.posSpecs[itemKey] : state.specs[itemKey];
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

  function renderMerchantPhone() {
    const { totalPrice, tQty, dQty, kQty } = getTotals();
    const tab = state.merchTab;
    const snap = state.order046Snapshot;
    const orderPrice = snap ? snap.totalPrice : totalPrice;
    const compactItems = snap ? snap.compactItems : formatCompactItems();
    const orderSpecGroups = snap ? snap.specGroups : getOrderSpecGroups({ tofu: tQty, doubao: dQty, kimchi: kQty }, state.specs);
    const soldOutCount = getSoldOutCount();
    const isStoreStopped = state.storeStatus !== 'open';

    let statusPillClass = 'open';
    let statusPillText = '營業中 ▾';
    if (state.storeStatus === 'closed') {
      statusPillClass = 'closed';
      statusPillText = '已打烊 ▾';
    } else if (state.storeStatus === 'closing') {
      statusPillClass = 'closing';
      statusPillText = `收尾中 (${hasActiveOrder046() ? 1 : 0}) ▾`;
    } else if (soldOutCount > 0) {
      statusPillClass = 'warning';
      statusPillText = `${soldOutCount}項售罄 ▾`;
    }

    const topBarHTML = `
      <div class="merch-topbar">
        <div class="printer-pill"><span class="printer-dot"></span>熱感機 24ms</div>
        <div class="merch-title">攤位後台</div>
        <button class="store-status-pill ${statusPillClass}" type="button" data-action="open-control-sheet">
          <span class="status-dot"></span>
          <span>${statusPillText}</span>
        </button>
      </div>`;

    let bodyHTML = '';

    if (tab === 'Tab1Idle' || tab === 'Tab1Cash046') {
      const isCash046 = tab === 'Tab1Cash046';
      const fryingCount = 3 + (state.custStep === 'Step04Frying' ? 1 : 0) + state.posQueue.length;
      bodyHTML = `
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
    } else if (tab === 'Tab2Fryer046') {
      const is046Frying = state.custStep === 'Step04Frying';
      bodyHTML = `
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
    } else if (tab === 'Tab3PickupReady') {
      const is046Ready = state.custStep === 'Step05Ready';
      const pickupSpecText = orderSpecGroups
        .map(g => (orderSpecGroups.length > 1 && g.label ? `${g.label}（${g.tags.join(' / ')}）` : g.tags.join(' • ')))
        .join('；');
      bodyHTML = `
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

        <div class="section-label">待領餐清單</div>
        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="t-card-title">#043 • 訪客（無推播）</span>
            <span class="pill pill-red">久候 08:30</span>
          </div>
          <div class="t-sub">泡菜豆包 × 1（正常炸 / 不辣 / 素食不加） • NT$ 60</div>
        </div>
      `;
    } else if (tab === 'Tab3PickupDone') {
      bodyHTML = `
        <div class="card" style="background:var(--green-bg);border-color:var(--green);">
          <div class="t-sub-green" style="font-weight:900;">✓ #046 已核銷交餐</div>
        </div>

        <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="t-card-title">出餐台 A / 叫號廣播</span>
          <span class="pill pill-brand">● 待取 1 組 • 保溫正常</span>
        </div>

        <div class="section-label">待領餐清單</div>
        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="t-card-title">#043 • 訪客（無推播）</span>
            <span class="pill pill-red">久候 08:30</span>
          </div>
          <div class="t-sub">泡菜豆包 × 1（正常炸 / 不辣 / 素食不加） • NT$ 60</div>
        </div>
      `;
    } else if (tab === 'Tab4FastPOS' || tab === 'Tab4SoldOut') {
      const isSoldOut = soldOutCount > 0;
      const allSoldOut = soldOutCount === MENU_ITEMS.length;
      const posTotals = getPosTotals();
      const posQtyMap = { tofu: posTotals.tQty, doubao: posTotals.dQty, kimchi: posTotals.kQty };
      const orderNoStr = '#' + String(state.posOrderNumber).padStart(3, '0');
      const soldOutNames = MENU_ITEMS.filter(m => state.soldOut[m.key]).map(m => m.shortName).join('、');
      const isLinePay = state.posPaymentMethod === 'LINEPay';

      const posCardsHTML = renderMenuCardsHTML(posQtyMap, state.posExpandedItem, true);

      let ctaText = '';
      if (isStoreStopped) {
        ctaText = '已打烊・停止現場代點';
      } else if (allSoldOut) {
        ctaText = '目前全品項售罄';
      } else if (posTotals.totalQty === 0) {
        ctaText = '請先選擇至少 1 份餐點';
      } else if (isLinePay) {
        ctaText = `LINE Pay 派號 (${orderNoStr}) • $${posTotals.totalPrice}`;
      } else {
        ctaText = `收現派號 (${orderNoStr}) • $${posTotals.totalPrice}`;
      }

      bodyHTML = `
        ${isStoreStopped ? `<div class="alert-banner alert-banner-amber">${state.storeStatus === 'closing' ? '收尾中' : '已打烊'}・已停止接新單</div>` : ''}
        ${isSoldOut && !isStoreStopped ? `<div class="alert-banner alert-banner-red">已停售：${soldOutNames}（已同步顧客端）</div>` : ''}

        <div class="card pos-header-bar">
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="pill pill-amber">現場散客代點</span>
            <span class="t-order-no-sm">${orderNoStr}</span>
          </div>
          <div class="t-sub">合計 ${posTotals.totalQty} 份 • <strong class="t-price-lg">NT$ ${posTotals.totalPrice}</strong></div>
        </div>

        ${posCardsHTML}

        <div class="card pos-checkout-card">
          <div class="pos-pay-row">
            <span class="t-meta" style="white-space:nowrap;">收款方式</span>
            <div class="segmented">
              <button class="seg-btn ${!isLinePay ? 'active' : ''}" type="button" data-action="pos-pay-method" data-val="Cash">現金</button>
              <button class="seg-btn ${isLinePay ? 'active' : ''}" type="button" data-action="pos-pay-method" data-val="LINEPay">LINE Pay</button>
            </div>
          </div>

          <button class="cta-btn ${isLinePay ? 'cta-btn-green' : ''}" type="button" data-action="pos-submit" ${isStoreStopped || allSoldOut || posTotals.totalQty === 0 ? 'disabled' : ''}>
            ${ctaText}
          </button>
        </div>
      `;
    }

    const activeGroup =
      tab.startsWith('Tab1') ? 'audit' :
      tab.startsWith('Tab2') ? 'fryer' :
      tab.startsWith('Tab3') ? 'pickup' : 'fastpos';

    const tabBarHTML = `
      <div class="merch-tabbar">
        <div class="tab-items">
          <button class="tab-btn ${activeGroup === 'audit' ? 'active' : ''}" type="button" data-action="tab-audit">
            <span class="tab-label">待收審核</span>
            ${state.custStep === 'Step04Cash' ? '<span class="tab-badge"></span>' : ''}
          </button>
          <button class="tab-btn ${activeGroup === 'fryer' ? 'active' : ''}" type="button" data-action="tab-fryer">
            <span class="tab-label">油鍋排程</span>
            ${state.fryerUnread ? '<span class="tab-badge"></span>' : ''}
          </button>
          <button class="tab-btn ${activeGroup === 'pickup' ? 'active' : ''}" type="button" data-action="tab-pickup">
            <span class="tab-label">叫號交餐</span>
          </button>
          <button class="tab-btn ${activeGroup === 'fastpos' ? 'active' : ''}" type="button" data-action="tab-fastpos">
            <span class="tab-label">現場代點</span>
          </button>
        </div>
        <div class="home-indicator"></div>
      </div>`;

    let overlayHTML = '';
    if (state.merchOverlay === 'control') {
      const statusPill = state.storeStatus === 'closed'
        ? '<span class="pill pill-red">已打烊</span>'
        : state.storeStatus === 'closing'
          ? '<span class="pill pill-amber">收尾中</span>'
          : '<span class="pill pill-green">● 營業中</span>';
      const allOut = soldOutCount === MENU_ITEMS.length;

      let closeSectionHTML = '';
      if (state.storeStatus === 'open') {
        closeSectionHTML = `
          <button class="cta-btn cta-btn-red" type="button" data-action="request-close-store">一鍵打烊（停止接新單）</button>
        `;
      } else if (state.storeStatus === 'closing') {
        closeSectionHTML = `
          <div class="card-amber t-sub-amber">
            收尾中：尚有 #046 未完成，交餐後自動結算。
          </div>
          <div class="btn-row">
            <button class="btn-sm btn-sm-outline" style="flex:1;" type="button" data-action="reopen-store">恢復營業</button>
            <button class="btn-sm btn-sm-primary" style="flex:1;" type="button" data-action="open-settlement">提前查看結算</button>
          </div>
        `;
      } else {
        closeSectionHTML = `
          <div class="btn-row">
            <button class="btn-sm btn-sm-outline" style="flex:1;" type="button" data-action="reopen-store">恢復營業</button>
            <button class="btn-sm btn-sm-primary" style="flex:1;" type="button" data-action="open-settlement">查看今日結算</button>
          </div>
        `;
      }

      overlayHTML = `
      <div class="sheet-backdrop" data-backdrop="merch">
        <div class="sheet-card">
          <div class="sheet-handle"></div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span class="sheet-title">攤位即時控管</span>
            ${statusPill}
          </div>

          <div class="section-label" style="margin-bottom:-4px;">字級與操作模式</div>
          <div class="segmented" role="group" aria-label="店家字級與操作模式">
            <button class="seg-btn ${state.merchTypeMode === 'large' ? 'active' : ''}" type="button" data-action="set-merch-type" data-val="large">預設大字</button>
            <button class="seg-btn ${state.merchTypeMode === 'easy' ? 'active' : ''}" type="button" data-action="set-merch-type" data-val="easy">易讀易操作</button>
          </div>
          <div class="mode-card-desc">「易讀易操作」會放大操作按鈕文字與點擊熱區，適合忙碌尖峰時段快速點擊。</div>

          <div class="section-label" style="margin-bottom:-4px;">品項停售</div>
          <div class="control-list">
            ${MENU_ITEMS.map(item => {
              const out = state.soldOut[item.key];
              return `
                <div class="control-item-row">
                  <div class="control-item-info">
                    <div class="control-item-name">${item.name} ($${item.price})</div>
                    <div class="control-item-status ${out ? 'is-out' : 'is-on'}">
                      ${out ? '● 已停售' : '● 供應中'}
                    </div>
                  </div>
                  <button class="btn-sm ${out ? 'btn-sm-green' : 'btn-sm-red'}" style="flex:0 0 auto;min-width:86px;" type="button" data-action="toggle-stock" data-item="${item.key}">
                    ${out ? '✓ 恢復' : '停售'}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
          ${allOut && state.storeStatus === 'open' ? `<div class="t-meta-amber">全品項已售罄，建議直接點下方一鍵打烊</div>` : ''}

          <div class="section-label" style="margin-top:2px;margin-bottom:-4px;">營業與打烊控管</div>
          ${closeSectionHTML}
        </div>
      </div>`;
    } else if (state.merchOverlay === 'close-confirm') {
      const hasActive = hasActiveOrder046();
      overlayHTML = `
      <div class="sheet-backdrop" data-backdrop="merch">
        <div class="sheet-card">
          <div class="sheet-handle"></div>
          <div class="sheet-title">確認要立即打烊嗎？</div>
          <div class="sheet-desc">將立即停止顧客點餐與現場代點。</div>
          ${hasActive
            ? `<div class="card-amber t-sub-amber">尚有 #046 進行中，完成交餐後將自動彈出今日結算。</div>`
            : `<div class="card t-sub-green" style="background:var(--green-bg);border-color:var(--green);">✓ 目前無進行中訂單，確認後將顯示今日結算。</div>`
          }
          <div class="btn-row">
            <button class="btn-sm btn-sm-outline" style="flex:1;" type="button" data-action="cancel-close-confirm">取消</button>
            <button class="cta-btn cta-btn-red" style="flex:1.4;" type="button" data-action="confirm-close-store">確認打烊</button>
          </div>
        </div>
      </div>`;
    } else if (state.merchOverlay === 'settlement') {
      const stats = getSettlementStats();
      const isClosingPreview = state.storeStatus === 'closing';
      overlayHTML = `
      <div class="sheet-backdrop" data-backdrop="merch">
        <div class="sheet-card">
          <div class="sheet-handle"></div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span class="sheet-title">今日打烊結算</span>
            <span class="pill ${isClosingPreview ? 'pill-amber' : 'pill-red'}">${isClosingPreview ? '收尾預覽' : '已打烊'}</span>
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

          ${state.custStep === 'Step04Cash' ? `<div class="t-meta-amber" style="text-align:center;">※ #046 尚未收現，未計入實收總額</div>` : ''}

          <div class="btn-row">
            <button class="btn-sm btn-sm-outline" style="flex:1;" type="button" data-action="reopen-store">恢復營業</button>
            <button class="cta-btn" style="flex:1.4;" type="button" data-action="close-merch-overlay-only">完成收攤</button>
          </div>
        </div>
      </div>`;
    }

    const snackbarHTML = state.merchSnackbar ? `
      <div class="merch-snackbar" role="status" aria-live="polite">
        <div class="merch-snackbar-text">
          <div class="merch-snackbar-title">${state.merchSnackbar.title}</div>
          <div class="merch-snackbar-sub">${state.merchSnackbar.subtitle}</div>
        </div>
        <button class="merch-snackbar-btn" type="button" data-action="${state.merchSnackbar.action}">${state.merchSnackbar.actionLabel}</button>
      </div>` : '';
    const toastHTML = state.merchToast ? `<div class="phone-toast">${state.merchToast}</div>` : '';
    const isFastPosTab = tab === 'Tab4FastPOS' || tab === 'Tab4SoldOut';

    $merchPhone.innerHTML = `${statusBarHTML()}${topBarHTML}<div class="merch-body${isFastPosTab ? ' pos-compact' : ''}">${bodyHTML}</div>${tabBarHTML}${overlayHTML}${snackbarHTML}${toastHTML}`;
    $capMerch.textContent = tab;
  }

  function clampFabPosition() {
    if (!fabPos.customized) {
      $mobileFab.style.left = '';
      $mobileFab.style.top = '';
      $mobileFab.style.right = '';
      $mobileFab.style.bottom = '';
      return;
    }
    const fabW = $mobileFab.offsetWidth || 44;
    const fabH = $mobileFab.offsetHeight || 44;
    const margin = 14;
    const minTop = 64;
    const maxTop = Math.max(minTop, window.innerHeight - fabH - 24);
    const left = fabPos.side === 'left' ? margin : Math.max(margin, window.innerWidth - fabW - margin);
    const top = Math.max(minTop, Math.min(maxTop, fabPos.topRatio * window.innerHeight));
    $mobileFab.style.right = 'auto';
    $mobileFab.style.bottom = 'auto';
    $mobileFab.style.left = `${left}px`;
    $mobileFab.style.top = `${top}px`;
  }

  function applyLayout() {
    const mobileNative = isMobileNative();
    const isSingle = state.viewMode === 'single' || window.innerWidth <= 900;
    const cols = $dualStage.querySelectorAll('.phone-col');
    $switcher.classList.toggle('hidden', !isSingle || mobileNative);

    cols.forEach(col => {
      const who = col.dataset.phone;
      col.classList.toggle('hidden-col', isSingle && state.activePhone !== who);
    });

    $switchCust.classList.toggle('active', state.activePhone === 'customer');
    $switchMerch.classList.toggle('active', state.activePhone === 'merchant');
    $msCust.classList.toggle('active', state.activePhone === 'customer');
    $msMerch.classList.toggle('active', state.activePhone === 'merchant');
    $mobileSheetStatus.textContent = state.activePhone === 'customer' ? '目前：顧客手機' : '目前：店家後台';

    if (state.activePhone === 'customer') state.unreadCust = false;
    if (state.activePhone === 'merchant') state.unreadMerch = false;
    updateUnreadUI();

    $btnModeDual.classList.toggle('active', state.viewMode === 'dual');
    $btnModeSingle.classList.toggle('active', state.viewMode === 'single');

    $custPhone.dataset.typeMode = state.custTypeMode;
    $merchPhone.dataset.typeMode = state.merchTypeMode;
    $btnCustStd.classList.toggle('active', state.custTypeMode === 'standard');
    $btnCustLarge.classList.toggle('active', state.custTypeMode === 'large');
    $btnMerchLarge.classList.toggle('active', state.merchTypeMode === 'large');
    $btnMerchEasy.classList.toggle('active', state.merchTypeMode === 'easy');

    $toolbar.classList.toggle('hidden', state.toolbarHidden);
    $btnShowTb.classList.toggle('hidden', !state.toolbarHidden);
    $stageWrap.classList.toggle('toolbar-hidden', state.toolbarHidden);
    $stageWrap.classList.toggle('single-mode', isSingle && !mobileNative && !state.toolbarHidden);

    const hasPhoneSheet =
      (state.activePhone === 'customer' && Boolean(state.custOverlay)) ||
      (state.activePhone === 'merchant' && Boolean(state.merchOverlay));
    $mobileFab.classList.toggle('hidden', !mobileNative || hasPhoneSheet);
    if (!mobileNative) {
      $mobileSheet.classList.add('hidden');
    }

    if (mobileNative) {
      document.documentElement.style.setProperty('--phone-scale', '1');
      $dualStage.style.marginBottom = '';
      clampFabPosition();
    } else {
      // Responsive scale so both phones fit comfortably in the viewport
      const availW = window.innerWidth - 40;
      const availH = window.innerHeight - (state.toolbarHidden ? 36 : 96) - (isSingle ? 52 : 0);
      const targetW = isSingle ? 402 : 860;
      const targetH = 910;
      const scale = Math.min(1, availW / targetW, availH / targetH);
      const finalScale = Math.max(0.45, scale);
      document.documentElement.style.setProperty('--phone-scale', finalScale.toFixed(3));
      $dualStage.style.marginBottom = `-${Math.ceil(targetH * (1 - finalScale))}px`;
    }
  }

  function render() {
    renderCustomerPhone();
    renderMerchantPhone();
    applyLayout();
  }

  // Event delegation for Customer Phone
  $custPhone.addEventListener('click', (e) => {
    if (e.target.classList.contains('sheet-backdrop')) {
      state.custOverlay = null;
      render();
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const act = btn.dataset.action;

    if (act === 'toggle-cust-type') {
      state.custTypeMode = state.custTypeMode === 'standard' ? 'large' : 'standard';
      saveTypeMode(CUST_TYPE_STORAGE_KEY, state.custTypeMode);
    } else if (act === 'seg-dinein') {
      state.custOverlay = 'dinein';
    } else if (act === 'close-cust-overlay') {
      state.custOverlay = null;
    } else if (act === 'auth-line') {
      state.isGuest = false;
      state.custStep = getSoldOutCount() > 0 ? 'Step02SoldOut' : 'Step02';
    } else if (act === 'auth-guest') {
      state.isGuest = true;
      state.custStep = getSoldOutCount() > 0 ? 'Step02SoldOut' : 'Step02';
    } else if (act === 'enter-menu') {
      state.custStep = getSoldOutCount() > 0 ? 'Step02SoldOut' : 'Step02';
    } else if (act === 'back-step01') {
      state.custStep = 'Step01';
    } else if (act === 'back-step02') {
      state.custStep = getSoldOutCount() > 0 ? 'Step02SoldOut' : 'Step02';
    } else if (act === 'toggle-item') {
      const item = btn.dataset.item;
      const meta = MENU_ITEMS.find(m => m.key === item);
      if (meta && meta.hasCustom) {
        state.expandedItem = state.expandedItem === item ? null : item;
      }
    } else if (act === 'qty') {
      const item = btn.dataset.item;
      const delta = Number(btn.dataset.delta);
      if (item === 'tofu' && !state.soldOut.tofu) state.qtyTofu = Math.max(0, state.qtyTofu + delta);
      if (item === 'doubao' && !state.soldOut.doubao) state.qtyDoubao = Math.max(0, state.qtyDoubao + delta);
      if (item === 'kimchi' && !state.soldOut.kimchi) state.qtyKimchi = Math.max(0, state.qtyKimchi + delta);
    } else if (act === 'spec') {
      const { item, key, val } = btn.dataset;
      state.specs[item][key] = val;
    } else if (act === 'go-pay') {
      if (getTotals().totalQty > 0) state.custStep = 'Step03LinePay';
    } else if (act === 'pick-linepay') {
      state.custStep = 'Step03LinePay';
    } else if (act === 'pick-cash') {
      state.custStep = 'Step03Cash';
    } else if (act === 'pay-linepay') {
      if (getTotals().totalQty === 0) return;
      state.paymentMethod = 'LINEPay';
      state.order046Snapshot = createOrder046Snapshot();
      if (!state.dailyLedger.order046Settled) {
        state.dailyLedger.extraLinePayAmount += state.order046Snapshot.totalPrice;
        state.dailyLedger.extraLinePayCount += 1;
        state.dailyLedger.order046Settled = true;
      }
      state.custStep = 'Step04Frying';
      state.merchTab = 'Tab2Fryer046';
      flashPhone('merchant');
    } else if (act === 'pay-cash') {
      if (getTotals().totalQty === 0) return;
      state.paymentMethod = 'Cash';
      state.order046Snapshot = createOrder046Snapshot();
      state.custStep = 'Step04Cash';
      state.merchTab = 'Tab1Cash046';
      flashPhone('merchant');
    } else if (act === 'switch-to-merchant') {
      state.activePhone = 'merchant';
      state.unreadMerch = false;
    } else if (act === 'restart-flow') {
      if (state.storeStatus !== 'open') {
        state.custStep = 'Step01';
        state.dailyLedger.order046Settled = false;
        state.order046Snapshot = null;
        if (state.merchTab === 'Tab3PickupDone') {
          state.merchTab = 'Tab1Idle';
        }
      } else {
        clearTimeout(snackbarTimer);
        snackbarTimer = null;
        const keepView = {
          viewMode: state.viewMode,
          activePhone: state.activePhone,
          toolbarHidden: state.toolbarHidden,
          custTypeMode: state.custTypeMode,
          merchTypeMode: state.merchTypeMode
        };
        state = Object.assign(createInitialState(), keepView);
        flashPhone('merchant');
      }
    }
    render();
  });

  // Event delegation for Merchant Phone
  $merchPhone.addEventListener('click', (e) => {
    if (e.target.classList.contains('sheet-backdrop')) {
      state.merchOverlay = null;
      render();
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const act = btn.dataset.action;

    if (act === 'set-merch-type') {
      const mode = btn.dataset.val;
      if (mode === 'large' || mode === 'easy') {
        state.merchTypeMode = mode;
        saveTypeMode(MERCH_TYPE_STORAGE_KEY, mode);
      }
    } else if (act === 'tab-audit') {
      clearMerchSnackbar();
      state.merchTab = state.custStep === 'Step04Cash' ? 'Tab1Cash046' : 'Tab1Idle';
    } else if (act === 'tab-fryer') {
      clearMerchSnackbar();
      state.fryerUnread = false;
      state.merchTab = 'Tab2Fryer046';
    } else if (act === 'tab-pickup') {
      clearMerchSnackbar();
      state.merchTab = state.custStep === 'Step05Done' ? 'Tab3PickupDone' : 'Tab3PickupReady';
    } else if (act === 'tab-fastpos') {
      clearMerchSnackbar();
      state.merchTab = getSoldOutCount() > 0 ? 'Tab4SoldOut' : 'Tab4FastPOS';
    } else if (act === 'open-control-sheet') {
      state.merchOverlay = 'control';
    } else if (act === 'close-merch-overlay-only') {
      state.merchOverlay = null;
    } else if (act === 'request-close-store') {
      state.merchOverlay = 'close-confirm';
    } else if (act === 'cancel-close-confirm') {
      state.merchOverlay = 'control';
    } else if (act === 'confirm-close-store') {
      if (hasActiveOrder046()) {
        state.storeStatus = 'closing';
        state.merchOverlay = null;
        flashPhone('customer');
        showToast('merchant', '已停止接新單，完成 #046 後將自動結算');
        return;
      }
      state.storeStatus = 'closed';
      state.merchOverlay = 'settlement';
      flashPhone('customer');
    } else if (act === 'open-settlement') {
      state.merchOverlay = 'settlement';
    } else if (act === 'reopen-store') {
      state.storeStatus = 'open';
      state.merchOverlay = null;
      if (!hasActiveOrder046() && state.custStep !== 'Step05Done') {
        state.dailyLedger.order046Settled = false;
        state.order046Snapshot = null;
      }
      flashPhone('customer');
      showToast('merchant', '已恢復營業，顧客端重新開放點餐');
      return;
    } else if (act === 'toggle-stock') {
      const item = btn.dataset.item;
      if (!item || !(item in state.soldOut)) return;
      state.soldOut[item] = !state.soldOut[item];
      if (state.soldOut[item]) {
        if (item === 'tofu') state.qtyTofu = 0;
        if (item === 'doubao') state.qtyDoubao = 0;
        if (item === 'kimchi') state.qtyKimchi = 0;
        if (state.expandedItem === item) state.expandedItem = null;
        state.posQty[item] = 0;
        if (state.posExpandedItem === item) state.posExpandedItem = null;
      }
      if (state.merchTab === 'Tab4FastPOS' || state.merchTab === 'Tab4SoldOut') {
        state.merchTab = getSoldOutCount() > 0 ? 'Tab4SoldOut' : 'Tab4FastPOS';
      }
      if (state.custStep === 'Step02' || state.custStep === 'Step02SoldOut') {
        state.custStep = getSoldOutCount() > 0 ? 'Step02SoldOut' : 'Step02';
        flashPhone('customer');
      } else if (state.soldOut[item] && (state.custStep === 'Step03LinePay' || state.custStep === 'Step03Cash')) {
        state.custStep = 'Step02SoldOut';
        flashPhone('customer');
        showToast('customer', '部分品項已售罄，請重新確認餐點');
        return;
      }
    } else if (act === 'merch-cancel-cash') {
      state.merchTab = 'Tab1Idle';
      state.custStep = 'Step01';
      state.order046Snapshot = null;
      if (state.storeStatus === 'closing' && !hasActiveOrder046()) {
        state.storeStatus = 'closed';
        state.merchOverlay = 'settlement';
      }
      flashPhone('customer');
    } else if (act === 'merch-confirm-cash') {
      if (!state.dailyLedger.order046Settled) {
        state.dailyLedger.extraCashAmount += (state.order046Snapshot ? state.order046Snapshot.totalPrice : getTotals().totalPrice);
        state.dailyLedger.extraCashCount += 1;
        state.dailyLedger.order046Settled = true;
      }
      state.merchOverlay = null;
      state.merchTab = 'Tab1Idle';
      state.custStep = 'Step04Frying';
      state.fryerUnread = true;
      flashPhone('customer');
      showMerchSnackbar({
        title: '✓ #046 已收現並印單',
        subtitle: '熱感機 24ms 出單・已入油鍋',
        actionLabel: '前往油鍋 ➔',
        action: 'goto-fryer-from-snackbar'
      }, 4000);
      return;
    } else if (act === 'goto-fryer-from-snackbar') {
      clearMerchSnackbar();
      state.fryerUnread = false;
      state.merchTab = 'Tab2Fryer046';
    } else if (act === 'merch-fryer-done') {
      if (state.custStep !== 'Step04Frying') return;
      state.merchTab = 'Tab3PickupReady';
      state.custStep = 'Step05Ready';
      flashPhone('customer');
    } else if (act === 'merch-recall') {
      showToast('merchant', '已透過現場喇叭廣播呼叫 #046 取餐');
      return;
    } else if (act === 'merch-push') {
      showToast('merchant', state.isGuest ? '訪客訂單未綁定 LINE，已改為現場叫號' : '已發送 LINE 起鍋震動通知給 #046');
      if (!state.isGuest) showToast('customer', 'LINE 通知：您的 #046 脆皮臭豆腐已起鍋，請至櫃檯取餐！');
      return;
    } else if (act === 'merch-verify-pickup') {
      if (state.custStep !== 'Step05Ready') return;
      state.merchTab = 'Tab3PickupDone';
      state.custStep = 'Step05Done';
      if (state.storeStatus === 'closing' && !hasActiveOrder046()) {
        state.storeStatus = 'closed';
        state.merchOverlay = 'settlement';
      }
      flashPhone('customer');
    } else if (act === 'pos-toggle-item') {
      const item = btn.dataset.item;
      const meta = MENU_ITEMS.find(m => m.key === item);
      if (meta && meta.hasCustom && !state.soldOut[item]) {
        state.posExpandedItem = state.posExpandedItem === item ? null : item;
      }
    } else if (act === 'pos-qty') {
      const item = btn.dataset.item;
      const delta = Number(btn.dataset.delta);
      if (item in state.posQty && !state.soldOut[item]) {
        state.posQty[item] = Math.max(0, state.posQty[item] + delta);
      }
    } else if (act === 'pos-spec') {
      const { item, key, val } = btn.dataset;
      if (state.posSpecs[item]) {
        state.posSpecs[item][key] = val;
      }
    } else if (act === 'pos-pay-method') {
      const method = btn.dataset.val;
      if (method === 'Cash' || method === 'LINEPay') {
        state.posPaymentMethod = method;
      }
    } else if (act === 'pos-submit') {
      if (state.storeStatus !== 'open') return;
      const posTotals = getPosTotals();
      if (posTotals.totalQty === 0) return;

      const orderNo = '#' + String(state.posOrderNumber).padStart(3, '0');
      const isLinePay = state.posPaymentMethod === 'LINEPay';
      if (isLinePay) {
        state.dailyLedger.extraLinePayAmount += posTotals.totalPrice;
        state.dailyLedger.extraLinePayCount += 1;
      } else {
        state.dailyLedger.extraCashAmount += posTotals.totalPrice;
        state.dailyLedger.extraCashCount += 1;
      }

      state.posQueue.push({
        orderNo,
        summary: formatPosOrderSummary(),
        totalPrice: posTotals.totalPrice,
        totalQty: posTotals.totalQty,
        paymentMethod: state.posPaymentMethod
      });

      state.posOrderNumber += 1;
      Object.assign(state, createDefaultPosDraft(state.soldOut));
      state.merchTab = 'Tab2Fryer046';
      const payLabel = isLinePay ? 'LINE Pay 已付' : '現金已收';
      showToast('merchant', `✓ 現場代點 ${orderNo}（${payLabel}）已排入油鍋排程`);
      return;
    }
    render();
  });

  // Toolbar & Switcher Events
  $btnCustStd.addEventListener('click', () => { state.custTypeMode = 'standard'; saveTypeMode(CUST_TYPE_STORAGE_KEY, 'standard'); render(); });
  $btnCustLarge.addEventListener('click', () => { state.custTypeMode = 'large'; saveTypeMode(CUST_TYPE_STORAGE_KEY, 'large'); render(); });
  $btnMerchLarge.addEventListener('click', () => { state.merchTypeMode = 'large'; saveTypeMode(MERCH_TYPE_STORAGE_KEY, 'large'); render(); });
  $btnMerchEasy.addEventListener('click', () => { state.merchTypeMode = 'easy'; saveTypeMode(MERCH_TYPE_STORAGE_KEY, 'easy'); render(); });
  $btnModeDual.addEventListener('click', () => { userPickedViewMode = true; state.viewMode = 'dual'; render(); });
  $btnModeSingle.addEventListener('click', () => { userPickedViewMode = true; state.viewMode = 'single'; render(); });
  $switchCust.addEventListener('click', () => { state.activePhone = 'customer'; state.unreadCust = false; render(); });
  $switchMerch.addEventListener('click', () => { state.activePhone = 'merchant'; state.unreadMerch = false; render(); });
  document.getElementById('btn-reset').addEventListener('click', () => {
    clearTimeout(snackbarTimer);
    snackbarTimer = null;
    const keepView = {
      viewMode: state.viewMode,
      activePhone: state.activePhone,
      toolbarHidden: state.toolbarHidden,
      custTypeMode: state.custTypeMode,
      merchTypeMode: state.merchTypeMode
    };
    state = Object.assign(createInitialState(), keepView);
    render();
  });
  document.getElementById('btn-hide-tb').addEventListener('click', () => { state.toolbarHidden = true; render(); });
  $btnShowTb.addEventListener('click', () => { state.toolbarHidden = false; render(); });

  // Mobile Switch Sheet Events
  $mobileSheet.addEventListener('click', (e) => {
    if (e.target === $mobileSheet) {
      $mobileSheet.classList.add('hidden');
    }
  });
  $msCust.addEventListener('click', () => {
    state.activePhone = 'customer';
    state.unreadCust = false;
    $mobileSheet.classList.add('hidden');
    render();
  });
  $msMerch.addEventListener('click', () => {
    state.activePhone = 'merchant';
    state.unreadMerch = false;
    $mobileSheet.classList.add('hidden');
    render();
  });
  $msReset.addEventListener('click', () => {
    clearTimeout(snackbarTimer);
    snackbarTimer = null;
    const keepView = {
      viewMode: state.viewMode,
      activePhone: state.activePhone,
      toolbarHidden: state.toolbarHidden,
      custTypeMode: state.custTypeMode,
      merchTypeMode: state.merchTypeMode
    };
    state = Object.assign(createInitialState(), keepView);
    $mobileSheet.classList.add('hidden');
    render();
  });

  // Draggable & Edge-Snapping Mobile FAB
  (function initMobileFab() {
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    $mobileFab.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      moved = false;
      $mobileFab.setPointerCapture(e.pointerId);
      const rect = $mobileFab.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      $mobileFab.classList.remove('snapping');
      $mobileFab.classList.add('dragging');
    });

    $mobileFab.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 6) {
        if (!moved) {
          moved = true;
          $mobileFab.style.right = 'auto';
          $mobileFab.style.bottom = 'auto';
          $mobileFab.style.left = `${origLeft}px`;
          $mobileFab.style.top = `${origTop}px`;
        }
      }
      if (!moved) return;
      const fabW = $mobileFab.offsetWidth || 44;
      const fabH = $mobileFab.offsetHeight || 44;
      const maxX = Math.max(14, window.innerWidth - fabW - 14);
      const maxY = Math.max(64, window.innerHeight - fabH - 24);
      const nx = Math.max(14, Math.min(maxX, origLeft + dx));
      const ny = Math.max(64, Math.min(maxY, origTop + dy));
      $mobileFab.style.left = `${nx}px`;
      $mobileFab.style.top = `${ny}px`;
    });

    function finishDrag(e) {
      if (!dragging) return;
      dragging = false;
      $mobileFab.classList.remove('dragging');
      if (e && $mobileFab.hasPointerCapture && $mobileFab.hasPointerCapture(e.pointerId)) {
        $mobileFab.releasePointerCapture(e.pointerId);
      }

      if (moved) {
        const fabW = $mobileFab.offsetWidth || 44;
        const curLeft = parseFloat($mobileFab.style.left) || 0;
        const curTop = parseFloat($mobileFab.style.top) || 0;
        const side = (curLeft + fabW / 2 < window.innerWidth / 2) ? 'left' : 'right';
        const snapLeft = side === 'left' ? 14 : Math.max(14, window.innerWidth - fabW - 14);
        fabPos = {
          customized: true,
          side,
          topRatio: curTop / Math.max(1, window.innerHeight)
        };
        $mobileFab.classList.add('snapping');
        $mobileFab.style.left = `${snapLeft}px`;
        setTimeout(() => $mobileFab.classList.remove('snapping'), 220);
      } else {
        $mobileSheet.classList.toggle('hidden');
      }
    }

    $mobileFab.addEventListener('pointerup', finishDrag);
    $mobileFab.addEventListener('pointercancel', finishDrag);
  })();

  window.addEventListener('keydown', (e) => {
    if (e.key === 'h' || e.key === 'H') {
      state.toolbarHidden = !state.toolbarHidden;
      render();
    }
  });

  window.addEventListener('resize', () => {
    if (!userPickedViewMode) {
      state.viewMode = window.innerWidth <= 900 ? 'single' : 'dual';
    }
    const nowMobile = isMobileNative();
    if (nowMobile !== lastMobileNative) {
      lastMobileNative = nowMobile;
      render();
    } else {
      applyLayout();
    }
  });

  render();
})();
