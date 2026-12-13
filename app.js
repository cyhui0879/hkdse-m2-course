// HKDSE M2 數理研習室 - Encrypted Portal & Main Application Logic
(function () {
  'use strict';

  const THEME_KEY = 'hkdse_m2_theme_v1';
  const stateKeyFor = uname => `hkdse_m2_state_v2_${String(uname || 'guest').toLowerCase()}`;

  let topics = [];
  let questions = [];
  let currentUser = null;
  let currentMvk = null;
  let eventsInitialized = false;
  let resetTargetUsername = null;
  let generatedByTopic = {};
  let genTemplateSelection = {};

  const defaultState = {
    view: 'dashboard',
    topicId: 'pmi',
    topicTab: 'keypoints',
    topicYearFilter: 'all',
    dashboardCat: 'all',
    ppMode: 'year',
    ppYear: 'all',
    ppTopic: 'all',
    mastered: {},
    bookmarked: {},
    highlightQuestionId: null
  };

  let state = { ...defaultState };

  // ---------- Theme Management ----------
  function getSavedTheme() {
    try {
      const t = localStorage.getItem(THEME_KEY);
      return t === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  function applyTheme(theme) {
    const safeTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', safeTheme);
    const icon = safeTheme === 'dark' ? '☀️' : '🌙';
    const themeIcon = document.getElementById('themeIcon');
    const authIcon = document.getElementById('authThemeIcon');
    if (themeIcon) themeIcon.textContent = icon;
    if (authIcon) authIcon.textContent = icon;
    try {
      localStorage.setItem(THEME_KEY, safeTheme);
    } catch {
      // Ignore storage error
    }
    if (currentUser && state.view === 'lab') {
      drawLabCanvas();
    }
  }

  // ---------- Per-User State ----------
  function loadState(username) {
    try {
      const raw = localStorage.getItem(stateKeyFor(username));
      if (!raw) {
        return {
          ...defaultState,
          topicId: topics[0] ? topics[0].id : 'pmi',
          mastered: {},
          bookmarked: {}
        };
      }
      const parsed = JSON.parse(raw);
      return {
        ...defaultState,
        ...parsed,
        topicId: parsed.topicId || (topics[0] ? topics[0].id : 'pmi'),
        mastered: parsed.mastered || {},
        bookmarked: parsed.bookmarked || {}
      };
    } catch {
      return {
        ...defaultState,
        topicId: topics[0] ? topics[0].id : 'pmi',
        mastered: {},
        bookmarked: {}
      };
    }
  }

  function saveState() {
    if (!currentUser) return;
    try {
      localStorage.setItem(stateKeyFor(currentUser.username), JSON.stringify({
        topicId: state.topicId,
        topicTab: state.topicTab,
        mastered: state.mastered,
        bookmarked: state.bookmarked
      }));
    } catch {
      // Ignore storage quota errors
    }
  }

  // ---------- KaTeX Math Auto-Render Helper ----------
  function renderMath(targetEl) {
    if (!targetEl) return;
    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(targetEl, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }

  // ---------- View Switching ----------
  function switchView(viewName) {
    if (viewName === 'admin' && (!currentUser || currentUser.role !== 'admin')) {
      viewName = 'dashboard';
    }
    state.view = viewName;
    const searchView = document.getElementById('searchResultsView');
    if (searchView) searchView.classList.add('hidden');

    ['dashboard', 'topic', 'pastpapers', 'bank', 'lab', 'admin'].forEach(v => {
      const el = document.getElementById(`view-${v}`);
      if (el) el.classList.toggle('hidden', v !== viewName);
    });

    document.querySelectorAll('.nav-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });

    if (viewName === 'dashboard') renderDashboard();
    if (viewName === 'topic') renderTopicView();
    if (viewName === 'pastpapers') renderPastPapersView();
    if (viewName === 'bank') renderBankView();
    if (viewName === 'lab') {
      renderFormulaSheet();
      drawLabCanvas();
    }
    if (viewName === 'admin') renderAdminView();

    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- Progress Computation ----------
  function updateProgressUI() {
    const total = questions.length;
    const masteredCount = questions.filter(q => state.mastered[q.id]).length;
    const bookmarkedCount = questions.filter(q => state.bookmarked[q.id]).length;
    const pct = total ? Math.round((masteredCount / total) * 100) : 0;

    const pctEl = document.getElementById('overallPct');
    const barEl = document.getElementById('overallBar');
    const metaEl = document.getElementById('overallMeta');
    const heroBmEl = document.getElementById('heroBookmarkedCount');
    const heroTopicsEl = document.getElementById('heroTopicsCount');
    const heroDiffEl = document.getElementById('heroDifficultiesCount');
    const heroQEl = document.getElementById('heroQuestionsCount');
    const goToBankBtn = document.getElementById('goToBankBtn');

    const totalDifficulties = topics.reduce(
      (sum, t) => sum + (Array.isArray(t.difficulties) ? t.difficulties.length : 0),
      0
    );

    if (pctEl) pctEl.textContent = `${pct}%`;
    if (barEl) barEl.style.width = `${pct}%`;
    if (metaEl) metaEl.textContent = `已掌握 ${masteredCount} / ${total} 題 DSE 題目`;
    if (heroBmEl) heroBmEl.textContent = String(bookmarkedCount);
    if (heroTopicsEl) heroTopicsEl.textContent = String(topics.length);
    if (heroDiffEl) heroDiffEl.textContent = String(totalDifficulties);
    if (heroQEl) heroQEl.textContent = String(total);
    if (goToBankBtn) goToBankBtn.textContent = `瀏覽全套 DSE 題庫 (${total} 題)`;
  }

  // ---------- Sidebar Rendering ----------
  function renderSidebar() {
    const container = document.getElementById('sidebarTopics');
    if (!container) return;

    const groups = [
      { key: 'algebra', label: '代數與三角 (Units 01–03)' },
      { key: 'calculus', label: '微積分 (Units 04–08)' },
      { key: 'linear', label: '矩陣與向量 (Units 09–10)' }
    ];

    let html = '';
    groups.forEach(group => {
      const items = topics.filter(t => t.category === group.key);
      html += `<div class="sidebar-group-title">${group.label}</div>`;
      items.forEach(t => {
        const tQuestions = questions.filter(q => q.topicId === t.id);
        const doneCount = tQuestions.filter(q => state.mastered[q.id]).length;
        const allDone = tQuestions.length > 0 && doneCount === tQuestions.length;
        const isActive = state.view === 'topic' && state.topicId === t.id;

        html += `
          <button class="sidebar-item ${isActive ? 'active' : ''}" data-topic="${t.id}">
            <span class="sidebar-num">${t.number}</span>
            <span>${t.title.replace(/\$e\$/g, 'e')}</span>
            <span class="sidebar-done-dot">${allDone ? '✓' : `${doneCount}/${tQuestions.length}`}</span>
          </button>
        `;
      });
    });

    container.innerHTML = html;
    container.querySelectorAll('.sidebar-item').forEach(btn => {
      btn.addEventListener('click', () => {
        openTopic(btn.dataset.topic, state.view === 'topic' && state.topicTab === 'generator' ? 'generator' : 'keypoints');
      });
    });
  }

  function openTopic(topicId, tab = 'keypoints') {
    state.topicId = topicId;
    state.topicTab = tab;
    state.topicYearFilter = 'all';
    saveState();
    switchView('topic');
    renderSidebar();
  }

  // ---------- Dashboard View ----------
  function hydrateProtectedShellCopy() {
    document.title = 'HKDSE M2 數理研習室 | 高中數學延伸部分單元二（代數與微積分）';
    document.getElementById('brandBadge').textContent = 'M2';
    document.getElementById('brandTitle').textContent = 'HKDSE M2 數理研習室';
    document.getElementById('brandSub').textContent = '代數與微積分加密課程平台';

    document.getElementById('heroTag').textContent = 'HKDSE 數學延伸部分單元二 (Algebra & Calculus)';
    document.getElementById('heroTitle').textContent = '系統化攻克 M2：從概念重點、常犯陷阱到 DSE 實戰';
    document.getElementById('heroSubtitle').textContent =
      '涵蓋全港文憑試 M2 十大核心課題，每個單元均設有「課題重點公式」、「考生高危難點與糾錯」及「甲／乙部 DSE 題型詳解」，助你穩奪 5**。';
    document.getElementById('startFirstTopicBtn').textContent = '開始研習：Unit 01 數學歸納法';

    const bp = document.getElementById('examBlueprint');
    if (bp) {
      bp.innerHTML = `
        <div class="blueprint-card">
          <h3>📝 甲部 (Section A · 約 50 分)</h3>
          <p>短題目為主（通常 8–10 題，每題 4–7 分）。必考熱點包括：<strong>數學歸納法、二項式定理、三角恆等式與方程、極限與基本原則求導、基礎積分與簡單矩陣運算</strong>。講求速度與符號零失誤。</p>
        </div>
        <div class="blueprint-card">
          <h3>🎯 乙部 (Section B · 約 50 分)</h3>
          <p>長題目共 4 題（每題 11–14 分）。傳統四大壓軸領域為：<strong>微分的應用（極值／漸近線／變率）、定積分應用（對稱性／面積／旋轉體體積）、三元線性方程組討論、3D 空間向量幾何</strong>。</p>
        </div>
      `;
    }

    const catFilter = document.getElementById('dashboardCategoryFilter');
    if (catFilter) {
      const algCount = topics.filter(t => t.category === 'algebra').length;
      const calcCount = topics.filter(t => t.category === 'calculus').length;
      const linCount = topics.filter(t => t.category === 'linear').length;
      const labels = {
        all: `全部課題 (${topics.length})`,
        algebra: `代數與三角 (${algCount})`,
        calculus: `微積分 (${calcCount})`,
        linear: `矩陣與向量 (${linCount})`
      };
      catFilter.querySelectorAll('.chip').forEach(chip => {
        if (labels[chip.dataset.cat]) chip.textContent = labels[chip.dataset.cat];
      });
    }
  }

  function renderDashboard() {
    const grid = document.getElementById('dashboardTopicsGrid');
    if (!grid) return;

    const filtered = state.dashboardCat === 'all'
      ? topics
      : topics.filter(t => t.category === state.dashboardCat);

    grid.innerHTML = filtered.map(t => {
      const tQuestions = questions.filter(q => q.topicId === t.id);
      const done = tQuestions.filter(q => state.mastered[q.id]).length;
      return `
        <article class="topic-card" data-topic="${t.id}">
          <div class="topic-card-head">
            <span class="unit-badge">UNIT ${t.number}</span>
            <span class="cat-tag">${t.categoryLabel}</span>
          </div>
          <h3>${t.title}</h3>
          <div class="en-sub">${t.enTitle}</div>
          <p>${t.summary}</p>
          <div class="topic-card-foot">
            <span>📘 ${t.keyPoints.length} 重點 · ⚠️ ${t.difficulties.length} 難點 · ✍️ ${tQuestions.length} DSE題</span>
            <strong>${done}/${tQuestions.length} 已掌握</strong>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('.topic-card').forEach(card => {
      card.addEventListener('click', () => openTopic(card.dataset.topic, 'keypoints'));
    });

    renderMath(grid);
  }

  // ---------- Topic Study View ----------
  function renderTopicView() {
    const idx = topics.findIndex(t => t.id === state.topicId);
    const topic = topics[idx >= 0 ? idx : 0];
    if (!topic) return;

    document.getElementById('topicUnitBadge').textContent = `UNIT ${topic.number}`;
    document.getElementById('topicWeightBadge').textContent = topic.dseWeight;
    document.getElementById('topicTitle').innerHTML = topic.title;
    document.getElementById('topicEnTitle').textContent = topic.enTitle;
    document.getElementById('topicSummary').innerHTML = topic.summary;

    document.querySelectorAll('.topic-tab').forEach(tabBtn => {
      tabBtn.classList.toggle('active', tabBtn.dataset.tab === state.topicTab);
    });

    const contentEl = document.getElementById('topicTabContent');
    if (state.topicTab === 'keypoints') {
      contentEl.innerHTML = `
        <div class="concept-grid">
          ${topic.keyPoints.map(kp => `
            <article class="concept-card">
              <div class="concept-head">
                <h3>${kp.title}</h3>
                <span class="concept-badge">${kp.badge}</span>
              </div>
              <p>${kp.content}</p>
              <div class="formula-box">
                ${kp.formulas.map(f => `<div class="formula-line">${f}</div>`).join('')}
              </div>
              <div class="tip-callout"><strong>💡 實戰貼士：</strong>${kp.tip}</div>
            </article>
          `).join('')}
        </div>
      `;
    } else if (state.topicTab === 'difficulties') {
      contentEl.innerHTML = `
        <div class="concept-grid">
          ${topic.difficulties.map(d => `
            <article class="difficulty-card">
              <h3>⚠️ ${d.title}</h3>
              <div class="compare-grid">
                <div class="mistake-box">
                  <h4>❌ 考生常犯錯誤</h4>
                  <p>${d.mistake}</p>
                </div>
                <div class="correction-box">
                  <h4>✅ 正確思維與修正</h4>
                  <p>${d.correction}</p>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      `;
    } else if (state.topicTab === 'generator') {
      const genApi = window.M2QuestionGenerator;
      const tplList = genApi ? genApi.listTemplates(topic.id) : [];
      const activeTpl = genTemplateSelection[topic.id] || 'random';
      if ((!generatedByTopic[topic.id] || generatedByTopic[topic.id].length === 0) && genApi) {
        const firstQ = genApi.generateForTopic(topic.id, activeTpl);
        generatedByTopic[topic.id] = firstQ ? [firstQ] : [];
      }
      const genQs = generatedByTopic[topic.id] || [];

      contentEl.innerHTML = `
        <div class="gen-toolbar">
          <div class="gen-toolbar-info">
            <h3>🎲 Unit ${topic.number} · 隨機試題生成器（參考 HKDSE 評分標準）</h3>
            <p>每次點擊皆會隨機變換參數與題型，並即時生成步驟題解及 HKEAA 風格「M/A」評分準則表。</p>
          </div>
          <div class="gen-controls-row">
            <select id="genTemplateSelect" class="gen-select" aria-label="選擇題型模板">
              <option value="random" ${activeTpl === 'random' ? 'selected' : ''}>全部題型隨機抽取 (${tplList.length} 種)</option>
              ${tplList.map(t => `<option value="${t.key}" ${activeTpl === t.key ? 'selected' : ''}>${t.name}</option>`).join('')}
            </select>
            <button type="button" id="genSingleBtn" class="btn btn-primary">🎲 隨機生成 1 題</button>
            <button type="button" id="genBatchBtn" class="btn btn-outline">📝 生成 3 題小測</button>
            <button type="button" id="genExpandAllBtn" class="btn btn-ghost">全部展開</button>
            <button type="button" id="genCollapseAllBtn" class="btn btn-ghost">全部收合</button>
          </div>
        </div>
        <div id="genQuestionsContainer" class="questions-list">
          ${genQs.length ? genQs.map(q => buildQuestionCardHTML(q, false)).join('') : '<div class="concept-card"><p>暫無可用生成器模板。</p></div>'}
        </div>
      `;

      const tplSel = document.getElementById('genTemplateSelect');
      if (tplSel) {
        tplSel.addEventListener('change', () => {
          genTemplateSelection[topic.id] = tplSel.value;
        });
      }
      const runGenerate = count => {
        if (!genApi) return;
        const chosenTpl = tplSel ? tplSel.value : 'random';
        genTemplateSelection[topic.id] = chosenTpl;
        const batch = [];
        for (let i = 0; i < count; i++) {
          const item = genApi.generateForTopic(topic.id, chosenTpl);
          if (item) batch.push(item);
        }
        generatedByTopic[topic.id] = batch;
        renderTopicView();
      };
      document.getElementById('genSingleBtn').addEventListener('click', () => runGenerate(1));
      document.getElementById('genBatchBtn').addEventListener('click', () => runGenerate(3));
      document.getElementById('genExpandAllBtn').addEventListener('click', () => toggleScopeDrawers('#genQuestionsContainer', true));
      document.getElementById('genCollapseAllBtn').addEventListener('click', () => toggleScopeDrawers('#genQuestionsContainer', false));
      bindQuestionCardEvents(contentEl);
    } else {
      const topicQs = questions
        .filter(q => q.topicId === topic.id)
        .sort((a, b) => {
          const ao = a.isOfficialDse ? 1 : 0;
          const bo = b.isOfficialDse ? 1 : 0;
          if (ao !== bo) return bo - ao;
          const yd = Number(b.dseYear || 0) - Number(a.dseYear || 0);
          if (yd !== 0) return yd;
          return (a.paperQNo || 0) - (b.paperQNo || 0);
        });
      const yearsInTopic = [...new Set(topicQs.map(q => q.dseYear ? String(q.dseYear) : '').filter(Boolean))].sort((a, b) => Number(b) - Number(a));
      const drillCnt = topicQs.filter(q => !q.isOfficialDse).length;
      const activeYear = (state.topicYearFilter && (state.topicYearFilter === 'all' || (state.topicYearFilter === 'drill' && drillCnt > 0) || yearsInTopic.includes(String(state.topicYearFilter))))
        ? String(state.topicYearFilter)
        : 'all';
      const displayedQs = activeYear === 'all'
        ? topicQs
        : activeYear === 'drill'
          ? topicQs.filter(q => !q.isOfficialDse)
          : topicQs.filter(q => String(q.dseYear || '') === activeYear);

      const yearBarHtml = `
        <div class="topic-year-bar">
          <span class="topic-year-label">📅 按相關 DSE 年份篩選本課題實戰題：</span>
          <div class="filter-pills" id="topicYearFilterPills">
            <button class="chip ${activeYear === 'all' ? 'active' : ''}" data-yr="all">全部 (${topicQs.length})</button>
            ${yearsInTopic.map(yr => {
              const cnt = topicQs.filter(q => String(q.dseYear || '') === yr).length;
              return `<button class="chip ${activeYear === yr ? 'active' : ''}" data-yr="${yr}">${yr} DSE (${cnt})</button>`;
            }).join('')}
            ${drillCnt > 0 ? `<button class="chip ${activeYear === 'drill' ? 'active' : ''}" data-yr="drill">精選模擬 (${drillCnt})</button>` : ''}
            <button type="button" class="btn btn-outline btn-xs topic-gen-shortcut" id="jumpToGeneratorBtn">🎲 隨機生成新題</button>
          </div>
        </div>
      `;

      contentEl.innerHTML = `${yearBarHtml}<div class="questions-list">${displayedQs.map(q => buildQuestionCardHTML(q)).join('')}</div>`;
      contentEl.querySelectorAll('#topicYearFilterPills .chip').forEach(btn => {
        btn.addEventListener('click', () => {
          state.topicYearFilter = btn.dataset.yr;
          renderTopicView();
        });
      });
      const jumpGen = document.getElementById('jumpToGeneratorBtn');
      if (jumpGen) {
        jumpGen.addEventListener('click', () => {
          state.topicTab = 'generator';
          saveState();
          renderTopicView();
        });
      }
      bindQuestionCardEvents(contentEl);
    }

    const prevBtn = document.getElementById('prevTopicBtn');
    const nextBtn = document.getElementById('nextTopicBtn');
    const prevTopic = topics[idx - 1];
    const nextTopic = topics[idx + 1];

    prevBtn.disabled = !prevTopic;
    prevBtn.style.opacity = prevTopic ? '1' : '0.45';
    prevBtn.textContent = prevTopic ? `← Unit ${prevTopic.number} ${prevTopic.title.replace(/\$e\$/g, 'e')}` : '已是第一課';
    prevBtn.onclick = prevTopic ? () => openTopic(prevTopic.id, 'keypoints') : null;

    nextBtn.disabled = !nextTopic;
    nextBtn.style.opacity = nextTopic ? '1' : '0.45';
    nextBtn.textContent = nextTopic ? `Unit ${nextTopic.number} ${nextTopic.title.replace(/\$e\$/g, 'e')} →` : '已是最後一課';
    nextBtn.onclick = nextTopic ? () => openTopic(nextTopic.id, 'keypoints') : null;

    renderMath(document.getElementById('view-topic'));
    renderSidebar();
  }

  // ---------- Question Card Builder ----------
  function buildQuestionCardHTML(q, showTopicLink = false) {
    const isMastered = !!state.mastered[q.id];
    const isBookmarked = !!state.bookmarked[q.id];
    const topicObj = topics.find(t => t.id === q.topicId);

    return `
      <article class="question-card ${isMastered ? 'mastered' : ''}" id="card-${q.id}" data-qid="${q.id}">
        <div class="q-header">
          <div class="q-badges">
            <span class="q-code">${q.code}</span>
            ${q.dseYear
              ? `<span class="q-year">📅 ${q.dseYear} DSE</span>`
              : q.isGenerated
                ? `<span class="q-year q-gen-badge">🎲 隨機生成練習</span>`
                : `<span class="q-year q-drill-badge">🎯 精選模擬練習</span>`}
            <span class="q-section">${q.sectionLabel}</span>
            <span class="q-marks">${q.marks} 分</span>
            <span class="q-diff">${({ 1: '基礎', 2: '進階', 3: '挑戰' }[q.difficulty] || String(q.difficulty || '進階'))}</span>
            ${showTopicLink && topicObj ? `<button class="toggle-pill jump-topic-btn" data-topic="${topicObj.id}">Unit ${topicObj.number} ${topicObj.title.replace(/\$e\$/g, 'e')}</button>` : ''}
          </div>
          ${q.isGenerated ? `
            <div class="q-controls">
              <span class="q-gen-ref">📌 ${q.templateRef || '參考 DSE 題型'}</span>
            </div>
          ` : `
            <div class="q-controls">
              <button class="toggle-pill star-btn ${isBookmarked ? 'active-star' : ''}" data-qid="${q.id}">
                ${isBookmarked ? '★ 已收藏' : '☆ 收藏'}
              </button>
              <button class="toggle-pill master-btn ${isMastered ? 'active-master' : ''}" data-qid="${q.id}">
                ${isMastered ? '✓ 已掌握' : '標記掌握'}
              </button>
            </div>
          `}
        </div>
        <h3 class="q-title">${q.title}</h3>
        <div class="q-statement">${q.statement}</div>
        <div class="q-action-row">
          <button class="btn btn-outline toggle-hint-btn" data-qid="${q.id}">💡 顯示解題提示</button>
          ${q.solution ? `<button class="btn btn-primary toggle-sol-btn" data-qid="${q.id}">📖 查看詳細題解</button>` : ''}
          ${q.markingScheme ? `<button class="btn ${q.isGenerated ? 'btn-outline' : 'btn-primary'} toggle-ms-btn" data-qid="${q.id}">📋 ${q.isGenerated ? '參考 DSE 評分準則 (MS)' : '官方評分準則 (MS)'}</button>` : ''}
          ${q.candidatePerformance ? `<button class="btn btn-outline toggle-cp-btn" data-qid="${q.id}">📊 考生表現 (CP)</button>` : ''}
        </div>
        <div class="q-drawer q-hint hidden" id="hint-${q.id}">
          <strong>思路提示：</strong>${q.hint}
        </div>
        ${q.markingScheme ? `
          <div class="q-drawer q-ms hidden" id="ms-${q.id}">
            <div class="q-drawer-head"><strong>📋 ${q.isGenerated ? `參考 HKDSE 評分準則 (${q.code} · ${q.templateRef})` : `HKEAA 官方評分準則與詳解 (${q.code})`}</strong></div>
            ${q.markingScheme}
          </div>
        ` : ''}
        ${q.candidatePerformance ? `
          <div class="q-drawer q-cp hidden" id="cp-${q.id}">
            <div class="q-drawer-head"><strong>📊 HKEAA 考生表現與常犯錯誤分析 (${q.code})</strong></div>
            ${q.candidatePerformance}
          </div>
        ` : ''}
        ${q.solution ? `
          <div class="q-drawer q-solution hidden" id="sol-${q.id}">
            <div><strong>詳細步驟：</strong></div>
            ${q.solution}
            ${q.markingTip ? `<div class="q-marking-tip"><strong>🎯 DSE 評分要點：</strong>${q.markingTip}</div>` : ''}
          </div>
        ` : ''}
      </article>
    `;
  }

  const DRAWER_BUTTON_CONFIG = [
    { sel: '.toggle-hint-btn', prefix: 'hint', drawerCls: 'q-hint', showText: '💡 顯示解題提示', hideText: '💡 隱藏解題提示' },
    { sel: '.toggle-ms-btn', prefix: 'ms', drawerCls: 'q-ms', showText: '📋 官方評分準則 (MS)', hideText: '📋 收合評分準則 (MS)' },
    { sel: '.toggle-cp-btn', prefix: 'cp', drawerCls: 'q-cp', showText: '📊 考生表現 (CP)', hideText: '📊 收合考生表現 (CP)' },
    { sel: '.toggle-sol-btn', prefix: 'sol', drawerCls: 'q-solution', showText: '📖 查看詳細題解', hideText: '📖 收合詳細題解' }
  ];

  function toggleScopeDrawers(containerSel, expand) {
    DRAWER_BUTTON_CONFIG.slice(1).forEach(cfg => {
      document.querySelectorAll(`${containerSel} .${cfg.drawerCls}`).forEach(el => {
        el.classList.toggle('hidden', !expand);
        if (expand) renderMath(el);
      });
      document.querySelectorAll(`${containerSel} ${cfg.sel}`).forEach(btn => {
        if (cfg.prefix === 'ms' && btn.closest('.question-card')?.querySelector('.q-gen-badge')) {
          btn.textContent = expand ? '📋 收合評分準則 (MS)' : '📋 參考 DSE 評分準則 (MS)';
        } else {
          btn.textContent = expand ? cfg.hideText : cfg.showText;
        }
      });
    });
  }

  function bindQuestionCardEvents(scopeEl) {
    DRAWER_BUTTON_CONFIG.forEach(cfg => {
      scopeEl.querySelectorAll(cfg.sel).forEach(btn => {
        btn.addEventListener('click', () => {
          const box = document.getElementById(`${cfg.prefix}-${btn.dataset.qid}`);
          if (!box) return;
          const hidden = box.classList.toggle('hidden');
          if (cfg.prefix === 'ms' && btn.closest('.question-card')?.querySelector('.q-gen-badge')) {
            btn.textContent = hidden ? '📋 參考 DSE 評分準則 (MS)' : cfg.hideText;
          } else {
            btn.textContent = hidden ? cfg.showText : cfg.hideText;
          }
          if (!hidden) renderMath(box);
        });
      });
    });

    scopeEl.querySelectorAll('.master-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.qid;
        state.mastered[qid] = !state.mastered[qid];
        saveState();
        updateProgressUI();
        renderSidebar();
        const card = document.getElementById(`card-${qid}`);
        if (card) card.classList.toggle('mastered', !!state.mastered[qid]);
        btn.classList.toggle('active-master', !!state.mastered[qid]);
        btn.textContent = state.mastered[qid] ? '✓ 已掌握' : '標記掌握';
      });
    });

    scopeEl.querySelectorAll('.star-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.qid;
        state.bookmarked[qid] = !state.bookmarked[qid];
        saveState();
        updateProgressUI();
        btn.classList.toggle('active-star', !!state.bookmarked[qid]);
        btn.textContent = state.bookmarked[qid] ? '★ 已收藏' : '☆ 收藏';
      });
    });

    scopeEl.querySelectorAll('.jump-topic-btn').forEach(btn => {
      btn.addEventListener('click', () => openTopic(btn.dataset.topic, 'keypoints'));
    });
  }

  // ---------- Past Papers Hub & Bank Helpers ----------
  function getSortedDseYears() {
    return [...new Set(questions.map(q => q.dseYear ? String(q.dseYear) : '').filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  }

  function populateYearFilter(forceReset = false) {
    const sel = document.getElementById('filterYear');
    if (!sel) return;
    if (forceReset) {
      sel.innerHTML = '<option value="all">所有 DSE 年份</option>';
    }
    if (sel.options.length > 1) return;
    getSortedDseYears().forEach(yr => {
      const opt = document.createElement('option');
      opt.value = yr;
      opt.textContent = `${yr} HKDSE`;
      sel.appendChild(opt);
    });
  }

  function matchesQuestionStatus(q, statusVal) {
    if (statusVal === 'mastered' && !state.mastered[q.id]) return false;
    if (statusVal === 'unmastered' && state.mastered[q.id]) return false;
    if (statusVal === 'bookmarked' && !state.bookmarked[q.id]) return false;
    return true;
  }

  function renderPastPapersView() {
    const mode = state.ppMode || 'year';
    const officialQs = questions.filter(q => q.isOfficialDse);
    const allYears = [...new Set(officialQs.map(q => q.dseYear ? String(q.dseYear) : '').filter(Boolean))].sort((a, b) => Number(b) - Number(a));
    const fSec = document.getElementById('ppFilterSection').value;
    const fStat = document.getElementById('ppFilterStatus').value;

    document.querySelectorAll('#ppModeTabs button').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.ppMode === mode);
    });

    const baseFiltered = officialQs.filter(q => {
      if (fSec !== 'all' && q.section !== fSec) return false;
      return matchesQuestionStatus(q, fStat);
    });

    const pillsEl = document.getElementById('ppCategoryPills');
    const containerEl = document.getElementById('ppQuestionsContainer');
    let displayedCount = 0;

    if (mode === 'year') {
      const activeYear = (state.ppYear && (state.ppYear === 'all' || allYears.includes(String(state.ppYear)))) ? String(state.ppYear) : 'all';
      pillsEl.innerHTML = `
        <button class="chip ${activeYear === 'all' ? 'active' : ''}" data-pp-val="all">全部年份 (${baseFiltered.length})</button>
        ${allYears.map(yr => {
          const cnt = baseFiltered.filter(q => String(q.dseYear || '') === yr).length;
          return `<button class="chip ${activeYear === yr ? 'active' : ''}" data-pp-val="${yr}">${yr} (${cnt})</button>`;
        }).join('')}
      `;
      pillsEl.querySelectorAll('.chip').forEach(btn => {
        btn.addEventListener('click', () => {
          state.ppYear = btn.dataset.ppVal;
          saveState();
          renderPastPapersView();
        });
      });

      const targetYears = activeYear === 'all' ? allYears : [activeYear];
      const groupsHtml = targetYears.map(yr => {
        const qs = baseFiltered
          .filter(q => String(q.dseYear || '') === yr)
          .sort((a, b) => (a.paperQNo || 0) - (b.paperQNo || 0));
        if (qs.length === 0) return '';
        displayedCount += qs.length;
        const secACnt = qs.filter(q => q.section === 'A').length;
        const secBCnt = qs.filter(q => q.section === 'B').length;
        const totalMarks = qs.reduce((acc, q) => acc + Number(q.marks || 0), 0);
        const unitTags = [...new Set(qs.map(q => {
          const t = topics.find(x => x.id === q.topicId);
          return t ? `Unit ${t.number}` : '';
        }).filter(Boolean))];
        return `
          <div class="pp-group">
            <div class="pp-group-header">
              <h3 class="pp-group-title">📅 ${yr} HKDSE M2</h3>
              <div class="pp-group-meta">
                <span>共 ${qs.length} 題 · ${totalMarks} 分（甲部 ${secACnt} 題 / 乙部 ${secBCnt} 題）</span>
                ${unitTags.map(u => `<span class="pp-meta-chip">${u}</span>`).join('')}
              </div>
            </div>
            <div class="questions-list">${qs.map(q => buildQuestionCardHTML(q, true)).join('')}</div>
          </div>
        `;
      }).join('');

      containerEl.innerHTML = groupsHtml || `<div class="concept-card"><p>目前篩選條件下沒有符合的歷屆試題，請調整篩選器。</p></div>`;
    } else {
      const activeTopic = (state.ppTopic && (state.ppTopic === 'all' || topics.some(t => t.id === state.ppTopic))) ? state.ppTopic : 'all';
      pillsEl.innerHTML = `
        <button class="chip ${activeTopic === 'all' ? 'active' : ''}" data-pp-val="all">全部課題 (${baseFiltered.length})</button>
        ${topics.map(t => {
          const cnt = baseFiltered.filter(q => q.topicId === t.id).length;
          return `<button class="chip ${activeTopic === t.id ? 'active' : ''}" data-pp-val="${t.id}">Unit ${t.number} (${cnt})</button>`;
        }).join('')}
      `;
      pillsEl.querySelectorAll('.chip').forEach(btn => {
        btn.addEventListener('click', () => {
          state.ppTopic = btn.dataset.ppVal;
          saveState();
          renderPastPapersView();
        });
      });

      const targetTopics = activeTopic === 'all' ? topics : topics.filter(t => t.id === activeTopic);
      const groupsHtml = targetTopics.map(t => {
        const qs = baseFiltered
          .filter(q => q.topicId === t.id)
          .sort((a, b) => (Number(b.dseYear || 0) - Number(a.dseYear || 0)) || ((a.paperQNo || 0) - (b.paperQNo || 0)));
        if (qs.length === 0) return '';
        displayedCount += qs.length;
        const yearsCovered = [...new Set(qs.map(q => q.dseYear ? String(q.dseYear) : '').filter(Boolean))].sort((a, b) => Number(b) - Number(a));
        return `
          <div class="pp-group">
            <div class="pp-group-header">
              <h3 class="pp-group-title">📚 Unit ${t.number} · ${t.title.replace(/\$e\$/g, 'e')}</h3>
              <div class="pp-group-meta">
                <span>共 ${qs.length} 題</span>
                ${yearsCovered.map(yr => `<span class="pp-meta-chip">${yr} DSE</span>`).join('')}
              </div>
            </div>
            <div class="questions-list">${qs.map(q => buildQuestionCardHTML(q, false)).join('')}</div>
          </div>
        `;
      }).join('');

      containerEl.innerHTML = groupsHtml || `<div class="concept-card"><p>目前篩選條件下沒有符合的歷屆試題，請調整篩選器。</p></div>`;
    }

    document.getElementById('ppCountLabel').textContent = `顯示 ${displayedCount} / ${officialQs.length} 題歷屆試題`;
    bindQuestionCardEvents(containerEl);
    renderMath(containerEl);
  }

  // ---------- Bank View ----------
  function populateTopicFilter(forceReset = false) {
    const sel = document.getElementById('filterTopic');
    if (!sel) return;
    if (forceReset) {
      sel.innerHTML = '<option value="all">所有課題</option>';
    }
    if (sel.options.length > 1) return;
    topics.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = `Unit ${t.number} · ${t.title.replace(/\$e\$/g, 'e')}`;
      sel.appendChild(opt);
    });
  }

  function renderBankView() {
    populateTopicFilter();
    populateYearFilter();
    const fTopic = document.getElementById('filterTopic').value;
    const fYearEl = document.getElementById('filterYear');
    const fYear = fYearEl ? fYearEl.value : 'all';
    const fSec = document.getElementById('filterSection').value;
    const fDiff = document.getElementById('filterDifficulty').value;
    const fStat = document.getElementById('filterStatus').value;

    const filtered = questions.filter(q => {
      if (fTopic !== 'all' && q.topicId !== fTopic) return false;
      if (fYear !== 'all' && String(q.dseYear || '') !== fYear) return false;
      if (fSec !== 'all' && q.section !== fSec) return false;
      const diffLabel = { 1: '基礎', 2: '進階', 3: '挑戰' }[q.difficulty] || String(q.difficulty || '進階');
      if (fDiff !== 'all' && diffLabel !== fDiff) return false;
      if (!matchesQuestionStatus(q, fStat)) return false;
      return true;
    });

    document.getElementById('bankCountLabel').textContent = `顯示 ${filtered.length} / ${questions.length} 題`;
    const listEl = document.getElementById('bankQuestionsList');

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="concept-card"><p>目前篩選條件下沒有符合的題目，請調整篩選器。</p></div>`;
      return;
    }

    listEl.innerHTML = filtered.map(q => buildQuestionCardHTML(q, true)).join('');
    bindQuestionCardEvents(listEl);
    renderMath(listEl);

    if (state.highlightQuestionId) {
      const target = document.getElementById(`card-${state.highlightQuestionId}`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.style.boxShadow = '0 0 0 3px var(--accent)';
        setTimeout(() => { target.style.boxShadow = ''; }, 2400);
      }
      state.highlightQuestionId = null;
    }
  }

  // ---------- Formula Sheet in Lab View ----------
  function renderFormulaSheet() {
    const grid = document.getElementById('formulaSheetGrid');
    if (!grid || grid.dataset.rendered === '1') return;

    grid.innerHTML = topics.map(t => {
      const allFormulas = t.keyPoints.flatMap(kp => kp.formulas);
      return `
        <article class="formula-card">
          <h4>Unit ${t.number} · ${t.title}</h4>
          ${allFormulas.map(f => `<div class="formula-line">${f}</div>`).join('')}
        </article>
      `;
    }).join('');

    grid.dataset.rendered = '1';
    renderMath(grid);
  }

  // ---------- Interactive Calculus Canvas Visualizer ----------
  const labFunctions = {
    cubic: {
      fn: x => 0.25 * x * x * x - x,
      df: x => 0.75 * x * x - 1,
      d2f: x => 1.5 * x,
      hasAsymptote: false
    },
    trig: {
      fn: x => Math.sin(x) + 0.5 * Math.cos(2 * x),
      df: x => Math.cos(x) - Math.sin(2 * x),
      d2f: x => -Math.sin(x) - 2 * Math.cos(2 * x),
      hasAsymptote: false
    },
    exp: {
      fn: x => 2 * x * Math.exp(-0.3 * x * x),
      df: x => 2 * (1 - 0.6 * x * x) * Math.exp(-0.3 * x * x),
      d2f: x => (0.72 * x * x * x - 3.6 * x) * Math.exp(-0.3 * x * x),
      hasAsymptote: false
    },
    rational: {
      fn: x => Math.abs(x - 1) < 0.04 ? NaN : (x * x + 3) / (x - 1),
      df: x => Math.abs(x - 1) < 0.04 ? NaN : 1 - 4 / ((x - 1) * (x - 1)),
      d2f: x => Math.abs(x - 1) < 0.04 ? NaN : 8 / Math.pow(x - 1, 3),
      hasAsymptote: true,
      asymX: 1
    }
  };

  function drawLabCanvas() {
    const canvas = document.getElementById('calcCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const fnKey = document.getElementById('labFunction').value;
    const x0 = parseFloat(document.getElementById('labX0').value);
    const aRaw = parseFloat(document.getElementById('labA').value);
    const bRaw = parseFloat(document.getElementById('labB').value);
    const a = Math.min(aRaw, bRaw);
    const b = Math.max(aRaw, bRaw);

    document.getElementById('x0Val').textContent = x0.toFixed(1);
    document.getElementById('aVal').textContent = aRaw.toFixed(1);
    document.getElementById('bVal').textContent = bRaw.toFixed(1);

    const model = labFunctions[fnKey];
    const isDark = getSavedTheme() === 'dark';

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const xMin = -4, xMax = 4;
    const yMin = fnKey === 'rational' ? -10 : -3.5;
    const yMax = fnKey === 'rational' ? 12 : 3.5;

    const toPxX = x => ((x - xMin) / (xMax - xMin)) * W;
    const toPxY = y => H - ((y - yMin) / (yMax - yMin)) * H;

    ctx.strokeStyle = isDark ? '#253047' : '#e7e4da';
    ctx.lineWidth = 1;
    for (let gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx++) {
      const px = toPxX(gx);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, H);
      ctx.stroke();
    }
    const yStep = fnKey === 'rational' ? 2 : 1;
    for (let gy = Math.ceil(yMin); gy <= Math.floor(yMax); gy += yStep) {
      const py = toPxY(gy);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(W, py);
      ctx.stroke();
    }

    ctx.strokeStyle = isDark ? '#64748b' : '#475569';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, toPxY(0));
    ctx.lineTo(W, toPxY(0));
    ctx.moveTo(toPxX(0), 0);
    ctx.lineTo(toPxX(0), H);
    ctx.stroke();

    ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
    ctx.font = '11px JetBrains Mono, monospace';
    for (let gx = -3; gx <= 3; gx++) {
      if (gx === 0) continue;
      ctx.fillText(String(gx), toPxX(gx) - 4, toPxY(0) + 14);
    }

    if (model.hasAsymptote) {
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(toPxX(model.asymX), 0);
      ctx.lineTo(toPxX(model.asymX), H);
      ctx.stroke();
      ctx.restore();
    }

    const crossesAsym = model.hasAsymptote && a <= model.asymX && b >= model.asymX;
    let integralSum = 0;
    if (!crossesAsym && b > a) {
      const steps = 160;
      const dx = (b - a) / steps;
      const y0Px = toPxY(0);
      for (let i = 0; i < steps; i++) {
        const xl = a + i * dx;
        const xr = xl + dx;
        const ym = model.fn((xl + xr) / 2);
        if (!Number.isFinite(ym)) continue;
        integralSum += ym * dx;
        const pxL = toPxX(xl);
        const pxR = toPxX(xr);
        const pxY = toPxY(ym);
        ctx.fillStyle = ym >= 0 ? 'rgba(16, 185, 129, 0.28)' : 'rgba(239, 68, 68, 0.28)';
        ctx.fillRect(pxL, Math.min(y0Px, pxY), Math.max(1, pxR - pxL + 0.5), Math.abs(pxY - y0Px));
      }
      if (aRaw > bRaw) integralSum = -integralSum;
    }

    ctx.strokeStyle = isDark ? '#60a5fa' : '#2563eb';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    let penDown = false;
    for (let px = 0; px <= W; px += 2) {
      const x = xMin + (px / W) * (xMax - xMin);
      const y = model.fn(x);
      if (!Number.isFinite(y) || y < yMin - 5 || y > yMax + 5) {
        penDown = false;
        continue;
      }
      const py = toPxY(y);
      if (!penDown) {
        ctx.moveTo(px, py);
        penDown = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    const fx0 = model.fn(x0);
    const dfx0 = model.df(x0);
    const d2fx0 = model.d2f(x0);

    if (Number.isFinite(fx0) && Number.isFinite(dfx0)) {
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const x1 = xMin, x2 = xMax;
      const y1 = fx0 + dfx0 * (x1 - x0);
      const y2 = fx0 + dfx0 * (x2 - x0);
      ctx.moveTo(toPxX(x1), toPxY(y1));
      ctx.lineTo(toPxX(x2), toPxY(y2));
      ctx.stroke();

      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(toPxX(x0), toPxY(fx0), 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    document.getElementById('readFx').textContent = Number.isFinite(fx0) ? fx0.toFixed(3) : '未定義 (漸近線)';
    document.getElementById('readDfx').textContent = Number.isFinite(dfx0) ? dfx0.toFixed(3) : '未定義';
    document.getElementById('readD2fx').textContent = Number.isFinite(d2fx0) ? d2fx0.toFixed(3) : '未定義';
    document.getElementById('readInt').textContent = crossesAsym ? '跨越 x=1 瑕積分' : integralSum.toFixed(3);
  }

  // ---------- Global Search ----------
  function performSearch(query) {
    const q = query.trim().toLowerCase();
    const searchView = document.getElementById('searchResultsView');

    if (!q) {
      searchView.classList.add('hidden');
      document.getElementById(`view-${state.view}`).classList.remove('hidden');
      return;
    }

    ['dashboard', 'topic', 'pastpapers', 'bank', 'lab', 'admin'].forEach(v => {
      const el = document.getElementById(`view-${v}`);
      if (el) el.classList.add('hidden');
    });
    searchView.classList.remove('hidden');
    document.getElementById('searchResultsTitle').textContent = `搜尋：「${query}」`;

    const hits = [];
    topics.forEach(t => {
      if (t.title.toLowerCase().includes(q) || t.enTitle.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q)) {
        hits.push({
          type: `課題 Unit ${t.number}`,
          title: t.title,
          snippet: t.summary,
          action: () => { clearSearch(); openTopic(t.id, 'keypoints'); }
        });
      }
      t.keyPoints.forEach(kp => {
        if (kp.title.toLowerCase().includes(q) || kp.content.toLowerCase().includes(q) || kp.formulas.join(' ').toLowerCase().includes(q)) {
          hits.push({
            type: `重點 · Unit ${t.number}`,
            title: kp.title,
            snippet: kp.content,
            action: () => { clearSearch(); openTopic(t.id, 'keypoints'); }
          });
        }
      });
      t.difficulties.forEach(d => {
        if (d.title.toLowerCase().includes(q) || d.mistake.toLowerCase().includes(q) || d.correction.toLowerCase().includes(q)) {
          hits.push({
            type: `難點陷阱 · Unit ${t.number}`,
            title: d.title,
            snippet: d.mistake,
            action: () => { clearSearch(); openTopic(t.id, 'difficulties'); }
          });
        }
      });
    });

    questions.forEach(item => {
      const text = `${item.code} ${item.dseYear || ''} ${item.title} ${item.statement} ${item.hint}`.toLowerCase();
      if (text.includes(q)) {
        hits.push({
          type: `${item.dseYear ? `${item.dseYear} DSE · ` : 'DSE題 · '}${item.code} (${item.marks}分)`,
          title: item.title,
          snippet: item.hint,
          action: () => {
            clearSearch();
            state.highlightQuestionId = item.id;
            document.getElementById('filterTopic').value = 'all';
            const fy = document.getElementById('filterYear');
            if (fy) fy.value = 'all';
            document.getElementById('filterSection').value = 'all';
            document.getElementById('filterDifficulty').value = 'all';
            document.getElementById('filterStatus').value = 'all';
            switchView('bank');
          }
        });
      }
    });

    const container = document.getElementById('searchResultsContainer');
    if (hits.length === 0) {
      container.innerHTML = `<div class="concept-card"><p>找不到與「${query}」相關的課題、公式或題目。可試搜尋：歸納法、二項式、對數求導、分部積分、King、行列式、叉積。</p></div>`;
      return;
    }

    container.innerHTML = hits.slice(0, 20).map((h, i) => `
      <div class="search-hit" data-hit="${i}">
        <span class="hit-type">${h.type}</span>
        <h4 style="margin: 0.45rem 0 0.25rem;">${h.title}</h4>
        <p style="margin: 0; font-size: 0.88rem; color: var(--text-muted);">${h.snippet}</p>
      </div>
    `).join('');

    container.querySelectorAll('.search-hit').forEach(el => {
      el.addEventListener('click', hits[Number(el.dataset.hit)].action);
    });

    renderMath(container);
  }

  function clearSearch() {
    document.getElementById('globalSearch').value = '';
    document.getElementById('searchResultsView').classList.add('hidden');
    document.getElementById(`view-${state.view}`).classList.remove('hidden');
  }

  // ---------- Teacher Admin Panel ----------
  function showAdminBanner(msg, isError = false) {
    const el = document.getElementById('adminStatusBanner');
    if (!el) return;
    el.textContent = msg;
    el.className = isError ? 'auth-error' : 'admin-status-msg';
    el.classList.remove('hidden');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderAdminView() {
    if (!currentUser || currentUser.role !== 'admin') return;
    const dir = window.M2Auth.getUserDirectory();
    const tbody = document.getElementById('adminUsersBody');
    const resetOverrideBtn = document.getElementById('resetLocalOverrideBtn');
    if (resetOverrideBtn) {
      resetOverrideBtn.classList.toggle('hidden', !window.M2Auth.hasLocalUserOverride());
    }
    if (!tbody) return;

    tbody.innerHTML = (dir.users || []).map(u => {
      const isSelf = u.username.toLowerCase() === currentUser.username.toLowerCase();
      const isResetting = resetTargetUsername === u.username;
      const roleLabel = u.role === 'admin' ? '教師管理員' : '學生';
      const statusHtml = u.enabled !== false
        ? '<span class="status-badge-on">已啟用</span>'
        : '<span class="status-badge-off">已停用</span>';

      return `
        <tr>
          <td><code>${escapeHtml(u.username)}</code>${isSelf ? ' <small>(目前登入)</small>' : ''}</td>
          <td>${escapeHtml(u.displayName || u.username)}</td>
          <td>${roleLabel}</td>
          <td>${statusHtml}</td>
          <td>${u.iterations || 60000}</td>
          <td>
            <div class="admin-actions-cell">
              ${isResetting ? `
                <input type="password" class="reset-pw-input" data-user="${escapeHtml(u.username)}" placeholder="新密碼(>=6位)" style="padding:0.25rem 0.5rem;border:1px solid var(--border);border-radius:6px;width:130px;">
                <button type="button" class="btn btn-primary btn-xs save-pw-btn" data-user="${escapeHtml(u.username)}">儲存</button>
                <button type="button" class="btn btn-ghost btn-xs cancel-pw-btn">取消</button>
              ` : `
                <button type="button" class="btn btn-outline btn-xs trigger-reset-btn" data-user="${escapeHtml(u.username)}">重設密碼</button>
              `}
              ${!isSelf ? `
                <button type="button" class="btn btn-outline btn-xs toggle-enable-btn" data-user="${escapeHtml(u.username)}">
                  ${u.enabled !== false ? '停用' : '啟用'}
                </button>
                <button type="button" class="btn btn-ghost btn-xs delete-user-btn" data-user="${escapeHtml(u.username)}" style="color:var(--danger);">刪除</button>
              ` : ''}
            </div>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.trigger-reset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        resetTargetUsername = btn.dataset.user;
        renderAdminView();
      });
    });

    tbody.querySelectorAll('.cancel-pw-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        resetTargetUsername = null;
        renderAdminView();
      });
    });

    tbody.querySelectorAll('.save-pw-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uname = btn.dataset.user;
        const input = tbody.querySelector(`.reset-pw-input[data-user="${uname}"]`);
        const newPw = input ? input.value : '';
        if (newPw.length < 6) {
          showAdminBanner('新密碼最少需要 6 個字元。', true);
          return;
        }
        try {
          const updatedDir = JSON.parse(JSON.stringify(window.M2Auth.getUserDirectory()));
          const targetIdx = updatedDir.users.findIndex(x => x.username === uname);
          if (targetIdx < 0) return;
          const old = updatedDir.users[targetIdx];
          updatedDir.users[targetIdx] = await window.M2Auth.createWrappedUserRecord(
            currentMvk, old.username, old.displayName, old.role, newPw, old.enabled
          );
          window.M2Auth.saveLocalUserOverride(updatedDir);
          resetTargetUsername = null;
          renderAdminView();
          showAdminBanner(`已更新「${uname}」的加密金鑰！若要套用到線上網站，請點擊右上角下載 auth_users.js 並覆蓋 data/auth_users.js。`);
        } catch (err) {
          showAdminBanner(err.message || '重設密碼失敗。', true);
        }
      });
    });

    tbody.querySelectorAll('.toggle-enable-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const uname = btn.dataset.user;
        const updatedDir = JSON.parse(JSON.stringify(window.M2Auth.getUserDirectory()));
        const u = updatedDir.users.find(x => x.username === uname);
        if (!u) return;
        u.enabled = u.enabled === false;
        window.M2Auth.saveLocalUserOverride(updatedDir);
        renderAdminView();
        showAdminBanner(`已${u.enabled ? '啟用' : '停用'}帳號「${uname}」。別忘了下載更新後的 auth_users.js 上傳覆蓋。`);
      });
    });

    tbody.querySelectorAll('.delete-user-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const uname = btn.dataset.user;
        const updatedDir = JSON.parse(JSON.stringify(window.M2Auth.getUserDirectory()));
        updatedDir.users = updatedDir.users.filter(x => x.username !== uname);
        window.M2Auth.saveLocalUserOverride(updatedDir);
        renderAdminView();
        showAdminBanner(`已移除帳號「${uname}」。請下載 auth_users.js 覆蓋檔案；若要徹底作廢舊密鑰，亦建議本地重編 vault.enc.js。`);
      });
    });
  }

  // ---------- Mobile Sidebar Drawer ----------
  function closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarBackdrop').classList.remove('open');
  }

  // ---------- Protected Workspace Event Wiring ----------
  function initWorkspaceEvents() {
    document.querySelectorAll('.nav-pill').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    document.getElementById('brandHome').addEventListener('click', (e) => {
      e.preventDefault();
      switchView('dashboard');
    });

    document.getElementById('themeToggle').addEventListener('click', () => {
      applyTheme(getSavedTheme() === 'dark' ? 'light' : 'dark');
    });

    document.getElementById('logoutBtn').addEventListener('click', lockAndLogout);

    document.getElementById('sidebarToggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
      document.getElementById('sidebarBackdrop').classList.toggle('open');
    });

    document.getElementById('sidebarBackdrop').addEventListener('click', closeMobileSidebar);

    document.getElementById('startFirstTopicBtn').addEventListener('click', () => {
      openTopic(topics[0] ? topics[0].id : 'pmi', 'keypoints');
    });

    document.getElementById('goToPastPapersBtn').addEventListener('click', () => {
      switchView('pastpapers');
    });

    document.getElementById('goToBankBtn').addEventListener('click', () => {
      switchView('bank');
    });

    document.querySelectorAll('#ppModeTabs button').forEach(btn => {
      btn.addEventListener('click', () => {
        state.ppMode = btn.dataset.ppMode;
        saveState();
        renderPastPapersView();
      });
    });

    ['ppFilterSection', 'ppFilterStatus'].forEach(id => {
      document.getElementById(id).addEventListener('change', renderPastPapersView);
    });

    document.getElementById('expandAllPastPapersBtn').addEventListener('click', () => {
      toggleScopeDrawers('#ppQuestionsContainer', true);
    });

    document.getElementById('collapseAllPastPapersBtn').addEventListener('click', () => {
      toggleScopeDrawers('#ppQuestionsContainer', false);
    });

    document.getElementById('dashboardCategoryFilter').querySelectorAll('.chip').forEach(chip => {
      chip.addEventListener('click', () => {
        state.dashboardCat = chip.dataset.cat;
        document.querySelectorAll('#dashboardCategoryFilter .chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        renderDashboard();
      });
    });

    document.querySelectorAll('.topic-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        state.topicTab = btn.dataset.tab;
        saveState();
        renderTopicView();
      });
    });

    ['filterTopic', 'filterYear', 'filterSection', 'filterDifficulty', 'filterStatus'].forEach(id => {
      document.getElementById(id).addEventListener('change', renderBankView);
    });

    document.getElementById('expandAllSolutionsBtn').addEventListener('click', () => {
      toggleScopeDrawers('#bankQuestionsList', true);
    });

    document.getElementById('collapseAllSolutionsBtn').addEventListener('click', () => {
      toggleScopeDrawers('#bankQuestionsList', false);
    });

    document.getElementById('randomQuestionBtn').addEventListener('click', () => {
      const pool = questions.filter(q => !state.mastered[q.id]);
      const source = pool.length > 0 ? pool : questions;
      const pick = source[Math.floor(Math.random() * source.length)];
      if (pick) {
        state.highlightQuestionId = pick.id;
        populateTopicFilter();
        document.getElementById('filterTopic').value = 'all';
        document.getElementById('filterSection').value = 'all';
        document.getElementById('filterDifficulty').value = 'all';
        document.getElementById('filterStatus').value = 'all';
        switchView('bank');
      }
    });

    document.getElementById('globalSearch').addEventListener('input', (e) => {
      performSearch(e.target.value);
    });

    document.getElementById('clearSearchBtn').addEventListener('click', clearSearch);

    ['labFunction', 'labX0', 'labA', 'labB'].forEach(id => {
      document.getElementById(id).addEventListener('input', drawLabCanvas);
    });

    document.getElementById('printFormulaBtn').addEventListener('click', () => window.print());

    // Admin form events
    const addUserForm = document.getElementById('addUserForm');
    if (addUserForm) {
      addUserForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!currentUser || currentUser.role !== 'admin' || !currentMvk) return;
        const uname = document.getElementById('newUsername').value.trim().toLowerCase();
        const dname = document.getElementById('newDisplayName').value.trim();
        const role = document.getElementById('newUserRole').value;
        const pw = document.getElementById('newUserPassword').value;

        try {
          const updatedDir = JSON.parse(JSON.stringify(window.M2Auth.getUserDirectory()));
          if (updatedDir.users.some(u => u.username.toLowerCase() === uname)) {
            showAdminBanner(`帳號「${uname}」已存在，請使用不同帳號名稱或直接於下表重設密碼。`, true);
            return;
          }
          const rec = await window.M2Auth.createWrappedUserRecord(currentMvk, uname, dname, role, pw, true);
          updatedDir.users.push(rec);
          window.M2Auth.saveLocalUserOverride(updatedDir);
          addUserForm.reset();
          renderAdminView();
          showAdminBanner(`已新增帳號「${uname}」並完成金鑰加密！請記得點擊右上角下載 auth_users.js 覆蓋網站檔案。`);
        } catch (err) {
          showAdminBanner(err.message || '新增帳號失敗。', true);
        }
      });
    }

    const exportBtn = document.getElementById('exportAuthUsersBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const jsText = window.M2Auth.serializeAuthUsersJs(window.M2Auth.getUserDirectory());
        const blob = new Blob([jsText], { type: 'application/javascript;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'auth_users.js';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showAdminBanner('已下載最新的 auth_users.js！請將它放入網站的 data/auth_users.js（若使用 dist/ 部署亦請一併替換）。');
      });
    }

    const resetOverrideBtn = document.getElementById('resetLocalOverrideBtn');
    if (resetOverrideBtn) {
      resetOverrideBtn.addEventListener('click', () => {
        window.M2Auth.clearLocalUserOverride();
        renderAdminView();
        showAdminBanner('已清除本機暫存帳號改動，目前顯示的是 data/auth_users.js 檔案內容。');
      });
    }
  }

  // ---------- Boot & Lock Lifecycle ----------
  function bootUnlockedCourse(authResult) {
    const { vaultData, sessionUser, mvk } = authResult;
    topics = Array.isArray(vaultData.topics) ? vaultData.topics : [];
    questions = Array.isArray(vaultData.questions) ? vaultData.questions : [];
    currentUser = sessionUser;
    currentMvk = mvk;
    resetTargetUsername = null;

    state = loadState(currentUser.username);

    document.getElementById('authGate').classList.add('hidden');
    document.getElementById('protectedApp').classList.remove('hidden');

    document.getElementById('userDisplayName').textContent = currentUser.displayName;
    document.getElementById('userRoleTag').textContent = currentUser.role === 'admin' ? '教師管理員' : '學生';
    document.getElementById('adminNavBtn').classList.toggle('hidden', currentUser.role !== 'admin');

    hydrateProtectedShellCopy();
    populateTopicFilter(true);
    populateYearFilter(true);
    const formulaGrid = document.getElementById('formulaSheetGrid');
    if (formulaGrid) formulaGrid.dataset.rendered = '0';

    if (!eventsInitialized) {
      initWorkspaceEvents();
      eventsInitialized = true;
    }

    updateProgressUI();
    renderSidebar();
    switchView('dashboard');
    renderMath(document.body);
  }

  function lockAndLogout() {
    window.M2Auth.clearSession();
    topics = [];
    questions = [];
    generatedByTopic = {};
    genTemplateSelection = {};
    currentUser = null;
    if (currentMvk) {
      currentMvk.fill(0);
      currentMvk = null;
    }
    resetTargetUsername = null;

    ['sidebarTopics', 'dashboardTopicsGrid', 'topicTabContent', 'ppCategoryPills', 'ppQuestionsContainer',
      'bankQuestionsList', 'formulaSheetGrid', 'searchResultsContainer', 'adminUsersBody', 'examBlueprint'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = '';
    });

    document.title = '私人學習平台 · Private Access';
    document.getElementById('adminNavBtn').classList.add('hidden');
    document.getElementById('protectedApp').classList.add('hidden');
    document.getElementById('authGate').classList.remove('hidden');

    const pwInput = document.getElementById('loginPassword');
    const errBox = document.getElementById('authErrorBox');
    if (pwInput) pwInput.value = '';
    if (errBox) {
      errBox.textContent = '';
      errBox.classList.add('hidden');
    }
  }

  function initAuthGate() {
    applyTheme(getSavedTheme());

    const authThemeBtn = document.getElementById('authThemeToggle');
    if (authThemeBtn) {
      authThemeBtn.addEventListener('click', () => {
        applyTheme(getSavedTheme() === 'dark' ? 'light' : 'dark');
      });
    }

    const eyeBtn = document.getElementById('togglePwVisibility');
    const pwInput = document.getElementById('loginPassword');
    if (eyeBtn && pwInput) {
      eyeBtn.addEventListener('click', () => {
        const show = pwInput.type === 'password';
        pwInput.type = show ? 'text' : 'password';
        eyeBtn.textContent = show ? '🙈' : '👁️';
      });
    }

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('authErrorBox');
        const submitBtn = document.getElementById('loginSubmitBtn');
        const uname = document.getElementById('loginUsername').value;
        const pw = document.getElementById('loginPassword').value;

        errBox.classList.add('hidden');
        submitBtn.disabled = true;
        submitBtn.textContent = '⏳ 正在衍生金鑰並解密課程…';

        // Allow UI paint before synchronous PBKDF2 loop if running under file://
        await new Promise(r => setTimeout(r, 20));

        try {
          const authResult = await window.M2Auth.unlockWithCredentials(uname, pw);
          document.getElementById('loginPassword').value = '';
          bootUnlockedCourse(authResult);
        } catch (err) {
          errBox.textContent = err.message || '登入失敗，請檢查帳號與密碼。';
          errBox.classList.remove('hidden');
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = '🔓 驗證並解密課程內容';
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initAuthGate();
    const restored = window.M2Auth && window.M2Auth.restoreSessionIfUnlocked();
    if (restored) {
      bootUnlockedCourse(restored);
    }
  });

  window.addEventListener('load', () => {
    if (currentUser) {
      renderMath(document.body);
    }
  });
})();
