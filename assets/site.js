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
        <span class="pager-dir">← ${prev.num}</span>
        <span class="pager-title">${prev.title}</span>
      </a>
      <a class="pager-link is-next" href="${root}${next.href}">
        <span class="pager-dir">${next.num} →</span>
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
        <span class="footer-mark">GAZULAND</span>
        <span class="num" data-admin-trigger style="cursor: default; user-select: none;">WORLD ARCHIVE</span>
      </div>
    `;
  }

  /* ---------- 頁面切換：文字飄散轉場 ---------- */
  const splitOriginals = [];
  let isTransitioning = false;

  function splitElementToDriftChars(el, baseDelay) {
    if (!el || el.dataset.driftSplit === '1') return false;
    if (el.isContentEditable || el.querySelector('textarea, input, [contenteditable="true"]')) return false;
    const text = el.textContent;
    if (!text || !text.trim()) return false;

    splitOriginals.push({ el, html: el.innerHTML });
    el.dataset.driftSplit = '1';

    const frag = document.createDocumentFragment();
    const chars = Array.from(text);
    const step = Math.min(22, 130 / Math.max(chars.length, 1));

    chars.forEach((ch, idx) => {
      if (ch === ' ') {
        frag.appendChild(document.createTextNode(' '));
        return;
      }
      const span = document.createElement('span');
      span.className = 'drift-char';
      span.textContent = ch;

      /* 輕微向右上方隨風飄散的有機偏移 */
      const seed = (idx * 37 + ch.charCodeAt(0) * 13) % 100;
      const dx = 8 + (seed % 24);
      const dy = -(12 + ((seed * 7) % 26));
      const rot = -5 + (seed % 12);
      const delay = Math.round(baseDelay + idx * step);

      span.style.setProperty('--dx', `${dx}px`);
      span.style.setProperty('--dy', `${dy}px`);
      span.style.setProperty('--rot', `${rot}deg`);
      span.style.setProperty('--delay', `${delay}ms`);
      frag.appendChild(span);
    });

    el.innerHTML = '';
    el.appendChild(frag);
    return true;
  }

  function restoreAfterTransition() {
    isTransitioning = false;
    body.classList.remove('is-leaving');
    while (splitOriginals.length > 0) {
      const item = splitOriginals.pop();
      item.el.innerHTML = item.html;
      delete item.el.dataset.driftSplit;
    }
    document.querySelectorAll('.drift-block').forEach((el) => {
      el.classList.remove('drift-block');
      el.style.removeProperty('--delay');
    });
  }

  function runDriftTransition(targetHref) {
    if (isTransitioning) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      window.location.href = targetHref;
      return;
    }

    isTransitioning = true;

    /* 1. 左上角字體標題與主標題：逐字飄散 */
    const glyphTargets = document.querySelectorAll(
      '.brand-glyph, .home-title, .masthead-title, .chapter-heading, .index-name'
    );
    glyphTargets.forEach((el, idx) => {
      const delay = Math.min(idx * 24, 90);
      if (!splitElementToDriftChars(el, delay)) {
        el.classList.add('drift-block');
        el.style.setProperty('--delay', `${delay}ms`);
      }
    });

    /* 2. 段落、畫幅與目錄說明：輕霧上浮淡出 */
    const blockTargets = document.querySelectorAll(
      '.home-eyebrow, .home-lead, .hero-canvas, .index-header, .index-summary, .index-en, .index-arrow, .masthead-meta, .masthead-lead, .chapter-body, .chapter-side .num, .chapter-pager'
    );
    blockTargets.forEach((el, idx) => {
      el.classList.add('drift-block');
      el.style.setProperty('--delay', `${Math.min(idx * 18, 120)}ms`);
    });

    /* 強制重排後啟動動畫 */
    void body.offsetWidth;
    body.classList.add('is-leaving');

    window.setTimeout(() => {
      window.location.href = targetHref;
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
      runDriftTransition(url.href);
    });

    window.addEventListener('pageshow', (e) => {
      if (e.persisted || body.classList.contains('is-leaving')) {
        restoreAfterTransition();
      }
    });
  }

  renderHeader();
  renderPager();
  renderFooter();
  setupPageTransitions();
})();
