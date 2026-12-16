// HKDSE M2 數理研習室 - Encrypted Portal & Main Application Logic
(function () {
  'use strict';

  const THEME_KEY = 'hkdse_m2_theme_v1';
  const GH_CFG_KEY = 'hkdse_m2_gh_publish_v1';
  const stateKeyFor = uname => `hkdse_m2_state_v2_${String(uname || 'guest').toLowerCase()}`;

  let topics = [];
  let questions = [];
  let vaultEn = { topics: {}, questions: {}, pastPapers: {} };
  let assessmentDefault = null;
  let assessmentData = null;
  let assessDraft = null;
  let assessEditorOpen = false;
  let currentUser = null;
  let currentMvk = null;
  let eventsInitialized = false;
  let resetTargetUsername = null;
  let generatedByTopic = {};
  let genTemplateSelection = {};

  function currentLang() {
    return window.M2_I18N ? window.M2_I18N.getLang() : 'zh';
  }

  function i18nT(key, vars) {
    return window.M2_I18N ? window.M2_I18N.t(key, vars) : key;
  }

  function translateDiffLabel(diffVal) {
    const raw = { 1: '基礎', 2: '進階', 3: '挑戰' }[diffVal] || String(diffVal || '進階');
    if (raw === '基礎' || raw === 'Foundation') return i18nT('diffBase');
    if (raw === '挑戰' || raw === 'Challenging') return i18nT('diffHard');
    return i18nT('diffInter');
  }

  function tTopic(topicObj) {
    if (!topicObj || currentLang() !== 'en') return topicObj;
    const ov = vaultEn && vaultEn.topics ? vaultEn.topics[topicObj.id] : null;
    if (!ov) return topicObj;
    return {
      ...topicObj,
      categoryLabel: ov.categoryLabel || topicObj.categoryLabel,
      title: ov.title || topicObj.title,
      dseWeight: ov.dseWeight || topicObj.dseWeight,
      summary: ov.summary || topicObj.summary,
      keyPoints: (topicObj.keyPoints || []).map((kp, idx) => {
        const kpEn = ov.keyPoints && ov.keyPoints[idx];
        return kpEn ? { ...kp, ...kpEn } : kp;
      }),
      difficulties: (topicObj.difficulties || []).map((d, idx) => {
        const dEn = ov.difficulties && ov.difficulties[idx];
        return dEn ? { ...d, ...dEn } : d;
      })
    };
  }

  function tQuestion(q) {
    if (!q || currentLang() !== 'en') return q;
    if (q.isGenerated && q.en) {
      return { ...q, ...q.en };
    }
    const ov = q.isOfficialDse
      ? (vaultEn && vaultEn.pastPapers ? vaultEn.pastPapers[q.id] : null)
      : (vaultEn && vaultEn.questions ? vaultEn.questions[q.id] : null);
    const secLabel = (ov && ov.sectionLabel) || (q.section === 'A' ? i18nT('secALabel') : i18nT('secBLabel'));
    const diffLabel = (ov && ov.difficulty) || translateDiffLabel(q.difficulty);
    return {
      ...q,
      ...(ov || {}),
      sectionLabel: secLabel,
      difficulty: diffLabel
    };
  }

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

    ['dashboard', 'topic', 'pastpapers', 'assessments', 'bank', 'lab', 'admin'].forEach(v => {
      const el = document.getElementById(`view-${v}`);
      if (el) el.classList.toggle('hidden', v !== viewName);
    });

    document.querySelectorAll('.nav-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });

    if (viewName === 'dashboard') renderDashboard();
    if (viewName === 'topic') renderTopicView();
    if (viewName === 'pastpapers') renderPastPapersView();
    if (viewName === 'assessments') renderAssessmentsView();
    if (viewName === 'bank') renderBankView();
    if (viewName === 'lab') {
      renderFormulaSheet();
      drawLabCanvas();
      renderMath(document.getElementById('view-lab'));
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
    if (metaEl) metaEl.textContent = i18nT('overallMeta', { done: masteredCount, total });
    if (heroBmEl) heroBmEl.textContent = String(bookmarkedCount);
    if (heroTopicsEl) heroTopicsEl.textContent = String(topics.length);
    if (heroDiffEl) heroDiffEl.textContent = String(totalDifficulties);
    if (heroQEl) heroQEl.textContent = String(total);
    if (goToBankBtn) goToBankBtn.textContent = currentLang() === 'en' ? `${i18nT('goToBankBtn')} (${total})` : `瀏覽全套 DSE 題庫 (${total} 題)`;
  }

  // ---------- Sidebar Rendering ----------
  function renderSidebar() {
    const container = document.getElementById('sidebarTopics');
    if (!container) return;

    const groups = [
      { key: 'algebra', label: `${i18nT('catAlgebra')} (Units 01–03)` },
      { key: 'calculus', label: `${i18nT('catCalculus')} (Units 04–08)` },
      { key: 'linear', label: `${i18nT('catLinear')} (Units 09–10)` }
    ];

    let html = '';
    groups.forEach(group => {
      const items = topics.filter(t => t.category === group.key);
      html += `<div class="sidebar-group-title">${group.label}</div>`;
      items.forEach(rawT => {
        const t = tTopic(rawT);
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

  // ---------- Static Localization & Language Switch ----------
  function setSelOptText(sel, val, text) {
    if (!sel) return;
    const opt = Array.from(sel.options).find(o => o.value === val);
    if (opt) opt.textContent = text;
  }

  function applyStaticTranslations() {
    if (!window.M2_I18N) return;
    document.documentElement.lang = i18nT('htmlLang');

    const authLangBtn = document.getElementById('authLangToggle');
    const appLangBtn = document.getElementById('langToggle');
    [authLangBtn, appLangBtn].forEach(btn => {
      if (btn) {
        btn.textContent = i18nT('langBtnLabel');
        btn.title = i18nT('langBtnTitle');
      }
    });

    // Auth Gate
    if (!currentUser) {
      document.title = i18nT('authPageTitle');
    }
    const authSchoolEl = document.getElementById('authSchoolName');
    if (authSchoolEl) authSchoolEl.textContent = i18nT('authSchoolName');
    const authPortalEl = document.getElementById('authPortalTitle');
    if (authPortalEl) authPortalEl.textContent = i18nT('authTitle');
    const lblUser = document.querySelector('label[for="loginUsername"]');
    if (lblUser) lblUser.textContent = i18nT('loginUserLabel');
    const inpUser = document.getElementById('loginUsername');
    if (inpUser) inpUser.placeholder = i18nT('loginUserPh');
    const lblPw = document.querySelector('label[for="loginPassword"]');
    if (lblPw) lblPw.textContent = i18nT('loginPwLabel');
    const inpPw = document.getElementById('loginPassword');
    if (inpPw) inpPw.placeholder = i18nT('loginPwPh');
    const eyeBtn = document.getElementById('togglePwVisibility');
    if (eyeBtn) eyeBtn.setAttribute('aria-label', i18nT('togglePwAria'));
    const submitBtn = document.getElementById('loginSubmitBtn');
    if (submitBtn && !submitBtn.disabled) submitBtn.textContent = i18nT('loginSubmitBtn');
    const authFootnote = document.querySelector('#authGate .auth-footnote');
    if (authFootnote) authFootnote.textContent = i18nT('authFootnote');
    const authThemeBtn = document.getElementById('authThemeToggle');
    if (authThemeBtn) {
      authThemeBtn.title = i18nT('themeToggleTitle');
      authThemeBtn.setAttribute('aria-label', i18nT('themeToggleTitle'));
    }

    // Protected App Shell
    const navMap = {
      dashboard: 'navDashboard',
      topic: 'navTopic',
      pastpapers: 'navPastPapers',
      assessments: 'navAssessments',
      bank: 'navBank',
      lab: 'navLab',
      admin: 'navAdmin'
    };
    document.querySelectorAll('.main-nav .nav-pill').forEach(btn => {
      const k = navMap[btn.dataset.view];
      if (k) btn.textContent = i18nT(k);
    });
    const searchInput = document.getElementById('globalSearch');
    if (searchInput) searchInput.placeholder = i18nT('searchPh');
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
      themeToggle.title = i18nT('themeToggleTitle');
      themeToggle.setAttribute('aria-label', i18nT('themeToggleTitle'));
    }
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.textContent = i18nT('logoutBtn');
      logoutBtn.title = i18nT('logoutTitle');
    }
    if (currentUser) {
      const roleTag = document.getElementById('userRoleTag');
      if (roleTag) roleTag.textContent = currentUser.role === 'admin' ? i18nT('roleAdmin') : i18nT('roleStudent');
    }
    const progLbl = document.querySelector('.sidebar-progress .progress-label');
    if (progLbl) progLbl.textContent = i18nT('sidebarProgressLabel');
    const randBtn = document.getElementById('randomQuestionBtn');
    if (randBtn) randBtn.textContent = i18nT('randomQuestionBtn');

    // Search banner
    const searchEyebrow = document.querySelector('#searchResultsView .eyebrow');
    if (searchEyebrow) searchEyebrow.textContent = i18nT('searchEyebrow');
    const clearSearchEl = document.getElementById('clearSearchBtn');
    if (clearSearchEl) clearSearchEl.textContent = i18nT('clearSearchBtn');

    // Dashboard static labels
    const statLabels = ['statTopics', 'statDiff', 'statQuestions', 'statBookmarked'];
    document.querySelectorAll('#view-dashboard .hero-stats .stat-label').forEach((el, idx) => {
      if (statLabels[idx]) el.textContent = i18nT(statLabels[idx]);
    });
    const goToPpBtn = document.getElementById('goToPastPapersBtn');
    if (goToPpBtn) goToPpBtn.textContent = i18nT('goToPastPapersBtn');
    const roadmapH2 = document.querySelector('#view-dashboard .section-header h2');
    if (roadmapH2) roadmapH2.textContent = i18nT('roadmapTitle');

    // Topic Tabs
    const tabMap = { keypoints: 'tabKeypoints', difficulties: 'tabDifficulties', questions: 'tabQuestions', generator: 'tabGenerator' };
    document.querySelectorAll('#view-topic .topic-tab').forEach(btn => {
      if (tabMap[btn.dataset.tab]) btn.textContent = i18nT(tabMap[btn.dataset.tab]);
    });

    // Past Papers Hub controls
    const ppH2 = document.querySelector('#view-pastpapers h2');
    if (ppH2) ppH2.textContent = i18nT('ppTitle');
    const expPp = document.getElementById('expandAllPastPapersBtn');
    if (expPp) expPp.textContent = i18nT('expandAllSol');
    const colPp = document.getElementById('collapseAllPastPapersBtn');
    if (colPp) colPp.textContent = i18nT('collapseAllSol');
    const ppYrBtn = document.querySelector('#ppModeTabs button[data-pp-mode="year"]');
    if (ppYrBtn) ppYrBtn.textContent = i18nT('ppModeYear');
    const ppTopBtn = document.querySelector('#ppModeTabs button[data-pp-mode="topic"]');
    if (ppTopBtn) ppTopBtn.textContent = i18nT('ppModeTopic');
    const ppSec = document.getElementById('ppFilterSection');
    setSelOptText(ppSec, 'all', i18nT('filterSecAll'));
    setSelOptText(ppSec, 'A', i18nT('filterSecA'));
    setSelOptText(ppSec, 'B', i18nT('filterSecB'));
    const ppStat = document.getElementById('ppFilterStatus');
    setSelOptText(ppStat, 'all', i18nT('filterStatAll'));
    setSelOptText(ppStat, 'unmastered', i18nT('filterStatUnmastered'));
    setSelOptText(ppStat, 'mastered', i18nT('filterStatMastered'));
    setSelOptText(ppStat, 'bookmarked', i18nT('filterStatBookmarked'));

    // Bank controls
    const bankH2 = document.querySelector('#view-bank h2');
    if (bankH2) bankH2.textContent = i18nT('bankTitle');
    const expBank = document.getElementById('expandAllSolutionsBtn');
    if (expBank) expBank.textContent = i18nT('expandAllSol');
    const colBank = document.getElementById('collapseAllSolutionsBtn');
    if (colBank) colBank.textContent = i18nT('collapseAllSol');
    const fSec = document.getElementById('filterSection');
    setSelOptText(fSec, 'all', i18nT('filterSecAll'));
    setSelOptText(fSec, 'A', i18nT('filterSecA'));
    setSelOptText(fSec, 'B', i18nT('filterSecB'));
    const fDiff = document.getElementById('filterDifficulty');
    setSelOptText(fDiff, 'all', i18nT('bankAllDiff'));
    setSelOptText(fDiff, '基礎', i18nT('diffBase'));
    setSelOptText(fDiff, '進階', i18nT('diffInter'));
    setSelOptText(fDiff, '挑戰', i18nT('diffHard'));
    const fStat = document.getElementById('filterStatus');
    setSelOptText(fStat, 'all', i18nT('filterStatAll'));
    setSelOptText(fStat, 'unmastered', i18nT('filterStatUnmastered'));
    setSelOptText(fStat, 'mastered', i18nT('filterStatMastered'));
    setSelOptText(fStat, 'bookmarked', i18nT('filterStatBookmarked'));

    // Lab & Formulas
    const labH2 = document.querySelector('#view-lab > .section-header h2');
    if (labH2) labH2.textContent = i18nT('labTitle');
    const labCtrlH3 = document.querySelector('#view-lab .lab-controls h3');
    if (labCtrlH3) labCtrlH3.textContent = i18nT('labExplorerTitle');
    const labDesc = document.querySelector('#view-lab .lab-desc');
    if (labDesc) labDesc.textContent = i18nT('labExplorerDesc');
    const lblLabFn = document.querySelector('label[for="labFunction"]');
    if (lblLabFn) lblLabFn.textContent = i18nT('labFnLabel');
    const labFnSel = document.getElementById('labFunction');
    setSelOptText(labFnSel, 'cubic', i18nT('labOptCubic'));
    setSelOptText(labFnSel, 'trig', i18nT('labOptTrig'));
    setSelOptText(labFnSel, 'exp', i18nT('labOptExp'));
    setSelOptText(labFnSel, 'rational', i18nT('labOptRat'));
    const labPairs = [
      ['labX0Text', 'labX0Label'],
      ['labAText', 'labALabel'],
      ['labBText', 'labBLabel'],
      ['readFxLabel', 'readFxLabel'],
      ['readDfxLabel', 'readDfxLabel'],
      ['readD2fxLabel', 'readD2fxLabel'],
      ['readIntLabel', 'readIntLabel'],
      ['legendFnText', 'legendFn'],
      ['legendTanText', 'legendTan'],
      ['legendPosText', 'legendPos'],
      ['legendNegText', 'legendNeg']
    ];
    labPairs.forEach(([id, k]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = i18nT(k);
    });
    const formulaH3 = document.querySelector('#view-lab .formula-sheet-section h3');
    if (formulaH3) formulaH3.textContent = i18nT('formulaTitle');
    const printBtn = document.getElementById('printFormulaBtn');
    if (printBtn) printBtn.textContent = i18nT('printFormulaBtn');

    // Admin
    const adminH2 = document.querySelector('#view-admin > .section-header h2');
    if (adminH2) adminH2.textContent = i18nT('adminTitle');
    const expAuthBtn = document.getElementById('exportAuthUsersBtn');
    if (expAuthBtn) expAuthBtn.textContent = i18nT('adminExportBtn');
    const rstOvBtn = document.getElementById('resetLocalOverrideBtn');
    if (rstOvBtn) rstOvBtn.textContent = i18nT('adminResetOverrideBtn');
    const adminNotice = document.querySelector('#view-admin .admin-notice');
    if (adminNotice) adminNotice.innerHTML = i18nT('adminNoticeHtml');
    const adminCardsH3 = document.querySelectorAll('#view-admin .admin-card h3');
    if (adminCardsH3[0]) adminCardsH3[0].textContent = i18nT('adminCreateTitle');
    if (adminCardsH3[1]) adminCardsH3[1].textContent = i18nT('adminListTitle');
    const lblNewU = document.querySelector('label[for="newUsername"]');
    if (lblNewU) lblNewU.textContent = i18nT('adminUserLabel');
    const inpNewU = document.getElementById('newUsername');
    if (inpNewU) inpNewU.placeholder = i18nT('adminUserPh');
    const lblNewD = document.querySelector('label[for="newDisplayName"]');
    if (lblNewD) lblNewD.textContent = i18nT('adminDispLabel');
    const inpNewD = document.getElementById('newDisplayName');
    if (inpNewD) inpNewD.placeholder = i18nT('adminDispPh');
    const lblNewR = document.querySelector('label[for="newUserRole"]');
    if (lblNewR) lblNewR.textContent = i18nT('adminRoleLabel');
    const selNewR = document.getElementById('newUserRole');
    setSelOptText(selNewR, 'student', i18nT('adminRoleStu'));
    setSelOptText(selNewR, 'admin', i18nT('adminRoleAdm'));
    const lblNewPw = document.querySelector('label[for="newUserPassword"]');
    if (lblNewPw) lblNewPw.textContent = i18nT('adminPwLabel');
    const inpNewPw = document.getElementById('newUserPassword');
    if (inpNewPw) inpNewPw.placeholder = i18nT('adminPwPh');
    const addSubmitBtn = document.querySelector('#addUserForm button[type="submit"]');
    if (addSubmitBtn) addSubmitBtn.textContent = i18nT('adminCreateBtn');
    const thKeys = ['thUser', 'thDisp', 'thRole', 'thStatus', 'thIter', 'thAction'];
    document.querySelectorAll('#view-admin .admin-table thead th').forEach((th, idx) => {
      if (thKeys[idx]) th.textContent = i18nT(thKeys[idx]);
    });

    // Assessments View static headings
    const assessTitleEl = document.getElementById('assessPageTitle');
    if (assessTitleEl) assessTitleEl.textContent = i18nT('assessTitle');
    const assessDurEl = document.getElementById('assessDurHeading');
    if (assessDurEl) assessDurEl.textContent = i18nT('assessDurHeading');
    const assessScopeEl = document.getElementById('assessScopeHeading');
    if (assessScopeEl) assessScopeEl.textContent = i18nT('assessScopeHeading');
    const toggleAssessBtn = document.getElementById('toggleAssessEditorBtn');
    if (toggleAssessBtn) {
      toggleAssessBtn.textContent = i18nT(assessEditorOpen ? 'assessBtnEditClose' : 'assessBtnEditOpen');
    }
  }

  function toggleLanguage() {
    if (!window.M2_I18N) return;
    const next = currentLang() === 'en' ? 'zh' : 'en';
    window.M2_I18N.setLang(next);
    applyStaticTranslations();
    if (!currentUser) return;

    hydrateProtectedShellCopy();
    updateProgressUI();
    renderSidebar();
    if (state.view !== 'dashboard') renderDashboard();

    // Preserve active topic/year filters while updating labels
    const fTopicEl = document.getElementById('filterTopic');
    const savedTopic = fTopicEl ? fTopicEl.value : 'all';
    const fYearEl = document.getElementById('filterYear');
    const savedYear = fYearEl ? fYearEl.value : 'all';
    populateTopicFilter(true);
    populateYearFilter(true);
    if (fTopicEl) fTopicEl.value = savedTopic;
    if (fYearEl) fYearEl.value = savedYear;

    const formulaGrid = document.getElementById('formulaSheetGrid');
    if (formulaGrid) formulaGrid.dataset.rendered = '0';

    const searchInput = document.getElementById('globalSearch');
    const searchView = document.getElementById('searchResultsView');
    if (searchInput && searchView && !searchView.classList.contains('hidden') && searchInput.value.trim()) {
      performSearch(searchInput.value);
    } else if (state.view === 'dashboard') {
      renderDashboard();
    } else if (state.view === 'topic') {
      renderTopicView();
    } else if (state.view === 'pastpapers') {
      renderPastPapersView();
    } else if (state.view === 'assessments') {
      if (assessEditorOpen && assessDraft) syncDraftFromDom();
      renderAssessmentsView();
    } else if (state.view === 'bank') {
      renderBankView();
    } else if (state.view === 'lab') {
      renderFormulaSheet();
      drawLabCanvas();
      renderMath(document.getElementById('view-lab'));
    } else if (state.view === 'admin') {
      renderAdminView();
    }
  }

  // ---------- Dashboard View ----------
  function hydrateProtectedShellCopy() {
    document.title = i18nT('appPageTitle');
    document.getElementById('brandBadge').textContent = 'M2';
    document.getElementById('brandTitle').textContent = i18nT('brandTitle');
    document.getElementById('brandSub').textContent = i18nT('brandSub');

    document.getElementById('heroTag').textContent = i18nT('heroTag');
    document.getElementById('heroTitle').textContent = i18nT('heroTitle');
    document.getElementById('heroSubtitle').textContent = i18nT('heroSubtitle');
    document.getElementById('startFirstTopicBtn').textContent = i18nT('startFirstTopicBtn');

    const bp = document.getElementById('examBlueprint');
    if (bp) {
      bp.innerHTML = `
        <div class="blueprint-card">
          <h3>${i18nT('bpSecATitle')}</h3>
          <p>${i18nT('bpSecADesc')}</p>
        </div>
        <div class="blueprint-card">
          <h3>${i18nT('bpSecBTitle')}</h3>
          <p>${i18nT('bpSecBDesc')}</p>
        </div>
      `;
    }

    const catFilter = document.getElementById('dashboardCategoryFilter');
    if (catFilter) {
      const algCount = topics.filter(t => t.category === 'algebra').length;
      const calcCount = topics.filter(t => t.category === 'calculus').length;
      const linCount = topics.filter(t => t.category === 'linear').length;
      const labels = {
        all: i18nT('catAllCount', { n: topics.length }),
        algebra: i18nT('catAlgCount', { n: algCount }),
        calculus: i18nT('catCalcCount', { n: calcCount }),
        linear: i18nT('catLinCount', { n: linCount })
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

    grid.innerHTML = filtered.map(rawT => {
      const t = tTopic(rawT);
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
            <span>${i18nT('cardFoot', { kp: t.keyPoints.length, diff: t.difficulties.length, qs: tQuestions.length })}</span>
            <strong>${i18nT('cardDone', { done, total: tQuestions.length })}</strong>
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
    const topic = tTopic(topics[idx >= 0 ? idx : 0]);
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
              <div class="tip-callout"><strong>💡 ${i18nT('practTip')}</strong>${kp.tip}</div>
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
                  <h4>${i18nT('mistakeTitle')}</h4>
                  <p>${d.mistake}</p>
                </div>
                <div class="correction-box">
                  <h4>${i18nT('correctionTitle')}</h4>
                  <p>${d.correction}</p>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      `;
    } else if (state.topicTab === 'generator') {
      const genApi = window.M2QuestionGenerator;
      const tplList = genApi ? genApi.listTemplates(topic.id, currentLang()) : [];
      const activeTpl = genTemplateSelection[topic.id] || 'random';
      if ((!generatedByTopic[topic.id] || generatedByTopic[topic.id].length === 0) && genApi) {
        const firstQ = genApi.generateForTopic(topic.id, activeTpl);
        generatedByTopic[topic.id] = firstQ ? [firstQ] : [];
      }
      const genQs = generatedByTopic[topic.id] || [];

      contentEl.innerHTML = `
        <div class="gen-toolbar">
          <div class="gen-toolbar-info">
            <h3>${i18nT('genTitle', { num: topic.number })}</h3>
            <p>${i18nT('genDesc')}</p>
          </div>
          <div class="gen-controls-row">
            <select id="genTemplateSelect" class="gen-select" aria-label="Select template">
              <option value="random" ${activeTpl === 'random' ? 'selected' : ''}>${i18nT('genAllRandom', { n: tplList.length })}</option>
              ${tplList.map(t => `<option value="${t.key}" ${activeTpl === t.key ? 'selected' : ''}>${t.name}</option>`).join('')}
            </select>
            <button type="button" id="genSingleBtn" class="btn btn-primary">${i18nT('genBtn1')}</button>
            <button type="button" id="genBatchBtn" class="btn btn-outline">${i18nT('genBtn3')}</button>
            <button type="button" id="genExpandAllBtn" class="btn btn-ghost">${i18nT('genExpandAll')}</button>
            <button type="button" id="genCollapseAllBtn" class="btn btn-ghost">${i18nT('genCollapseAll')}</button>
          </div>
        </div>
        <div id="genQuestionsContainer" class="questions-list">
          ${genQs.length ? genQs.map(q => buildQuestionCardHTML(q, false)).join('') : `<div class="concept-card"><p>${i18nT('genEmpty')}</p></div>`}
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
          <span class="topic-year-label">${i18nT('yearBarLabel')}</span>
          <div class="filter-pills" id="topicYearFilterPills">
            <button class="chip ${activeYear === 'all' ? 'active' : ''}" data-yr="all">${i18nT('allChip', { n: topicQs.length })}</button>
            ${yearsInTopic.map(yr => {
              const cnt = topicQs.filter(q => String(q.dseYear || '') === yr).length;
              return `<button class="chip ${activeYear === yr ? 'active' : ''}" data-yr="${yr}">${yr} DSE (${cnt})</button>`;
            }).join('')}
            ${drillCnt > 0 ? `<button class="chip ${activeYear === 'drill' ? 'active' : ''}" data-yr="drill">${i18nT('drillsChip', { n: drillCnt })}</button>` : ''}
            <button type="button" class="btn btn-outline btn-xs topic-gen-shortcut" id="jumpToGeneratorBtn">${i18nT('jumpGenBtn')}</button>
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
    const prevTopic = tTopic(topics[idx - 1]);
    const nextTopic = tTopic(topics[idx + 1]);

    prevBtn.disabled = !prevTopic;
    prevBtn.style.opacity = prevTopic ? '1' : '0.45';
    prevBtn.textContent = prevTopic ? i18nT('prevTopic', { num: prevTopic.number, title: prevTopic.title.replace(/\$e\$/g, 'e') }) : i18nT('firstTopic');
    prevBtn.onclick = prevTopic ? () => openTopic(prevTopic.id, 'keypoints') : null;

    nextBtn.disabled = !nextTopic;
    nextBtn.style.opacity = nextTopic ? '1' : '0.45';
    nextBtn.textContent = nextTopic ? i18nT('nextTopic', { num: nextTopic.number, title: nextTopic.title.replace(/\$e\$/g, 'e') }) : i18nT('lastTopic');
    nextBtn.onclick = nextTopic ? () => openTopic(nextTopic.id, 'keypoints') : null;

    renderMath(document.getElementById('view-topic'));
    renderSidebar();
  }

  // ---------- Question Card Builder ----------
  function buildQuestionCardHTML(rawQ, showTopicLink = false) {
    const q = tQuestion(rawQ);
    const isMastered = !!state.mastered[q.id];
    const isBookmarked = !!state.bookmarked[q.id];
    const topicObj = tTopic(topics.find(t => t.id === q.topicId));

    return `
      <article class="question-card ${isMastered ? 'mastered' : ''}" id="card-${q.id}" data-qid="${q.id}">
        <div class="q-header">
          <div class="q-badges">
            <span class="q-code">${q.code}</span>
            ${q.dseYear
              ? `<span class="q-year">${i18nT('dseBadge', { year: q.dseYear })}</span>`
              : q.isGenerated
                ? `<span class="q-year q-gen-badge">${i18nT('genBadge')}</span>`
                : `<span class="q-year q-drill-badge">${i18nT('drillBadge')}</span>`}
            <span class="q-section">${q.sectionLabel}</span>
            <span class="q-marks">${i18nT('marksLabel', { n: q.marks })}</span>
            <span class="q-diff">${q.isGenerated ? q.difficulty : translateDiffLabel(q.difficulty)}</span>
            ${showTopicLink && topicObj ? `<button class="toggle-pill jump-topic-btn" data-topic="${topicObj.id}">Unit ${topicObj.number} ${topicObj.title.replace(/\$e\$/g, 'e')}</button>` : ''}
          </div>
          ${q.isGenerated ? `
            <div class="q-controls">
              <span class="q-gen-ref">📌 ${q.templateRef || ''}</span>
            </div>
          ` : `
            <div class="q-controls">
              <button class="toggle-pill star-btn ${isBookmarked ? 'active-star' : ''}" data-qid="${q.id}">
                ${isBookmarked ? i18nT('starDone') : i18nT('starAdd')}
              </button>
              <button class="toggle-pill master-btn ${isMastered ? 'active-master' : ''}" data-qid="${q.id}">
                ${isMastered ? i18nT('masterDone') : i18nT('masterAdd')}
              </button>
            </div>
          `}
        </div>
        <h3 class="q-title">${q.title}</h3>
        <div class="q-statement">${q.statement}</div>
        <div class="q-action-row">
          <button class="btn btn-outline toggle-hint-btn" data-qid="${q.id}">${i18nT('hintShow')}</button>
          ${q.solution ? `<button class="btn btn-primary toggle-sol-btn" data-qid="${q.id}">${i18nT('solShow')}</button>` : ''}
          ${q.markingScheme ? `<button class="btn ${q.isGenerated ? 'btn-outline' : 'btn-primary'} toggle-ms-btn" data-qid="${q.id}">${q.isGenerated ? i18nT('msGenShow') : i18nT('msOfficialShow')}</button>` : ''}
          ${q.candidatePerformance ? `<button class="btn btn-outline toggle-cp-btn" data-qid="${q.id}">${i18nT('cpShow')}</button>` : ''}
        </div>
        <div class="q-drawer q-hint hidden" id="hint-${q.id}">
          <strong>${i18nT('hintHead')}</strong>${q.hint}
        </div>
        ${q.markingScheme ? `
          <div class="q-drawer q-ms hidden" id="ms-${q.id}">
            <div class="q-drawer-head"><strong>${q.isGenerated ? i18nT('msGenHead', { code: q.code, ref: q.templateRef }) : i18nT('msOfficialHead', { code: q.code })}</strong></div>
            ${q.markingScheme}
          </div>
        ` : ''}
        ${q.candidatePerformance ? `
          <div class="q-drawer q-cp hidden" id="cp-${q.id}">
            <div class="q-drawer-head"><strong>${i18nT('cpHead', { code: q.code })}</strong></div>
            ${q.candidatePerformance}
          </div>
        ` : ''}
        ${q.solution ? `
          <div class="q-drawer q-solution hidden" id="sol-${q.id}">
            <div><strong>${i18nT('solHead')}</strong></div>
            ${q.solution}
            ${q.markingTip ? `<div class="q-marking-tip"><strong>${i18nT('tipHead')}</strong>${q.markingTip}</div>` : ''}
          </div>
        ` : ''}
      </article>
    `;
  }

  const DRAWER_BUTTON_CONFIG = [
    { sel: '.toggle-hint-btn', prefix: 'hint', drawerCls: 'q-hint', showKey: 'hintShow', hideKey: 'hintHide' },
    { sel: '.toggle-ms-btn', prefix: 'ms', drawerCls: 'q-ms', showKey: 'msOfficialShow', hideKey: 'msHide' },
    { sel: '.toggle-cp-btn', prefix: 'cp', drawerCls: 'q-cp', showKey: 'cpShow', hideKey: 'cpHide' },
    { sel: '.toggle-sol-btn', prefix: 'sol', drawerCls: 'q-solution', showKey: 'solShow', hideKey: 'solHide' }
  ];

  function toggleScopeDrawers(containerSel, expand) {
    DRAWER_BUTTON_CONFIG.slice(1).forEach(cfg => {
      document.querySelectorAll(`${containerSel} .${cfg.drawerCls}`).forEach(el => {
        el.classList.toggle('hidden', !expand);
        if (expand) renderMath(el);
      });
      document.querySelectorAll(`${containerSel} ${cfg.sel}`).forEach(btn => {
        if (cfg.prefix === 'ms' && btn.closest('.question-card')?.querySelector('.q-gen-badge')) {
          btn.textContent = expand ? i18nT(cfg.hideKey) : i18nT('msGenShow');
        } else {
          btn.textContent = expand ? i18nT(cfg.hideKey) : i18nT(cfg.showKey);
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
            btn.textContent = hidden ? i18nT('msGenShow') : i18nT(cfg.hideKey);
          } else {
            btn.textContent = hidden ? i18nT(cfg.showKey) : i18nT(cfg.hideKey);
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
        btn.textContent = state.mastered[qid] ? i18nT('masterDone') : i18nT('masterAdd');
      });
    });

    scopeEl.querySelectorAll('.star-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.qid;
        state.bookmarked[qid] = !state.bookmarked[qid];
        saveState();
        updateProgressUI();
        btn.classList.toggle('active-star', !!state.bookmarked[qid]);
        btn.textContent = state.bookmarked[qid] ? i18nT('starDone') : i18nT('starAdd');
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
      sel.innerHTML = `<option value="all">${i18nT('bankAllYears')}</option>`;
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
        <button class="chip ${activeYear === 'all' ? 'active' : ''}" data-pp-val="all">${i18nT('ppAllYears', { n: baseFiltered.length })}</button>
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
                <span>${i18nT('ppYearMeta', { cnt: qs.length, marks: totalMarks, a: secACnt, b: secBCnt })}</span>
                ${unitTags.map(u => `<span class="pp-meta-chip">${u}</span>`).join('')}
              </div>
            </div>
            <div class="questions-list">${qs.map(q => buildQuestionCardHTML(q, true)).join('')}</div>
          </div>
        `;
      }).join('');

      containerEl.innerHTML = groupsHtml || `<div class="concept-card"><p>${i18nT('ppEmpty')}</p></div>`;
    } else {
      const activeTopic = (state.ppTopic && (state.ppTopic === 'all' || topics.some(t => t.id === state.ppTopic))) ? state.ppTopic : 'all';
      pillsEl.innerHTML = `
        <button class="chip ${activeTopic === 'all' ? 'active' : ''}" data-pp-val="all">${i18nT('ppAllTopics', { n: baseFiltered.length })}</button>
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
      const groupsHtml = targetTopics.map(rawT => {
        const t = tTopic(rawT);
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
                <span>${i18nT('ppTopicMeta', { cnt: qs.length })}</span>
                ${yearsCovered.map(yr => `<span class="pp-meta-chip">${yr} DSE</span>`).join('')}
              </div>
            </div>
            <div class="questions-list">${qs.map(q => buildQuestionCardHTML(q, false)).join('')}</div>
          </div>
        `;
      }).join('');

      containerEl.innerHTML = groupsHtml || `<div class="concept-card"><p>${i18nT('ppEmpty')}</p></div>`;
    }

    document.getElementById('ppCountLabel').textContent = i18nT('ppCount', { shown: displayedCount, total: officialQs.length });
    bindQuestionCardEvents(containerEl);
    renderMath(containerEl);
  }

  // ---------- Bank View ----------
  function populateTopicFilter(forceReset = false) {
    const sel = document.getElementById('filterTopic');
    if (!sel) return;
    if (forceReset) {
      sel.innerHTML = `<option value="all">${i18nT('bankAllTopics')}</option>`;
    }
    if (sel.options.length > 1) return;
    topics.forEach(rawT => {
      const t = tTopic(rawT);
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

    document.getElementById('bankCountLabel').textContent = i18nT('bankCount', { shown: filtered.length, total: questions.length });
    const listEl = document.getElementById('bankQuestionsList');

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="concept-card"><p>${i18nT('bankEmpty')}</p></div>`;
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

    grid.innerHTML = topics.map(rawT => {
      const t = tTopic(rawT);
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

    const undefLabel = i18nT('canvasUndef');
    document.getElementById('readFx').textContent = Number.isFinite(fx0) ? fx0.toFixed(3) : undefLabel;
    document.getElementById('readDfx').textContent = Number.isFinite(dfx0) ? dfx0.toFixed(3) : (currentLang() === 'en' ? 'Undefined' : '未定義');
    document.getElementById('readD2fx').textContent = Number.isFinite(d2fx0) ? d2fx0.toFixed(3) : (currentLang() === 'en' ? 'Undefined' : '未定義');
    document.getElementById('readInt').textContent = crossesAsym ? (currentLang() === 'en' ? 'Crosses x=1 (Improper)' : '跨越 x=1 瑕積分') : integralSum.toFixed(3);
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
    document.getElementById('searchResultsTitle').textContent = i18nT('searchTitle', { q: query });

    const hits = [];
    topics.forEach(rawT => {
      const t = tTopic(rawT);
      const tBlob = `${rawT.title} ${rawT.enTitle} ${rawT.summary} ${t.title} ${t.summary}`.toLowerCase();
      if (tBlob.includes(q)) {
        hits.push({
          type: i18nT('searchNoteTopic', { num: t.number }),
          title: t.title,
          snippet: t.summary,
          action: () => { clearSearch(); openTopic(t.id, 'keypoints'); }
        });
      }
      t.keyPoints.forEach((kp, idx) => {
        const rawKp = rawT.keyPoints[idx] || kp;
        const kpBlob = `${rawKp.title} ${rawKp.content} ${kp.title} ${kp.content} ${kp.formulas.join(' ')}`.toLowerCase();
        if (kpBlob.includes(q)) {
          hits.push({
            type: i18nT('searchNoteKp', { num: t.number }),
            title: kp.title,
            snippet: kp.content,
            action: () => { clearSearch(); openTopic(t.id, 'keypoints'); }
          });
        }
      });
      t.difficulties.forEach((d, idx) => {
        const rawD = rawT.difficulties[idx] || d;
        const dBlob = `${rawD.title} ${rawD.mistake} ${d.title} ${d.mistake} ${d.correction}`.toLowerCase();
        if (dBlob.includes(q)) {
          hits.push({
            type: i18nT('searchNoteDiff', { num: t.number }),
            title: d.title,
            snippet: d.mistake,
            action: () => { clearSearch(); openTopic(t.id, 'difficulties'); }
          });
        }
      });
    });

    questions.forEach(rawItem => {
      const item = tQuestion(rawItem);
      const text = `${item.code} ${item.dseYear || ''} ${rawItem.title} ${item.title} ${item.statement} ${item.hint}`.toLowerCase();
      if (text.includes(q)) {
        hits.push({
          type: item.dseYear
            ? i18nT('searchNoteDse', { year: item.dseYear, code: item.code, marks: item.marks })
            : i18nT('searchNoteDrill', { code: item.code, marks: item.marks }),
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
      container.innerHTML = `<div class="concept-card"><p>${i18nT('searchEmpty', { q: escapeHtml(query) })}</p></div>`;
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

  // ---------- Assessments View & Teacher Publisher ----------
  function cloneJson(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function resolveActiveAssessmentData() {
    const isAdmin = currentUser && currentUser.role === 'admin';
    if (isAdmin && window.M2Auth) {
      const localDraft = window.M2Auth.loadLocalAssessmentOverride();
      if (localDraft) return localDraft;
    }
    if (currentMvk && window.M2Auth) {
      const envData = window.M2Auth.decryptAssessmentPayload(currentMvk);
      if (envData && Array.isArray(envData.rows)) return envData;
    }
    return assessmentDefault ? cloneJson(assessmentDefault) : {
      version: 1,
      updatedAt: '',
      updatedBy: '',
      announcement: { zh: '', en: '' },
      columns: [],
      rows: []
    };
  }

  function assessPickLang(zhVal, enVal) {
    const z = String(zhVal || '').trim();
    const e = String(enVal || '').trim();
    return currentLang() === 'en' ? (e || z) : (z || e);
  }

  function nl2brSafe(str) {
    return escapeHtml(str || '').replace(/\r?\n/g, '<br>');
  }

  function computeSubjectRowSpans(rows) {
    const spans = new Array(rows.length).fill(1);
    for (let i = 0; i < rows.length; i++) {
      if (spans[i] === 0) continue;
      const subj = String(rows[i].subject || '').trim();
      let count = 1;
      while (i + count < rows.length && String(rows[i + count].subject || '').trim() === subj) {
        spans[i + count] = 0;
        count++;
      }
      spans[i] = count;
    }
    return spans;
  }

  function buildAssessTableHtml(data, mode) {
    const cols = Array.isArray(data.columns) ? data.columns : [];
    const rows = Array.isArray(data.rows) ? data.rows : [];
    const spans = computeSubjectRowSpans(rows);
    const thead = `
      <thead>
        <tr>
          <th>${escapeHtml(i18nT('assessColSubject'))}</th>
          <th>${escapeHtml(i18nT('assessColGrade'))}</th>
          ${cols.map(c => `<th>${escapeHtml(assessPickLang(c.labelZh, c.labelEn))}</th>`).join('')}
        </tr>
      </thead>
    `;
    const tbody = rows.map((row, rIdx) => {
      const subjCell = spans[rIdx] > 0
        ? `<td class="assess-subj-cell" rowspan="${spans[rIdx]}">${escapeHtml(row.subject || 'M2')}</td>`
        : '';
      const cellsHtml = cols.map(c => {
        const cell = (row.cells && row.cells[c.key]) || {};
        const mainText = mode === 'duration'
          ? assessPickLang(cell.durationZh, cell.durationEn)
          : assessPickLang(cell.scopeZh, cell.scopeEn);
        const dateBadge = (mode === 'duration' && cell.date && String(cell.date).trim())
          ? `<div><span class="assess-date-chip">📅 ${escapeHtml(cell.date)}</span></div>`
          : '';
        return `<td><div class="assess-cell-main">${nl2brSafe(mainText) || '—'}</div>${dateBadge}</td>`;
      }).join('');
      return `<tr>${subjCell}<td class="assess-grade-cell">${escapeHtml(row.grade || '')}</td>${cellsHtml}</tr>`;
    }).join('');
    return `<table class="assess-table">${thead}<tbody>${tbody}</tbody></table>`;
  }

  function loadGhPublishConfig() {
    try {
      const raw = localStorage.getItem(GH_CFG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          repo: parsed.repo || 'cyhui0879/hkdse-m2-course',
          branch: parsed.branch || 'main',
          token: parsed.token || '',
          remember: !!parsed.token
        };
      }
    } catch {
      // Ignore storage error
    }
    return { repo: 'cyhui0879/hkdse-m2-course', branch: 'main', token: '', remember: false };
  }

  function saveGhPublishConfig(cfg) {
    try {
      if (cfg.remember && cfg.token) {
        localStorage.setItem(GH_CFG_KEY, JSON.stringify({
          repo: cfg.repo,
          branch: cfg.branch,
          token: cfg.token
        }));
      } else {
        localStorage.removeItem(GH_CFG_KEY);
      }
    } catch {
      // Ignore
    }
  }

  function showAssessBanner(msg, isError = false) {
    const el = document.getElementById('assessStatusBanner');
    if (!el) return;
    el.textContent = msg;
    el.className = isError ? 'auth-error' : 'admin-status-msg';
    el.classList.remove('hidden');
  }

  function renderAssessmentsView() {
    if (!assessmentData) assessmentData = resolveActiveAssessmentData();
    const activeData = (currentUser && currentUser.role === 'admin' && assessEditorOpen && assessDraft)
      ? assessDraft
      : assessmentData;

    const isAdmin = !!(currentUser && currentUser.role === 'admin');
    const hasDraft = isAdmin && window.M2Auth && window.M2Auth.hasLocalAssessmentOverride();

    const toggleBtn = document.getElementById('toggleAssessEditorBtn');
    if (toggleBtn) {
      toggleBtn.classList.toggle('hidden', !isAdmin);
      toggleBtn.textContent = i18nT(assessEditorOpen ? 'assessBtnEditClose' : 'assessBtnEditOpen');
    }

    const metaBar = document.getElementById('assessMetaBar');
    if (metaBar) {
      const dtStr = activeData.updatedAt
        ? new Date(activeData.updatedAt).toLocaleString(currentLang() === 'en' ? 'en-HK' : 'zh-HK', { hour12: false })
        : '—';
      const pills = [`<span class="assess-meta-pill">🗓️ ${escapeHtml(i18nT('assessLastUpdated', { dt: dtStr }))}</span>`];
      if (!isAdmin) {
        pills.push(`<span class="assess-meta-pill">👁️ ${escapeHtml(i18nT('assessReadOnlyHint'))}</span>`);
      } else if (hasDraft) {
        pills.push(`<span class="assess-meta-pill draft">${escapeHtml(i18nT('assessDraftBadge'))}</span>`);
      }
      metaBar.innerHTML = pills.join('');
    }

    const annBox = document.getElementById('assessAnnouncementBox');
    if (annBox) {
      const annText = assessPickLang(activeData.announcement && activeData.announcement.zh, activeData.announcement && activeData.announcement.en);
      if (annText) {
        annBox.innerHTML = `<strong>${escapeHtml(i18nT('assessNoticePrefix'))}</strong>${nl2brSafe(annText)}`;
        annBox.classList.remove('hidden');
      } else {
        annBox.innerHTML = '';
        annBox.classList.add('hidden');
      }
    }

    const durWrap = document.getElementById('assessDurationWrap');
    const scopeWrap = document.getElementById('assessScopeWrap');
    if (durWrap) durWrap.innerHTML = buildAssessTableHtml(activeData, 'duration');
    if (scopeWrap) scopeWrap.innerHTML = buildAssessTableHtml(activeData, 'scope');

    const panel = document.getElementById('assessTeacherPanel');
    const editorBody = document.getElementById('assessEditorBody');
    if (!isAdmin || !assessEditorOpen) {
      if (panel) panel.classList.add('hidden');
      if (!isAdmin && editorBody) editorBody.innerHTML = '';
      return;
    }

    if (panel) panel.classList.remove('hidden');
    if (!assessDraft) assessDraft = cloneJson(assessmentData);
    renderAssessTeacherEditor();
  }

  function syncDraftFromDom() {
    if (!assessDraft) return;
    const body = document.getElementById('assessEditorBody');
    if (!body) return;

    const az = body.querySelector('#assessAnnZh');
    const ae = body.querySelector('#assessAnnEn');
    assessDraft.announcement = {
      zh: az ? az.value : '',
      en: ae ? ae.value : ''
    };

    body.querySelectorAll('.assess-col-card').forEach((card, idx) => {
      if (!assessDraft.columns[idx]) return;
      const lz = card.querySelector('.ed-col-zh');
      const le = card.querySelector('.ed-col-en');
      if (lz) assessDraft.columns[idx].labelZh = lz.value;
      if (le) assessDraft.columns[idx].labelEn = le.value;
    });

    body.querySelectorAll('.assess-row-card').forEach((card, rIdx) => {
      const row = assessDraft.rows[rIdx];
      if (!row) return;
      const sInp = card.querySelector('.ed-row-subject');
      const gInp = card.querySelector('.ed-row-grade');
      if (sInp) row.subject = sInp.value.trim() || 'M2';
      if (gInp) row.grade = gInp.value.trim() || `F.${rIdx + 4}`;
      if (!row.cells) row.cells = {};
      card.querySelectorAll('.assess-cell-box').forEach(box => {
        const cKey = box.dataset.colKey;
        row.cells[cKey] = {
          durationZh: (box.querySelector('.ed-dur-zh') || {}).value || '',
          durationEn: (box.querySelector('.ed-dur-en') || {}).value || '',
          date: (box.querySelector('.ed-date') || {}).value || '',
          scopeZh: (box.querySelector('.ed-scope-zh') || {}).value || '',
          scopeEn: (box.querySelector('.ed-scope-en') || {}).value || ''
        };
      });
    });
  }

  function renderAssessTeacherEditor() {
    if (!currentUser || currentUser.role !== 'admin') return;
    const body = document.getElementById('assessEditorBody');
    if (!body) return;
    if (!assessDraft) assessDraft = cloneJson(assessmentData);
    const ghCfg = loadGhPublishConfig();

    const colsHtml = assessDraft.columns.map((c, idx) => `
      <div class="assess-col-card" data-col-idx="${idx}">
        <div class="assess-ed-block-head" style="margin-bottom:0.45rem;">
          <strong>#${idx + 1} (${escapeHtml(c.key)})</strong>
          ${assessDraft.columns.length > 1
            ? `<button type="button" class="btn btn-ghost btn-xs ed-del-col-btn" data-col-idx="${idx}" style="color:var(--danger);">${escapeHtml(i18nT('assessDelColBtn'))}</button>`
            : ''}
        </div>
        <div class="assess-field">
          <label>${escapeHtml(i18nT('assessDurZhLbl'))} / 欄名</label>
          <input type="text" class="ed-col-zh" value="${escapeHtml(c.labelZh)}">
        </div>
        <div class="assess-field" style="margin-top:0.45rem;">
          <label>Column Label (EN)</label>
          <input type="text" class="ed-col-en" value="${escapeHtml(c.labelEn)}">
        </div>
      </div>
    `).join('');

    const rowsHtml = assessDraft.rows.map((row, rIdx) => `
      <div class="assess-row-card" data-row-idx="${rIdx}">
        <div class="assess-row-top">
          <div class="assess-field" style="width:110px;">
            <label>${escapeHtml(i18nT('assessSubjectLbl'))}</label>
            <input type="text" class="ed-row-subject" value="${escapeHtml(row.subject || 'M2')}">
          </div>
          <div class="assess-field" style="width:120px;">
            <label>${escapeHtml(i18nT('assessGradeLbl'))}</label>
            <input type="text" class="ed-row-grade" value="${escapeHtml(row.grade || '')}">
          </div>
          ${assessDraft.rows.length > 1
            ? `<button type="button" class="btn btn-ghost btn-xs ed-del-row-btn" data-row-idx="${rIdx}" style="color:var(--danger);margin-left:auto;">${escapeHtml(i18nT('assessDelRowBtn'))}</button>`
            : ''}
        </div>
        <div class="assess-cells-grid">
          ${assessDraft.columns.map(c => {
            const cell = (row.cells && row.cells[c.key]) || {};
            return `
              <div class="assess-cell-box" data-col-key="${escapeHtml(c.key)}">
                <h5>${escapeHtml(assessPickLang(c.labelZh, c.labelEn))}</h5>
                <div class="assess-field">
                  <label>${escapeHtml(i18nT('assessDurZhLbl'))}</label>
                  <input type="text" class="ed-dur-zh" value="${escapeHtml(cell.durationZh || '')}">
                </div>
                <div class="assess-field">
                  <label>${escapeHtml(i18nT('assessDurEnLbl'))}</label>
                  <input type="text" class="ed-dur-en" value="${escapeHtml(cell.durationEn || '')}">
                </div>
                <div class="assess-field">
                  <label>${escapeHtml(i18nT('assessDateLbl'))}</label>
                  <input type="text" class="ed-date" value="${escapeHtml(cell.date || '')}" placeholder="${escapeHtml(i18nT('assessDatePh'))}">
                </div>
                <div class="assess-field">
                  <label>${escapeHtml(i18nT('assessScopeZhLbl'))}</label>
                  <textarea class="ed-scope-zh">${escapeHtml(cell.scopeZh || '')}</textarea>
                </div>
                <div class="assess-field">
                  <label>${escapeHtml(i18nT('assessScopeEnLbl'))}</label>
                  <textarea class="ed-scope-en">${escapeHtml(cell.scopeEn || '')}</textarea>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `).join('');

    body.innerHTML = `
      <div class="assess-ed-head">
        <h3>${escapeHtml(i18nT('assessEdTitle'))}</h3>
        <p>${escapeHtml(i18nT('assessEdDesc'))}</p>
      </div>
      <div id="assessStatusBanner" class="admin-status-msg hidden"></div>

      <div class="assess-ed-block">
        <div class="assess-two-col">
          <div class="assess-field">
            <label for="assessAnnZh">${escapeHtml(i18nT('assessAnnZhLbl'))}</label>
            <textarea id="assessAnnZh" placeholder="${escapeHtml(i18nT('assessAnnZhPh'))}">${escapeHtml((assessDraft.announcement && assessDraft.announcement.zh) || '')}</textarea>
          </div>
          <div class="assess-field">
            <label for="assessAnnEn">${escapeHtml(i18nT('assessAnnEnLbl'))}</label>
            <textarea id="assessAnnEn" placeholder="${escapeHtml(i18nT('assessAnnEnPh'))}">${escapeHtml((assessDraft.announcement && assessDraft.announcement.en) || '')}</textarea>
          </div>
        </div>
      </div>

      <div class="assess-ed-block">
        <div class="assess-ed-block-head">
          <h4>${escapeHtml(i18nT('assessColsHead'))}</h4>
          <button type="button" id="edAddColBtn" class="btn btn-outline btn-xs">${escapeHtml(i18nT('assessAddColBtn'))}</button>
        </div>
        <div class="assess-cols-grid">${colsHtml}</div>
      </div>

      <div class="assess-ed-block">
        <div class="assess-ed-block-head">
          <h4>${escapeHtml(i18nT('assessRowsHead'))}</h4>
          <button type="button" id="edAddRowBtn" class="btn btn-outline btn-xs">${escapeHtml(i18nT('assessAddRowBtn'))}</button>
        </div>
        ${rowsHtml}
      </div>

      <details class="assess-gh-details" id="assessGhDetails" ${ghCfg.token ? '' : 'open'}>
        <summary>${escapeHtml(i18nT('assessGhSummary'))}</summary>
        <p class="assess-gh-hint">${escapeHtml(i18nT('assessGhHint'))}</p>
        <div class="assess-two-col">
          <div class="assess-field">
            <label for="ghRepoInput">${escapeHtml(i18nT('assessGhRepoLbl'))}</label>
            <input type="text" id="ghRepoInput" value="${escapeHtml(ghCfg.repo)}">
          </div>
          <div class="assess-field">
            <label for="ghBranchInput">${escapeHtml(i18nT('assessGhBranchLbl'))}</label>
            <input type="text" id="ghBranchInput" value="${escapeHtml(ghCfg.branch)}">
          </div>
        </div>
        <div class="assess-field" style="margin-top:0.65rem;">
          <label for="ghTokenInput">${escapeHtml(i18nT('assessGhTokenLbl'))}</label>
          <input type="password" id="ghTokenInput" value="${escapeHtml(ghCfg.token)}" placeholder="github_pat_...">
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.75rem;margin-top:0.65rem;">
          <label style="display:flex;align-items:center;gap:0.4rem;font-size:0.84rem;cursor:pointer;">
            <input type="checkbox" id="ghRememberChk" ${ghCfg.remember ? 'checked' : ''}>
            <span>${escapeHtml(i18nT('assessGhRememberLbl'))}</span>
          </label>
          <button type="button" id="ghTestConnBtn" class="btn btn-outline btn-xs">${escapeHtml(i18nT('assessGhTestBtn'))}</button>
          <button type="button" id="ghClearTokenBtn" class="btn btn-ghost btn-xs">${escapeHtml(i18nT('assessGhClearBtn'))}</button>
        </div>
      </details>

      <div class="assess-actions-bar">
        <button type="button" id="saveAssessDraftBtn" class="btn btn-outline">${escapeHtml(i18nT('assessBtnSaveDraft'))}</button>
        <button type="button" id="publishAssessOnlineBtn" class="btn btn-primary">${escapeHtml(i18nT('assessBtnPublishOnline'))}</button>
        <button type="button" id="downloadAssessBtn" class="btn btn-outline">${escapeHtml(i18nT('assessBtnDownload'))}</button>
        ${window.M2Auth && window.M2Auth.hasLocalAssessmentOverride()
          ? `<button type="button" id="discardAssessDraftBtn" class="btn btn-ghost">${escapeHtml(i18nT('assessBtnDiscardDraft'))}</button>`
          : ''}
        <button type="button" id="restoreAssessDefaultBtn" class="btn btn-ghost">${escapeHtml(i18nT('assessBtnRestoreDefault'))}</button>
      </div>
    `;

    // Wire live preview sync on typing
    body.querySelectorAll('input:not(#ghTokenInput):not(#ghRepoInput):not(#ghBranchInput):not(#ghRememberChk), textarea').forEach(inp => {
      inp.addEventListener('input', () => {
        syncDraftFromDom();
        const durWrap = document.getElementById('assessDurationWrap');
        const scopeWrap = document.getElementById('assessScopeWrap');
        if (durWrap) durWrap.innerHTML = buildAssessTableHtml(assessDraft, 'duration');
        if (scopeWrap) scopeWrap.innerHTML = buildAssessTableHtml(assessDraft, 'scope');
      });
    });

    const addColBtn = document.getElementById('edAddColBtn');
    if (addColBtn) {
      addColBtn.addEventListener('click', () => {
        syncDraftFromDom();
        const newKey = `col_${Date.now().toString(36)}`;
        assessDraft.columns.push({ key: newKey, labelZh: '新測考項目', labelEn: 'New Assessment' });
        assessDraft.rows.forEach(r => {
          if (!r.cells) r.cells = {};
          r.cells[newKey] = { durationZh: '1 小時', durationEn: '1 hour', scopeZh: '待更新', scopeEn: 'TBA', date: '' };
        });
        renderAssessmentsView();
      });
    }

    body.querySelectorAll('.ed-del-col-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        syncDraftFromDom();
        if (assessDraft.columns.length <= 1) {
          showAssessBanner(i18nT('assessMsgNeedRow'), true);
          return;
        }
        const idx = Number(btn.dataset.colIdx);
        const removed = assessDraft.columns.splice(idx, 1)[0];
        if (removed) {
          assessDraft.rows.forEach(r => { if (r.cells) delete r.cells[removed.key]; });
        }
        renderAssessmentsView();
      });
    });

    const addRowBtn = document.getElementById('edAddRowBtn');
    if (addRowBtn) {
      addRowBtn.addEventListener('click', () => {
        syncDraftFromDom();
        const newCells = {};
        assessDraft.columns.forEach(c => {
          newCells[c.key] = { durationZh: '1.5 小時', durationEn: '1.5 hours', scopeZh: '整個文憑考試課程', scopeEn: 'Whole HKDSE Curriculum', date: '' };
        });
        assessDraft.rows.push({ subject: 'M2', grade: `F.${4 + assessDraft.rows.length}`, cells: newCells });
        renderAssessmentsView();
      });
    }

    body.querySelectorAll('.ed-del-row-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        syncDraftFromDom();
        if (assessDraft.rows.length <= 1) {
          showAssessBanner(i18nT('assessMsgNeedRow'), true);
          return;
        }
        assessDraft.rows.splice(Number(btn.dataset.rowIdx), 1);
        renderAssessmentsView();
      });
    });

    const readGhInputs = () => ({
      repo: ((document.getElementById('ghRepoInput') || {}).value || '').trim() || 'cyhui0879/hkdse-m2-course',
      branch: ((document.getElementById('ghBranchInput') || {}).value || '').trim() || 'main',
      token: ((document.getElementById('ghTokenInput') || {}).value || '').trim(),
      remember: !!((document.getElementById('ghRememberChk') || {}).checked)
    });

    const clearTokBtn = document.getElementById('ghClearTokenBtn');
    if (clearTokBtn) {
      clearTokBtn.addEventListener('click', () => {
        localStorage.removeItem(GH_CFG_KEY);
        const tok = document.getElementById('ghTokenInput');
        const chk = document.getElementById('ghRememberChk');
        if (tok) tok.value = '';
        if (chk) chk.checked = false;
      });
    }

    const testConnBtn = document.getElementById('ghTestConnBtn');
    if (testConnBtn) {
      testConnBtn.addEventListener('click', async () => {
        const cfg = readGhInputs();
        if (!cfg.token) {
          showAssessBanner(i18nT('assessMsgNeedToken'), true);
          return;
        }
        saveGhPublishConfig(cfg);
        try {
          const resp = await fetch(`https://api.github.com/repos/${cfg.repo}`, {
            headers: {
              Authorization: `Bearer ${cfg.token}`,
              Accept: 'application/vnd.github+json'
            }
          });
          const data = await resp.json();
          if (!resp.ok) throw new Error(data.message || `HTTP ${resp.status}`);
          if (data.permissions && data.permissions.push === false) {
            throw new Error('Token lacks push / Contents write permission.');
          }
          showAssessBanner(i18nT('assessMsgTestOk', { repo: cfg.repo }));
        } catch (err) {
          showAssessBanner(i18nT('assessMsgPublishFail', { err: err.message }), true);
        }
      });
    }

    const saveDraftBtn = document.getElementById('saveAssessDraftBtn');
    if (saveDraftBtn) {
      saveDraftBtn.addEventListener('click', () => {
        syncDraftFromDom();
        assessDraft.updatedAt = new Date().toISOString();
        assessDraft.updatedBy = currentUser.displayName || currentUser.username;
        window.M2Auth.saveLocalAssessmentOverride(assessDraft);
        assessmentData = cloneJson(assessDraft);
        renderAssessmentsView();
        showAssessBanner(i18nT('assessMsgDraftSaved'));
      });
    }

    const discardBtn = document.getElementById('discardAssessDraftBtn');
    if (discardBtn) {
      discardBtn.addEventListener('click', () => {
        window.M2Auth.clearLocalAssessmentOverride();
        assessmentData = resolveActiveAssessmentData();
        assessDraft = cloneJson(assessmentData);
        renderAssessmentsView();
        showAssessBanner(i18nT('assessMsgDraftDiscarded'));
      });
    }

    const restoreBtn = document.getElementById('restoreAssessDefaultBtn');
    if (restoreBtn) {
      restoreBtn.addEventListener('click', () => {
        if (!assessmentDefault) return;
        assessDraft = cloneJson(assessmentDefault);
        renderAssessmentsView();
        showAssessBanner(i18nT('assessMsgRestoredDefault'));
      });
    }

    const dlBtn = document.getElementById('downloadAssessBtn');
    if (dlBtn) {
      dlBtn.addEventListener('click', () => {
        syncDraftFromDom();
        assessDraft.updatedAt = new Date().toISOString();
        assessDraft.updatedBy = currentUser.displayName || currentUser.username;
        const env = window.M2Auth.encryptAssessmentPayload(currentMvk, assessDraft);
        const jsText = window.M2Auth.serializeAssessmentJs(env);
        const blob = new Blob([jsText], { type: 'application/javascript;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'assessment_info.enc.js';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showAssessBanner(i18nT('assessMsgDownloaded'));
      });
    }

    const pubBtn = document.getElementById('publishAssessOnlineBtn');
    if (pubBtn) {
      pubBtn.addEventListener('click', async () => {
        syncDraftFromDom();
        const cfg = readGhInputs();
        if (!cfg.token) {
          const det = document.getElementById('assessGhDetails');
          if (det) det.open = true;
          showAssessBanner(i18nT('assessMsgNeedToken'), true);
          return;
        }
        saveGhPublishConfig(cfg);
        pubBtn.disabled = true;
        pubBtn.textContent = i18nT('assessBtnPublishing');

        try {
          assessDraft.updatedAt = new Date().toISOString();
          assessDraft.updatedBy = currentUser.displayName || currentUser.username;
          const env = window.M2Auth.encryptAssessmentPayload(currentMvk, assessDraft);
          const jsText = window.M2Auth.serializeAssessmentJs(env);
          const b64Content = window.M2Auth.bytesToBase64(new TextEncoder().encode(jsText));

          const apiUrl = `https://api.github.com/repos/${cfg.repo}/contents/data/assessment_info.enc.js`;
          let existingSha = null;
          const getResp = await fetch(`${apiUrl}?ref=${encodeURIComponent(cfg.branch)}`, {
            headers: {
              Authorization: `Bearer ${cfg.token}`,
              Accept: 'application/vnd.github+json'
            }
          });
          if (getResp.ok) {
            const getJson = await getResp.json();
            existingSha = getJson.sha;
          } else if (getResp.status !== 404) {
            const errJson = await getResp.json().catch(() => ({}));
            throw new Error(errJson.message || `HTTP ${getResp.status}`);
          }

          const putResp = await fetch(apiUrl, {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${cfg.token}`,
              Accept: 'application/vnd.github+json',
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              message: 'Publish updated M2 assessment schedule & syllabus',
              content: b64Content,
              branch: cfg.branch,
              ...(existingSha ? { sha: existingSha } : {})
            })
          });
          const putJson = await putResp.json().catch(() => ({}));
          if (!putResp.ok) {
            throw new Error(putJson.message || `HTTP ${putResp.status}`);
          }

          window.M2_ENCRYPTED_ASSESSMENT = env;
          window.M2Auth.clearLocalAssessmentOverride();
          assessmentData = cloneJson(assessDraft);
          renderAssessmentsView();
          showAssessBanner(i18nT('assessMsgPublishOk'));
        } catch (err) {
          showAssessBanner(i18nT('assessMsgPublishFail', { err: err.message }), true);
        } finally {
          const curPubBtn = document.getElementById('publishAssessOnlineBtn');
          if (curPubBtn) {
            curPubBtn.disabled = false;
            curPubBtn.textContent = i18nT('assessBtnPublishOnline');
          }
        }
      });
    }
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
      const roleLabel = u.role === 'admin' ? i18nT('roleAdmin') : i18nT('roleStudent');
      const statusHtml = u.enabled !== false
        ? `<span class="status-badge-on">${i18nT('statusOn')}</span>`
        : `<span class="status-badge-off">${i18nT('statusOff')}</span>`;

      return `
        <tr>
          <td><code>${escapeHtml(u.username)}</code>${isSelf ? ` <small>${i18nT('selfTag')}</small>` : ''}</td>
          <td>${escapeHtml(u.displayName || u.username)}</td>
          <td>${roleLabel}</td>
          <td>${statusHtml}</td>
          <td>${u.iterations || 60000}</td>
          <td>
            <div class="admin-actions-cell">
              ${isResetting ? `
                <input type="password" class="reset-pw-input" data-user="${escapeHtml(u.username)}" placeholder="${escapeHtml(i18nT('pwNewPh'))}" style="padding:0.25rem 0.5rem;border:1px solid var(--border);border-radius:6px;width:130px;">
                <button type="button" class="btn btn-primary btn-xs save-pw-btn" data-user="${escapeHtml(u.username)}">${i18nT('btnSave')}</button>
                <button type="button" class="btn btn-ghost btn-xs cancel-pw-btn">${i18nT('btnCancel')}</button>
              ` : `
                <button type="button" class="btn btn-outline btn-xs trigger-reset-btn" data-user="${escapeHtml(u.username)}">${i18nT('btnResetPw')}</button>
              `}
              ${!isSelf ? `
                <button type="button" class="btn btn-outline btn-xs toggle-enable-btn" data-user="${escapeHtml(u.username)}">
                  ${u.enabled !== false ? i18nT('btnDisable') : i18nT('btnEnable')}
                </button>
                <button type="button" class="btn btn-ghost btn-xs delete-user-btn" data-user="${escapeHtml(u.username)}" style="color:var(--danger);">${i18nT('btnDelete')}</button>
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
          showAdminBanner(i18nT('msgMinPw'), true);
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
          showAdminBanner(i18nT('msgPwUpdated', { u: uname }));
        } catch (err) {
          showAdminBanner(err.message || 'Error', true);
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
        showAdminBanner(i18nT(u.enabled ? 'msgToggledOn' : 'msgToggledOff', { u: uname }));
      });
    });

    tbody.querySelectorAll('.delete-user-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const uname = btn.dataset.user;
        const updatedDir = JSON.parse(JSON.stringify(window.M2Auth.getUserDirectory()));
        updatedDir.users = updatedDir.users.filter(x => x.username !== uname);
        window.M2Auth.saveLocalUserOverride(updatedDir);
        renderAdminView();
        showAdminBanner(i18nT('msgDeleted', { u: uname }));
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

    const langToggleBtn = document.getElementById('langToggle');
    if (langToggleBtn) {
      langToggleBtn.addEventListener('click', toggleLanguage);
    }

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

    const toggleAssessBtn = document.getElementById('toggleAssessEditorBtn');
    if (toggleAssessBtn) {
      toggleAssessBtn.addEventListener('click', () => {
        if (!currentUser || currentUser.role !== 'admin') return;
        assessEditorOpen = !assessEditorOpen;
        if (assessEditorOpen) {
          assessDraft = cloneJson(assessmentData || resolveActiveAssessmentData());
        } else {
          assessDraft = null;
        }
        renderAssessmentsView();
      });
    }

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
            showAdminBanner(i18nT('msgUserExists', { u: uname }), true);
            return;
          }
          const rec = await window.M2Auth.createWrappedUserRecord(currentMvk, uname, dname, role, pw, true);
          updatedDir.users.push(rec);
          window.M2Auth.saveLocalUserOverride(updatedDir);
          addUserForm.reset();
          renderAdminView();
          showAdminBanner(i18nT('msgUserCreated', { u: uname }));
        } catch (err) {
          showAdminBanner(err.message || 'Error', true);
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
        showAdminBanner(i18nT('msgDownloaded'));
      });
    }

    const resetOverrideBtn = document.getElementById('resetLocalOverrideBtn');
    if (resetOverrideBtn) {
      resetOverrideBtn.addEventListener('click', () => {
        window.M2Auth.clearLocalUserOverride();
        renderAdminView();
        showAdminBanner(i18nT('msgClearedOverride'));
      });
    }
  }

  // ---------- Boot & Lock Lifecycle ----------
  function bootUnlockedCourse(authResult) {
    const { vaultData, sessionUser, mvk } = authResult;
    topics = Array.isArray(vaultData.topics) ? vaultData.topics : [];
    questions = Array.isArray(vaultData.questions) ? vaultData.questions : [];
    vaultEn = vaultData.en || { topics: {}, questions: {}, pastPapers: {} };
    assessmentDefault = vaultData.assessmentDefault || null;
    currentUser = sessionUser;
    currentMvk = mvk;
    resetTargetUsername = null;
    assessEditorOpen = false;
    assessDraft = null;
    assessmentData = resolveActiveAssessmentData();

    if (window.M2Auth && typeof window.M2Auth.fetchFreshEncryptedAssessment === 'function') {
      window.M2Auth.fetchFreshEncryptedAssessment(currentMvk).then(fresh => {
        if (fresh && !(currentUser && currentUser.role === 'admin' && window.M2Auth.hasLocalAssessmentOverride())) {
          assessmentData = fresh;
          if (state.view === 'assessments') renderAssessmentsView();
        }
      });
    }

    state = loadState(currentUser.username);

    document.getElementById('authGate').classList.add('hidden');
    document.getElementById('protectedApp').classList.remove('hidden');

    document.getElementById('userDisplayName').textContent = currentUser.displayName;
    document.getElementById('userRoleTag').textContent = currentUser.role === 'admin' ? i18nT('roleAdmin') : i18nT('roleStudent');
    document.getElementById('adminNavBtn').classList.toggle('hidden', currentUser.role !== 'admin');

    applyStaticTranslations();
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
    vaultEn = { topics: {}, questions: {}, pastPapers: {} };
    assessmentDefault = null;
    assessmentData = null;
    assessDraft = null;
    assessEditorOpen = false;
    generatedByTopic = {};
    genTemplateSelection = {};
    currentUser = null;
    if (currentMvk) {
      currentMvk.fill(0);
      currentMvk = null;
    }
    resetTargetUsername = null;

    ['sidebarTopics', 'dashboardTopicsGrid', 'topicTabContent', 'ppCategoryPills', 'ppQuestionsContainer',
      'bankQuestionsList', 'formulaSheetGrid', 'searchResultsContainer', 'adminUsersBody', 'examBlueprint',
      'assessDurationWrap', 'assessScopeWrap', 'assessEditorBody', 'assessAnnouncementBox', 'assessMetaBar'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = '';
    });
    const assessPanel = document.getElementById('assessTeacherPanel');
    if (assessPanel) assessPanel.classList.add('hidden');
    const toggleAssessBtn = document.getElementById('toggleAssessEditorBtn');
    if (toggleAssessBtn) toggleAssessBtn.classList.add('hidden');

    document.title = i18nT('authPageTitle');
    document.getElementById('adminNavBtn').classList.add('hidden');
    document.getElementById('protectedApp').classList.add('hidden');
    document.getElementById('authGate').classList.remove('hidden');
    applyStaticTranslations();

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
    applyStaticTranslations();

    const authThemeBtn = document.getElementById('authThemeToggle');
    if (authThemeBtn) {
      authThemeBtn.addEventListener('click', () => {
        applyTheme(getSavedTheme() === 'dark' ? 'light' : 'dark');
      });
    }

    const authLangBtn = document.getElementById('authLangToggle');
    if (authLangBtn) {
      authLangBtn.addEventListener('click', toggleLanguage);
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
        submitBtn.textContent = i18nT('verifyingBtn');

        // Allow UI paint before synchronous PBKDF2 loop if running under file://
        await new Promise(r => setTimeout(r, 20));

        try {
          const authResult = await window.M2Auth.unlockWithCredentials(uname, pw);
          document.getElementById('loginPassword').value = '';
          bootUnlockedCourse(authResult);
        } catch (err) {
          errBox.textContent = err.message || i18nT('errEmptyCreds');
          errBox.classList.remove('hidden');
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = i18nT('loginSubmitBtn');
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
