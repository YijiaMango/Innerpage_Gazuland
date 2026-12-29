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
    { key: 'glyphs', num: '05', title: '星軌文與生活', en: 'Glyphs and Life', glyph: 'GLYPHS AND LIFE', href: 'glyphs/' }
  ];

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
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">目錄</button>
        <nav class="site-nav" id="site-nav" aria-label="主導覽">
          ${navLinks}
        </nav>
      </div>
    `;

    const toggle = el.querySelector('.nav-toggle');
    const nav = el.querySelector('.site-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.textContent = open ? '關閉' : '目錄';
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
      </div>
    `;
  }

  /* ---------- 頁面切換：全頁文字依左右方向飄散轉場 ---------- */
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
      /* 往右邊分頁切換：新頁從右側凝聚進入 */
      document.documentElement.style.setProperty('--enter-x', '34px');
      document.documentElement.style.setProperty('--enter-y', '0px');
    } else if (dir < 0) {
      /* 往左邊分頁切換：新頁從左側凝聚進入 */
      document.documentElement.style.setProperty('--enter-x', '-34px');
      document.documentElement.style.setProperty('--enter-y', '0px');
    } else {
      document.documentElement.style.setProperty('--enter-x', '0px');
      document.documentElement.style.setProperty('--enter-y', '12px');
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

  function getDirectionTo(targetUrl) {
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

  function splitTextNodeHorizontally(textNode, dir, charBudget) {
    const parent = textNode.parentNode;
    if (!parent) return 0;

    const text = textNode.nodeValue;
    const chars = Array.from(text);
    const frag = document.createDocumentFragment();
    const wrapper = document.createElement('span');
    wrapper.dataset.driftWrapper = '1';

    /* 往右頁切換(dir=+1)時，舊頁文字向左飛(-1)；往左頁切換(dir=-1)時，舊頁文字向右飛(+1) */
    const flySign = dir >= 0 ? -1 : 1;
    const total = Math.max(chars.length - 1, 1);

    chars.forEach((ch, idx) => {
      if (/\s/.test(ch)) {
        wrapper.appendChild(document.createTextNode(ch));
        return;
      }

      const span = document.createElement('span');
      span.className = 'drift-char';
      span.textContent = ch;

      /* 依飛散方向決定波浪起點：向左飛時最左字先飛，向右飛時最右字先飛 */
      const waveRatio = flySign < 0 ? idx / total : (total - idx) / total;
      const seed = (idx * 41 + ch.charCodeAt(0) * 17) % 100;
      const dx = flySign * (34 + (seed % 54));
      const dy = -14 + (seed % 29);
      const rot = flySign * (2 + (seed % 7)) * (seed % 2 === 0 ? 1 : -1);
      const delay = Math.round(waveRatio * 140 + (seed % 45));

      span.style.setProperty('--dx', `${dx}px`);
      span.style.setProperty('--dy', `${dy}px`);
      span.style.setProperty('--rot', `${rot}deg`);
      span.style.setProperty('--delay', `${delay}ms`);
      wrapper.appendChild(span);
    });

    frag.appendChild(wrapper);
    splitTextNodes.push({ parent, wrapper, textNode });
    parent.replaceChild(frag, textNode);
    return Math.min(chars.length, charBudget);
  }

  function restoreAfterTransition() {
    isTransitioning = false;
    body.classList.remove('is-leaving');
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
      el.style.removeProperty('--block-dy');
    });
  }

  function runDriftTransition(targetUrl, clickedLink) {
    if (isTransitioning) return;
    const dir = getDirectionTo(targetUrl);
    try {
      sessionStorage.setItem(NAV_DIR_KEY, String(dir));
    } catch (_) {}

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      window.location.href = targetUrl.href;
      return;
    }

    isTransitioning = true;

    /* 即時切換導覽列底線到即將前往的分頁 */
    if (clickedLink && clickedLink.closest('.site-nav')) {
      document.querySelectorAll('.site-nav a.is-active').forEach((a) => a.classList.remove('is-active'));
      clickedLink.classList.add('is-active');
    }

    const flySign = dir >= 0 ? -1 : 1;
    const viewHeight = window.innerHeight || 900;

    /* 1. 收集左上角標題與主內容區全部可見文字，全部逐字左右飄散 */
    const mainEl = document.querySelector('.page-main');
    const brandEl = document.querySelector('.brand-glyph');
    const allNodes = [
      ...collectVisibleTextNodes(brandEl),
      ...collectVisibleTextNodes(mainEl)
    ];

    let charBudget = 700;
    allNodes.forEach((node) => {
      const parentEl = node.parentElement;
      if (!parentEl) return;
      const rect = parentEl.getBoundingClientRect();
      const nearViewport = rect.bottom >= -120 && rect.top <= viewHeight + 160;
      if (nearViewport && charBudget > 0) {
        charBudget -= splitTextNodeHorizontally(node, dir, charBudget);
      } else {
        parentEl.classList.add('drift-block');
        parentEl.style.setProperty('--block-dx', `${flySign * 52}px`);
        parentEl.style.setProperty('--block-dy', '0px');
        parentEl.style.setProperty('--delay', '40ms');
      }
    });

    /* 2. 圖片框、表單與邊框區域同步依左右方向輕霧消散 */
    const visualBlocks = document.querySelectorAll(
      '.hero-canvas, .media-box, .page-main [contenteditable="true"], .page-main textarea, .index-header, .chapter-band'
    );
    visualBlocks.forEach((el, idx) => {
      if (el.classList.contains('chapter-band')) return;
      el.classList.add('drift-block');
      el.style.setProperty('--block-dx', `${flySign * (44 + (idx % 3) * 10)}px`);
      el.style.setProperty('--block-dy', `${(idx % 2 === 0 ? -4 : 4)}px`);
      el.style.setProperty('--delay', `${Math.min(idx * 25, 110)}ms`);
    });

    void body.offsetWidth;
    body.classList.add('is-leaving');

    window.setTimeout(() => {
      window.location.href = targetUrl.href;
    }, 460);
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

  applyEnterDirection();
  renderHeader();
  renderPager();
  renderFooter();
  body.classList.add('is-entering');
  setupPageTransitions();
})();
