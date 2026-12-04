(() => {
  'use strict';

  const PRICES = { tofu: 80, doubao: 60, kimchi: 40 };
  const FRY_OPTIONS = ['正常（外酥內嫩）', '酥一點（金黃脆口）'];
  const SPICE_OPTIONS = ['不辣', '微辣', '小辣', '中辣', '大辣'];
  const GARLIC_OPTIONS = ['正常蒜', '多蒜', '素食不加'];

  function createInitialState() {
    return {
      custStep: 'Step01',
      merchTab: 'Tab1Idle',
      qtyTofu: 1,
      qtyDoubao: 0,
      qtyKimchi: 0,
      paymentMethod: 'LINEPay',
      kimchiSoldOut: false,
      isGuest: false,
      waitingCount: 3,
      expandedItem: 'tofu',
      specs: {
        tofu: { fry: FRY_OPTIONS[0], spice: '小辣', garlic: '正常蒜' },
        doubao: { fry: FRY_OPTIONS[0], spice: '微辣', garlic: '正常蒜' },
        kimchi: { spice: '微辣', garlic: '正常蒜' }
      },
      posItem: 'tofu',
      posSpecs: { fry: FRY_OPTIONS[0], spice: '小辣', garlic: '正常蒜' },
      custOverlay: null, // null | 'dinein'
      merchOverlay: null, // null | 'thermal'
      custToast: null,
      merchToast: null,
      viewMode: window.innerWidth <= 900 ? 'single' : 'dual',
      activePhone: 'customer',
      toolbarHidden: false,
      unreadCust: false,
      unreadMerch: false
    };
  }

  function isMobileNative() {
    return window.innerWidth <= 768;
  }

  let state = createInitialState();
  let toastTimers = { cust: null, merch: null };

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
  let fabPos = { customized: false, side: 'right', topRatio: 0.72 };

  function getTotals() {
    const kQty = state.kimchiSoldOut ? 0 : state.qtyKimchi;
    const totalQty = state.qtyTofu + state.qtyDoubao + kQty;
    const totalPrice =
      state.qtyTofu * PRICES.tofu +
      state.qtyDoubao * PRICES.doubao +
      kQty * PRICES.kimchi;
    return { totalQty, totalPrice, kQty };
  }

  function formatOrderSummary() {
    const parts = [];
    if (state.qtyTofu > 0) {
      const s = state.specs.tofu;
      const fryShort = s.fry.startsWith('正常') ? '正常炸' : '酥一點';
      parts.push(`招牌現炸脆皮臭豆腐（${fryShort} / ${s.spice} / ${s.garlic}）× ${state.qtyTofu}`);
    }
    if (state.qtyDoubao > 0) {
      const s = state.specs.doubao;
      const fryShort = s.fry.startsWith('正常') ? '正常炸' : '酥一點';
      parts.push(`泡菜豆包（${fryShort} / ${s.spice} / ${s.garlic}）× ${state.qtyDoubao}`);
    }
    if (!state.kimchiSoldOut && state.qtyKimchi > 0) {
      const s = state.specs.kimchi;
      parts.push(`單點泡菜（${s.spice} / ${s.garlic}）× ${state.qtyKimchi}`);
    }
    return parts.length ? parts.join('、') : '尚未選擇餐點';
  }

  function formatCompactItems() {
    const items = [];
    if (state.qtyTofu > 0) items.push(`招牌現炸脆皮臭豆腐 × ${state.qtyTofu}`);
    if (state.qtyDoubao > 0) items.push(`泡菜豆包 × ${state.qtyDoubao}`);
    if (!state.kimchiSoldOut && state.qtyKimchi > 0) items.push(`單點泡菜 × ${state.qtyKimchi}`);
    return items.join(' • ') || '招牌現炸脆皮臭豆腐 × 1';
  }

  function getPrimaryTags() {
    const s = state.qtyTofu > 0 ? state.specs.tofu : state.qtyDoubao > 0 ? state.specs.doubao : state.specs.kimchi;
    const fryShort = s.fry ? (s.fry.startsWith('正常') ? '正常炸' : '酥一點') : '免炸';
    return [fryShort, s.spice, s.garlic];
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

  function statusBarHTML() {
    return `
      <div class="ios-status-bar">
        <span class="status-time">18:30</span>
        <div class="dynamic-island"></div>
        <div class="status-right"><span>5G</span><span class="battery-icon"></span></div>
      </div>
    `;
  }

  function renderCustomerPhone() {
    const { totalQty, totalPrice, kQty } = getTotals();
    const step = state.custStep;
    let headerHTML = '';
    let bodyHTML = '';
    let bottomHTML = '';

    if (step === 'Step01') {
      headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">脆皮臭豆腐 • 線上點餐</span>
          <span class="pill pill-green">即時連線中</span>
        </div>`;
      bodyHTML = `
        <div class="card-amber" style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span class="pill pill-amber-solid">攤位狀態：接單中</span>
            <span style="font-size:13px;font-weight:700;">前方等待 <strong style="font-size:18px;color:var(--amber);">${state.waitingCount}</strong> 組</span>
          </div>
          <div style="font-size:12px;color:var(--text-secondary);">※ 依現場起鍋順序叫號</div>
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
            <div class="auth-sub">出鍋自動震動推播 + LINE Pay 優先起鍋</div>
          </div>
          <span class="chevron">›</span>
        </button>

        <button class="auth-card guest" type="button" data-action="auth-guest">
          <div class="guest-badge">👤</div>
          <div class="auth-info">
            <div class="auth-title-row">
              <span class="auth-title">免登入快速訪客點餐</span>
            </div>
            <div class="auth-sub">免留個資直接點餐，憑手機畫面臨櫃取餐</div>
          </div>
          <span class="chevron">›</span>
        </button>
      `;
      bottomHTML = `
        <div class="bottom-bar">
          <button class="cta-btn" type="button" data-action="enter-menu">進入菜單點餐 ➔</button>
          <div class="footer-meta">已同步攤位即時庫存（共 3 項精選餐點）</div>
          <div class="home-indicator"></div>
        </div>`;
    } else if (step === 'Step02' || step === 'Step02SoldOut') {
      const isSoldOut = step === 'Step02SoldOut' || state.kimchiSoldOut;
      headerHTML = `
        <div class="cust-header">
          <button class="back-btn" type="button" data-action="back-step01">‹ 返回</button>
          <span class="cust-header-title">全品項清單 (共 3 項)</span>
          <span style="font-size:11px;color:var(--text-secondary);font-weight:700;">${isSoldOut ? '<span class="pill pill-red">● 1 項售罄</span>' : '點選品項可展開客製'}</span>
        </div>`;

      const tofuExp = state.expandedItem === 'tofu';
      const doubaoExp = state.expandedItem === 'doubao';
      const kimchiExp = state.expandedItem === 'kimchi' && !isSoldOut;

      bodyHTML = `
        ${isSoldOut ? `<div class="card" style="background:var(--red-bg);border-color:rgba(197,48,48,0.3);color:var(--red);font-size:12px;font-weight:700;padding:10px 12px;">⛔ 「單點泡菜」已售罄，其餘炸物仍可正常點餐</div>` : ''}

        <!-- 1. 臭豆腐 -->
        <div class="menu-card ${tofuExp ? 'expanded' : ''}">
          <div class="menu-head">
            <button class="menu-toggle-btn" type="button" data-action="toggle-item" data-item="tofu">
              <div class="menu-name-row">
                <span class="menu-name">招牌現炸脆皮臭豆腐 ${tofuExp ? '▾' : '▸'}</span>
                <span class="pill pill-amber">主打</span>
              </div>
              <div class="menu-price">NT$ 80 / 份 • ${tofuExp ? '點擊收合' : '點擊展開選擇炸度/辣度/蒜泥'}</div>
            </button>
            <div class="stepper">
              <button class="step-btn" type="button" data-action="qty" data-item="tofu" data-delta="-1">−</button>
              <span class="step-qty">${state.qtyTofu}</span>
              <button class="step-btn plus" type="button" data-action="qty" data-item="tofu" data-delta="1">+</button>
            </div>
          </div>
          ${tofuExp ? renderCustomOptions('tofu', true) : ''}
        </div>

        <!-- 2. 泡菜豆包 -->
        <div class="menu-card ${doubaoExp ? 'expanded' : ''}">
          <div class="menu-head">
            <button class="menu-toggle-btn" type="button" data-action="toggle-item" data-item="doubao">
              <div class="menu-name-row">
                <span class="menu-name">泡菜豆包 ${doubaoExp ? '▾' : '▸'}</span>
              </div>
              <div class="menu-price">NT$ 60 • ${doubaoExp ? '點擊收合' : '點擊展開客製選項'}</div>
            </button>
            <div class="stepper">
              <button class="step-btn" type="button" data-action="qty" data-item="doubao" data-delta="-1">−</button>
              <span class="step-qty">${state.qtyDoubao}</span>
              <button class="step-btn plus" type="button" data-action="qty" data-item="doubao" data-delta="1">+</button>
            </div>
          </div>
          ${doubaoExp ? renderCustomOptions('doubao', true) : ''}
        </div>

        <!-- 3. 單點泡菜 -->
        ${isSoldOut ? `
          <div class="menu-card locked">
            <div class="menu-head">
              <div class="menu-toggle-btn" style="cursor:not-allowed;">
                <div class="menu-name-row">
                  <span class="menu-name" style="color:var(--text-secondary);">單點泡菜（已鎖定）</span>
                </div>
                <div class="menu-price">NT$ 40 • 今日已售罄，暫停加購</div>
              </div>
              <span class="pill pill-red">已售罄</span>
            </div>
          </div>
        ` : `
          <div class="menu-card ${kimchiExp ? 'expanded' : ''}">
            <div class="menu-head">
              <button class="menu-toggle-btn" type="button" data-action="toggle-item" data-item="kimchi">
                <div class="menu-name-row">
                  <span class="menu-name">單點泡菜 ${kimchiExp ? '▾' : '▸'}</span>
                </div>
                <div class="menu-price">NT$ 40 • 免炸 • ${kimchiExp ? '點擊收合' : '點擊展開選辣度/蒜泥'}</div>
              </button>
              <div class="stepper">
                <button class="step-btn" type="button" data-action="qty" data-item="kimchi" data-delta="-1">−</button>
                <span class="step-qty">${kQty}</span>
                <button class="step-btn plus" type="button" data-action="qty" data-item="kimchi" data-delta="1">+</button>
              </div>
            </div>
            ${kimchiExp ? renderCustomOptions('kimchi', false) : ''}
          </div>
        `}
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
          <span class="cust-header-title">雙軌付款分流</span>
          <span style="font-size:12px;font-weight:700;color:var(--text-secondary);">3 / 5</span>
        </div>`;
      bodyHTML = `
        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:13px;font-weight:900;">訂單品項摘要（外帶自取）</span>
            <span class="summary-price">NT$ ${totalPrice}</span>
          </div>
          <div style="font-size:12px;color:var(--text-secondary);line-height:1.45;">• ${formatOrderSummary()}</div>
        </div>

        <div class="section-label">選擇結帳管道（即時決定排程通道）</div>

        <button class="${isLine ? 'card-green-border' : 'card'}" style="text-align:left;display:flex;flex-direction:column;gap:6px;" type="button" data-action="pick-linepay">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:15px;font-weight:900;">LINE Pay 一鍵付款</span>
            <span class="pill pill-green">優先起鍋</span>
          </div>
          <div style="font-size:12px;color:var(--text-secondary);line-height:1.45;">線上立即付款，優先排單現炸，免去現場排隊付現！</div>
          ${isLine ? `<div style="background:var(--green-bg);color:var(--green);border-radius:10px;padding:7px 10px;font-size:11px;font-weight:700;">⚡ 優勢：付款後立即排入油鍋佇列，系統自動震動推播叫號</div>` : ''}
        </button>

        <button class="${!isLine ? 'card-brand-border' : 'card'}" style="text-align:left;display:flex;flex-direction:column;gap:6px;" type="button" data-action="pick-cash">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:15px;font-weight:900;">現場付現（臨櫃取號）</span>
            <span class="pill pill-amber">櫃檯審核</span>
          </div>
          <div style="font-size:12px;color:var(--text-secondary);line-height:1.45;">先行取得預選單號，至櫃檯收現確認後才會排入油鍋炸製。</div>
          ${!isLine ? `<div style="background:var(--amber-bg);color:var(--amber);border-radius:10px;padding:7px 10px;font-size:11px;font-weight:700;">⚠️ 注意：未於 10 分鐘內臨櫃付款，系統將自動取消保留號</div>` : ''}
        </button>
      `;
      bottomHTML = isLine
        ? `
          <div class="bottom-bar">
            <button class="cta-btn cta-btn-green" type="button" data-action="pay-linepay">LINE Pay 立即付款（優先起鍋）➔</button>
            <div class="footer-meta">派發專屬取餐號 #046 • 直接進入油鍋排程</div>
            <div class="home-indicator"></div>
          </div>`
        : `
          <div class="bottom-bar">
            <button class="cta-btn" type="button" data-action="pay-cash">確認臨櫃付現取號 (#046) ➔</button>
            <div class="footer-meta">單號保留 10 分鐘 • 送單後於商家「待收審核」出現</div>
            <div class="home-indicator"></div>
          </div>`;
    } else if (step === 'Step04Cash') {
      headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">電子取餐憑證（待付款）</span>
          <span class="pill pill-amber">保留 09:58</span>
        </div>`;
      bodyHTML = `
        <div class="ticket-card">
          <span style="font-size:12px;font-weight:700;color:var(--text-secondary);">您的取餐號碼</span>
          <div class="ticket-num">#046</div>
          <span class="pill pill-amber">⏳ 等待臨櫃付現確認（尚未下鍋）</span>
        </div>

        <div class="card-amber" style="display:flex;flex-direction:column;gap:6px;">
          <div style="font-size:14px;font-weight:900;color:var(--amber);">請先至攤位櫃檯付款（NT$ ${totalPrice}）</div>
          <div style="font-size:12px;color:var(--text-secondary);line-height:1.5;">請於 10 分鐘內至攤位櫃檯完成付款，櫃檯確認收現後將立即為您下鍋現炸！</div>
        </div>

        <div class="barcode-box">
          <span style="font-size:12px;font-weight:700;color:var(--text-secondary);">櫃檯收現條碼憑證</span>
          <div class="barcode-bars"></div>
          <span style="font-size:12px;font-weight:700;">現場付現憑證 • #046</span>
        </div>

        ${isMobileNative() ? `
          <button class="card hint-switch-btn" style="font-size:12px;color:var(--text-secondary);" type="button" data-action="switch-to-merchant">
            💡 提示：點擊此處或浮動 <strong>「⇄」</strong> 按鈕切換至 <strong>「商家後台」</strong> 確認收現，即可觀察同步跳轉！
          </button>
        ` : `
          <div class="card" style="font-size:12px;color:var(--text-secondary);text-align:center;">
            💡 提示：請在右側<strong>「商家後台」</strong>點擊 <strong>「確認收現（印單）」</strong>，觀察同步跳轉！
          </div>
        `}
      `;
      bottomHTML = `<div class="bottom-bar bottom-bar-empty" style="padding-top:8px;"><div class="home-indicator"></div></div>`;
    } else if (step === 'Step04Frying') {
      headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">電子取餐憑證與進度</span>
          <span class="pill pill-brand">● 油鍋製作中</span>
        </div>`;
      bodyHTML = `
        <div class="ticket-card">
          <span style="font-size:12px;font-weight:700;color:var(--text-secondary);">您的取餐號碼</span>
          <div class="ticket-num">#046</div>
          <span class="pill pill-green">✓ 已完成付款・1 號油鍋炸製中</span>
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:12px;font-weight:700;color:var(--text-secondary);">即時佇列狀態</span>
            <span style="font-size:12px;font-weight:900;color:var(--amber);">您的餐點正在製作中</span>
          </div>
          <div class="progress-steps">
            <div class="prog-step done">1. 備料排單 ✓</div>
            <div class="prog-step active">2. 下鍋炸製 ●</div>
            <div class="prog-step">3. 醬汁打包</div>
          </div>
          <div style="background:var(--green-bg);color:var(--green);border-radius:10px;padding:8px 10px;font-size:11px;font-weight:700;">
            ${state.isGuest ? '訪客模式：請留意現場叫號或畫面狀態更新' : '夜市安心逛街推播已開啟：起鍋時將自動震動通知取餐'}
          </div>
        </div>

        <div class="barcode-box">
          <div class="barcode-bars"></div>
          <span style="font-size:12px;font-weight:700;">取餐掃描條碼 • #046</span>
        </div>
      `;
      bottomHTML = `<div class="bottom-bar bottom-bar-empty" style="padding-top:8px;"><div class="home-indicator"></div></div>`;
    } else if (step === 'Step05Ready') {
      headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">電子取餐憑證</span>
          <span class="pill pill-green">● 已起鍋可取餐</span>
        </div>`;
      bodyHTML = `
        <div class="card" style="background:var(--green-bg);border-color:var(--green);text-align:center;display:flex;flex-direction:column;gap:4px;">
          <div style="font-size:18px;font-weight:900;color:var(--green);">🎉 餐點已製作完成！</div>
          <div style="font-size:12px;font-weight:700;color:var(--text-primary);">請至【攤位櫃檯】出示此畫面領餐</div>
        </div>

        <div class="ticket-card" style="border-color:var(--green);">
          <span style="font-size:12px;font-weight:700;color:var(--text-secondary);">櫃檯取餐核銷碼</span>
          <div class="ticket-num" style="color:var(--green);">#046</div>
          <div class="barcode-bars" style="margin-top:4px;"></div>
          <span style="font-size:11px;color:var(--text-secondary);font-weight:700;">櫃檯掃描一秒核銷（統一於攤位正面取餐）</span>
        </div>

        <div class="card-amber" style="font-size:12px;font-weight:700;color:var(--amber);text-align:center;">
          🔥 黃金賞味期：起鍋 10 分鐘內酥脆度最高，請趁熱享用！
        </div>

        <div style="font-size:11px;color:var(--text-secondary);text-align:center;">請向攤位櫃檯出示此條碼，核銷後即可領餐</div>
      `;
      bottomHTML = `<div class="bottom-bar bottom-bar-empty" style="padding-top:8px;"><div class="home-indicator"></div></div>`;
    } else if (step === 'Step05Done') {
      headerHTML = `
        <div class="cust-header">
          <span class="cust-header-title">訂單已完成</span>
          <span class="pill pill-green">✓ 已核銷</span>
        </div>`;
      bodyHTML = `
        <div class="card" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;padding:24px 16px;">
          <div style="width:60px;height:60px;border-radius:50%;background:var(--green);color:#fff;font-size:30px;font-weight:900;display:flex;align-items:center;justify-content:center;">✓</div>
          <div style="font-size:20px;font-weight:900;">已完成領餐！</div>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.5;">單號 #046 已由櫃檯核銷交付，祝您趁熱享用酥脆臭豆腐！</div>
        </div>

        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div style="font-size:13px;font-weight:900;">本次訂單履歷（已完成）</div>
          <div style="font-size:12px;color:var(--text-secondary);line-height:1.5;">${formatOrderSummary()}</div>
          <div style="font-size:11px;font-weight:700;color:var(--green);">✓ 18:42 核銷完成 • 感謝光臨夜市脆皮臭豆腐</div>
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

  function renderCustomOptions(itemKey, hasFry) {
    const s = state.specs[itemKey];
    return `
      <div class="menu-options">
        ${hasFry ? `
          <div>
            <div class="opt-group-label">炸度（必選）</div>
            <div class="chip-row">
              ${FRY_OPTIONS.map(opt => `<button class="chip ${s.fry === opt ? 'selected' : ''}" type="button" data-action="spec" data-item="${itemKey}" data-key="fry" data-val="${opt}">${opt}</button>`).join('')}
            </div>
          </div>` : ''}
        <div>
          <div class="opt-group-label">辣度（手工辣椒醬）</div>
          <div class="chip-row">
            ${SPICE_OPTIONS.map(opt => `<button class="chip ${s.spice === opt ? 'selected' : ''}" type="button" data-action="spec" data-item="${itemKey}" data-key="spice" data-val="${opt}">${opt}</button>`).join('')}
          </div>
        </div>
        <div>
          <div class="opt-group-label">蒜泥（素食可選不加）</div>
          <div class="chip-row">
            ${GARLIC_OPTIONS.map(opt => `<button class="chip ${s.garlic === opt ? 'selected' : ''}" type="button" data-action="spec" data-item="${itemKey}" data-key="garlic" data-val="${opt}">${opt}</button>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function renderMerchantPhone() {
    const { totalPrice } = getTotals();
    const tab = state.merchTab;
    const compactItems = formatCompactItems();
    const tags = getPrimaryTags();

    const topBarHTML = `
      <div class="merch-topbar">
        <div class="printer-pill"><span class="printer-dot"></span>熱感機 24ms</div>
        <div class="merch-title">脆皮臭豆腐 • 攤位後台</div>
        <div class="shop-avatar">店</div>
      </div>`;

    let bodyHTML = '';

    if (tab === 'Tab1Idle' || tab === 'Tab1Cash046') {
      const isCash046 = tab === 'Tab1Cash046';
      bodyHTML = `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:13px;font-weight:900;">全場負載監控</span>
            <span class="pill ${isCash046 ? 'pill-amber' : 'pill-green'}">● 負載 ${isCash046 ? '7/10 忙碌' : '6/10 順暢'}</span>
          </div>
          <div class="load-bar-track"><div class="load-bar-fill ${isCash046 ? 'busy' : ''}" style="width:${isCash046 ? '70%' : '60%'};"></div></div>
        </div>

        <div class="filter-pills">
          <div class="filter-pill active">待收現 (${isCash046 ? 1 : 0})</div>
          <div class="filter-pill">線上已付 (3)</div>
          <div class="filter-pill">油鍋中 (3)</div>
        </div>

        ${isCash046 ? `
          <div class="card-brand-border" style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div style="display:flex;align-items:center;gap:6px;">
                <span style="font-size:18px;font-weight:900;">#046</span>
                <span class="pill pill-amber-solid">新單・待付現</span>
              </div>
              <span style="font-size:12px;font-weight:700;color:var(--amber);">⏱ 09:58</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:13px;font-weight:700;">${compactItems}</span>
              <span style="font-size:15px;font-weight:900;color:var(--amber);">NT$ ${totalPrice}</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${tags.map(t => `<span class="pill pill-brand">${t}</span>`).join('')}
            </div>
            <div class="btn-row">
              <button class="btn-sm btn-sm-outline" type="button" data-action="merch-cancel-cash">取消</button>
              <button class="btn-sm btn-sm-primary" type="button" data-action="merch-confirm-cash">確認收現（印單）</button>
            </div>
          </div>
        ` : `
          <div class="card-subtle" style="text-align:center;display:flex;flex-direction:column;gap:4px;">
            <div style="font-size:13px;font-weight:900;">目前無待審核之臨櫃付現單</div>
            <div style="font-size:11px;color:var(--text-secondary);">顧客選擇「現場付現」送單後，將即時顯示於此等待收現</div>
          </div>
        `}

        <div class="card" style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="font-size:16px;font-weight:900;">#047</span>
              <span class="pill pill-green">✓ LINE Pay 已付</span>
            </div>
            <span style="font-size:14px;font-weight:900;">NT$ 140</span>
          </div>
          ${isCash046 ? `
            <div style="font-size:12px;color:var(--text-secondary);">招牌現炸脆皮臭豆腐 × 1、泡菜豆包 × 1（酥一點 / 微辣 / 素食不加） • 已進 1 號鍋</div>
          ` : `
            <div style="background:var(--brand-soft);border-radius:10px;padding:8px 10px;">
              <div style="font-size:12px;font-weight:700;">招牌現炸脆皮臭豆腐 × 1 • 泡菜豆包 × 1</div>
              <div style="font-size:11px;color:var(--text-secondary);">酥一點 • 微辣 • 素食不加蒜</div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:11px;font-weight:700;color:var(--green);">⏩ 免審核・已自動下沉至油鍋排程</span>
              <span class="pill pill-brand">已進 1 號鍋</span>
            </div>
          `}
        </div>
      `;
    } else if (tab === 'Tab2Fryer046') {
      bodyHTML = `
        <div class="card" style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:14px;font-weight:900;">1 號主油槽</span>
          <span class="pill pill-green">181°C 穩定</span>
        </div>

        <div class="card-brand-border" style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="font-size:18px;font-weight:900;">#046</span>
              <span class="pill pill-amber">剛入鍋・已付款</span>
            </div>
            <span style="font-size:18px;font-weight:900;color:var(--amber);">03:45</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${tags.map(t => `<span class="pill pill-brand">${t}</span>`).join('')}
          </div>
          <div style="font-size:13px;font-weight:700;">${compactItems}</div>
          <div style="font-size:11px;color:var(--text-secondary);">外帶自取 • 起鍋即自動推播客戶端</div>
          <button class="cta-btn cta-btn-green" type="button" data-action="merch-fryer-done">✓ 起鍋完成（推播叫號）</button>
        </div>

        <div class="section-label">排入佇列（1 單待炸 • 2 號槽）</div>
        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:13px;font-weight:900;">#047 • 排隊第 1 位</span>
            <span class="pill pill-green">LINE Pay 已付</span>
          </div>
          <div style="font-size:12px;color:var(--text-secondary);">招牌現炸脆皮臭豆腐 × 1、泡菜豆包 × 1（酥一點 / 微辣 / 素食不加）</div>
        </div>
      `;
    } else if (tab === 'Tab3PickupReady') {
      bodyHTML = `
        <div class="card" style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:13px;font-weight:900;">出餐台 A / 叫號廣播</span>
          <div style="display:flex;gap:6px;">
            <span class="pill pill-green">● 待取 2 組</span>
            <span class="pill pill-brand">保溫燈正常</span>
          </div>
        </div>

        <div class="card-green-border" style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="font-size:18px;font-weight:900;">#046</span>
              <span class="pill pill-amber">已出餐 00:15</span>
            </div>
            <span class="pill pill-green">${state.isGuest ? '訪客取餐' : 'LINE 會員'}</span>
          </div>
          <div style="font-size:13px;font-weight:700;">${compactItems}</div>
          <div style="font-size:12px;color:var(--text-secondary);">${tags.join(' • ')}（外帶自取）</div>
          <div class="btn-row">
            <button class="btn-sm btn-sm-outline" style="flex:1;" type="button" data-action="merch-recall">重新叫號</button>
            <button class="btn-sm btn-sm-outline" style="flex:1;" type="button" data-action="merch-push">LINE 推播通知</button>
          </div>
          <button class="cta-btn cta-btn-green" type="button" data-action="merch-verify-pickup">✓ 完成核銷交餐</button>
        </div>

        <div class="section-label">現場叫號廣播（已付款待領餐）</div>
        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:13px;font-weight:900;">#043 • 訪客（無推播）</span>
            <span class="pill pill-red">久候 08:30</span>
          </div>
          <div style="font-size:12px;color:var(--text-secondary);">泡菜豆包 × 1（正常炸 / 不辣 / 素食不加） • NT$ 60</div>
        </div>
      `;
    } else if (tab === 'Tab3PickupDone') {
      bodyHTML = `
        <div class="card" style="background:var(--green-bg);border-color:var(--green);display:flex;flex-direction:column;gap:4px;">
          <div style="font-size:15px;font-weight:900;color:var(--green);">✓ 單號 #046 已完成核銷交餐！</div>
          <div style="font-size:12px;color:var(--text-primary);">顧客取餐狀態已同步更新，待取佇列自動減一。</div>
        </div>

        <div class="card" style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:13px;font-weight:900;">出餐台 A / 叫號廣播</span>
          <span class="pill pill-brand">● 待取 1 組 • 保溫正常</span>
        </div>

        <div class="section-label">現場叫號廣播（已付款待領餐）</div>
        <div class="card" style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:13px;font-weight:900;">#043 • 訪客（無推播）</span>
            <span class="pill pill-red">久候 08:30</span>
          </div>
          <div style="font-size:12px;color:var(--text-secondary);">泡菜豆包 × 1（正常炸 / 不辣 / 素食不加） • NT$ 60</div>
        </div>
      `;
    } else if (tab === 'Tab4FastPOS' || tab === 'Tab4SoldOut') {
      const isSoldOut = tab === 'Tab4SoldOut' || state.kimchiSoldOut;
      const posPrice = PRICES[state.posItem] || 80;
      bodyHTML = `
        ${isSoldOut ? `<div class="card" style="background:var(--red-bg);border-color:rgba(197,48,48,0.35);color:var(--red);font-size:12px;font-weight:700;padding:10px 12px;">⛔ 已標記售罄：「單點泡菜」已同步於顧客菜單鎖定停售</div>` : ''}

        <div class="card" style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="pill pill-amber">現場散客代點</span>
              <span style="font-size:15px;font-weight:900;">#048</span>
            </div>
            <div style="font-size:12px;color:var(--text-secondary);">計價合計 <strong style="font-size:15px;color:var(--amber);">NT$ ${posPrice}</strong></div>
          </div>

          <div class="opt-group-label" style="margin-bottom:0;">${isSoldOut ? '品項選擇（泡菜已急停鎖定）' : '選擇品項'}</div>
          <div class="chip-row">
            <button class="chip ${state.posItem === 'tofu' ? 'selected' : ''}" type="button" data-action="pos-item" data-val="tofu">臭豆腐 $80</button>
            <button class="chip ${state.posItem === 'doubao' ? 'selected' : ''}" type="button" data-action="pos-item" data-val="doubao">豆包 $60</button>
            ${isSoldOut
              ? `<button class="chip disabled" type="button" disabled>泡菜 (售罄)</button>`
              : `<button class="chip ${state.posItem === 'kimchi' ? 'selected' : ''}" type="button" data-action="pos-item" data-val="kimchi">泡菜 $40</button>`
            }
          </div>

          <div class="opt-group-label" style="margin-bottom:0;">客製規格（炸度 / 辣度 / 蒜泥）</div>
          <div class="chip-row">
            ${FRY_OPTIONS.map(opt => `<button class="chip ${state.posSpecs.fry === opt ? 'selected' : ''}" type="button" data-action="pos-spec" data-key="fry" data-val="${opt}">${opt}</button>`).join('')}
          </div>
          <div class="chip-row">
            ${SPICE_OPTIONS.map(opt => `<button class="chip ${state.posSpecs.spice === opt ? 'selected' : ''}" type="button" data-action="pos-spec" data-key="spice" data-val="${opt}">${opt}</button>`).join('')}
          </div>
          <div class="chip-row">
            ${GARLIC_OPTIONS.map(opt => `<button class="chip ${state.posSpecs.garlic === opt ? 'selected' : ''}" type="button" data-action="pos-spec" data-key="garlic" data-val="${opt}">${opt}</button>`).join('')}
          </div>

          <button class="cta-btn" type="button" data-action="pos-submit">確認收現並派號 (#048)</button>
        </div>

        <div class="section-label">⛔ 缺貨停售設定（即時同步菜單）</div>
        <div class="card" style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <div style="font-size:13px;font-weight:900;">單點泡菜 (NT$ 40)</div>
              <div style="font-size:11px;font-weight:700;color:${isSoldOut ? 'var(--red)' : 'var(--green)'};">
                ${isSoldOut ? '● 已急停售罄（客戶端已鎖定）' : '● 正常供應中（庫存 18 份）'}
              </div>
            </div>
            <button class="btn-sm ${isSoldOut ? 'btn-sm-green' : 'btn-sm-red'}" style="flex:0 0 auto;" type="button" data-action="toggle-kimchi-stock">
              ${isSoldOut ? '✓ 恢復供應' : '⛔ 標記售罄'}
            </button>
          </div>
          <div style="border-top:1px solid var(--border-hairline);padding-top:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <div style="font-size:13px;font-weight:900;">招牌現炸脆皮臭豆腐 (NT$ 80)</div>
              <div style="font-size:11px;font-weight:700;color:var(--green);">● 正常供應中（庫存 18 份）</div>
            </div>
            <button class="btn-sm btn-sm-outline" type="button" data-action="tofu-stock-hint">⛔ 標記售罄</button>
          </div>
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
            <span class="tab-icon">🧾</span>
            <span class="tab-label">待收審核</span>
            ${state.custStep === 'Step04Cash' ? '<span class="tab-badge"></span>' : ''}
          </button>
          <button class="tab-btn ${activeGroup === 'fryer' ? 'active' : ''}" type="button" data-action="tab-fryer">
            <span class="tab-icon">🍳</span>
            <span class="tab-label">油鍋排程</span>
          </button>
          <button class="tab-btn ${activeGroup === 'pickup' ? 'active' : ''}" type="button" data-action="tab-pickup">
            <span class="tab-icon">📢</span>
            <span class="tab-label">叫號交餐</span>
          </button>
          <button class="tab-btn ${activeGroup === 'fastpos' ? 'active' : ''}" type="button" data-action="tab-fastpos">
            <span class="tab-icon">⚡</span>
            <span class="tab-label">現場代點</span>
          </button>
        </div>
        <div class="home-indicator"></div>
      </div>`;

    const overlayHTML = state.merchOverlay === 'thermal' ? `
      <div class="sheet-backdrop" data-backdrop="merch">
        <div class="sheet-card">
          <div class="sheet-handle"></div>
          <div class="sheet-title">已收現並出單 (#046)</div>
          <div class="sheet-desc">熱感機已於 24ms 內列印廚房工單，#046 已自動移入「油鍋排程」等待下鍋！</div>
          <button class="cta-btn" type="button" data-action="goto-fryer-from-sheet">前往油鍋排程查看 ➔</button>
        </div>
      </div>` : '';

    const toastHTML = state.merchToast ? `<div class="phone-toast">${state.merchToast}</div>` : '';

    $merchPhone.innerHTML = `${statusBarHTML()}${topBarHTML}<div class="merch-body">${bodyHTML}</div>${tabBarHTML}${overlayHTML}${toastHTML}`;
    $capMerch.textContent = tab;
  }

  function clampFabPosition() {
    if (!fabPos.customized) return;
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

    $toolbar.classList.toggle('hidden', state.toolbarHidden);
    $btnShowTb.classList.toggle('hidden', !state.toolbarHidden);
    $stageWrap.classList.toggle('toolbar-hidden', state.toolbarHidden);

    $mobileFab.classList.toggle('hidden', !mobileNative);
    if (!mobileNative) {
      $mobileSheet.classList.add('hidden');
    }

    if (mobileNative) {
      document.documentElement.style.setProperty('--phone-scale', '1');
      clampFabPosition();
    } else {
      // Responsive scale so both phones fit comfortably in the viewport
      const availW = window.innerWidth - 40;
      const availH = window.innerHeight - (state.toolbarHidden ? 36 : 96) - (isSingle ? 52 : 0);
      const targetW = isSingle ? 402 : 860;
      const targetH = 910;
      const scale = Math.min(1, availW / targetW, availH / targetH);
      document.documentElement.style.setProperty('--phone-scale', Math.max(0.45, scale).toFixed(3));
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

    if (act === 'seg-dinein') {
      state.custOverlay = 'dinein';
    } else if (act === 'close-cust-overlay') {
      state.custOverlay = null;
    } else if (act === 'auth-line') {
      state.isGuest = false;
      state.custStep = state.kimchiSoldOut ? 'Step02SoldOut' : 'Step02';
    } else if (act === 'auth-guest') {
      state.isGuest = true;
      state.custStep = state.kimchiSoldOut ? 'Step02SoldOut' : 'Step02';
    } else if (act === 'enter-menu') {
      state.custStep = state.kimchiSoldOut ? 'Step02SoldOut' : 'Step02';
    } else if (act === 'back-step01') {
      state.custStep = 'Step01';
    } else if (act === 'back-step02') {
      state.custStep = state.kimchiSoldOut ? 'Step02SoldOut' : 'Step02';
    } else if (act === 'toggle-item') {
      const item = btn.dataset.item;
      state.expandedItem = state.expandedItem === item ? null : item;
    } else if (act === 'qty') {
      const item = btn.dataset.item;
      const delta = Number(btn.dataset.delta);
      if (item === 'tofu') state.qtyTofu = Math.max(0, state.qtyTofu + delta);
      if (item === 'doubao') state.qtyDoubao = Math.max(0, state.qtyDoubao + delta);
      if (item === 'kimchi' && !state.kimchiSoldOut) state.qtyKimchi = Math.max(0, state.qtyKimchi + delta);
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
      state.paymentMethod = 'LINEPay';
      state.custStep = 'Step04Frying';
      state.merchTab = 'Tab2Fryer046';
      flashPhone('merchant');
    } else if (act === 'pay-cash') {
      state.paymentMethod = 'Cash';
      state.custStep = 'Step04Cash';
      state.merchTab = 'Tab1Cash046';
      flashPhone('merchant');
    } else if (act === 'switch-to-merchant') {
      state.activePhone = 'merchant';
      state.unreadMerch = false;
    } else if (act === 'restart-flow') {
      const keepView = { viewMode: state.viewMode, activePhone: state.activePhone, toolbarHidden: state.toolbarHidden };
      state = Object.assign(createInitialState(), keepView);
      flashPhone('merchant');
    }
    render();
  });

  // Event delegation for Merchant Phone
  $merchPhone.addEventListener('click', (e) => {
    if (e.target.classList.contains('sheet-backdrop')) {
      state.merchOverlay = null;
      state.merchTab = 'Tab2Fryer046';
      render();
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const act = btn.dataset.action;

    if (act === 'tab-audit') {
      state.merchTab = state.custStep === 'Step04Cash' ? 'Tab1Cash046' : 'Tab1Idle';
    } else if (act === 'tab-fryer') {
      state.merchTab = 'Tab2Fryer046';
    } else if (act === 'tab-pickup') {
      state.merchTab = state.custStep === 'Step05Done' ? 'Tab3PickupDone' : 'Tab3PickupReady';
    } else if (act === 'tab-fastpos') {
      state.merchTab = state.kimchiSoldOut ? 'Tab4SoldOut' : 'Tab4FastPOS';
    } else if (act === 'merch-cancel-cash') {
      state.merchTab = 'Tab1Idle';
      state.custStep = 'Step01';
      flashPhone('customer');
    } else if (act === 'merch-confirm-cash') {
      state.merchOverlay = 'thermal';
      state.custStep = 'Step04Frying';
      flashPhone('customer');
    } else if (act === 'close-merch-overlay' || act === 'goto-fryer-from-sheet') {
      state.merchOverlay = null;
      state.merchTab = 'Tab2Fryer046';
    } else if (act === 'merch-fryer-done') {
      state.merchTab = 'Tab3PickupReady';
      state.custStep = 'Step05Ready';
      flashPhone('customer');
    } else if (act === 'merch-recall') {
      showToast('merchant', '📢 已透過現場喇叭廣播呼叫 #046 取餐');
      return;
    } else if (act === 'merch-push') {
      showToast('merchant', state.isGuest ? '訪客訂單未綁定 LINE，已改為現場叫號' : '💬 已發送 LINE 起鍋震動通知給 #046');
      if (!state.isGuest) showToast('customer', '🔔 LINE 通知：您的 #046 脆皮臭豆腐已起鍋，請至櫃檯取餐！');
      return;
    } else if (act === 'merch-verify-pickup') {
      state.merchTab = 'Tab3PickupDone';
      state.custStep = 'Step05Done';
      flashPhone('customer');
    } else if (act === 'pos-item') {
      state.posItem = btn.dataset.val;
    } else if (act === 'pos-spec') {
      state.posSpecs[btn.dataset.key] = btn.dataset.val;
    } else if (act === 'pos-submit') {
      state.merchTab = 'Tab2Fryer046';
      showToast('merchant', '✓ 現場代點 #048 已收現並排入油鍋排程');
      return;
    } else if (act === 'toggle-kimchi-stock') {
      state.kimchiSoldOut = !state.kimchiSoldOut;
      if (state.kimchiSoldOut && state.posItem === 'kimchi') state.posItem = 'tofu';
      state.merchTab = state.kimchiSoldOut ? 'Tab4SoldOut' : 'Tab4FastPOS';
      if (state.custStep === 'Step02' || state.custStep === 'Step02SoldOut') {
        state.custStep = state.kimchiSoldOut ? 'Step02SoldOut' : 'Step02';
        flashPhone('customer');
      }
    } else if (act === 'tofu-stock-hint') {
      showToast('merchant', '展示範例：請點擊上方「單點泡菜」體驗即時售罄同步');
      return;
    }
    render();
  });

  // Toolbar & Switcher Events
  $btnModeDual.addEventListener('click', () => { state.viewMode = 'dual'; render(); });
  $btnModeSingle.addEventListener('click', () => { state.viewMode = 'single'; render(); });
  $switchCust.addEventListener('click', () => { state.activePhone = 'customer'; state.unreadCust = false; render(); });
  $switchMerch.addEventListener('click', () => { state.activePhone = 'merchant'; state.unreadMerch = false; render(); });
  document.getElementById('btn-reset').addEventListener('click', () => {
    const keepView = { viewMode: state.viewMode, activePhone: state.activePhone, toolbarHidden: state.toolbarHidden };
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
    const keepView = { viewMode: state.viewMode, activePhone: state.activePhone, toolbarHidden: state.toolbarHidden };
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
      $mobileFab.style.right = 'auto';
      $mobileFab.style.bottom = 'auto';
      $mobileFab.style.left = `${origLeft}px`;
      $mobileFab.style.top = `${origTop}px`;
    });

    $mobileFab.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 6) moved = true;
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
