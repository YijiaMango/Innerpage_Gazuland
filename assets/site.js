/* =========================================================
   戈茲島 Gazuland — 共用導覽、章節翻頁與頁尾
   ========================================================= */
(function () {
  'use strict';

  const body = document.body;
  const root = body.dataset.root || './';
  const current = body.dataset.page || 'home';
  const lang = body.dataset.lang || 'zh';
  const isEn = lang === 'en';
  const isMs = lang === 'ms';
  const isLatin = isEn || isMs;

  function langUrl(targetLang) {
    const base = lang === 'zh'
      ? (current === 'home' ? './' : '../')
      : (current === 'home' ? '../' : '../../');
    const langDir = targetLang === 'zh' ? '' : `${targetLang}/`;
    const pageDir = current === 'home' ? '' : `${current}/`;
    return `${base}${langDir}${pageDir}`;
  }

  const PAGE_TITLES = {
    zh: {
      home: '戈茲島', tree: '巨樹與核心', ecology: '四大族與生態',
      spaces: '島上空間', residents: '島上居民', glyphs: '星軌文與生活', earth: '地球篇'
    },
    en: {
      home: 'Gazuland', tree: 'Tree & Core', ecology: 'Tribes & Ecology',
      spaces: 'Island Spaces', residents: 'Residents', glyphs: 'Glyphs & Life', earth: 'Earth Chapter'
    },
    ms: {
      home: 'Gazuland', tree: 'Pohon & Teras', ecology: 'Suku & Ekologi',
      spaces: 'Ruang Pulau', residents: 'Penduduk', glyphs: 'Glif & Hidup', earth: 'Bab Bumi'
    }
  };
  const T = PAGE_TITLES[lang] || PAGE_TITLES.zh;

  const PAGES = [
    { key: 'home', num: '00', title: T.home, en: 'Gazuland', glyph: 'GAZULAND', href: '' },
    { key: 'tree', num: '01', title: T.tree, en: 'Tree and Core', glyph: 'TREE AND CORE', href: 'tree/' },
    { key: 'ecology', num: '02', title: T.ecology, en: 'Tribes and Ecology', glyph: 'TRIBES AND ECOLOGY', href: 'ecology/' },
    { key: 'spaces', num: '03', title: T.spaces, en: 'Island Spaces', glyph: 'ISLAND SPACES', href: 'spaces/' },
    { key: 'residents', num: '04', title: T.residents, en: 'Residents', glyph: 'RESIDENTS', href: 'residents/' },
    { key: 'glyphs', num: '05', title: T.glyphs, en: 'Glyphs and Life', glyph: 'GLYPHS AND LIFE', href: 'glyphs/' },
    { key: 'earth', num: '06', title: T.earth, en: 'Earth Chapter', glyph: 'EARTH CHAPTER', href: 'earth/' }
  ];

  const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const activeTimers = new WeakMap();

  function ensureGlyphSlots(targetEl, targetText) {
    const existing = targetEl.querySelectorAll(':scope > .gazu-slot');
    if (existing.length === targetText.length) return existing;
    targetEl.textContent = '';
    const slots = [];
    for (let i = 0; i < targetText.length; i++) {
      const sp = document.createElement('span');
      if (targetText[i] === ' ') {
        sp.className = 'gazu-slot is-space';
        sp.textContent = '\u00A0';
      } else {
        sp.className = 'gazu-slot';
        sp.textContent = targetText[i];
      }
      targetEl.appendChild(sp);
      slots.push(sp);
    }
    return slots;
  }

  function scrambleGlyph(targetEl, targetText, tickMs, keepScrambling) {
    if (!targetEl) return;
    const prevTimer = activeTimers.get(targetEl);
    if (prevTimer) {
      clearInterval(prevTimer);
      activeTimers.delete(targetEl);
    }
    const slots = ensureGlyphSlots(targetEl, targetText);
    let step = 0;
    const leadSteps = 6;
    const totalSteps = targetText.length + leadSteps;
    const renderFrame = (s) => {
      for (let i = 0; i < targetText.length; i++) {
        const ch = targetText[i];
        if (ch === ' ') continue;
        if (!keepScrambling && s > i + leadSteps) {
          slots[i].textContent = ch;
        } else {
          slots[i].textContent = SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        }
      }
    };
    renderFrame(0);
    const timer = setInterval(() => {
      step += 1;
      renderFrame(step);
      if (!keepScrambling && step >= totalSteps) {
        clearInterval(timer);
        activeTimers.delete(targetEl);
        for (let i = 0; i < targetText.length; i++) {
          if (targetText[i] !== ' ') slots[i].textContent = targetText[i];
        }
      }
    }, tickMs || 45);
    activeTimers.set(targetEl, timer);
  }

  function renderHeader() {
    const el = document.getElementById('site-header');
    if (!el) return;

    const currentPage = PAGES.find((p) => p.key === current);
    const brandGlyph = currentPage ? currentPage.glyph : 'NOT FOUND';
    const brandLabel = currentPage ? `${currentPage.title} ${currentPage.en}` : '戈茲島 Gazuland';

    const navLinks = PAGES
      .map((p) => {
        const cls = p.key === current ? ' class="is-active"' : '';
        return `<a href="${root}${p.href}"${cls}>${p.title}</a>`;
      })
      .join('');

    const langSwitch = `
      <span class="lang-group" aria-label="Language switcher">
        <a class="lang-switch${lang === 'zh' ? ' is-current' : ''}" href="${langUrl('zh')}" data-no-transition="1" aria-label="中文">中</a>
        <a class="lang-switch${lang === 'en' ? ' is-current' : ''}" href="${langUrl('en')}" data-no-transition="1" aria-label="English">EN</a>
        <a class="lang-switch${lang === 'ms' ? ' is-current' : ''}" href="${langUrl('ms')}" data-no-transition="1" aria-label="Bahasa Melayu">BM</a>
      </span>`;

    el.className = 'site-header';
    el.innerHTML = `
      <div class="header-inner">
        <a class="brand" href="${root}" aria-label="${brandLabel}（返回首頁）">
          <span class="brand-glyph">${brandGlyph}</span>
        </a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="開啟目錄">MENU</button>
        <nav class="site-nav" id="site-nav" aria-label="主導覽">
          ${navLinks}
          ${langSwitch}
        </nav>
      </div>
      <div class="scroll-progress" id="scroll-progress" aria-hidden="true"></div>
    `;

    const brandEl = el.querySelector('.brand-glyph');
    if (brandEl) {
      scrambleGlyph(brandEl, brandGlyph, 42, false);
    }

    const toggle = el.querySelector('.nav-toggle');
    const nav = el.querySelector('.site-nav');
    if (toggle && nav) {
      let resizeTimer = null;
      window.addEventListener('resize', () => {
        body.classList.add('is-resizing');
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          body.classList.remove('is-resizing');
        }, 160);
      }, { passive: true });

      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? '關閉目錄' : '開啟目錄');
        scrambleGlyph(toggle, open ? 'CLOSE' : 'MENU', 48, false);
      });
    }
  }

  function renderPager() {
    const el = document.getElementById('chapter-pager');
    if (!el) return;

    const idx = PAGES.findIndex((p) => p.key === current);
    if (idx <= 0) return;

    const prev = PAGES[idx - 1];
    const next = PAGES[idx + 1] || PAGES[0];

    el.className = 'chapter-pager';
    const prevLabel = isMs ? '← Sebelumnya' : (isEn ? '← Previous' : '← 上一頁');
    const nextLabel = isMs ? 'Seterusnya →' : (isEn ? 'Next →' : '下一頁 →');
    el.innerHTML = `
      <a class="pager-link" href="${root}${prev.href}">
        <span class="pager-dir">${prevLabel}</span>
        <span class="pager-title">${prev.title}</span>
      </a>
      <a class="pager-link is-next" href="${root}${next.href}">
        <span class="pager-dir">${nextLabel}</span>
        <span class="pager-title">${next.title}</span>
      </a>
    `;
  }

  function renderFooter() {
    const el = document.getElementById('site-footer');
    if (!el) return;

    el.className = 'site-footer';
    el.innerHTML = `
      <div class="footer-inner">
        <span class="footer-mark" data-admin-trigger style="cursor: default; user-select: none;">GAZULAND</span>
        <span class="footer-copy">© 2027 YijiaMango, QinHuang</span>
      </div>
    `;
  }

  /* ---------- 頁面切換：依左右順序一致水平飄散 ---------- */
  const NAV_DIR_KEY = 'gazu_nav_dir_v1';
  const splitTextNodes = [];
  let isTransitioning = false;

  function applyEnterDirection() {
    let dir = 0;
    try {
      const saved = sessionStorage.getItem(NAV_DIR_KEY);
      if (saved) {
        dir = Number(saved) || 0;
        sessionStorage.removeItem(NAV_DIR_KEY);
      }
    } catch (_) {}

    if (dir > 0) {
      /* 往右分頁切換：新頁從右側滑入凝聚 */
      document.documentElement.style.setProperty('--enter-x', '32px');
    } else if (dir < 0) {
      /* 往左分頁切換：新頁從左側滑入凝聚 */
      document.documentElement.style.setProperty('--enter-x', '-32px');
    } else {
      document.documentElement.style.setProperty('--enter-x', '0px');
    }
  }

  function getPageIndexFromPath(pathname) {
    const clean = pathname.replace(/\/index\.html$/i, '/');
    for (let i = 1; i < PAGES.length; i++) {
      if (clean.endsWith('/' + PAGES[i].href) || clean.endsWith('/' + PAGES[i].key)) {
        return i;
      }
    }
    return 0;
  }

  function getDirectionTo(targetUrl, clickedLink) {
    /* 底部「下一頁 →」固定視為往右，底部「← 上一頁」固定視為往左 */
    if (clickedLink && clickedLink.classList.contains('pager-link')) {
      return clickedLink.classList.contains('is-next') ? 1 : -1;
    }
    const fromIdx = PAGES.findIndex((p) => p.key === current);
    const toIdx = getPageIndexFromPath(targetUrl.pathname);
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return 1;
    return toIdx > fromIdx ? 1 : -1;
  }

  function collectVisibleTextNodes(rootEl) {
    const nodes = [];
    if (!rootEl) return nodes;
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (parent.closest('script, style, textarea, input, button, [contenteditable="true"], #cms-admin-bar, #cms-modal')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let currentNode;
    while ((currentNode = walker.nextNode())) {
      nodes.push(currentNode);
    }
    return nodes;
  }

  function splitTextNodeHorizontally(textNode, dir, viewWidth, charBudget) {
    const parent = textNode.parentNode;
    if (!parent) return 0;

    const parentRect = parent.getBoundingClientRect();
    const xRatio = Math.max(0, Math.min(1, parentRect.left / Math.max(viewWidth, 320)));

    const text = textNode.nodeValue;
    const chars = Array.from(text);
    const wrapper = document.createElement('span');
    wrapper.dataset.driftWrapper = '1';

    /* 往右頁切換(dir=+1)：舊頁統一向左飄(-1)；往左頁切換(dir=-1)：舊頁統一向右飄(+1) */
    const flySign = dir >= 0 ? -1 : 1;
    const len = Math.max(chars.length - 1, 1);

    chars.forEach((ch, idx) => {
      if (/\s/.test(ch)) {
        wrapper.appendChild(document.createTextNode(ch));
        return;
      }

      const span = document.createElement('span');
      span.className = 'drift-char';
      span.textContent = ch;

      /* 一致的水平波浪：往左飄時由左向右依序離場；往右飄時由右向左依序離場 */
      const localRatio = flySign < 0 ? idx / len : (len - idx) / len;
      const screenRatio = flySign < 0 ? xRatio : 1 - xRatio;
      const delay = Math.round(screenRatio * 75 + localRatio * 95);
      const dx = flySign * (42 + (idx % 4) * 5);
      const dy = -(2 + (idx % 3) * 2);

      span.style.setProperty('--dx', `${dx}px`);
      span.style.setProperty('--dy', `${dy}px`);
      span.style.setProperty('--delay', `${delay}ms`);
      wrapper.appendChild(span);
    });

    splitTextNodes.push({ parent, wrapper, textNode });
    parent.replaceChild(wrapper, textNode);
    return Math.min(chars.length, charBudget);
  }

  function restoreAfterTransition() {
    isTransitioning = false;
    body.classList.remove('is-leaving');
    const brandEl = document.querySelector('.brand-glyph');
    const currentPage = PAGES.find((p) => p.key === current);
    if (brandEl && currentPage) {
      scrambleGlyph(brandEl, currentPage.glyph, 28, false);
    }
    while (splitTextNodes.length > 0) {
      const item = splitTextNodes.pop();
      if (item.wrapper.parentNode === item.parent) {
        item.parent.replaceChild(item.textNode, item.wrapper);
      }
    }
    document.querySelectorAll('.drift-block').forEach((el) => {
      el.classList.remove('drift-block');
      el.style.removeProperty('--delay');
      el.style.removeProperty('--block-dx');
    });
    const heroCanvas = document.querySelector('.hero-canvas');
    if (heroCanvas) {
      heroCanvas.style.removeProperty('transition');
      heroCanvas.style.removeProperty('opacity');
      heroCanvas.style.removeProperty('transform');
      heroCanvas.style.removeProperty('filter');
    }
  }

  function runDriftTransition(targetUrl, clickedLink) {
    if (isTransitioning) return;
    const dir = getDirectionTo(targetUrl, clickedLink);
    try {
      sessionStorage.setItem(NAV_DIR_KEY, String(dir));
    } catch (_) {}

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      window.location.href = targetUrl.href;
      return;
    }

    isTransitioning = true;

    if (clickedLink && clickedLink.closest('.site-nav')) {
      document.querySelectorAll('.site-nav a.is-active').forEach((a) => a.classList.remove('is-active'));
      clickedLink.classList.add('is-active');
    }

    const flySign = dir >= 0 ? -1 : 1;
    const viewHeight = window.innerHeight || 900;
    const viewWidth = window.innerWidth || 1200;

    /* 1. 左上角星軌文標題改為隨機星軌文跳動切換，不跟著飄散 */
    const brandEl = document.querySelector('.brand-glyph');
    if (brandEl) {
      scrambleGlyph(brandEl, brandEl.textContent || 'GAZULAND', 28, true);
    }

    /* 2. 收集主內容區全部文字，統一依單一水平方向逐字消散 */
    const mainEl = document.querySelector('.page-main');
    const allNodes = collectVisibleTextNodes(mainEl);

    let charBudget = 750;
    allNodes.forEach((node) => {
      const parentEl = node.parentElement;
      if (!parentEl) return;
      const rect = parentEl.getBoundingClientRect();
      const nearViewport = rect.bottom >= -120 && rect.top <= viewHeight + 160;
      if (nearViewport && charBudget > 0) {
        charBudget -= splitTextNodeHorizontally(node, dir, viewWidth, charBudget);
      } else {
        parentEl.classList.add('drift-block');
        parentEl.style.setProperty('--block-dx', `${flySign * 46}px`);
        parentEl.style.setProperty('--delay', '40ms');
      }
    });

    /* 2. 純圖片畫幅、角色手繪與編輯框（不含已拆字子層者）同步水平淡出，避免雙重位移 */
    const visualBlocks = document.querySelectorAll(
      '.media-box, .home-logo, .tribe-emblem, .glyph-plate-item, .resident-core-art, .resident-thumb, .page-main [contenteditable="true"], .page-main textarea'
    );
    visualBlocks.forEach((el) => {
      el.classList.add('drift-block');
      el.style.setProperty('--block-dx', `${flySign * 46}px`);
      el.style.setProperty('--delay', '30ms');
    });

    const heroCanvas = document.querySelector('.hero-canvas');
    if (heroCanvas) {
      heroCanvas.style.transition = 'opacity 0.38s ease, transform 0.38s ease, filter 0.38s ease';
      heroCanvas.style.opacity = '0';
      heroCanvas.style.transform = `translate3d(${flySign * 36}px, 0, 0)`;
      heroCanvas.style.filter = 'blur(5px)';
    }

    void body.offsetWidth;
    body.classList.add('is-leaving');

    window.setTimeout(() => {
      window.location.href = targetUrl.href;
    }, 430);
  }

  function setupPageTransitions() {
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (e.target.closest('[contenteditable="true"], textarea, input, button')) return;

      const link = e.target.closest('a[href]');
      if (!link) return;
      if (link.target && link.target !== '_self') return;
      if (link.hasAttribute('download')) return;
      if (link.dataset.noTransition === '1') return;

      const rawHref = link.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;

      let url;
      try {
        url = new URL(link.href, window.location.href);
      } catch (_) {
        return;
      }

      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      e.preventDefault();
      runDriftTransition(url, link);
    });

    window.addEventListener('pageshow', (e) => {
      if (e.persisted || body.classList.contains('is-leaving')) {
        restoreAfterTransition();
      }
    });
  }

  /* ---------- 捲動進度細線、頁首微收斂與懸停預載 ---------- */
  function setupScrollEffects() {
    const header = document.getElementById('site-header');
    const bar = document.getElementById('scroll-progress');
    if (!header && !bar) return;

    let ticking = false;
    function update() {
      ticking = false;
      const y = window.scrollY || window.pageYOffset || 0;
      if (header) header.classList.toggle('is-scrolled', y > 24);
      if (bar) {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = docH > 40 ? Math.max(0, Math.min(1, y / docH)) : 0;
        bar.style.transform = `scaleX(${ratio})`;
      }
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  function setupLinkPrefetch() {
    const prefetched = new Set();
    function prefetch(e) {
      const link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      let url;
      try {
        url = new URL(link.href, window.location.href);
      } catch (_) {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return;
      if (prefetched.has(url.href)) return;
      prefetched.add(url.href);
      const hint = document.createElement('link');
      hint.rel = 'prefetch';
      hint.href = url.href;
      document.head.appendChild(hint);
    }

    document.addEventListener('pointerenter', prefetch, true);
    document.addEventListener('touchstart', prefetch, { passive: true, capture: true });
  }

  /* ---------- 滑鼠懸停中文詞彙 → 轉換星軌文（英文） ---------- */
  const TERM_MAP = {
    '超距離顯影望遠鏡': 'HOLO TELESCOPE',
    '月影觀測台': 'MOONSHADOW DECK',
    '四大族與生態': 'TRIBES AND ECOLOGY',
    '星軌文與生活': 'GLYPHS AND LIFE',
    '基準失效帶': 'NULL GRAVITY',
    '巨樹與核心': 'TREE AND CORE',
    '島上空間': 'ISLAND SPACES',
    '島上居民': 'RESIDENTS',
    '倒吊森林': 'INVERTED WOOD',
    '大樹溫室': 'TREE DOME',
    '永續循環': 'ECO CYCLE',
    '核心動力': 'CORE DRIVE',
    '類月外殼': 'LUNAR SHELL',
    '光合廣場': 'LIGHT PLAZA',
    '烈日通道': 'SOLAR WALK',
    '全息投影': 'HOLOGRAM',
    '距離地震': 'DRIFT QUAKE',
    '戈茲之心': 'GAZU HEART',
    '月球軌道': 'LUNAR ORBIT',
    '藍色水滴': 'BLUE DROP',
    '旋轉木馬': 'CAROUSEL',
    '齒輪餅乾': 'GEAR COOKIE',
    '發條小貓': 'CLOCKWORK CAT',
    '戈茲島': 'GAZULAND',
    '戈茲樹': 'GAZU TREE',
    '戈茲草': 'GAZU GRASS',
    '地球篇': 'EARTH CHAPTER',
    '星軌文': 'ORBITAL SCRIPT',
    '顯影艙': 'PROJECTION BAY',
    '顯像儀': 'IMAGER',
    '植物族': 'PLANT TRIBE',
    '動物族': 'ANIMAL TRIBE',
    '機械族': 'MECH TRIBE',
    '元素族': 'ELEMENT TRIBE',
    '泰迪熊': 'TEDDY BEAR',
    '冰淇淋': 'ICE CREAM',
    '留聲機': 'GRAMOPHONE',
    '八音盒': 'MUSIC BOX',
    '橡皮鴨': 'RUBBER DUCK',
    '醬油膏': 'SOY GLAZE',
    '拉拉中': 'LALAZON',
    '直升德': 'COPTERD',
    '豆腐龍': 'TOFULONG',
    '冰箱人': 'FRIDGE',
    '高先生': 'MR TALL',
    '鳥窩人': 'NESTMAN',
    '尖咻咻': 'PIPPIT',
    '啞啞呵': 'YAYAHO',
    '吊面人': 'HANGFACE',
    '大嘎嘎': 'BIGGAGA',
    '所力木': 'SOLIMU',
    '無名氏': 'NOBODY',
    '昆布鼠': 'KELPMOUSE',
    '啞拉中': 'MUTELALA',
    '月影': 'MOONSHADOW',
    '地球': 'EARTH',
    '月球': 'MOON',
    '星軌': 'ORBIT',
    '阿龍': 'ALONG',
    '懷德': 'WIDER',
    '火德': 'FIDER',
    '青嘎': 'QINGGA',
    '拉縮': 'LASUO',
    '沙沙': 'SHASHA',
    '喔帝': 'ODI',
    '發哥': 'FAGE',
    '魯花': 'LUHUA',
    '蝦米': 'XIAMI',
    '白比': 'BAIBI',
    '大大': 'DADA',
    '豆腐': 'TOFU',
    '種子': 'SEED',
    '微光': 'GLIMMER',
    '宇宙': 'COSMOS',
    '效率': 'EFFICIENCY',
    '可愛': 'CUTE',
    '救贖': 'SALVATION',
    '自由': 'FREEDOM',
    '轉盤': 'TURNTABLE',
    '齒輪': 'GEAR',
    '光合代謝': 'METABOLISM',
    '中央光合區': 'CORE PLAZA',
    '溫室': 'GREENHOUSE',
    '果園': 'ORCHARD',
    '峽谷': 'CANYON',
    '斷崖': 'CLIFF',
    '通道': 'CORRIDOR',
    '平台': 'PLATFORM',
    '穹頂': 'DOME',
    '遺跡': 'RUINS',
    '根系': 'ROOTS',
    '根網': 'ROOTNET',
    '水路': 'WATERWAY',
    '濕度': 'HUMIDITY',
    '氧氣': 'OXYGEN',
    '纖維': 'FIBER',
    '樹脂': 'RESIN',
    '藤蔓': 'VINES',
    '骨骼': 'BONES',
    '皮毛': 'FUR',
    '電芯': 'CELL',
    '水霧': 'MIST',
    '冷卻': 'COOLING',
    '暗區': 'DARK ZONE',
    '未知': 'UNKNOWN',
    '共存': 'COEXIST',
    '共生': 'SYMBIOSIS',
    '平衡': 'BALANCE',
    '循環': 'CYCLE',
    '生態': 'ECOLOGY',
    '重力': 'GRAVITY',
    '空間': 'SPACE',
    '居民': 'RESIDENT',
    '島民': 'ISLANDER',
    '故事': 'STORY',
    '時間': 'TIME',
    '距離': 'DISTANCE',
    '影子': 'SHADOW',
    '溫柔': 'TENDER',
    '微笑': 'SMILE',
    '答案': 'ANSWER',
    '遠方': 'AFAR',
    '漂流': 'DRIFT',
    '軌道': 'ORBIT',
    '光芒': 'LIGHT',
    '光影': 'SHADOWLIGHT',
    '聲音': 'SOUND',
    '旋律': 'MELODY',
    '餅乾': 'COOKIE',
    '鐵鏽': 'RUST',
    '石板': 'STONE',
    '太陽': 'SUN',
    '朋友': 'FRIEND',
    '名字': 'NAME',
    '世界': 'WORLD',
    '生命': 'LIFE',
    '結構': 'STRUCTURE',
    '工具': 'TOOL',
    '日常': 'DAILY',
    '邊界': 'BORDER',
    '航行': 'VOYAGE',
    '紀錄': 'ARCHIVE',
    '記憶': 'MEMORY',
    '呼吸': 'BREATHE',
    '溫暖': 'WARM',
    '安靜': 'QUIET',
    '緩慢': 'SLOW',
    '微風': 'BREEZE',
    '星圖': 'STARMAP',
    '星星': 'STARS',
    '陽光': 'SUNLIGHT',
    '文明': 'CULTURE',
    '文化': 'CULTURE',
    '靈魂': 'SOUL',
    '歡迎': 'WELCOME',
    '幸福': 'JOY',
    '快樂': 'HAPPY',
    '寂靜': 'SILENCE',
    '旅人': 'TRAVELER',
    '記號': 'MARK',
    '引擎': 'ENGINE',
    '警報': 'ALARM',
    '窗口': 'WINDOW',
    '白天': 'DAYTIME',
    '黑夜': 'NIGHT',
    '天空': 'SKY',
    '泥土': 'SOIL',
    '果實': 'FRUIT',
    '核心': 'CORE',
    '巨樹': 'GREAT TREE'
  };

  const TERM_KEYS = Object.keys(TERM_MAP).sort((a, b) => b.length - a.length);
  const TERM_REGEX = new RegExp(`(${TERM_KEYS.join('|')})`, 'g');
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'INPUT', 'TEXTAREA', 'OPTION', 'SVG', 'PATH', 'CODE']);
  let termObserver = null;
  let isWrappingTerms = false;
  const termRestoreTimers = new WeakMap();

  function wrapTermsInContainer(container) {
    if (!container || body.classList.contains('is-admin') || isWrappingTerms) return;
    isWrappingTerms = true;
    if (termObserver) termObserver.disconnect();
    try {
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const val = node.nodeValue;
          if (!val) return NodeFilter.FILTER_REJECT;
          const p = node.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          if (SKIP_TAGS.has(p.tagName)) return NodeFilter.FILTER_REJECT;
          if (p.closest('.gazu-term, .brand-glyph, .nav-toggle, .lang-switch, .lang-group, [contenteditable="true"], .cms-bar, .cms-panel')) {
            return NodeFilter.FILTER_REJECT;
          }
          if (isLatin) {
            return /[A-Za-z]{2,}|[^\w\s]/.test(val) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
          }
          if (!TERM_REGEX.test(val)) {
            TERM_REGEX.lastIndex = 0;
            return NodeFilter.FILTER_REJECT;
          }
          TERM_REGEX.lastIndex = 0;
          return NodeFilter.FILTER_ACCEPT;
        }
      });

      const targets = [];
      let n;
      while ((n = walker.nextNode())) targets.push(n);

      const enTokenRegex = /([A-Za-z]{2,}|[^\w\s]+)/g;

      targets.forEach((textNode) => {
        const text = textNode.nodeValue;
        const regex = isLatin ? enTokenRegex : TERM_REGEX;
        regex.lastIndex = 0;
        const frag = document.createDocumentFragment();
        let lastIdx = 0;
        let match;
        while ((match = regex.exec(text)) !== null) {
          if (match.index > lastIdx) {
            frag.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
          }
          const word = match[0];
          const inNav = !!container.closest('.site-nav');
          if (isLatin && !/[A-Za-z]{2,}/.test(word)) {
            if (inNav) {
              frag.appendChild(document.createTextNode(word));
            } else {
              const pSpan = document.createElement('span');
              pSpan.className = 'gazu-punct';
              pSpan.textContent = word;
              frag.appendChild(pSpan);
            }
          } else {
            const span = document.createElement('span');
            span.className = (!isLatin && !inNav) ? 'gazu-term gazu-ruby' : 'gazu-term';
            span.dataset.zh = word;
            span.dataset.en = isLatin ? word.toUpperCase() : TERM_MAP[word];
            span.textContent = word;
            frag.appendChild(span);
          }
          lastIdx = match.index + word.length;
        }
        if (lastIdx < text.length) {
          frag.appendChild(document.createTextNode(text.slice(lastIdx)));
        }
        if (textNode.parentNode) {
          textNode.parentNode.replaceChild(frag, textNode);
        }
      });
    } finally {
      isWrappingTerms = false;
      if (termObserver && !body.classList.contains('is-admin')) {
        const mainEl = document.querySelector('.page-main');
        if (mainEl) termObserver.observe(mainEl, { childList: true, subtree: true });
      }
    }
  }

  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');

  function measureTextWidth(text, fontStyle) {
    if (!measureCtx) return 0;
    measureCtx.font = fontStyle;
    return measureCtx.measureText(text).width;
  }

  function applyLockedGlyphScale(el, origW, glyphText) {
    el.classList.add('is-locked');
    el.style.width = `${origW}px`;
    const cs = window.getComputedStyle(el);
    const fontPx = parseFloat(cs.fontSize) || 16;
    let units = 0;
    for (let i = 0; i < glyphText.length; i++) {
      units += glyphText[i] === ' ' ? 0.36 : 0.68;
    }
    const rawGlyphW = units * fontPx;
    if (rawGlyphW > 0 && origW > 0) {
      const ratio = Math.min(1.08, Math.max(0.45, origW / rawGlyphW));
      el.style.transform = `scaleX(${ratio.toFixed(3)})`;
    } else {
      el.style.transform = '';
    }
  }

  function clearLockedGlyphScale(el) {
    el.classList.remove('is-locked');
    el.style.width = '';
    el.style.transform = '';
  }

  function activateTerm(el) {
    if (el.dataset.active === '1') return;
    el.dataset.active = '1';
    if (el.classList.contains('gazu-ruby')) {
      let sub = el.querySelector(':scope > .gazu-ruby-sub');
      if (!sub) {
        sub = document.createElement('span');
        sub.className = 'gazu-ruby-sub';
        sub.setAttribute('aria-hidden', 'true');
        el.appendChild(sub);
      }
      el.classList.add('is-ruby-on');
      scrambleGlyph(sub, el.dataset.en, 38, false);
      return;
    }
    const pend = termRestoreTimers.get(el);
    if (pend) {
      clearTimeout(pend);
      termRestoreTimers.delete(el);
    }
    const inNav = !!el.closest('.site-nav');
    const origW = !inNav ? el.getBoundingClientRect().width : 0;
    el.classList.add('is-fading');
    const t = setTimeout(() => {
      if (el.dataset.active !== '1') return;
      el.classList.add('is-glyph');
      if (!inNav && origW > 0) {
        applyLockedGlyphScale(el, origW, el.dataset.en);
      }
      el.classList.remove('is-fading');
      scrambleGlyph(el, el.dataset.en, 42, false);
      termRestoreTimers.delete(el);
    }, 120);
    termRestoreTimers.set(el, t);
  }

  function deactivateTerm(el) {
    if (el.dataset.active !== '1') return;
    el.dataset.active = '0';
    if (el.classList.contains('gazu-ruby')) {
      el.classList.remove('is-ruby-on');
      const sub = el.querySelector(':scope > .gazu-ruby-sub');
      if (sub) {
        const subTimer = activeTimers.get(sub);
        if (subTimer) {
          clearInterval(subTimer);
          activeTimers.delete(sub);
        }
      }
      return;
    }
    const pend = termRestoreTimers.get(el);
    if (pend) {
      clearTimeout(pend);
      termRestoreTimers.delete(el);
    }
    const prevTimer = activeTimers.get(el);
    if (prevTimer) {
      clearInterval(prevTimer);
      activeTimers.delete(el);
    }
    el.classList.add('is-fading');
    const t = setTimeout(() => {
      if (el.dataset.active === '1') return;
      el.classList.remove('is-glyph');
      clearLockedGlyphScale(el);
      el.textContent = el.dataset.zh;
      el.classList.remove('is-fading');
      termRestoreTimers.delete(el);
    }, 180);
    termRestoreTimers.set(el, t);
  }

  function initChineseSentenceOrbital() {
    const headerEl = document.getElementById('site-header');
    if (headerEl) wrapTermsInContainer(headerEl.querySelector('.site-nav'));

    const mainEl = document.querySelector('.page-main');
    if (!mainEl) return;

    let enData = null;
    let activeSent = null;
    let activeHost = null;
    let touchTimer = null;

    function scrambleSentence(targetEl, targetText) {
      if (!targetEl) return;
      const prevTimer = activeTimers.get(targetEl);
      if (prevTimer) {
        clearInterval(prevTimer);
        activeTimers.delete(targetEl);
      }
      const len = targetText.length;
      if (len === 0) {
        targetEl.textContent = '';
        return;
      }
      let frame = 0;
      const totalFrames = 14;
      const timer = setInterval(() => {
        frame += 1;
        const settledRatio = frame / totalFrames;
        let out = '';
        for (let i = 0; i < len; i++) {
          const ch = targetText[i];
          if (ch === ' ') {
            out += ' ';
          } else if (i / len < settledRatio - 0.18 || frame >= totalFrames) {
            out += ch;
          } else {
            out += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
          }
        }
        targetEl.textContent = out;
        if (frame >= totalFrames) {
          clearInterval(timer);
          activeTimers.delete(targetEl);
          targetEl.textContent = targetText;
        }
      }, 28);
      activeTimers.set(targetEl, timer);
    }

    function splitParagraphToSentences(el, enSents) {
      if (!enSents || enSents.length === 0) return;
      if (el.dataset.gazuBound === '1') return;
      el.dataset.gazuBound = '1';
      el.classList.add('gazu-line-host');

      // 單句區塊或標題直接綁定
      if (enSents.length === 1 || el.tagName === 'H1' || el.tagName === 'H2' || el.classList.contains('masthead-lead') || el.classList.contains('home-lead')) {
        const line = enSents.join(' ');
        el.dataset.enLine = line;
        el.classList.add('gazu-sent');
        return;
      }

      // 依中文逗號、分號、句末標點「，；。！？（含後引號）」切分成短句 span
      const sentRegex = /([^，；。！？]+[，；。！？][」』”’]?)/g;
      const text = el.textContent;
      const rawMatches = text.match(sentRegex);
      if (!rawMatches || rawMatches.length <= 1 || el.querySelector('strong, a, em')) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        const textNodes = [];
        let n;
        while ((n = walker.nextNode())) {
          if (n.nodeValue && n.nodeValue.trim()) textNodes.push(n);
        }
        let sentIdx = 0;
        textNodes.forEach((tn) => {
          const val = tn.nodeValue;
          const parts = val.split(/([，；。！？][」』”’]?)/);
          if (parts.length <= 1) return;
          const frag = document.createDocumentFragment();
          let buf = '';
          for (let i = 0; i < parts.length; i++) {
            buf += parts[i];
            if (/[，；。！？][」』”’]?$/.test(parts[i])) {
              const s = document.createElement('span');
              s.className = 'gazu-sent';
              s.dataset.enLine = enSents[Math.min(sentIdx, enSents.length - 1)] || '';
              s.textContent = buf;
              frag.appendChild(s);
              buf = '';
              sentIdx += 1;
            }
          }
          if (buf.trim()) {
            const s = document.createElement('span');
            s.className = 'gazu-sent';
            s.dataset.enLine = enSents[Math.min(sentIdx, enSents.length - 1)] || '';
            s.textContent = buf;
            frag.appendChild(s);
          } else if (buf) {
            frag.appendChild(document.createTextNode(buf));
          }
          if (tn.parentNode) tn.parentNode.replaceChild(frag, tn);
        });
        return;
      }

      const frag = document.createDocumentFragment();
      let pos = 0;
      rawMatches.forEach((seg, idx) => {
        const start = text.indexOf(seg, pos);
        if (start > pos) {
          frag.appendChild(document.createTextNode(text.slice(pos, start)));
        }
        const sp = document.createElement('span');
        sp.className = 'gazu-sent';
        const mappedIdx = Math.min(enSents.length - 1, Math.round((idx / Math.max(1, rawMatches.length - 1)) * (enSents.length - 1)));
        sp.dataset.enLine = enSents[mappedIdx];
        sp.textContent = seg;
        frag.appendChild(sp);
        pos = start + seg.length;
      });
      if (pos < text.length) {
        frag.appendChild(document.createTextNode(text.slice(pos)));
      }
      el.textContent = '';
      el.appendChild(frag);
    }

    function bindBlocks() {
      if (!enData || body.classList.contains('is-admin')) return;
      const pageBlocks = enData[current];
      if (!pageBlocks) return;

      const groups = [
        ['h1', mainEl.querySelectorAll('h1')],
        ['lead', mainEl.querySelectorAll('.home-lead, .masthead-lead')],
        ['h2', mainEl.querySelectorAll('h2')],
        ['blockquote', mainEl.querySelectorAll('blockquote')],
        ['p', mainEl.querySelectorAll('p')]
      ];

      groups.forEach(([key, nodes]) => {
        const blockList = pageBlocks[key] || [];
        nodes.forEach((el, idx) => {
          const sents = blockList[idx];
          if (Array.isArray(sents) && sents.length > 0) {
            splitParagraphToSentences(el, sents);
          }
        });
      });
    }

    function openSentence(sentEl) {
      if (!sentEl || sentEl === activeSent || body.classList.contains('is-admin')) return;
      const host = sentEl.closest('.gazu-line-host');
      if (!host) return;
      if (activeSent) activeSent.classList.remove('is-sent-active');
      if (activeHost && activeHost !== host) closeHost(activeHost);

      activeSent = sentEl;
      activeHost = host;
      sentEl.classList.add('is-sent-active');

      let sub = host.querySelector(':scope > .gazu-line-sub');
      if (!sub) {
        sub = document.createElement('span');
        sub.className = 'gazu-line-sub';
        sub.setAttribute('aria-hidden', 'true');
        host.appendChild(sub);
      }

      // 依該短句實際所在行的座標定位在文字正下方；標題則對齊文字寬度置中
      const hostRect = host.getBoundingClientRect();
      if (host.tagName === 'H1' || host.tagName === 'H2') {
        const range = document.createRange();
        const firstText = host.firstChild;
        let textRect = hostRect;
        if (firstText && firstText.nodeType === Node.TEXT_NODE) {
          range.selectNodeContents(firstText);
          textRect = range.getBoundingClientRect();
        }
        const centerX = (textRect.left + textRect.right) / 2 - hostRect.left;
        sub.classList.add('is-centered');
        sub.style.top = `${Math.max(0, textRect.bottom - hostRect.top + 3).toFixed(1)}px`;
        sub.style.left = `${centerX.toFixed(1)}px`;
        sub.style.maxWidth = `${Math.max(160, hostRect.width).toFixed(1)}px`;
      } else {
        sub.classList.remove('is-centered');
        const rects = sentEl.getClientRects();
        const anchor = rects.length > 0 ? rects[0] : sentEl.getBoundingClientRect();
        const lineTop = Math.max(0, anchor.bottom - hostRect.top + 0);
        const lineLeft = Math.max(0, Math.min(anchor.left - hostRect.left, Math.max(0, hostRect.width - 140)));
        sub.style.top = `${lineTop.toFixed(1)}px`;
        sub.style.left = `${lineLeft.toFixed(1)}px`;
        sub.style.maxWidth = `${Math.max(120, hostRect.width - lineLeft).toFixed(1)}px`;
      }

      host.classList.add('is-line-on');
      scrambleSentence(sub, sentEl.dataset.enLine || '');
    }

    function closeHost(host) {
      if (!host) return;
      host.classList.remove('is-line-on');
      host.querySelectorAll('.is-sent-active').forEach((s) => s.classList.remove('is-sent-active'));
      const sub = host.querySelector(':scope > .gazu-line-sub');
      if (sub) {
        const t = activeTimers.get(sub);
        if (t) {
          clearInterval(t);
          activeTimers.delete(sub);
        }
      }
      if (activeHost === host) {
        activeHost = null;
        activeSent = null;
      }
    }

    fetch(`${root}data/en-blocks.json?v=5`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!json) return;
        enData = json;
        bindBlocks();
        if (typeof MutationObserver !== 'undefined') {
          const obs = new MutationObserver(() => {
            if (!body.classList.contains('is-admin') && !isTransitioning) bindBlocks();
          });
          obs.observe(mainEl, { childList: true, subtree: true });
        }
      })
      .catch(() => {});

    /* 導覽列單一連結直接觸發星軌文 */
    let activeNavTerm = null;
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse' || body.classList.contains('is-admin') || isTransitioning) return;
      const navLink = e.target.closest('.site-nav a');
      if (navLink) {
        const t = navLink.querySelector('.gazu-term');
        if (t && t !== activeNavTerm) {
          if (activeNavTerm) deactivateTerm(activeNavTerm);
          activeNavTerm = t;
          activateTerm(t);
        }
        return;
      }
      const sent = e.target.closest('.gazu-sent');
      if (sent) openSentence(sent);
    });

    document.addEventListener('pointerout', (e) => {
      if (e.pointerType !== 'mouse') return;
      const rel = e.relatedTarget;
      if (activeNavTerm) {
        const navLink = activeNavTerm.closest('a');
        if (!rel || !navLink || !navLink.contains(rel)) {
          deactivateTerm(activeNavTerm);
          activeNavTerm = null;
        }
      }
      if (activeHost && (!rel || !activeHost.contains(rel))) {
        closeHost(activeHost);
      }
    });

    /* 手機版：輕點單一句子，展開該句英文星軌文並隨機解碼 */
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || body.classList.contains('is-admin') || isTransitioning) return;
      if (e.target.closest('a, button, [contenteditable="true"], .site-nav')) return;
      const sent = e.target.closest('.gazu-sent');
      if (!sent) return;
      if (touchTimer) clearTimeout(touchTimer);
      openSentence(sent);
      touchTimer = setTimeout(() => {
        if (activeHost) closeHost(activeHost);
        touchTimer = null;
      }, 3600);
    }, { passive: true });
  }

  function initHoverOrbitalTerms() {
    if (!isLatin) {
      initChineseSentenceOrbital();
      return;
    }

    const headerEl = document.getElementById('site-header');
    const mainEl = document.querySelector('.page-main');
    if (headerEl) wrapTermsInContainer(headerEl.querySelector('.site-nav'));
    if (mainEl) wrapTermsInContainer(mainEl);

    const RADIUS = 68;
    const RELEASE_RADIUS = RADIUS + 18;
    const activeTerms = new Set();
    const activePuncts = new Set();
    const touchTimers = new WeakMap();
    let pointerX = -9999;
    let pointerY = -9999;
    let rafPending = false;
    let cachedTerms = Array.from(document.querySelectorAll('.gazu-term'));
    let cachedPuncts = Array.from(document.querySelectorAll('.gazu-punct'));

    function distToRect(px, py, rect) {
      const dx = Math.max(rect.left - px, 0, px - rect.right);
      const dy = Math.max(rect.top - py, 0, py - rect.bottom);
      return Math.hypot(dx, dy);
    }

    function checkProximity() {
      rafPending = false;
      if (body.classList.contains('is-admin') || isTransitioning) return;
      for (let i = 0; i < cachedTerms.length; i++) {
        const el = cachedTerms[i];
        if (!el.isConnected) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -RELEASE_RADIUS || rect.top > window.innerHeight + RELEASE_RADIUS) {
          if (activeTerms.has(el)) {
            activeTerms.delete(el);
            deactivateTerm(el);
          }
          continue;
        }
        const d = distToRect(pointerX, pointerY, rect);
        if (el.closest('.site-nav')) {
          const navLink = el.closest('a');
          const hit = navLink ? distToRect(pointerX, pointerY, navLink.getBoundingClientRect()) === 0 : d === 0;
          if (hit) {
            if (!activeTerms.has(el)) {
              activeTerms.add(el);
              activateTerm(el);
            }
          } else if (activeTerms.has(el)) {
            activeTerms.delete(el);
            deactivateTerm(el);
          }
          continue;
        }
        if (d <= RADIUS) {
          if (!activeTerms.has(el)) {
            activeTerms.add(el);
            activateTerm(el);
          }
        } else if (d > RELEASE_RADIUS && activeTerms.has(el)) {
          activeTerms.delete(el);
          deactivateTerm(el);
        }
      }
      for (let i = 0; i < cachedPuncts.length; i++) {
        const el = cachedPuncts[i];
        if (!el.isConnected) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -RELEASE_RADIUS || rect.top > window.innerHeight + RELEASE_RADIUS) {
          if (activePuncts.has(el)) {
            activePuncts.delete(el);
            el.classList.remove('is-punct-hidden');
          }
          continue;
        }
        const d = distToRect(pointerX, pointerY, rect);
        if (d <= RADIUS) {
          if (!activePuncts.has(el)) {
            activePuncts.add(el);
            el.classList.add('is-punct-hidden');
          }
        } else if (d > RELEASE_RADIUS && activePuncts.has(el)) {
          activePuncts.delete(el);
          el.classList.remove('is-punct-hidden');
        }
      }
    }

    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      pointerX = e.clientX;
      pointerY = e.clientY;
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(checkProximity);
      }
    }, { passive: true });

    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || body.classList.contains('is-admin') || isTransitioning) return;
      if (e.target.closest('a, button, [contenteditable="true"], .site-nav')) return;
      const tx = e.clientX;
      const ty = e.clientY;
      for (let i = 0; i < cachedTerms.length; i++) {
        const el = cachedTerms[i];
        if (!el.isConnected || el.closest('.site-nav')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -RADIUS || rect.top > window.innerHeight + RADIUS) continue;
        if (distToRect(tx, ty, rect) <= RADIUS) {
          activateTerm(el);
          const oldT = touchTimers.get(el);
          if (oldT) clearTimeout(oldT);
          const newT = setTimeout(() => {
            deactivateTerm(el);
            touchTimers.delete(el);
          }, 1800);
          touchTimers.set(el, newT);
        }
      }
      for (let i = 0; i < cachedPuncts.length; i++) {
        const el = cachedPuncts[i];
        if (!el.isConnected) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -RADIUS || rect.top > window.innerHeight + RADIUS) continue;
        if (distToRect(tx, ty, rect) <= RADIUS) {
          el.classList.add('is-punct-hidden');
          const oldT = touchTimers.get(el);
          if (oldT) clearTimeout(oldT);
          const newT = setTimeout(() => {
            el.classList.remove('is-punct-hidden');
            touchTimers.delete(el);
          }, 1800);
          touchTimers.set(el, newT);
        }
      }
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', () => {
      pointerX = -9999;
      pointerY = -9999;
      activeTerms.forEach((el) => deactivateTerm(el));
      activeTerms.clear();
      activePuncts.forEach((el) => el.classList.remove('is-punct-hidden'));
      activePuncts.clear();
    });
  }

  applyEnterDirection();
  renderHeader();
  renderPager();
  renderFooter();
  body.classList.add('is-entering');
  setupScrollEffects();
  setupLinkPrefetch();
  setupPageTransitions();
  initHoverOrbitalTerms();
})();
