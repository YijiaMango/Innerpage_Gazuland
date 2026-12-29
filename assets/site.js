/* =========================================================
   戈茲島 Gazuland — 共用導覽、章節翻頁與頁尾
   ========================================================= */
(function () {
  'use strict';

  const body = document.body;
  const root = body.dataset.root || './';
  const current = body.dataset.page || 'home';

  const PAGES = [
    { key: 'home', num: '00', title: '戈茲島', en: 'Gazuland', glyph: 'GAZULAND', href: '' },
    { key: 'tree', num: '01', title: '巨樹與核心', en: 'Tree and Core', glyph: 'TREE AND CORE', href: 'tree/' },
    { key: 'ecology', num: '02', title: '四大族與生態', en: 'Tribes and Ecology', glyph: 'TRIBES AND ECOLOGY', href: 'ecology/' },
    { key: 'spaces', num: '03', title: '島上空間', en: 'Island Spaces', glyph: 'ISLAND SPACES', href: 'spaces/' },
    { key: 'residents', num: '04', title: '島上居民', en: 'Residents', glyph: 'RESIDENTS', href: 'residents/' },
    { key: 'glyphs', num: '05', title: '星軌文與生活', en: 'Glyphs and Life', glyph: 'GLYPHS AND LIFE', href: 'glyphs/' },
    { key: 'earth', num: '06', title: '地球篇', en: 'Earth Chapter', glyph: 'EARTH CHAPTER', href: 'earth/' }
  ];

  const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const activeTimers = new WeakMap();

  function scrambleGlyph(targetEl, targetText, tickMs, keepScrambling) {
    if (!targetEl) return;
    const prevTimer = activeTimers.get(targetEl);
    if (prevTimer) {
      clearInterval(prevTimer);
      activeTimers.delete(targetEl);
    }
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      targetEl.textContent = targetText;
      return;
    }
    let step = 0;
    const leadSteps = 4;
    const totalSteps = targetText.length + leadSteps;
    const renderFrame = (s) => {
      let out = '';
      for (let i = 0; i < targetText.length; i++) {
        const ch = targetText[i];
        if (ch === ' ') {
          out += ch;
        } else if (!keepScrambling && s > i + leadSteps) {
          out += ch;
        } else {
          out += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        }
      }
      targetEl.textContent = out;
    };
    renderFrame(0);
    const timer = setInterval(() => {
      step += 1;
      renderFrame(step);
      if (!keepScrambling && step >= totalSteps) {
        clearInterval(timer);
        activeTimers.delete(targetEl);
        targetEl.textContent = targetText;
      }
    }, tickMs || 30);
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

    el.className = 'site-header';
    el.innerHTML = `
      <div class="header-inner">
        <a class="brand" href="${root}" aria-label="${brandLabel}（返回首頁）">
          <span class="brand-glyph">${brandGlyph}</span>
        </a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="開啟目錄">MENU</button>
        <nav class="site-nav" id="site-nav" aria-label="主導覽">
          ${navLinks}
        </nav>
      </div>
      <div class="scroll-progress" id="scroll-progress" aria-hidden="true"></div>
    `;

    const brandEl = el.querySelector('.brand-glyph');
    if (brandEl) {
      scrambleGlyph(brandEl, brandGlyph, 28, false);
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
        scrambleGlyph(toggle, open ? 'CLOSE' : 'MENU', 32, false);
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
    el.innerHTML = `
      <a class="pager-link" href="${root}${prev.href}">
        <span class="pager-dir">← 上一頁</span>
        <span class="pager-title">${prev.title}</span>
      </a>
      <a class="pager-link is-next" href="${root}${next.href}">
        <span class="pager-dir">下一頁 →</span>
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

  applyEnterDirection();
  renderHeader();
  renderPager();
  renderFooter();
  body.classList.add('is-entering');
  setupScrollEffects();
  setupLinkPrefetch();
  setupPageTransitions();
})();
