/* =========================================================
   戈茲島 Gazuland — 島內共用終端腳本
   負責：共用導覽列、島內廣播輪播、島的一天班次指示、頁尾
   ========================================================= */
(function () {
  'use strict';

  const body = document.body;
  const root = body.dataset.root || './';
  const pageKey = body.dataset.page || 'home';
  const layerName = body.dataset.layer || 'L1';

  const LAYER_LABELS = {
    L1: 'L1 溫室地表',
    L2: 'L2 永續循環',
    L3: 'L3 核心動力',
    L4: 'L4 類月外殼',
    DARK: '協定外暗區'
  };

  const NAV_ITEMS = [
    { key: 'home', label: '入口大廳', href: '' },
    { key: 'layers', label: '空間剖面', href: 'layers/' },
    { key: 'residents', label: '生態與居民', href: 'residents/' },
    { key: 'route', label: '公路站點', href: 'route/' },
    { key: 'objects', label: '遺留物', href: 'objects/' },
    { key: 'glyphs', label: '星軌文', href: 'glyphs/' },
    { key: 'glossary', label: '生活辭典', href: 'glossary/' }
  ];

  const FOOTER_EXTRA = [
    { label: '視覺與聲景', href: 'gallery/' },
    { label: '島外雜訊（番外）', href: 'beyond/' },
    { label: '未登錄暗區', href: 'unregistered/' }
  ];

  /* 廣播聲線：無起伏、略咳、常態化恐懼 */
  const BROADCASTS = [
    '（咳）本次距離地震屬姿態校正日常範圍，全息天幕微降載中，居民無需恐慌。',
    '提醒：Zone-00 邊界警戒線外不納入配給路線，跨線者請自行保管隨身物件。',
    '光合第三班即將收帽，烈日通道遮陽帽請掛回回收樁，非本人所有物請勿攜離。',
    '廢棄物轉化廠目前接受小件換算；背包過重者請提前評估逃生艙載重紅線。',
    '系統記錄：部分舊維修觀測廊與暗區節點無編號，屬正常登錄缺口。'
  ];

  /* 島的一天（依時間指紋示意） */
  const SHIFTS = [
    '班前配給車繞行 Zone-00',
    '廢棄物轉化廠第一班次',
    '峽谷軌道午後看台開放',
    '光合第三班光照與收帽',
    '類月外殼夜維修燈巡檢'
  ];

  function buildHeader() {
    const mount = document.getElementById('site-header');
    if (!mount) return;

    const navHtml = NAV_ITEMS.map((item) => {
      const active = item.key === pageKey ? ' class="is-active"' : '';
      return `<a href="${root}${item.href}"${active}>${item.label}</a>`;
    }).join('');

    mount.className = 'site-header';
    mount.innerHTML = `
      <div class="header-inner">
        <a class="brand" href="${root}">
          <span class="brand-glyph gazuland-glyph">GAZU</span>
          <span>戈茲島 GAZULAND</span>
          <span class="brand-sub">${LAYER_LABELS[layerName] || layerName}</span>
        </a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="primary-nav">選單</button>
        <nav class="site-nav" id="primary-nav" aria-label="戈茲島分頁導覽">
          ${navHtml}
        </nav>
      </div>
    `;

    const toggle = mount.querySelector('.nav-toggle');
    const nav = mount.querySelector('.site-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const opened = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(opened));
      });
    }
  }

  function buildBroadcast() {
    const mount = document.getElementById('broadcast-strip');
    if (!mount) return;

    const hour = new Date().getHours();
    const shiftIdx = Math.floor((hour / 24) * SHIFTS.length) % SHIFTS.length;
    let msgIdx = hour % BROADCASTS.length;

    mount.className = 'broadcast-strip';
    mount.innerHTML = `
      <div class="broadcast-left">
        <span class="pulse-dot" aria-hidden="true"></span>
        <span class="broadcast-tag">[GAZU-PA]</span>
        <span class="broadcast-text" id="broadcast-msg">${BROADCASTS[msgIdx]}</span>
      </div>
      <div class="broadcast-meta">
        <span>班次：${SHIFTS[shiftIdx]}</span>
        <button type="button" class="broadcast-next" id="broadcast-next">下一則</button>
      </div>
    `;

    const msgEl = mount.querySelector('#broadcast-msg');
    const btn = mount.querySelector('#broadcast-next');
    if (btn && msgEl) {
      btn.addEventListener('click', () => {
        msgIdx = (msgIdx + 1) % BROADCASTS.length;
        msgEl.textContent = BROADCASTS[msgIdx];
      });
    }
  }

  function buildFooter() {
    const mount = document.getElementById('site-footer');
    if (!mount) return;

    const extraLinks = FOOTER_EXTRA.map(
      (item) => `<a href="${root}${item.href}">${item.label}</a>`
    ).join('');

    mount.className = 'site-footer';
    mount.innerHTML = `
      <div class="footer-inner">
        <div>
          <strong>戈茲島 GAZULAND</strong> ｜ 寄生型星際方舟・世界觀網址架構（持續建構中）
        </div>
        <div class="footer-links">
          <a href="${root}">入口大廳</a>
          ${extraLinks}
        </div>
      </div>
    `;
  }

  buildHeader();
  buildBroadcast();
  buildFooter();
})();
