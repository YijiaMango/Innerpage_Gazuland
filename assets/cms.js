/* =========================================================
   戈茲島 Gazuland — 管理員模式（GitHub 寫入權限即時驗證）
   - 移除典型 ?admin=1 參數，改以低調觸發＋即時驗證 GitHub Token 權限
   - 外人無法進入編輯介面，更無法發布修改
   ========================================================= */
(function () {
  'use strict';

  const body = document.body;
  const root = body.dataset.root || './';
  const pageKey = body.dataset.page || 'home';

  const STORAGE_DRAFT = 'gazu_cms_draft_v1';
  const STORAGE_TOKEN = 'gazu_gh_token_v1';
  const SESSION_VERIFIED = 'gazu_cms_verified_v2';
  const SESSION_USER = 'gazu_cms_user_v2';

  const REPO_OWNER = 'YijiaMango';
  const REPO_NAME = 'Innerpage_Gazuland';
  const REPO_BRANCH = 'main';
  const CONTENT_PATH = 'data/content.json';

  let publishedData = null;
  let workingData = null;
  let isAdmin = false;
  let isPreview = false;
  let isDirty = false;
  let isPublishing = false;
  let verifiedLabel = '';

  const PLATE_RATIOS = [
    { value: '16/9', label: '寬幅 16:9' },
    { value: '4/3', label: '書頁 4:3' },
    { value: '1/1', label: '方幅 1:1' },
    { value: '3/4', label: '直幅 3:4' }
  ];

  function isEditingActive() {
    return isAdmin && !isPreview;
  }

  function countDirtyPages() {
    if (!workingData || !publishedData) return 0;
    return Object.keys(workingData).filter(
      (k) => JSON.stringify(workingData[k]) !== JSON.stringify(publishedData[k])
    ).length;
  }

  function countCurrentPageChars() {
    const source = workingData || publishedData;
    if (!source || !source[pageKey]) return 0;
    const parts = [];
    const node = source[pageKey];
    if (node.title) parts.push(node.title);
    if (node.lead) parts.push(node.lead);
    if (Array.isArray(node.tribes)) {
      node.tribes.forEach((t) => { parts.push(t.name || '', t.body || ''); });
    }
    if (Array.isArray(node.cores)) {
      node.cores.forEach((c) => { parts.push(c.name || '', c.tribe || '', c.body || ''); });
    }
    if (Array.isArray(node.citizens)) {
      node.citizens.forEach((c) => { parts.push(c.name || '', c.tribe || '', c.body || ''); });
    }
    if (Array.isArray(node.sections)) {
      node.sections.forEach((s) => { parts.push(s.heading || '', s.body || ''); });
    }
    return parts.join('').replace(/\s+/g, '').length;
  }

  /* ---------- 工具函式 ---------- */
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function isSafeImageUrl(url) {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    return /^(https?:\/\/|\.{0,2}\/|[a-zA-Z0-9_\-\/]+\.(png|jpe?g|webp|gif|svg))/i.test(trimmed);
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function autoResizeTextarea(el) {
    el.style.height = 'auto';
    el.style.height = Math.max(el.scrollHeight, 44) + 'px';
  }

  function saveDraft() {
    if (!workingData) return;
    try {
      localStorage.setItem(STORAGE_DRAFT, JSON.stringify(workingData));
    } catch (_) {}
    isDirty = JSON.stringify(workingData) !== JSON.stringify(publishedData);
    updateAdminStatus();
  }

  function clearDraft() {
    try {
      localStorage.removeItem(STORAGE_DRAFT);
    } catch (_) {}
    isDirty = false;
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_DRAFT);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function getToken() {
    try {
      return localStorage.getItem(STORAGE_TOKEN) || '';
    } catch (_) {
      return '';
    }
  }

  function setToken(val) {
    try {
      if (val) localStorage.setItem(STORAGE_TOKEN, val.trim());
      else localStorage.removeItem(STORAGE_TOKEN);
    } catch (_) {}
  }

  function clearSession() {
    try {
      sessionStorage.removeItem(SESSION_VERIFIED);
      sessionStorage.removeItem(SESSION_USER);
    } catch (_) {}
  }

  /* ---------- GitHub 帳號與倉庫寫入權限驗證 ---------- */
  async function verifyGitHubToken(token) {
    const clean = (token || '').trim().replace(/^["']|["']$/g, '');
    if (!clean) {
      throw new Error('請輸入 GitHub Token');
    }

    const headers = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${clean}`,
      'X-GitHub-Api-Version': '2022-11-28'
    };

    const repoRes = await fetch(
      `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}?t=${Date.now()}`,
      { headers, cache: 'no-store' }
    );

    if (repoRes.status === 401) {
      throw new Error('Token 無效或已過期');
    }
    if (!repoRes.ok) {
      throw new Error(`無法驗證倉庫權限（HTTP ${repoRes.status}）`);
    }

    const repoData = await repoRes.json();
    if (!repoData.permissions || repoData.permissions.push !== true) {
      throw new Error(`此 Token 不具備 ${REPO_OWNER}/${REPO_NAME} 的寫入權限`);
    }

    let accountName = REPO_OWNER;
    try {
      const userRes = await fetch(`https://api.github.com/user?t=${Date.now()}`, {
        headers,
        cache: 'no-store'
      });
      if (userRes.ok) {
        const u = await userRes.json();
        if (u && u.login) accountName = u.login;
      }
    } catch (_) {}

    return accountName;
  }

  /* ---------- 安全行內重點解析（僅支援 **重點**，絕不使用 innerHTML） ---------- */
  function appendInlineFormatted(parentEl, lineText) {
    const parts = String(lineText).split(/(\*\*[^*\n]+\*\*)/g);
    parts.forEach((part) => {
      if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) {
        const strong = document.createElement('strong');
        strong.className = 'editorial-strong';
        strong.textContent = part.slice(2, -2);
        parentEl.appendChild(strong);
      } else if (part) {
        parentEl.appendChild(document.createTextNode(part));
      }
    });
  }

  /* ---------- 建立純文字段落／輕排版／編輯器 ---------- */
  function renderBodyInto(container, text, onChange) {
    container.innerHTML = '';
    if (isEditingActive()) {
      const ta = document.createElement('textarea');
      ta.className = 'cms-textarea';
      ta.value = text || '';
      ta.placeholder = '在此輸入內文（空行分段，支援 > 引言、### 小標、- 條列、--- 分隔線、**重點**）...';
      ta.rows = 2;
      ta.addEventListener('input', () => {
        autoResizeTextarea(ta);
        onChange(ta.value);
      });
      container.appendChild(ta);
      requestAnimationFrame(() => autoResizeTextarea(ta));
      return;
    }

    const blocks = String(text || '')
      .replace(/\r\n/g, '\n')
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);

    if (blocks.length === 0) {
      const p = document.createElement('p');
      p.textContent = '內容建構中。';
      container.appendChild(p);
      return;
    }

    blocks.forEach((block) => {
      const lines = block.split('\n');

      /* 細分隔線：--- */
      if (lines.length === 1 && /^-{3,}$/.test(lines[0].trim())) {
        const hr = document.createElement('hr');
        hr.className = 'editorial-rule';
        container.appendChild(hr);
        return;
      }

      /* 段落小標：## 或 ### */
      if (lines.length === 1 && /^#{2,3}\s+/.test(lines[0])) {
        const h3 = document.createElement('h3');
        h3.className = 'editorial-subhead';
        appendInlineFormatted(h3, lines[0].replace(/^#{2,3}\s+/, '').trim());
        container.appendChild(h3);
        return;
      }

      /* 引言塊：每行以 > 開頭 */
      if (lines.every((l) => /^>\s?/.test(l.trim()))) {
        const bq = document.createElement('blockquote');
        bq.className = 'editorial-quote';
        lines.forEach((l, idx) => {
          if (idx > 0) bq.appendChild(document.createElement('br'));
          appendInlineFormatted(bq, l.trim().replace(/^>\s?/, ''));
        });
        container.appendChild(bq);
        return;
      }

      /* 條列清單：每行以 - 或 ・ 開頭 */
      if (lines.every((l) => /^(-|・)\s+/.test(l.trim()))) {
        const ul = document.createElement('ul');
        ul.className = 'editorial-list';
        lines.forEach((l) => {
          const li = document.createElement('li');
          appendInlineFormatted(li, l.trim().replace(/^(-|・)\s+/, ''));
          ul.appendChild(li);
        });
        container.appendChild(ul);
        return;
      }

      const p = document.createElement('p');
      lines.forEach((line, idx) => {
        if (idx > 0) p.appendChild(document.createElement('br'));
        appendInlineFormatted(p, line);
      });
      container.appendChild(p);
    });
  }

  function bindInlineEditable(el, initialValue, onChange, placeholder) {
    if (!el) return;
    el.textContent = initialValue || '';
    if (!isEditingActive()) {
      el.removeAttribute('contenteditable');
      el.classList.remove('cms-editable');
      el.removeAttribute('data-placeholder');
      return;
    }

    el.setAttribute('contenteditable', 'true');
    el.setAttribute('spellcheck', 'false');
    el.classList.add('cms-editable');
    if (placeholder) el.setAttribute('data-placeholder', placeholder);

    el.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        el.blur();
      }
    };
    el.oninput = () => {
      onChange(el.textContent.replace(/\r?\n/g, ' ').trim());
    };
  }

  function applyPlateVisual(boxEl, imageUrl, ratio, tall) {
    boxEl.innerHTML = '';
    const trimmed = typeof imageUrl === 'string' ? imageUrl.trim() : '';
    const isIntrinsicCutout = /gazuland-(logo|island)\b/i.test(trimmed) && !ratio;
    if (isIntrinsicCutout) {
      boxEl.style.aspectRatio = '';
      boxEl.classList.remove('is-tall');
    } else {
      const resolvedRatio = ratio || (tall ? '4/3' : '16/9');
      boxEl.style.aspectRatio = resolvedRatio;
      boxEl.classList.toggle('is-tall', resolvedRatio === '4/3');
    }
    if (isSafeImageUrl(imageUrl)) {
      const img = document.createElement('img');
      img.src = resolveAssetUrl(imageUrl);
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.className = 'media-img';
      boxEl.appendChild(img);
      boxEl.classList.add('has-image');
    } else {
      boxEl.classList.remove('has-image');
    }
  }

  function resolveAssetUrl(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed) return '';
    if (/^(https?:\/\/|\/|\.{1,2}\/)/i.test(trimmed)) return trimmed;
    return `${root}${trimmed}`;
  }

  function buildResidentPortrait(imageUrl, altText, className) {
    if (!isSafeImageUrl(imageUrl)) return null;
    const img = document.createElement('img');
    img.src = resolveAssetUrl(imageUrl);
    img.alt = altText || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.className = className;
    return img;
  }

  /* ---------- 首頁渲染 ---------- */
  function renderHome(data) {
    const h = data.home;
    if (!h) return;

    bindInlineEditable(
      document.querySelector('[data-cms="home.title"]'),
      h.title,
      (v) => { h.title = v; saveDraft(); },
      '主標題'
    );

    const leadHost = document.querySelector('[data-cms="home.lead"]');
    if (leadHost) {
      if (isEditingActive()) {
        renderBodyInto(leadHost, h.lead, (v) => { h.lead = v; saveDraft(); });
      } else {
        leadHost.textContent = h.lead || '';
      }
    }

    const plateEl = document.querySelector('[data-cms="home.plate"]');
    if (plateEl) {
      if (isSafeImageUrl(h.plateImage)) {
        plateEl.style.backgroundImage = `url("${resolveAssetUrl(h.plateImage).replace(/"/g, '%22')}")`;
        plateEl.classList.add('has-image');
      } else {
        plateEl.style.backgroundImage = '';
        plateEl.classList.remove('has-image');
      }

      const oldBtn = plateEl.querySelector('.cms-plate-btn');
      if (oldBtn) oldBtn.remove();

      if (isEditingActive()) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cms-mini-btn cms-plate-btn';
        btn.textContent = h.plateImage ? '更換主圖網址' : '設定主圖網址';
        btn.addEventListener('click', () => {
          const next = window.prompt('輸入主視覺圖片網址（留空則恢復純色畫幅）：', h.plateImage || '');
          if (next === null) return;
          h.plateImage = next.trim();
          saveDraft();
          renderCurrentPage();
        });
        plateEl.appendChild(btn);
      }
    }

    bindInlineEditable(
      document.querySelector('[data-cms="home.plateCaption"]'),
      h.plateCaption,
      (v) => { h.plateCaption = v; saveDraft(); },
      '圖說'
    );

    if (h.indexSummaries) {
      Object.keys(h.indexSummaries).forEach((k) => {
        const summaryEl = document.querySelector(`[data-cms="home.summary.${k}"]`);
        if (!summaryEl) return;
        if (isEditingActive()) {
          summaryEl.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
          };
        } else {
          summaryEl.onclick = null;
        }
        bindInlineEditable(
          summaryEl,
          h.indexSummaries[k],
          (v) => { h.indexSummaries[k] = v; saveDraft(); },
          '分頁簡介'
        );
      });
    }
  }

  /* ---------- 內頁渲染 ---------- */
  function renderInnerPage(data) {
    const p = data[pageKey];
    if (!p) return;

    bindInlineEditable(
      document.querySelector('[data-cms="page.title"]'),
      p.title,
      (v) => { p.title = v; saveDraft(); },
      '頁面標題'
    );

    const leadHost = document.querySelector('[data-cms="page.lead"]');
    if (leadHost) {
      if (isEditingActive()) {
        renderBodyInto(leadHost, p.lead, (v) => { p.lead = v; saveDraft(); });
      } else {
        leadHost.textContent = p.lead || '';
      }
    }

    const tribesHost = document.querySelector('[data-cms="ecology.tribes"]');
    if (tribesHost && Array.isArray(p.tribes)) {
      bindInlineEditable(
        document.querySelector('[data-cms="ecology.tribesHeading"]'),
        p.tribesHeading || '四大種族',
        (v) => { p.tribesHeading = v; saveDraft(); },
        '章節名'
      );

      tribesHost.innerHTML = '';
      p.tribes.forEach((tribe) => {
        const item = document.createElement('div');
        item.className = 'editorial-item tribe-item';

        const emblem = buildResidentPortrait(tribe.image, tribe.name, 'tribe-emblem');
        if (emblem) item.appendChild(emblem);

        const h3 = document.createElement('h3');
        bindInlineEditable(h3, tribe.name, (v) => { tribe.name = v; saveDraft(); }, '種族名稱');

        const bodyWrap = document.createElement('div');
        bodyWrap.className = 'tribe-body';
        renderBodyInto(bodyWrap, tribe.body, (v) => { tribe.body = v; saveDraft(); });

        item.appendChild(h3);
        item.appendChild(bodyWrap);

        if (isEditingActive()) {
          const ctrl = document.createElement('div');
          ctrl.className = 'cms-section-controls';
          ctrl.appendChild(makeMiniBtn(tribe.image ? '換圖騰' : '貼圖騰', () => {
            const next = window.prompt('輸入圖騰路徑或網址（留空隱藏）：', tribe.image || '');
            if (next === null) return;
            tribe.image = next.trim();
            saveDraft();
            renderCurrentPage();
          }));
          item.appendChild(ctrl);
        }

        tribesHost.appendChild(item);
      });
    }

    /* 島上居民：主要人物（四核）與島民群像（22 位依序） */
    const coresHost = document.querySelector('[data-cms="residents.cores"]');
    if (coresHost && Array.isArray(p.cores)) {
      bindInlineEditable(
        document.querySelector('[data-cms="residents.coresHeading"]'),
        p.coresHeading || '主要人物',
        (v) => { p.coresHeading = v; saveDraft(); },
        '章節名'
      );

      coresHost.innerHTML = '';
      p.cores.forEach((person) => {
        const item = document.createElement('div');
        item.className = 'editorial-item resident-core-item';

        const art = buildResidentPortrait(person.image, person.name, 'resident-core-art');
        if (art) item.appendChild(art);

        const head = document.createElement('div');
        head.className = 'resident-head';

        const h3 = document.createElement('h3');
        bindInlineEditable(h3, person.name, (v) => { person.name = v; saveDraft(); }, '角色名稱');

        const tribe = document.createElement('span');
        tribe.className = 'resident-tribe';
        bindInlineEditable(tribe, person.tribe, (v) => { person.tribe = v; saveDraft(); }, '種族');

        head.appendChild(h3);
        head.appendChild(tribe);

        const bodyWrap = document.createElement('div');
        bodyWrap.className = 'tribe-body';
        renderBodyInto(bodyWrap, person.body, (v) => { person.body = v; saveDraft(); });

        item.appendChild(head);
        item.appendChild(bodyWrap);

        if (isEditingActive()) {
          const ctrl = document.createElement('div');
          ctrl.className = 'cms-section-controls';
          ctrl.appendChild(makeMiniBtn(person.image ? '換圖' : '貼圖網址', () => {
            const next = window.prompt('輸入角色圖片路徑或網址（留空隱藏）：', person.image || '');
            if (next === null) return;
            person.image = next.trim();
            saveDraft();
            renderCurrentPage();
          }));
          item.appendChild(ctrl);
        }

        coresHost.appendChild(item);
      });
    }

    const citizensHost = document.querySelector('[data-cms="residents.citizens"]');
    if (citizensHost && Array.isArray(p.citizens)) {
      bindInlineEditable(
        document.querySelector('[data-cms="residents.citizensHeading"]'),
        p.citizensHeading || '島民群像',
        (v) => { p.citizensHeading = v; saveDraft(); },
        '章節名'
      );

      const filterBar = document.querySelector('[data-cms="residents.filter"]');
      let activeTribe = (citizensHost.dataset.activeTribe || '全部');

      function drawCitizens() {
        citizensHost.innerHTML = '';
        p.citizens.forEach((person, idx) => {
          if (!isEditingActive() && activeTribe !== '全部' && !(person.tribe || '').startsWith(activeTribe)) {
            return;
          }

          const row = document.createElement('li');
          row.className = 'resident-row';

          const thumbWrap = document.createElement('div');
          thumbWrap.className = 'resident-thumb-col';
          const thumb = buildResidentPortrait(person.image, person.name, 'resident-thumb');
          if (thumb) thumbWrap.appendChild(thumb);

          const nameCol = document.createElement('div');
          nameCol.className = 'resident-name-col';

          const nameEl = document.createElement('span');
          nameEl.className = 'resident-name';
          bindInlineEditable(nameEl, person.name, (v) => { person.name = v; saveDraft(); }, '角色名');

          const tribeEl = document.createElement('span');
          tribeEl.className = 'resident-tribe';
          bindInlineEditable(tribeEl, person.tribe, (v) => { person.tribe = v; saveDraft(); }, '種族');

          nameCol.appendChild(nameEl);
          nameCol.appendChild(tribeEl);

          const descCol = document.createElement('div');
          descCol.className = 'resident-desc';
          renderBodyInto(descCol, person.body, (v) => { person.body = v; saveDraft(); });

          row.appendChild(thumbWrap);
          row.appendChild(nameCol);
          row.appendChild(descCol);

          if (isEditingActive()) {
            const ctrl = document.createElement('div');
            ctrl.className = 'cms-section-controls';
            if (idx > 0) {
              ctrl.appendChild(makeMiniBtn('上移', () => {
                const tmp = p.citizens[idx - 1];
                p.citizens[idx - 1] = p.citizens[idx];
                p.citizens[idx] = tmp;
                saveDraft();
                drawCitizens();
              }));
            }
            if (idx < p.citizens.length - 1) {
              ctrl.appendChild(makeMiniBtn('下移', () => {
                const tmp = p.citizens[idx + 1];
                p.citizens[idx + 1] = p.citizens[idx];
                p.citizens[idx] = tmp;
                saveDraft();
                drawCitizens();
              }));
            }
            ctrl.appendChild(makeMiniBtn(person.image ? '換圖' : '貼圖', () => {
              const next = window.prompt('輸入角色圖片路徑或網址（留空隱藏）：', person.image || '');
              if (next === null) return;
              person.image = next.trim();
              saveDraft();
              drawCitizens();
            }));
            ctrl.appendChild(makeMiniBtn('刪除', () => {
              if (!window.confirm(`確定刪除居民「${person.name || '未命名'}」？`)) return;
              p.citizens.splice(idx, 1);
              saveDraft();
              drawCitizens();
            }, true));
            descCol.appendChild(ctrl);
          }

          citizensHost.appendChild(row);
        });

        if (isEditingActive()) {
          const addLi = document.createElement('li');
          addLi.className = 'resident-add-row';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cms-mini-btn';
          btn.textContent = '+ 新增居民';
          btn.addEventListener('click', () => {
            p.citizens.push({ name: '新居民', tribe: '植物族', body: '內容建構中。' });
            saveDraft();
            drawCitizens();
          });
          addLi.appendChild(btn);
          citizensHost.appendChild(addLi);
        }
      }

      if (filterBar) {
        filterBar.innerHTML = '';
        if (!isEditingActive()) {
          ['全部', '植物族', '動物族', '機械族', '元素族'].forEach((label) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = label === activeTribe ? 'filter-link is-active' : 'filter-link';
            btn.textContent = label;
            btn.addEventListener('click', () => {
              activeTribe = label;
              citizensHost.dataset.activeTribe = label;
              filterBar.querySelectorAll('.filter-link').forEach((b) => {
                b.classList.toggle('is-active', b.textContent === label);
              });
              drawCitizens();
            });
            filterBar.appendChild(btn);
          });
        }
      }

      drawCitizens();
    }

    const sectionsHost = document.querySelector('[data-cms="page.sections"]');
    if (!sectionsHost || !Array.isArray(p.sections)) return;

    sectionsHost.innerHTML = '';

    p.sections.forEach((sec, idx) => {
      const band = document.createElement('section');
      band.className = 'chapter-band';

      const side = document.createElement('div');
      side.className = 'chapter-side';

      const heading = document.createElement('h2');
      heading.className = 'chapter-heading';
      bindInlineEditable(heading, sec.heading, (v) => { sec.heading = v; saveDraft(); }, '章節標題');

      side.appendChild(heading);

      if (isEditingActive()) {
        const ctrl = document.createElement('div');
        ctrl.className = 'cms-section-controls';

        if (idx > 0) {
          ctrl.appendChild(makeMiniBtn('上移', () => {
            const tmp = p.sections[idx - 1];
            p.sections[idx - 1] = p.sections[idx];
            p.sections[idx] = tmp;
            saveDraft();
            renderCurrentPage();
          }));
        }

        if (idx < p.sections.length - 1) {
          ctrl.appendChild(makeMiniBtn('下移', () => {
            const tmp = p.sections[idx + 1];
            p.sections[idx + 1] = p.sections[idx];
            p.sections[idx] = tmp;
            saveDraft();
            renderCurrentPage();
          }));
        }

        ctrl.appendChild(makeMiniBtn(sec.hasPlate ? '隱藏圖框' : '加入圖框', () => {
          sec.hasPlate = !sec.hasPlate;
          if (sec.hasPlate && !sec.plateCaption) {
            sec.plateCaption = '視覺預留';
          }
          saveDraft();
          renderCurrentPage();
        }));

        if (sec.hasPlate) {
          const curRatio = sec.plateRatio || (sec.plateTall ? '4/3' : '16/9');
          const ratioMeta = PLATE_RATIOS.find((r) => r.value === curRatio) || PLATE_RATIOS[0];
          ctrl.appendChild(makeMiniBtn(ratioMeta.label, () => {
            const curIdx = PLATE_RATIOS.findIndex((r) => r.value === curRatio);
            const nextRatio = PLATE_RATIOS[(curIdx + 1) % PLATE_RATIOS.length];
            sec.plateRatio = nextRatio.value;
            sec.plateTall = nextRatio.value === '4/3';
            saveDraft();
            renderCurrentPage();
          }));

          ctrl.appendChild(makeMiniBtn(sec.plateImage ? '換圖' : '貼圖網址', () => {
            const next = window.prompt('輸入圖片網址（留空則恢復純色預留框）：', sec.plateImage || '');
            if (next === null) return;
            sec.plateImage = next.trim();
            saveDraft();
            renderCurrentPage();
          }));
        }

        ctrl.appendChild(makeMiniBtn('刪除', () => {
          if (!window.confirm(`確定刪除章節「${sec.heading || '未命名'}」？`)) return;
          p.sections.splice(idx, 1);
          saveDraft();
          renderCurrentPage();
        }, true));

        side.appendChild(ctrl);
      }

      const contentCol = document.createElement('div');
      contentCol.className = 'chapter-body';

      const textAreaWrap = document.createElement('div');
      renderBodyInto(textAreaWrap, sec.body, (v) => { sec.body = v; saveDraft(); });
      contentCol.appendChild(textAreaWrap);

      if (sec.hasPlate) {
        const fig = document.createElement('figure');
        fig.className = 'media-frame';

        const box = document.createElement('div');
        box.className = 'media-box';
        applyPlateVisual(box, sec.plateImage, sec.plateRatio, sec.plateTall);

        const cap = document.createElement('figcaption');
        cap.className = 'media-caption';
        bindInlineEditable(
          cap,
          sec.plateCaption || '視覺預留',
          (v) => { sec.plateCaption = v; saveDraft(); },
          '圖片說明'
        );

        fig.appendChild(box);
        fig.appendChild(cap);
        contentCol.appendChild(fig);
      }

      band.appendChild(side);
      band.appendChild(contentCol);
      sectionsHost.appendChild(band);
    });

    if (isEditingActive()) {
      const addWrap = document.createElement('div');
      addWrap.className = 'cms-add-row';
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'cms-add-btn';
      addBtn.textContent = '+ 新增章節';
      addBtn.addEventListener('click', () => {
        p.sections.push({
          heading: '新章節標題',
          body: '在此輸入內文。',
          hasPlate: false,
          plateCaption: '',
          plateImage: ''
        });
        saveDraft();
        renderCurrentPage();
      });
      addWrap.appendChild(addBtn);
      sectionsHost.appendChild(addWrap);
    }
  }

  function makeMiniBtn(label, onClick, isDanger) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = isDanger ? 'cms-mini-btn is-danger' : 'cms-mini-btn';
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    return btn;
  }

  function renderCurrentPage() {
    const source = isAdmin ? workingData : publishedData;
    if (!source) return;

    body.classList.toggle('is-admin', isAdmin);
    if (pageKey === 'home') renderHome(source);
    else if (pageKey !== 'notfound') renderInnerPage(source);

    renderAdminBar();
  }

  /* ---------- 管理員底部控制列 ---------- */
  function renderAdminBar() {
    let bar = document.getElementById('cms-admin-bar');
    if (!isAdmin) {
      if (bar) bar.remove();
      return;
    }

    if (!bar) {
      bar = document.createElement('aside');
      bar.id = 'cms-admin-bar';
      bar.className = 'cms-bar';
      bar.innerHTML = `
        <div class="cms-bar-inner">
          <div class="cms-bar-status">
            <span class="cms-dot" id="cms-dot"></span>
            <strong id="cms-user-label">已驗證</strong>
            <span class="cms-status-msg" id="cms-status-msg">點擊頁面文字即可編輯</span>
          </div>
          <div class="cms-bar-actions">
            <button type="button" class="cms-btn is-primary" id="cms-publish-btn">發布到網站</button>
            <button type="button" class="cms-btn" id="cms-preview-btn">預覽</button>
            <button type="button" class="cms-btn" id="cms-export-btn">匯出</button>
            <button type="button" class="cms-btn" id="cms-reset-btn">還原</button>
            <button type="button" class="cms-btn" id="cms-exit-btn">退出</button>
            <button type="button" class="cms-btn" id="cms-logout-btn">登出帳號</button>
          </div>
        </div>
      `;
      document.body.appendChild(bar);

      bar.querySelector('#cms-publish-btn').addEventListener('click', publishToGitHub);
      bar.querySelector('#cms-preview-btn').addEventListener('click', () => {
        isPreview = !isPreview;
        renderCurrentPage();
      });
      bar.querySelector('#cms-export-btn').addEventListener('click', exportJson);
      bar.querySelector('#cms-reset-btn').addEventListener('click', resetDraft);
      bar.querySelector('#cms-exit-btn').addEventListener('click', exitAdminMode);
      bar.querySelector('#cms-logout-btn').addEventListener('click', logoutAccount);
    }

    const userEl = bar.querySelector('#cms-user-label');
    const prevBtn = bar.querySelector('#cms-preview-btn');
    if (userEl) userEl.textContent = verifiedLabel ? `管理員 · ${verifiedLabel}` : '管理員模式';
    if (prevBtn) prevBtn.textContent = isPreview ? '繼續編輯' : '預覽';
    updateAdminStatus();
  }

  function updateAdminStatus(customMsg) {
    const el = document.getElementById('cms-status-msg');
    const pubBtn = document.getElementById('cms-publish-btn');
    const dot = document.getElementById('cms-dot');
    if (!el) return;

    const chars = countCurrentPageChars();
    if (dot) dot.classList.toggle('is-dirty', isDirty);

    if (customMsg) {
      el.textContent = customMsg;
    } else if (isPreview) {
      el.textContent = isDirty ? `預覽草稿中（尚未發布・本頁 ${chars} 字）` : `預覽模式（本頁 ${chars} 字）`;
    } else if (isDirty) {
      const dirtyPages = countDirtyPages();
      el.textContent = `${dirtyPages} 頁有未發布草稿・本頁 ${chars} 字（Ctrl+S 可發布）`;
    } else {
      el.textContent = `已同步・本頁 ${chars} 字・點擊文字即可編輯`;
    }

    if (pubBtn) {
      pubBtn.disabled = isPublishing;
      pubBtn.textContent = isPublishing ? '發布中...' : '發布到網站';
    }
  }

  function exportJson() {
    if (!workingData) return;
    const blob = new Blob([JSON.stringify(workingData, null, 2) + '\n'], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'content.json';
    a.click();
    URL.revokeObjectURL(a.href);
    updateAdminStatus('已下載 content.json');
  }

  function resetDraft() {
    if (!window.confirm('確定放棄尚未發布的本機草稿，還原為目前線上版本？')) return;
    clearDraft();
    workingData = deepClone(publishedData);
    renderCurrentPage();
    updateAdminStatus('已還原為線上版本');
  }

  function exitAdminMode() {
    isAdmin = false;
    isPreview = false;
    clearSession();
    renderCurrentPage();
  }

  function logoutAccount() {
    if (!window.confirm('確定清除此裝置儲存的 GitHub 驗證並退出管理員模式？')) return;
    setToken('');
    verifiedLabel = '';
    exitAdminMode();
  }

  function activateVerifiedAdmin(accountName) {
    isAdmin = true;
    verifiedLabel = accountName || REPO_OWNER;
    try {
      sessionStorage.setItem(SESSION_VERIFIED, '1');
      sessionStorage.setItem(SESSION_USER, verifiedLabel);
    } catch (_) {}

    if (publishedData) {
      workingData = loadDraft() || deepClone(publishedData);
      isDirty = JSON.stringify(workingData) !== JSON.stringify(publishedData);
    }
    renderCurrentPage();
  }

  /* ---------- GitHub 身分驗證彈窗（未通過驗證不進入管理介面） ---------- */
  function openAuthModal(initialError) {
    const existing = document.getElementById('cms-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'cms-modal';
    modal.className = 'cms-modal-backdrop';
    modal.innerHTML = `
      <div class="cms-modal" role="dialog" aria-modal="true" aria-labelledby="cms-modal-title">
        <h3 id="cms-modal-title">GitHub 帳號權限驗證</h3>
        <p class="cms-modal-desc">
          必須通過 <code>${REPO_OWNER}/${REPO_NAME}</code> 寫入權限驗證，才會開啟管理員編輯介面。Token 僅儲存在你這台裝置的瀏覽器本機。
        </p>
        <ol class="cms-modal-steps">
          <li>點擊下方「前往 GitHub 產生 Token」並登入你的 GitHub 帳號</li>
          <li>Repository access 選 <strong>Only select repositories</strong> → 勾選 <strong>${REPO_NAME}</strong></li>
          <li>Repository permissions → <strong>Contents</strong> 選 <strong>Read and write</strong> → 產生後貼到下方</li>
        </ol>
        <p style="margin-bottom: 1.1rem;">
          <a class="cms-link-btn" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">前往 GitHub 產生 Token ↗</a>
        </p>
        <label class="cms-modal-label" for="cms-token-input">GitHub Personal Access Token</label>
        <input type="password" id="cms-token-input" class="cms-modal-input" placeholder="github_pat_..." autocomplete="off">
        <p id="cms-auth-error" class="cms-modal-error" role="alert"></p>
        <div class="cms-modal-actions">
          <button type="button" class="cms-btn is-primary" id="cms-verify-btn">驗證並進入</button>
          <button type="button" class="cms-btn" id="cms-close-modal">取消</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const input = modal.querySelector('#cms-token-input');
    const errEl = modal.querySelector('#cms-auth-error');
    const verifyBtn = modal.querySelector('#cms-verify-btn');

    if (initialError) errEl.textContent = initialError;
    input.focus();

    async function handleVerify() {
      const val = input.value.trim();
      errEl.textContent = '';
      verifyBtn.disabled = true;
      verifyBtn.textContent = '驗證中...';
      try {
        const accountName = await verifyGitHubToken(val);
        setToken(val);
        modal.remove();
        activateVerifiedAdmin(accountName);
      } catch (err) {
        errEl.textContent = err.message || '驗證失敗';
        verifyBtn.disabled = false;
        verifyBtn.textContent = '驗證並進入';
      }
    }

    verifyBtn.addEventListener('click', handleVerify);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleVerify();
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });
    modal.querySelector('#cms-close-modal').addEventListener('click', () => modal.remove());
  }

  async function requestAdminEntry() {
    if (isAdmin) {
      exitAdminMode();
      return;
    }

    const savedToken = getToken();
    if (!savedToken) {
      openAuthModal();
      return;
    }

    try {
      const accountName = await verifyGitHubToken(savedToken);
      activateVerifiedAdmin(accountName);
    } catch (err) {
      setToken('');
      openAuthModal(`先前儲存的驗證已失效：${err.message}`);
    }
  }

  /* ---------- 一鍵發布至 GitHub ---------- */
  async function publishToGitHub() {
    if (isPublishing || !workingData) return;
    const token = getToken();
    if (!token) {
      openAuthModal('請重新驗證 GitHub Token');
      return;
    }

    isPublishing = true;
    updateAdminStatus('正在連線 GitHub 取得最新版本...');

    const apiUrl = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${CONTENT_PATH}`;
    const headers = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28'
    };

    try {
      const getRes = await fetch(`${apiUrl}?ref=${REPO_BRANCH}&t=${Date.now()}`, {
        headers,
        cache: 'no-store'
      });

      let currentSha = null;
      if (getRes.ok) {
        const meta = await getRes.json();
        currentSha = meta.sha;
      } else if (getRes.status === 401 || getRes.status === 403) {
        throw new Error('Token 驗證失敗或權限不足，請確認已開啟 Contents: Read and write');
      } else if (getRes.status !== 404) {
        throw new Error(`讀取遠端檔案失敗（HTTP ${getRes.status}）`);
      }

      updateAdminStatus('正在寫入並發布至 GitHub Pages...');

      const jsonText = JSON.stringify(workingData, null, 2) + '\n';
      const payload = {
        message: `Update Gazuland content via Web Admin (${pageKey})`,
        content: utf8ToBase64(jsonText),
        branch: REPO_BRANCH
      };
      if (currentSha) payload.sha = currentSha;

      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!putRes.ok) {
        const errData = await putRes.json().catch(() => ({}));
        throw new Error(errData.message || `發布失敗（HTTP ${putRes.status}）`);
      }

      publishedData = deepClone(workingData);
      clearDraft();
      isPublishing = false;
      updateAdminStatus('已發布成功！GitHub Pages 約 30–60 秒後全站更新');
    } catch (err) {
      isPublishing = false;
      updateAdminStatus(`發布失敗：${err.message}`);
      window.alert(`發布失敗：${err.message}`);
    }
  }

  /* ---------- 低調觸發（無 ?admin=1） ---------- */
  function setupTriggers() {
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        requestAdminEntry();
        return;
      }
      if (isAdmin && (e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        publishToGitHub();
      }
    });

    let tapCount = 0;
    let tapTimer = null;
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-admin-trigger]');
      if (!trigger) return;
      tapCount += 1;
      clearTimeout(tapTimer);
      tapTimer = setTimeout(() => { tapCount = 0; }, 2200);
      if (tapCount >= 5) {
        tapCount = 0;
        requestAdminEntry();
      }
    });
  }

  async function init() {
    setupTriggers();

    try {
      const res = await fetch(`${root}${CONTENT_PATH}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('load failed');
      publishedData = await res.json();
    } catch (_) {
      return;
    }

    const draft = loadDraft();
    workingData = draft ? draft : deepClone(publishedData);
    isDirty = Boolean(draft) && JSON.stringify(workingData) !== JSON.stringify(publishedData);

    /* 若本瀏覽器分頁已驗證過且本機仍持有 Token，跨分頁時維持管理員狀態 */
    let hasSession = false;
    try {
      hasSession = sessionStorage.getItem(SESSION_VERIFIED) === '1' && Boolean(getToken());
      verifiedLabel = sessionStorage.getItem(SESSION_USER) || '';
    } catch (_) {}

    if (hasSession) {
      isAdmin = true;
      renderCurrentPage();
    } else {
      renderCurrentPage();
    }

    /* 若網址帶 ?admin=1，先清掉網址參數，並優先進行 GitHub 身分與權限驗證 */
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === '1') {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('admin');
      window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
      if (!isAdmin) {
        requestAdminEntry();
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
