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
      home: '戈茲', tree: '巨樹與核心', ecology: '四大族與生態',
      spaces: '島上空間', residents: '島上居民', glyphs: '星軌文與生活',
      journey: '好奇之旅', earth: '地球篇'
    },
    en: {
      home: 'Gazuland', tree: 'Tree & Core', ecology: 'Tribes & Ecology',
      spaces: 'Island Spaces', residents: 'Residents', glyphs: 'Glyphs & Life',
      journey: 'Journey', earth: 'Earth Chapter'
    },
    ms: {
      home: 'Gazuland', tree: 'Pohon & Teras', ecology: 'Suku & Ekologi',
      spaces: 'Ruang Pulau', residents: 'Penduduk', glyphs: 'Glif & Hidup',
      journey: 'Kembara', earth: 'Bab Bumi'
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
    { key: 'journey', num: '06', title: T.journey, en: 'Curious Journey', glyph: 'CURIOUS JOURNEY', href: 'journey/' },
    { key: 'earth', num: '07', title: T.earth, en: 'Earth Chapter', glyph: 'EARTH CHAPTER', href: 'earth/' }
  ];

  const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const GLYPH_AW = {
    ' ': 0.2637, '0': 0.4917, '1': 0.3911, '2': 0.502, '3': 0.4785, '4': 0.4644,
    '5': 0.501, '6': 0.4878, '7': 0.4629, '8': 0.4761, '9': 0.4883,
    'A': 0.5259, 'B': 0.6499, 'C': 0.6406, 'D': 0.4858, 'E': 0.4688, 'F': 0.4688,
    'G': 0.6191, 'H': 0.5098, 'I': 0.3374, 'J': 0.4858, 'K': 0.6621, 'L': 0.5171,
    'M': 0.5103, 'N': 0.3745, 'O': 0.8008, 'P': 0.4604, 'Q': 0.4854, 'R': 0.4639,
    'S': 0.5073, 'T': 0.5752, 'U': 0.4639, 'V': 0.5181, 'W': 0.7114, 'X': 0.54,
    'Y': 0.5181, 'Z': 0.6704
  };
  const activeTimers = new WeakMap();

  function glyphSlotEm(ch, isDisplay, trackScale) {
    const up = (ch || '').toUpperCase();
    const base = GLYPH_AW[up] !== undefined ? GLYPH_AW[up] : 0.51;
    if (up === ' ') return base * (trackScale || 1);
    const pad = isDisplay ? 0.045 : 0.02;
    return (base + pad) * (trackScale || 1);
  }

  function glyphTextEmWidth(text, isDisplay) {
    let sum = 0;
    for (let i = 0; i < text.length; i++) {
      sum += glyphSlotEm(text[i], isDisplay, 1);
    }
    return sum;
  }

  function pickScrambleChar(targetCh) {
    const up = (targetCh || '').toUpperCase();
    const maxW = (GLYPH_AW[up] || 0.51) + 0.06;
    const pool = [];
    for (let i = 0; i < SCRAMBLE_CHARS.length; i++) {
      const c = SCRAMBLE_CHARS[i];
      if ((GLYPH_AW[c] || 0.51) <= maxW) pool.push(c);
    }
    const src = pool.length > 0 ? pool : SCRAMBLE_CHARS;
    return src[Math.floor(Math.random() * src.length)];
  }

  function ensureGlyphSlots(targetEl, targetText, trackScale) {
    const isDisplay = targetEl.classList.contains('brand-glyph') || targetEl.classList.contains('nav-toggle');
    const existing = targetEl.querySelectorAll(':scope > .gazu-slot');
    if (existing.length === targetText.length) {
      for (let i = 0; i < targetText.length; i++) {
        const ch = targetText[i];
        existing[i].className = ch === ' ' ? 'gazu-slot is-space' : 'gazu-slot';
        existing[i].style.width = `${glyphSlotEm(ch, isDisplay, trackScale).toFixed(4)}em`;
        if (ch === ' ') existing[i].textContent = '\u00A0';
      }
      return existing;
    }
    targetEl.textContent = '';
    const slots = [];
    for (let i = 0; i < targetText.length; i++) {
      const ch = targetText[i];
      const sp = document.createElement('span');
      if (ch === ' ') {
        sp.className = 'gazu-slot is-space';
        sp.textContent = '\u00A0';
      } else {
        sp.className = 'gazu-slot';
        sp.textContent = ch;
      }
      sp.style.width = `${glyphSlotEm(ch, isDisplay, trackScale).toFixed(4)}em`;
      targetEl.appendChild(sp);
      slots.push(sp);
    }
    return slots;
  }

  function scrambleGlyph(targetEl, targetText, tickMs, keepScrambling, trackScale) {
    if (!targetEl) return;
    const prevTimer = activeTimers.get(targetEl);
    if (prevTimer) {
      clearInterval(prevTimer);
      activeTimers.delete(targetEl);
    }
    const slots = ensureGlyphSlots(targetEl, targetText, trackScale);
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
          slots[i].textContent = pickScrambleChar(ch);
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

    const NAV_LABELS = {
      zh: { space: '空間', life: '生命', stories: '故事' },
      en: { space: 'Spaces', life: 'Life', stories: 'Stories' },
      ms: { space: 'Ruang', life: 'Kehidupan', stories: 'Kisah' }
    };
    const NAV_GLYPH_TEXT = {
      zh: {
        home: 'GAZU', space: 'SPACE', tree: 'TREE CORE', spaces: 'SPACES',
        life: 'LIFE', ecology: 'FOUR TRIBES', residents: 'RESIDENTS', glyphs: 'GLYPH LIFE',
        stories: 'STORY', journey: 'JOURNEY', earth: 'EARTH'
      },
      en: {
        home: 'GAZULAND', space: 'SPACES', tree: 'TREE CORE', spaces: 'ISLAND SPACES',
        life: 'LIFE', ecology: 'TRIBES ECOLOGY', residents: 'RESIDENTS', glyphs: 'GLYPHS LIFE',
        stories: 'STORIES', journey: 'JOURNEY', earth: 'EARTH CHAPTER'
      },
      ms: {
        home: 'GAZULAND', space: 'RUANG', tree: 'POHON TERAS', spaces: 'RUANG PULAU',
        life: 'KEHIDUPAN', ecology: 'SUKU EKOLOGI', residents: 'PENDUDUK', glyphs: 'GLIF HIDUP',
        stories: 'KISAH', journey: 'KEMBARA', earth: 'BAB BUMI'
      }
    };
    const NL = NAV_LABELS[lang] || NAV_LABELS.zh;
    const NG = NAV_GLYPH_TEXT[lang] || NAV_GLYPH_TEXT.zh;
    const escapeAttr = (s) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    const navLabelSpan = (label, glyph) =>
      `<span class="gazu-nav-label is-glyph" data-mode="glyph" data-label="${escapeAttr(label)}" data-glyph="${escapeAttr(glyph)}">${glyph}</span>`;
    const findPage = (key) => PAGES.find((p) => p.key === key);
    const linkHtml = (p, extraCls) => {
      if (!p) return '';
      const cls = [p.key === current ? 'is-active' : '', extraCls || ''].filter(Boolean).join(' ');
      const glyph = NG[p.key] || p.glyph;
      return `<a href="${root}${p.href}"${cls ? ` class="${cls}"` : ''}>${navLabelSpan(p.title, glyph)}</a>`;
    };
    const groupHtml = (groupKey, label, keys) => {
      const items = keys.map(findPage).filter(Boolean);
      const isActiveGroup = items.some((p) => p.key === current);
      const subLinks = items.map((p) => linkHtml(p, 'nav-sublink')).join('');
      const glyph = NG[groupKey] || label.toUpperCase();
      return `
        <div class="nav-group${isActiveGroup ? ' is-active-group' : ''}">
          <button class="nav-group-btn${isActiveGroup ? ' is-active' : ''}" type="button" aria-expanded="false">${navLabelSpan(label, glyph)}<span class="nav-caret" aria-hidden="true">▾</span></button>
          <div class="nav-submenu" role="menu">${subLinks}</div>
        </div>`;
    };

    const navLinks = [
      linkHtml(findPage('home')),
      groupHtml('space', NL.space, ['tree', 'spaces']),
      groupHtml('life', NL.life, ['ecology', 'residents', 'glyphs']),
      groupHtml('stories', NL.stories, ['journey', 'earth'])
    ].join('');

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

      const navGroups = Array.from(nav.querySelectorAll('.nav-group'));
      navGroups.forEach((grp) => {
        const btn = grp.querySelector('.nav-group-btn');
        if (!btn) return;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const willOpen = !grp.classList.contains('is-open');
          navGroups.forEach((other) => {
            other.classList.remove('is-open');
            const ob = other.querySelector('.nav-group-btn');
            if (ob) ob.setAttribute('aria-expanded', 'false');
          });
          grp.classList.toggle('is-open', willOpen);
          btn.setAttribute('aria-expanded', String(willOpen));
        });
      });

      document.addEventListener('click', (e) => {
        if (!e.target.closest('.nav-group')) {
          navGroups.forEach((grp) => {
            grp.classList.remove('is-open');
            const btn = grp.querySelector('.nav-group-btn');
            if (btn) btn.setAttribute('aria-expanded', 'false');
          });
        }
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

    const langSwitch = `
      <span class="lang-group" aria-label="Language switcher">
        <a class="lang-switch${lang === 'zh' ? ' is-current' : ''}" href="${langUrl('zh')}" data-set-lang="zh" data-no-transition="1" aria-label="中文">中</a>
        <a class="lang-switch${lang === 'en' ? ' is-current' : ''}" href="${langUrl('en')}" data-set-lang="en" data-no-transition="1" aria-label="English">EN</a>
        <a class="lang-switch${lang === 'ms' ? ' is-current' : ''}" href="${langUrl('ms')}" data-set-lang="ms" data-no-transition="1" aria-label="Bahasa Melayu">BM</a>
      </span>`;

    el.className = 'site-footer';
    el.innerHTML = `
      <div class="footer-inner">
        <div class="footer-left">
          <span class="footer-mark" data-admin-trigger style="cursor: default; user-select: none;">GAZULAND</span>
          ${langSwitch}
        </div>
        <span class="footer-copy">© 2027 YijiaMango, QinHuang</span>
      </div>
    `;

    el.querySelectorAll('.lang-switch[data-set-lang]').forEach((a) => {
      a.addEventListener('click', () => {
        try {
          localStorage.setItem('gazu_lang_manual', a.dataset.setLang);
        } catch (_) {}
      });
    });
  }

  function autoDetectLanguageByIP() {
    if (body.classList.contains('is-admin')) return;
    try {
      if (window.location.search.includes('admin=1')) return;
      if (localStorage.getItem('gazu_lang_manual')) return;
      if (sessionStorage.getItem('gazu_geo_checked') === '1') return;
      sessionStorage.setItem('gazu_geo_checked', '1');
    } catch (_) {
      return;
    }

    const countryToLang = (cc) => {
      const code = (cc || '').toUpperCase();
      if (code === 'TW' || code === 'HK' || code === 'MO' || code === 'CN') return 'zh';
      if (code === 'MY' || code === 'BN') return 'ms';
      return 'en';
    };

    const fallbackLang = () => {
      const navLang = (navigator.language || '').toLowerCase();
      if (navLang.startsWith('zh')) return 'zh';
      if (navLang.startsWith('ms')) return 'ms';
      return 'en';
    };

    const applyTarget = (target) => {
      if (!target || target === lang) return;
      window.location.replace(langUrl(target));
    };

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 2500) : null;

    fetch('https://api.country.is/', ctrl ? { signal: ctrl.signal } : {})
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        if (timer) clearTimeout(timer);
        applyTarget(countryToLang(data && data.country));
      })
      .catch(() => {
        if (timer) clearTimeout(timer);
        applyTarget(fallbackLang());
      });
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

    /* 2. 收集主內容區文字，統一依單一水平方向輕量逐字飄散（無 blur，兼顧詩意與手機 60fps 流暢度） */
    const mainEl = document.querySelector('.page-main');
    const allNodes = collectVisibleTextNodes(mainEl);

    let charBudget = viewWidth <= 1024 ? 180 : 320;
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
  const NAV_GLYPH_MAP = {
    '戈茲': 'GAZU',
    '戈茲島': 'GAZU',
    '巨樹與核心': 'TREE CORE',
    '四大族與生態': 'FOUR TRIBES',
    '島上空間': 'SPACES',
    '島上居民': 'RESIDENTS',
    '星軌文與生活': 'GLYPH LIFE',
    '好奇之旅': 'JOURNEY',
    '地球篇': 'EARTH'
  };

  const TERM_MAP = {
    '超距離顯影望遠鏡': 'HOLO TELESCOPE',
    '月影觀測台': 'MOONSHADOW DECK',
    '四大族與生態': 'TRIBES AND ECOLOGY',
    '星軌文與生活': 'GLYPHS AND LIFE',
    '基準失效帶': 'NULL GRAVITY',
    '巨樹與核心': 'TREE AND CORE',
    '好奇之旅': 'CURIOUS JOURNEY',
    '島上空間': 'ISLAND SPACES',
    '島上居民': 'RESIDENTS',
    '倒吊森林': 'INVERTED WOOD',
    '光合地表': 'LIGHT PLANE',
    '光合溫室': 'SOLAR DOME',
    '呼吸溫室': 'BREATH DOME',
    '日光環狀線': 'SOLAR RING',
    '戈茲轉化場': 'CONVERTER',
    '腐化沼澤': 'DECAY MARSH',
    '邊界圍欄': 'BORDER FENCE',
    '邊界瀑布': 'BORDER FALLS',
    '戈茲河': 'GAZU RIVER',
    '樹心材': 'HEARTWOOD',
    '引力裝置': 'GRAVITY CORE',
    '推進器': 'THRUSTER',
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
    '戈茲': 'GAZU',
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
            span.dataset.en = isLatin ? word.toUpperCase() : ((inNav && NAV_GLYPH_MAP[word]) || TERM_MAP[word]);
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

  function reserveTopNavWidths(navEl) {
    if (!navEl) return;
    const apply = () => {
      const topTerms = navEl.querySelectorAll(':scope > a > .gazu-term, :scope > .nav-group > .nav-group-btn > .gazu-term');
      topTerms.forEach((term) => {
        if (term.dataset.active === '1' || term.classList.contains('is-nav-glyph')) return;
        term.style.removeProperty('--nav-lock-w');
        const rawLabelW = term.getBoundingClientRect().width;
        if (rawLabelW > 0) {
          term.style.setProperty('--nav-lock-w', `${Math.ceil(rawLabelW)}px`);
        }
      });

      const submenus = navEl.querySelectorAll('.nav-submenu');
      submenus.forEach((menu) => {
        if (menu.querySelector('.is-nav-glyph')) return;
        menu.style.removeProperty('--submenu-min-w');
        const prevVis = menu.style.visibility;
        const prevDisp = menu.style.display;
        menu.style.visibility = 'hidden';
        menu.style.display = 'flex';
        let maxW = menu.getBoundingClientRect().width;
        menu.querySelectorAll('.nav-sublink').forEach((link) => {
          const cs = window.getComputedStyle(link);
          const fontPx = parseFloat(cs.fontSize) || 15;
          const padX = (parseFloat(cs.paddingLeft) || 13) + (parseFloat(cs.paddingRight) || 13);
          let lineEm = 0;
          link.childNodes.forEach((n) => {
            if (n.nodeType === 1 && n.classList && n.classList.contains('gazu-term')) {
              lineEm += glyphTextEmWidth(n.dataset.en || '', false);
            } else if (n.textContent) {
              lineEm += n.textContent.length * 0.55;
            }
          });
          maxW = Math.max(maxW, lineEm * fontPx + padX);
        });
        menu.style.display = prevDisp;
        menu.style.visibility = prevVis;
        if (maxW > 0) {
          menu.style.setProperty('--submenu-min-w', `${Math.ceil(maxW)}px`);
        }
      });
    };
    apply();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(apply).catch(() => {});
    }
  }

  function applyLockedGlyphScale(el, origW, letterSpacingPx, glyphText) {
    const ls = Math.max(0, letterSpacingPx || 0);
    const contentW = Math.max(1, origW - ls);
    el.classList.add('is-locked');
    el.style.width = `${origW.toFixed(2)}px`;
    el.style.paddingRight = ls > 0 ? `${ls.toFixed(2)}px` : '';
    const cs = window.getComputedStyle(el);
    const fontPx = parseFloat(cs.fontSize) || 17.5;
    const naturalW = glyphTextEmWidth(glyphText, false) * fontPx;
    if (naturalW <= 0 || contentW <= 0) {
      el.style.transform = '';
      return 1;
    }
    const rawRatio = contentW / naturalW;
    const trackScale = Math.min(1.16, Math.max(0.85, rawRatio));
    const trackedW = naturalW * trackScale;
    if (contentW < trackedW - 0.5) {
      const sx = Math.max(0.74, contentW / trackedW);
      el.style.transform = `scaleX(${sx.toFixed(3)})`;
    } else {
      el.style.transform = '';
    }
    return trackScale;
  }

  function captureStrut(el) {
    const cs = window.getComputedStyle(el);
    el.style.setProperty('--strut-ff', cs.fontFamily);
    el.style.setProperty('--strut-fs', cs.fontSize);
    el.style.setProperty('--strut-fw', cs.fontWeight);
    el.style.setProperty('--strut-lh', cs.lineHeight);
  }

  function clearLockedGlyphScale(el) {
    el.classList.remove('is-locked');
    el.style.width = '';
    el.style.paddingRight = '';
    el.style.transform = '';
    el.style.fontSize = '';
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
      scrambleGlyph(sub, el.dataset.en, 38, false, 1);
      return;
    }
    const pend = termRestoreTimers.get(el);
    if (pend) {
      clearTimeout(pend);
      termRestoreTimers.delete(el);
    }
    const inNav = !!el.closest('.site-nav');
    const inTopNavBar = inNav && !el.closest('.nav-submenu') && window.innerWidth > 1120;
    const origW = (!inNav || inTopNavBar) ? el.getBoundingClientRect().width : 0;
    const lsPx = !inNav ? (parseFloat(window.getComputedStyle(el).letterSpacing) || 0) : 0;
    el.classList.add('is-fading');
    const t = setTimeout(() => {
      if (el.dataset.active !== '1') return;
      captureStrut(el);
      el.classList.add('is-glyph');
      let trackScale = 1;
      if (inTopNavBar && origW > 0) {
        const fontPx = parseFloat(window.getComputedStyle(el).fontSize) || 15.4;
        const natW = glyphTextEmWidth(el.dataset.en || '', false) * fontPx;
        if (natW > origW) {
          trackScale = Math.max(0.86, origW / natW);
          const trackedW = natW * trackScale;
          if (trackedW > origW) {
            el.style.fontSize = `${Math.max(0.78, origW / trackedW).toFixed(3)}em`;
          }
        }
      } else if (!inNav && origW > 0) {
        trackScale = applyLockedGlyphScale(el, origW, lsPx, el.dataset.en);
      }
      el.classList.remove('is-fading');
      scrambleGlyph(el, el.dataset.en, 42, false, trackScale);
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

  /* ---------- 導覽列頁籤反向邏輯：預設星軌文，接觸／聚焦才解碼為可閱讀文字（支援三語多詞、零跳動、無卡頓） ---------- */
  function initNavOrbitalTabs(navEl) {
    if (!navEl) return;

    const labels = Array.from(navEl.querySelectorAll('.gazu-nav-label'));

    function stopNavTimers(el) {
      const st = activeTimers.get(el);
      if (st) {
        clearInterval(st);
        activeTimers.delete(el);
      }
    }

    function measureLabelMetrics(el) {
      const host = el.parentElement || el;
      const cs = window.getComputedStyle(host);
      const fontPx = parseFloat(cs.fontSize) || 14.5;
      const lsPx = parseFloat(cs.letterSpacing) || 0;

      // 用隱藏暫存元素量測「可讀文字」在目前真實字體下的精確寬度
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;left:-9999px;top:-9999px;visibility:hidden;white-space:nowrap;pointer-events:none;';
      probe.style.fontFamily = cs.fontFamily;
      probe.style.fontSize = cs.fontSize;
      probe.style.fontWeight = cs.fontWeight;
      probe.style.letterSpacing = cs.letterSpacing;
      probe.textContent = el.dataset.label || '';
      document.body.appendChild(probe);
      const rawLabelW = probe.getBoundingClientRect().width;
      document.body.removeChild(probe);

      // 儲存行高支柱，確保星軌文與可讀文字盒高完全一致
      el.style.setProperty('--strut-ff', cs.fontFamily);
      el.style.setProperty('--strut-fs', cs.fontSize);
      el.style.setProperty('--strut-fw', cs.fontWeight);
      el.style.setProperty('--strut-lh', cs.lineHeight);

      const glyphText = el.dataset.glyph || '';
      const natGlyphW = glyphTextEmWidth(glyphText, false) * fontPx;
      return { fontPx, lsPx, rawLabelW, natGlyphW };
    }

    function computeNavGlyphFit(el, lockPx, fontPx) {
      const inTopBar = !el.closest('.nav-submenu') && window.innerWidth > 1120;
      if (!inTopBar || !lockPx) return { trackScale: 1, fontSize: '' };
      const glyphText = el.dataset.glyph || '';
      const natW = glyphTextEmWidth(glyphText, false) * fontPx;
      if (natW > lockPx) {
        const trackScale = Math.max(0.84, lockPx / natW);
        const trackedW = natW * trackScale;
        const fontSize = trackedW > lockPx ? `${Math.max(0.76, lockPx / trackedW).toFixed(3)}em` : '';
        return { trackScale, fontSize };
      }
      return { trackScale: 1, fontSize: '' };
    }

    function applyNavSizes() {
      const isDesktop = window.innerWidth > 1120;
      labels.forEach((el) => {
        const { fontPx, rawLabelW, natGlyphW } = measureLabelMetrics(el);
        const inTopBar = !el.closest('.nav-submenu') && isDesktop;
        if (inTopBar) {
          const lockPx = Math.ceil(Math.max(rawLabelW, 1));
          el.style.setProperty('--nav-lock-w', `${lockPx}px`);
          el.dataset.lockPx = String(lockPx);
          el.dataset.fontPx = String(fontPx);
          if (el.dataset.mode === 'glyph') {
            const { trackScale, fontSize } = computeNavGlyphFit(el, lockPx, fontPx);
            el.style.fontSize = fontSize;
            const slots = ensureGlyphSlots(el, el.dataset.glyph || '', trackScale);
            const gText = el.dataset.glyph || '';
            for (let i = 0; i < gText.length; i++) {
              if (gText[i] !== ' ') slots[i].textContent = gText[i];
            }
          }
        } else {
          el.style.removeProperty('--nav-lock-w');
          el.dataset.lockPx = String(Math.ceil(Math.max(rawLabelW, natGlyphW)));
          el.dataset.fontPx = String(fontPx);
          if (el.dataset.mode === 'glyph') {
            el.style.fontSize = '';
            const slots = ensureGlyphSlots(el, el.dataset.glyph || '', 1);
            const gText = el.dataset.glyph || '';
            for (let i = 0; i < gText.length; i++) {
              if (gText[i] !== ' ') slots[i].textContent = gText[i];
            }
          }
        }
      });

      navEl.querySelectorAll('.nav-submenu').forEach((menu) => {
        if (!isDesktop) {
          menu.style.removeProperty('--submenu-min-w');
          return;
        }
        let maxW = 0;
        menu.querySelectorAll('.nav-sublink').forEach((link) => {
          const lbl = link.querySelector('.gazu-nav-label');
          if (!lbl) return;
          const cs = window.getComputedStyle(link);
          const padX = (parseFloat(cs.paddingLeft) || 14) + (parseFloat(cs.paddingRight) || 14);
          const w = parseFloat(lbl.dataset.lockPx) || 0;
          maxW = Math.max(maxW, w + padX);
        });
        if (maxW > 0) {
          menu.style.setProperty('--submenu-min-w', `${Math.ceil(maxW + 4)}px`);
        }
      });
    }

    function renderStaticGlyph(el) {
      stopNavTimers(el);
      const lockPx = parseFloat(el.dataset.lockPx) || 0;
      const fontPx = parseFloat(el.dataset.fontPx) || 15.4;
      const { trackScale, fontSize } = computeNavGlyphFit(el, lockPx, fontPx);
      el.dataset.mode = 'glyph';
      el.classList.remove('is-fading');
      el.classList.add('is-glyph');
      el.style.fontSize = fontSize;
      const gText = el.dataset.glyph || '';
      const slots = ensureGlyphSlots(el, gText, trackScale);
      for (let i = 0; i < gText.length; i++) {
        if (gText[i] !== ' ') slots[i].textContent = gText[i];
      }
    }

    function showNavGlyph(el) {
      if (el.dataset.mode === 'glyph' && el.classList.contains('is-glyph') && !el.classList.contains('is-fading')) {
        return;
      }
      stopNavTimers(el);
      el.dataset.mode = 'glyph';
      const lockPx = parseFloat(el.dataset.lockPx) || 0;
      const fontPx = parseFloat(el.dataset.fontPx) || 15.4;
      const { trackScale, fontSize } = computeNavGlyphFit(el, lockPx, fontPx);
      const gText = el.dataset.glyph || '';
      el.classList.remove('is-fading');
      el.classList.add('is-glyph');
      el.style.fontSize = fontSize;
      scrambleGlyph(el, gText, 30, false, trackScale);
    }

    function revealNavLabel(el) {
      if (el.dataset.mode === 'label' && !el.classList.contains('is-glyph') && !el.classList.contains('is-fading')) {
        return;
      }
      stopNavTimers(el);
      el.dataset.mode = 'label';
      const readable = el.dataset.label || '';
      const gText = el.dataset.glyph || readable;
      const lockPx = parseFloat(el.dataset.lockPx) || 0;
      const fontPx = parseFloat(el.dataset.fontPx) || 15.4;
      const { trackScale, fontSize } = computeNavGlyphFit(el, lockPx, fontPx);

      // 短暫星軌文隨機跳動解碼 → 精準落定為可讀文字（絕不會卡在半透明）
      el.classList.remove('is-fading');
      el.classList.add('is-glyph');
      el.style.fontSize = fontSize;
      const slots = ensureGlyphSlots(el, gText, trackScale);
      let tick = 0;
      const maxTicks = 4;
      const timer = setInterval(() => {
        tick += 1;
        if (el.dataset.mode !== 'label') {
          clearInterval(timer);
          activeTimers.delete(el);
          return;
        }
        if (tick >= maxTicks) {
          clearInterval(timer);
          activeTimers.delete(el);
          el.classList.remove('is-glyph', 'is-fading');
          el.style.fontSize = '';
          el.style.transform = '';
          el.textContent = readable;
          return;
        }
        for (let i = 0; i < gText.length; i++) {
          if (gText[i] !== ' ') slots[i].textContent = pickScrambleChar(gText[i]);
        }
      }, 34);
      activeTimers.set(el, timer);
    }

    // 初次量測並立即呈現預設星軌文；字體載入完成與視窗縮放時自動重新校準寬度
    applyNavSizes();
    labels.forEach(renderStaticGlyph);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(applyNavSizes).catch(() => {});
    }
    let navResizeTimer = null;
    window.addEventListener('resize', () => {
      if (navResizeTimer) clearTimeout(navResizeTimer);
      navResizeTimer = setTimeout(applyNavSizes, 140);
    }, { passive: true });

    // 每個頁籤獨立綁定 pointerenter / pointerleave / focus / blur
    // 電腦版：滑鼠靠近即顯示可讀文字、單擊直接跳轉
    // 手機／觸控：第 1 下只解碼顯示可讀文字（不跳轉），第 2 下再點擊同一頁籤才觸發跳轉
    const coarseMedia = window.matchMedia ? window.matchMedia('(hover: none) and (pointer: coarse)') : null;
    const isTouchTap = (e) => {
      if (e && e.pointerType) return e.pointerType !== 'mouse';
      return lastPointerType !== 'mouse' || !!(coarseMedia && coarseMedia.matches);
    };
    let lastPointerType = 'mouse';

    function resetTouchArmed(exceptItem) {
      navEl.querySelectorAll('a[data-touch-armed="1"]').forEach((a) => {
        if (a === exceptItem) return;
        delete a.dataset.touchArmed;
        const l = a.querySelector('.gazu-nav-label');
        if (l) showNavGlyph(l);
      });
    }

    function resetAllNavOnClose() {
      navEl.querySelectorAll('a[data-touch-armed="1"]').forEach((a) => delete a.dataset.touchArmed);
      labels.forEach((l) => showNavGlyph(l));
    }

    const menuToggle = document.querySelector('.nav-toggle');
    if (menuToggle) {
      menuToggle.addEventListener('click', () => {
        if (!navEl.classList.contains('is-open')) {
          resetAllNavOnClose();
        }
      });
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.site-nav')) {
        resetTouchArmed(null);
        navEl.querySelectorAll('.nav-group-btn').forEach((ob) => {
          if (!ob.closest('.nav-group.is-open')) {
            const ol = ob.querySelector('.gazu-nav-label');
            if (ol) showNavGlyph(ol);
          }
        });
      }
    });

    navEl.querySelectorAll('a, .nav-group-btn').forEach((item) => {
      const lbl = item.querySelector('.gazu-nav-label');
      if (!lbl) return;

      item.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse' || body.classList.contains('is-admin') || isTransitioning) return;
        revealNavLabel(lbl);
      });
      item.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse') return;
        if (item.classList.contains('nav-group-btn') && window.innerWidth <= 1120 && item.closest('.nav-group.is-open')) {
          return;
        }
        showNavGlyph(lbl);
      });
      item.addEventListener('focus', () => {
        if (lastPointerType === 'mouse') revealNavLabel(lbl);
      });
      item.addEventListener('blur', () => {
        if (item.dataset.touchArmed === '1') return;
        if (item.classList.contains('nav-group-btn') && item.closest('.nav-group.is-open')) return;
        showNavGlyph(lbl);
      });
      item.addEventListener('pointerdown', (e) => {
        lastPointerType = e.pointerType || 'touch';
      }, { passive: true });

      if (item.classList.contains('nav-group-btn')) {
        item.addEventListener('click', () => {
          if (!isTouchTap(null)) return;
          const grp = item.closest('.nav-group');
          const isNowOpen = grp && grp.classList.contains('is-open');
          // 切換群組時收起其他群組標籤與已武裝子連結
          navEl.querySelectorAll('.nav-group-btn').forEach((ob) => {
            if (ob === item) return;
            const ol = ob.querySelector('.gazu-nav-label');
            if (ol) showNavGlyph(ol);
          });
          resetTouchArmed(null);
          if (isNowOpen) {
            revealNavLabel(lbl);
          } else {
            showNavGlyph(lbl);
          }
        });
      } else {
        // 一般連結（頂排「戈茲」與所有下拉子連結）：觸控兩段式
        item.addEventListener('click', (e) => {
          if (body.classList.contains('is-admin') || isTransitioning) return;
          if (!isTouchTap(e)) return;
          if (item.dataset.touchArmed !== '1') {
            e.preventDefault();
            e.stopPropagation();
            resetTouchArmed(item);
            item.dataset.touchArmed = '1';
            revealNavLabel(lbl);
          } else {
            delete item.dataset.touchArmed;
          }
        });
      }
    });
  }

  function initChineseSentenceOrbital() {
    const headerEl = document.getElementById('site-header');
    if (headerEl) initNavOrbitalTabs(headerEl.querySelector('.site-nav'));

    const mainEl = document.querySelector('.page-main');
    if (!mainEl) return;

    /* 中文內文：滑鼠圓圈範圍內隨機輕閃星軌文後還原原字（零排版推動、零錯位） */
    const ZH_SHIMMER_SKIP = new Set(['SCRIPT', 'STYLE', 'INPUT', 'TEXTAREA', 'OPTION', 'SVG', 'PATH', 'CODE', 'IMG']);
    let shimmerChars = [];
    let shimmerObserver = null;
    let rewrapTimer = null;

    function wrapChineseChars() {
      if (body.classList.contains('is-admin') || isTransitioning) return;
      if (shimmerObserver) shimmerObserver.disconnect();
      const walker = document.createTreeWalker(mainEl, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const val = node.nodeValue;
          if (!val || !/[\u4e00-\u9fff]/.test(val)) return NodeFilter.FILTER_REJECT;
          const p = node.parentElement;
          if (!p || ZH_SHIMMER_SKIP.has(p.tagName)) return NodeFilter.FILTER_REJECT;
          if (p.closest('.gazu-zh-ch, .drift-char, .brand-glyph, .nav-toggle, [contenteditable="true"], .cms-bar, .cms-panel')) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      const nodes = [];
      let n;
      while ((n = walker.nextNode())) nodes.push(n);
      if (nodes.length > 0) {
        nodes.forEach((tn) => {
          const text = tn.nodeValue;
          const frag = document.createDocumentFragment();
          for (const ch of text) {
            if (/[\u4e00-\u9fff]/.test(ch)) {
              const sp = document.createElement('span');
              sp.className = 'gazu-zh-ch';
              sp.dataset.zh = ch;
              sp.textContent = ch;
              frag.appendChild(sp);
            } else {
              frag.appendChild(document.createTextNode(ch));
            }
          }
          if (tn.parentNode) tn.parentNode.replaceChild(frag, tn);
        });
      }
      shimmerChars = Array.from(mainEl.querySelectorAll('.gazu-zh-ch'));
      if (shimmerObserver) {
        shimmerObserver.observe(mainEl, { childList: true, subtree: true, characterData: true });
      }
    }

    function distToRectZh(px, py, r) {
      const dx = Math.max(r.left - px, 0, px - r.right);
      const dy = Math.max(r.top - py, 0, py - r.bottom);
      return Math.hypot(dx, dy);
    }

    function flashChar(el, prob, widthPx) {
      if (el.dataset.flashing === '1' || Math.random() > prob) return;
      el.dataset.flashing = '1';
      captureStrut(el);
      if (widthPx > 0) {
        const ls = Math.max(0, parseFloat(window.getComputedStyle(el).letterSpacing) || 0);
        el.style.width = `${widthPx.toFixed(2)}px`;
        el.style.paddingRight = ls > 0 ? `${ls.toFixed(2)}px` : '';
      }
      el.classList.add('is-locked', 'is-glyph');
      el.textContent = SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
      let ticks = 0;
      const total = 3 + Math.floor(Math.random() * 3);
      const t = setInterval(() => {
        ticks += 1;
        if (ticks >= total) {
          clearInterval(t);
          el.classList.remove('is-locked', 'is-glyph');
          el.style.width = '';
          el.style.paddingRight = '';
          el.textContent = el.dataset.zh;
          setTimeout(() => { el.dataset.flashing = '0'; }, 360);
        } else {
          el.textContent = SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        }
      }, 65);
    }

    function triggerShimmerAt(px, py, prob) {
      if (shimmerChars.length === 0 || shimmerChars.some((c) => !c.isConnected)) {
        wrapChineseChars();
      }
      const R = 58;
      const hits = [];
      for (let i = 0; i < shimmerChars.length; i++) {
        const el = shimmerChars[i];
        if (!el.isConnected) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        if (r.bottom < py - R || r.top > py + R || r.right < px - R || r.left > px + R) continue;
        const d = distToRectZh(px, py, r);
        if (d <= R) {
          hits.push([el, r.width, d === 0 ? Math.max(prob, 0.78) : prob]);
        }
      }
      for (let i = 0; i < hits.length; i++) {
        const [el, w, p] = hits[i];
        flashChar(el, p, w);
      }
    }

    if (typeof MutationObserver !== 'undefined') {
      shimmerObserver = new MutationObserver((mutations) => {
        if (body.classList.contains('is-admin') || isTransitioning) return;
        const hasChange = mutations.some((m) => (m.addedNodes && m.addedNodes.length > 0) || m.type === 'characterData');
        if (!hasChange) return;
        if (rewrapTimer) clearTimeout(rewrapTimer);
        rewrapTimer = setTimeout(() => {
          rewrapTimer = null;
          wrapChineseChars();
        }, 60);
      });
    }

    wrapChineseChars();

    let shimmerPending = false;
    let lastX = 0;
    let lastY = 0;
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || body.classList.contains('is-admin') || isTransitioning) return;
      lastX = e.clientX;
      lastY = e.clientY;
      if (!shimmerPending) {
        shimmerPending = true;
        requestAnimationFrame(() => {
          shimmerPending = false;
          triggerShimmerAt(lastX, lastY, 0.34);
        });
      }
    }, { passive: true });

    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || body.classList.contains('is-admin') || isTransitioning) return;
      if (e.target.closest('a, button, [contenteditable="true"], .site-nav')) return;
      triggerShimmerAt(e.clientX, e.clientY, 0.55);
    }, { passive: true });
  }

  function initHoverOrbitalTerms() {
    if (!isLatin) {
      initChineseSentenceOrbital();
      return;
    }

    const headerEl = document.getElementById('site-header');
    const mainEl = document.querySelector('.page-main');
    if (headerEl) initNavOrbitalTabs(headerEl.querySelector('.site-nav'));
    if (mainEl) wrapTermsInContainer(mainEl);

    const RADIUS = 68;
    const RELEASE_RADIUS = RADIUS + 18;
    const activeTerms = new Set();
    const activePuncts = new Set();
    const touchTimers = new WeakMap();
    let pointerX = -9999;
    let pointerY = -9999;
    let rafPending = false;
    let cachedTerms = mainEl ? Array.from(mainEl.querySelectorAll('.gazu-term')) : [];
    let cachedPuncts = mainEl ? Array.from(mainEl.querySelectorAll('.gazu-punct')) : [];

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

  autoDetectLanguageByIP();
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
