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
        <span class="footer-mark">戈茲島 GAZULAND</span>
        <span class="num" data-admin-trigger style="cursor: default; user-select: none;">WORLD ARCHIVE</span>
      </div>
    `;
  }

  renderHeader();
  renderPager();
  renderFooter();
})();
