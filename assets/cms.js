/* =========================================================
   戈茲島 Gazuland — 輕量網頁管理員模式（免編輯 HTML）
   支援：即時網頁文字編輯、章節增刪排序、本機草稿、一鍵發布至 GitHub Pages
   ========================================================= */
(function () {
  'use strict';

  const body = document.body;
  const root = body.dataset.root || './';
  const pageKey = body.dataset.page || 'home';

  const STORAGE_DRAFT = 'gazu_cms_draft_v1';
  const STORAGE_TOKEN = 'gazu_gh_token_v1';
  const SESSION_ADMIN = 'gazu_cms_admin_active';

  const REPO_OWNER = 'YijiaMango';
  const REPO_NAME = 'Innerpage_Gazuland';
  const REPO_BRANCH = 'main';
  const CONTENT_PATH = 'data/content.json';

  let publishedData = null;
  let workingData = null;
  let isAdmin = false;
  let isDirty = false;
  let isPublishing = false;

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
    } catch (_) {
      /* 忽略私密瀏覽限制 */
    }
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
      if (!raw) return null;
      return JSON.parse(raw);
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

  /* ---------- 建立純文字段落／編輯器 ---------- */
  function renderBodyInto(container, text, onChange) {
    container.innerHTML = '';
    if (isAdmin) {
      const ta = document.createElement('textarea');
      ta.className = 'cms-textarea';
      ta.value = text || '';
      ta.placeholder = '在此直接輸入內容（按 Enter 可換行或分段）...';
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
      const p = document.createElement('p');
      const lines = block.split('\n');
      lines.forEach((line, idx) => {
        if (idx > 0) p.appendChild(document.createElement('br'));
        p.appendChild(document.createTextNode(line));
      });
      container.appendChild(p);
    });
  }

  function bindInlineEditable(el, initialValue, onChange, placeholder) {
    if (!el) return;
    el.textContent = initialValue || '';
    if (!isAdmin) {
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

  function applyPlateVisual(boxEl, imageUrl, tall) {
    boxEl.innerHTML = '';
    boxEl.classList.toggle('is-tall', Boolean(tall));
    if (isSafeImageUrl(imageUrl)) {
      const img = document.createElement('img');
      img.src = imageUrl.trim();
      img.alt = '';
      img.className = 'media-img';
      boxEl.appendChild(img);
      boxEl.classList.add('has-image');
    } else {
      boxEl.classList.remove('has-image');
    }
  }

  /* ---------- 首頁渲染 ---------- */
  function renderHome(data) {
    const h = data.home;
    if (!h) return;

    bindInlineEditable(
      document.querySelector('[data-cms="home.eyebrow"]'),
      h.eyebrow,
      (v) => { h.eyebrow = v; saveDraft(); },
      '副標英文'
    );
    bindInlineEditable(
      document.querySelector('[data-cms="home.title"]'),
      h.title,
      (v) => { h.title = v; saveDraft(); },
      '主標題'
    );

    const leadHost = document.querySelector('[data-cms="home.lead"]');
    if (leadHost) {
      if (isAdmin) {
        renderBodyInto(leadHost, h.lead, (v) => { h.lead = v; saveDraft(); });
      } else {
        leadHost.textContent = h.lead || '';
      }
    }

    const plateEl = document.querySelector('[data-cms="home.plate"]');
    if (plateEl) {
      if (isSafeImageUrl(h.plateImage)) {
        plateEl.style.backgroundImage = `url("${h.plateImage.trim().replace(/"/g, '%22')}")`;
        plateEl.classList.add('has-image');
      } else {
        plateEl.style.backgroundImage = '';
        plateEl.classList.remove('has-image');
      }

      const oldBtn = plateEl.querySelector('.cms-plate-btn');
      if (oldBtn) oldBtn.remove();

      if (isAdmin) {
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
      document.querySelector('[data-cms="home.plateCode"]'),
      h.plateCode,
      (v) => { h.plateCode = v; saveDraft(); },
      '編號說明'
    );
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
        if (isAdmin) {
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

  /* ---------- 內頁渲染（tree / ecology / spaces / residents / glyphs） ---------- */
  function renderInnerPage(data) {
    const p = data[pageKey];
    if (!p) return;

    bindInlineEditable(
      document.querySelector('[data-cms="page.en"]'),
      p.en,
      (v) => { p.en = v; saveDraft(); },
      'English Subtitle'
    );
    bindInlineEditable(
      document.querySelector('[data-cms="page.title"]'),
      p.title,
      (v) => { p.title = v; saveDraft(); },
      '頁面標題'
    );

    const leadHost = document.querySelector('[data-cms="page.lead"]');
    if (leadHost) {
      if (isAdmin) {
        renderBodyInto(leadHost, p.lead, (v) => { p.lead = v; saveDraft(); });
      } else {
        leadHost.textContent = p.lead || '';
      }
    }

    /* 四大族專屬四欄區（僅 ecology 頁） */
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
        item.className = 'editorial-item';

        const num = document.createElement('span');
        num.className = 'num';
        num.textContent = tribe.num || '';

        const h3 = document.createElement('h3');
        bindInlineEditable(h3, tribe.name, (v) => { tribe.name = v; saveDraft(); }, '種族名稱');

        const bodyWrap = document.createElement('div');
        bodyWrap.className = 'tribe-body';
        renderBodyInto(bodyWrap, tribe.body, (v) => { tribe.body = v; saveDraft(); });

        item.appendChild(num);
        item.appendChild(h3);
        item.appendChild(bodyWrap);
        tribesHost.appendChild(item);
      });
    }

    /* 動態章節帶列表 */
    const sectionsHost = document.querySelector('[data-cms="page.sections"]');
    if (!sectionsHost || !Array.isArray(p.sections)) return;

    sectionsHost.innerHTML = '';
    const baseOffset = pageKey === 'ecology' ? 2 : 1;

    p.sections.forEach((sec, idx) => {
      const band = document.createElement('section');
      band.className = 'chapter-band';

      const side = document.createElement('div');
      side.className = 'chapter-side';

      const numSpan = document.createElement('span');
      numSpan.className = 'num';
      const displayNum = sec.num || `${p.num}.${idx + baseOffset}`;
      bindInlineEditable(numSpan, displayNum, (v) => { sec.num = v; saveDraft(); }, '編號');

      const heading = document.createElement('h2');
      heading.className = 'chapter-heading';
      bindInlineEditable(heading, sec.heading, (v) => { sec.heading = v; saveDraft(); }, '章節標題');

      side.appendChild(numSpan);
      side.appendChild(heading);

      if (isAdmin) {
        const ctrl = document.createElement('div');
        ctrl.className = 'cms-section-controls';

        if (idx > 0) {
          const up = makeMiniBtn('上移', () => {
            const tmp = p.sections[idx - 1];
            p.sections[idx - 1] = p.sections[idx];
            p.sections[idx] = tmp;
            saveDraft();
            renderCurrentPage();
          });
          ctrl.appendChild(up);
        }

        if (idx < p.sections.length - 1) {
          const down = makeMiniBtn('下移', () => {
            const tmp = p.sections[idx + 1];
            p.sections[idx + 1] = p.sections[idx];
            p.sections[idx] = tmp;
            saveDraft();
            renderCurrentPage();
          });
          ctrl.appendChild(down);
        }

        const plateToggle = makeMiniBtn(sec.hasPlate ? '隱藏圖框' : '加入圖框', () => {
          sec.hasPlate = !sec.hasPlate;
          if (sec.hasPlate && !sec.plateCaption) {
            sec.plateCaption = `Plate ${displayNum} — 視覺預留`;
          }
          saveDraft();
          renderCurrentPage();
        });
        ctrl.appendChild(plateToggle);

        if (sec.hasPlate) {
          const imgBtn = makeMiniBtn(sec.plateImage ? '換圖' : '貼圖網址', () => {
            const next = window.prompt('輸入圖片網址（留空則恢復純色預留框）：', sec.plateImage || '');
            if (next === null) return;
            sec.plateImage = next.trim();
            saveDraft();
            renderCurrentPage();
          });
          ctrl.appendChild(imgBtn);
        }

        const del = makeMiniBtn('刪除', () => {
          if (!window.confirm(`確定刪除章節「${sec.heading || displayNum}」？`)) return;
          p.sections.splice(idx, 1);
          saveDraft();
          renderCurrentPage();
        }, true);
        ctrl.appendChild(del);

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
        applyPlateVisual(box, sec.plateImage, sec.plateTall);

        const cap = document.createElement('figcaption');
        cap.className = 'media-caption';
        bindInlineEditable(
          cap,
          sec.plateCaption || `Plate ${displayNum}`,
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

    if (isAdmin) {
      const addWrap = document.createElement('div');
      addWrap.className = 'cms-add-row';
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'cms-add-btn';
      addBtn.textContent = '+ 新增章節';
      addBtn.addEventListener('click', () => {
        const nextIdx = p.sections.length + baseOffset;
        p.sections.push({
          num: `${p.num}.${nextIdx}`,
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

  /* ---------- 管理員底部控制列與 GitHub 發布 ---------- */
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
            <span class="cms-dot"></span>
            <strong>管理員模式</strong>
            <span class="cms-status-msg" id="cms-status-msg">直接點擊頁面文字即可編輯</span>
          </div>
          <div class="cms-bar-actions">
            <button type="button" class="cms-btn is-primary" id="cms-publish-btn">發布到網站</button>
            <button type="button" class="cms-btn" id="cms-token-btn">GitHub 設定</button>
            <button type="button" class="cms-btn" id="cms-export-btn">匯出</button>
            <button type="button" class="cms-btn" id="cms-reset-btn">還原</button>
            <button type="button" class="cms-btn" id="cms-exit-btn">退出</button>
          </div>
        </div>
      `;
      document.body.appendChild(bar);

      bar.querySelector('#cms-publish-btn').addEventListener('click', publishToGitHub);
      bar.querySelector('#cms-token-btn').addEventListener('click', openTokenModal);
      bar.querySelector('#cms-export-btn').addEventListener('click', exportJson);
      bar.querySelector('#cms-reset-btn').addEventListener('click', resetDraft);
      bar.querySelector('#cms-exit-btn').addEventListener('click', exitAdminMode);
    }

    updateAdminStatus();
  }

  function updateAdminStatus(customMsg) {
    const el = document.getElementById('cms-status-msg');
    const pubBtn = document.getElementById('cms-publish-btn');
    if (!el) return;

    if (customMsg) {
      el.textContent = customMsg;
    } else if (isDirty) {
      el.textContent = '有未發布的本機草稿（切換分頁也會保留）';
    } else {
      el.textContent = '已與線上版本同步・點擊文字即可編輯';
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
    try {
      sessionStorage.removeItem(SESSION_ADMIN);
    } catch (_) {}
    if (window.location.search.includes('admin=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('admin');
      window.history.replaceState({}, '', url.toString());
    }
    renderCurrentPage();
  }

  function enterAdminMode() {
    isAdmin = true;
    try {
      sessionStorage.setItem(SESSION_ADMIN, '1');
    } catch (_) {}
    if (!workingData && publishedData) {
      workingData = loadDraft() || deepClone(publishedData);
      isDirty = JSON.stringify(workingData) !== JSON.stringify(publishedData);
    }
    renderCurrentPage();
  }

  function openTokenModal() {
    const existing = document.getElementById('cms-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'cms-modal';
    modal.className = 'cms-modal-backdrop';
    modal.innerHTML = `
      <div class="cms-modal" role="dialog" aria-modal="true" aria-labelledby="cms-modal-title">
        <h3 id="cms-modal-title">GitHub 發布設定</h3>
        <p class="cms-modal-desc">
          設定一次 GitHub Fine-Grained Token 後，即可直接在本網頁一鍵儲存並發布到 <code>${REPO_OWNER}/${REPO_NAME}</code>（Token 僅儲存在你這台裝置的瀏覽器本機，不會上傳至網站）。
        </p>
        <ol class="cms-modal-steps">
          <li>開啟 GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens</li>
          <li>Repository access 僅勾選 <strong>${REPO_NAME}</strong></li>
          <li>Permissions → Repository permissions → <strong>Contents</strong> 選 <strong>Read and write</strong>，產生後貼到下方</li>
        </ol>
        <label class="cms-modal-label" for="cms-token-input">GitHub Token</label>
        <input type="password" id="cms-token-input" class="cms-modal-input" placeholder="github_pat_..." value="">
        <div class="cms-modal-actions">
          <button type="button" class="cms-btn is-primary" id="cms-save-token">儲存 Token</button>
          <button type="button" class="cms-btn" id="cms-clear-token">清除本機 Token</button>
          <button type="button" class="cms-btn" id="cms-close-modal">關閉</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const input = modal.querySelector('#cms-token-input');
    input.value = getToken();
    input.focus();

    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });
    modal.querySelector('#cms-close-modal').addEventListener('click', () => modal.remove());
    modal.querySelector('#cms-clear-token').addEventListener('click', () => {
      setToken('');
      input.value = '';
      updateAdminStatus('已清除本機 Token');
    });
    modal.querySelector('#cms-save-token').addEventListener('click', () => {
      const val = input.value.trim();
      if (!val) {
        window.alert('請先貼上 GitHub Token');
        return;
      }
      setToken(val);
      modal.remove();
      updateAdminStatus('Token 已儲存於本機，現在可以按「發布到網站」');
    });
  }

  async function publishToGitHub() {
    if (isPublishing || !workingData) return;
    const token = getToken();
    if (!token) {
      openTokenModal();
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

  /* ---------- 啟動與快捷鍵 ---------- */
  function setupTriggers() {
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (isAdmin) exitAdminMode();
        else enterAdminMode();
      }
    });

    /* 頁尾低調連點 5 下 WORLD ARCHIVE 進出管理員模式（手機操作方便） */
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
        if (isAdmin) exitAdminMode();
        else enterAdminMode();
      }
    });
  }

  async function init() {
    setupTriggers();

    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === '1') {
      isAdmin = true;
      try { sessionStorage.setItem(SESSION_ADMIN, '1'); } catch (_) {}
    } else if (params.get('admin') === '0') {
      isAdmin = false;
      try { sessionStorage.removeItem(SESSION_ADMIN); } catch (_) {}
    } else {
      try { isAdmin = sessionStorage.getItem(SESSION_ADMIN) === '1'; } catch (_) {}
    }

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

    renderCurrentPage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
