/* Nitya Sadhana — Main Application Controller */
(() => {
  const { APP_VERSION, MODES, MANTRAS, SANKALPA_VOICE, DEFAULT_PREFS, estimateModeMinutes } = window.NityaConfig;
  const I18n = window.NityaI18n;
  const Challenges = window.NityaChallenges;
  const Library = window.NityaLibrary;
  const AI = window.NityaAI;
  const Storage = window.NityaStorage;
  const Cloud = window.NityaCloud;
  const AudioEngine = window.NityaAudio;
  const t = (key, vars) => I18n.t(key, vars);

  // DOM Shell References
  const screenEl = document.getElementById('screen');
  const brandHomeBtn = document.getElementById('brandHomeBtn');
  const shankhBtn = document.getElementById('shankhBtn');
  const soundBtn = document.getElementById('soundBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const headerSettingsBtn = document.getElementById('headerSettingsBtn');
  const headerLangBtn = document.getElementById('headerLangBtn');
  const cloudSyncHeaderBtn = document.getElementById('cloudSyncHeaderBtn');
  const cloudSyncHeaderLabel = document.getElementById('cloudSyncHeaderLabel');
  const updateHeaderBtn = document.getElementById('updateHeaderBtn');
  const updateBanner = document.getElementById('updateBanner');
  const updateBannerText = document.getElementById('updateBannerText');
  const applyUpdateBtn = document.getElementById('applyUpdateBtn');
  const dismissUpdateBtn = document.getElementById('dismissUpdateBtn');
  const installHeaderBtn = document.getElementById('installHeaderBtn');
  const offlineState = document.getElementById('offlineState');
  const sidebarProfileBtn = document.getElementById('sidebarProfileBtn');
  const sidebarUserName = document.getElementById('sidebarUserName');
  const sidebarUserSince = document.getElementById('sidebarUserSince');
  const sidebarLiveDot = document.getElementById('sidebarLiveDot');
  const mobileLiveDot = document.getElementById('mobileLiveDot');
  const sidebarChallengeDot = document.getElementById('sidebarChallengeDot');
  const mobileChallengeDot = document.getElementById('mobileChallengeDot');
  const miniPlayer = document.getElementById('miniPlayer');
  const miniPlayerReturn = document.getElementById('miniPlayerReturn');
  const miniPlayerSymbol = document.getElementById('miniPlayerSymbol');
  const miniPlayerTitle = document.getElementById('miniPlayerTitle');
  const miniPlayerProgress = document.getElementById('miniPlayerProgress');
  const miniPlayPauseBtn = document.getElementById('miniPlayPauseBtn');
  const miniAudioBtn = document.getElementById('miniAudioBtn');
  const miniOpenPracticeBtn = document.getElementById('miniOpenPracticeBtn');
  const miniEndBtn = document.getElementById('miniEndBtn');
  const jsonFileInput = document.getElementById('jsonFileInput');
  const seqAudioFileInput = document.getElementById('seqAudioFileInput');
  const installSheetModal = document.getElementById('installSheetModal');
  const installSheetBody = document.getElementById('installSheetBody');
  const installSheetNativeBtn = document.getElementById('installSheetNativeBtn');
  const closeInstallSheetBtn = document.getElementById('closeInstallSheetBtn');
  const dismissInstallSheetBtn = document.getElementById('dismissInstallSheetBtn');
  const cloudAuthModal = document.getElementById('cloudAuthModal');
  const closeCloudAuthBtn = document.getElementById('closeCloudAuthBtn');
  const cloudAuthForm = document.getElementById('cloudAuthForm');
  const cloudNameWrap = document.getElementById('cloudNameWrap');
  const cloudNameInput = document.getElementById('cloudNameInput');
  const cloudEmailInput = document.getElementById('cloudEmailInput');
  const cloudPassInput = document.getElementById('cloudPassInput');
  const cloudModalUrlWrap = document.getElementById('cloudModalUrlWrap');
  const cloudModalUrlInput = document.getElementById('cloudModalUrlInput');
  const cloudAuthError = document.getElementById('cloudAuthError');
  const cloudAuthSubmitBtn = document.getElementById('cloudAuthSubmitBtn');
  let cloudAuthMode = 'login';

  const state = {
    view: 'home', // 'login' | 'home' | 'practice' | 'challenges' | 'mantras' | 'history' | 'settings'
    prefs: { ...DEFAULT_PREFS },
    // Active Practice Session State
    session: {
      active: false,
      mode: 'daily',
      mantras: [],
      challengeId: null,
      customSankalpa: '',
      phase: 'idle', // 'idle' | 'prep' | 'mantra' | 'sankalpa' | 'meditation' | 'complete'
      stage: 0,
      counts: [],
      stageRecorded: [],
      sessionRecorded: false,
      startedAt: null,
      auto: false,
      paused: false,
      meditationRemaining: 30,
      meditationPaused: false,
      meditationTimer: null,
      autoRunId: 0,
      autoTimer: null,
      prepTimer: null,
    },
    challengesUI: {
      subtab: 'active', // 'active' | 'explore' | 'create'
      selectedMantraKeys: ['ganesh', 'lakshmi', 'kubera-mantra'],
      reminderDismissedDate: null,
    },
    mantrasUI: {
      subtab: 'discover', // 'discover' | 'sequence' | 'create'
      query: '',
      category: 'all',
      lastPlan: null,
      editingKey: null,
      pendingAudioBlob: null,
      pendingAudioCleared: false,
      activeRecorder: null,
      attachTargetKey: null,
    },
    historyFilter: 'all',
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth(),
    installPrompt: null,
    installBannerDismissed: false,
    swRegistration: null,
    waitingWorker: null,
    remoteVersionAvailable: null,
    reloadingForUpdate: false,
    wakeLock: null,
    recentCompletionGlow: false,
  };

  function isStandaloneMode() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  function vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch {}
  }

  async function acquireWakeLock() {
    try {
      if ('wakeLock' in navigator && !state.wakeLock) {
        state.wakeLock = await navigator.wakeLock.request('screen');
        state.wakeLock.addEventListener('release', () => { state.wakeLock = null; });
      }
    } catch {}
  }

  function releaseWakeLock() {
    if (state.wakeLock) {
      try { state.wakeLock.release(); } catch {}
      state.wakeLock = null;
    }
  }

  function cloneTemplate(id) {
    return document.getElementById(id).content.cloneNode(true);
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }

  let toastTimer = null;
  function showToast(message) {
    let el = document.getElementById('appToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'appToast';
      el.className = 'app-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function getActiveMantras(data = Storage.getHistory()) {
    return Storage.resolveActiveMantras(data);
  }

  function getSessionMantras() {
    if (state.session.active && Array.isArray(state.session.mantras) && state.session.mantras.length) {
      return state.session.mantras;
    }
    return getActiveMantras();
  }

  function targetFor(idx) {
    const list = getSessionMantras();
    const m = list[idx];
    const mode = (state.session.active && state.session.mode) ? state.session.mode : state.prefs.mode;
    if (m && m.counts && m.counts[mode]) return m.counts[mode];
    if (m && m.defaultCounts && m.defaultCounts[mode]) return m.defaultCounts[mode];
    const modeCounts = MODES[mode] || MODES.daily;
    return modeCounts[idx] || 3;
  }

  function getGreeting(name) {
    const hr = new Date().getHours();
    let key = 'greetMorning';
    if (hr >= 4 && hr < 12) key = 'greetMorning';
    else if (hr >= 12 && hr < 17) key = 'greetAfternoon';
    else if (hr >= 17 && hr < 21) key = 'greetEvening';
    else key = 'greetNight';
    const part = t(key);
    if (!state.prefs.personalizedGreeting || !name) return part;
    return `${part}, ${name}`;
  }

  function applyShellTranslations() {
    I18n.setLang(state.prefs.language);
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      if (k) el.textContent = t(k);
    });
    if (headerLangBtn) {
      const meta = I18n.LANG_META[I18n.getLang()] || I18n.LANG_META.en;
      headerLangBtn.textContent = meta.short;
      headerLangBtn.title = `${meta.label} — tap to switch`;
    }
    if (shankhBtn) shankhBtn.title = t('shankhTitle');
    if (miniOpenPracticeBtn) miniOpenPracticeBtn.textContent = t('miniReturn');
  }

  function switchLanguageLive(newLang) {
    const normalized = I18n.normalizeLang(newLang);
    savePrefs({ language: normalized });
    applyShellTranslations();
    const meta = I18n.LANG_META[normalized] || I18n.LANG_META.en;
    showToast(`✓ ${meta.label}`);
    // Re-render current view so all strings update immediately
    if (state.view === 'home') renderHome();
    else if (state.view === 'challenges') renderChallengesView();
    else if (state.view === 'mantras') renderMantrasStudio();
    else if (state.view === 'history') renderHistory();
    else if (state.view === 'settings') renderSettings();
    else if (state.view === 'login') renderLogin({ isEdit: Boolean(Storage.getHistory().user.name) });
  }

  function savePrefs(patch = {}, { silent = false } = {}) {
    state.prefs = Storage.normalizePrefs({ ...state.prefs, ...patch });
    const data = Storage.getHistory();
    data.user.preferences = { ...state.prefs };
    Storage.saveHistory(data);
    applyAppPreferences();
    if (!silent) updateHomeDurationsIfVisible();
  }

  function applyAppPreferences() {
    AudioEngine.applySettings(state.prefs);
    applyShellTranslations();
    document.body.classList.toggle('no-animations', !state.prefs.animations);
    syncHeaderAudioIcon();
    const bgEl = document.getElementById('mantraDeityBg');
    if (bgEl) bgEl.classList.toggle('hidden-bg', !state.prefs.deityBg);
  }

  function syncHeaderAudioIcon() {
    const on = Boolean(state.prefs.ambience);
    if (soundBtn) {
      soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      soundBtn.title = on ? 'Ambience On' : 'Ambience Off';
      const onSvg = soundBtn.querySelector('.icon-sound-on');
      const offSvg = soundBtn.querySelector('.icon-sound-off');
      if (onSvg) onSvg.toggleAttribute('hidden', !on);
      if (offSvg) offSvg.toggleAttribute('hidden', on);
    }
    if (miniAudioBtn) {
      miniAudioBtn.textContent = on ? '♫' : '♩';
    }
  }

  function syncSidebarProfile() {
    const data = Storage.getHistory();
    const name = (data.user && data.user.name) || 'Sadhak';
    if (sidebarUserName) sidebarUserName.textContent = name;
    if (sidebarUserSince) {
      if (data.user.firstVisitDate) {
        const dt = new Date(data.user.firstVisitDate + 'T00:00:00');
        const fmt = Number.isNaN(dt.getTime())
          ? data.user.firstVisitDate
          : new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(dt);
        sidebarUserSince.textContent = `Since ${fmt}`;
      } else {
        sidebarUserSince.textContent = 'Nitya Sadhak';
      }
    }
  }

  function syncChallengeDots(data = Storage.getHistory()) {
    const today = Storage.dateKey();
    const hasPending = (data.challenges || []).some(ch => ch.status === 'active' && !(ch.completedDates || []).includes(today));
    if (sidebarChallengeDot) sidebarChallengeDot.hidden = !hasPending;
    if (mobileChallengeDot) mobileChallengeDot.hidden = !hasPending;
  }

  function syncNavActive(view) {
    document.querySelectorAll('.nav-item, .bottom-nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.nav === view);
    });
    if (sidebarLiveDot) sidebarLiveDot.hidden = !state.session.active;
    if (mobileLiveDot) mobileLiveDot.hidden = !state.session.active;
    syncChallengeDots();
  }

  function syncInstallUI() {
    const standalone = isStandaloneMode();
    if (installHeaderBtn) {
      installHeaderBtn.hidden = standalone;
    }
    const homeBanner = document.getElementById('homeInstallBanner');
    if (homeBanner) {
      homeBanner.hidden = standalone || state.installBannerDismissed;
    }
  }

  function syncMiniPlayer() {
    const show = state.session.active && state.view !== 'practice';
    if (miniPlayer) miniPlayer.hidden = !show;
    screenEl.classList.toggle('has-mini-player', show);
    if (!show) return;

    const s = state.session;
    if (s.phase === 'mantra') {
      const list = getSessionMantras();
      const m = list[s.stage] || list[0];
      if (!m) return;
      miniPlayerSymbol.textContent = m.symbol;
      miniPlayerTitle.textContent = m.title;
      miniPlayerProgress.textContent = `${s.counts[s.stage] || 0} / ${targetFor(s.stage)} • ${s.auto ? (s.paused ? 'Paused' : 'Guided Mode') : 'Manual Mode'}`;
    } else if (s.phase === 'prep') {
      miniPlayerSymbol.textContent = 'ॐ';
      miniPlayerTitle.textContent = 'Preparation & Breathing';
      miniPlayerProgress.textContent = 'Ready to begin';
    } else if (s.phase === 'sankalpa') {
      miniPlayerSymbol.textContent = '✦';
      miniPlayerTitle.textContent = 'Final Sankalpa';
      miniPlayerProgress.textContent = s.paused ? 'Paused' : 'Intention before karma';
    } else if (s.phase === 'meditation') {
      miniPlayerSymbol.textContent = 'ॐ';
      miniPlayerTitle.textContent = 'Silent Meditation';
      miniPlayerProgress.textContent = `${s.meditationRemaining}s remaining`;
    }
    if (miniPlayPauseBtn) {
      miniPlayPauseBtn.textContent = (s.paused || s.meditationPaused) ? '▶' : '⏸';
    }
  }

  /* =====================================================
     NAVIGATION
  ===================================================== */
  function stopActiveRecorderIfAny() {
    if (state.mantrasUI.activeRecorder) {
      try { state.mantrasUI.activeRecorder.stop(); } catch {}
      state.mantrasUI.activeRecorder = null;
    }
  }

  function navigate(view, opts = {}) {
    const data = Storage.getHistory();
    if (!data.user.name && view !== 'login') {
      renderLogin({ isEdit: false });
      return;
    }
    if (view !== 'mantras') stopActiveRecorderIfAny();
    state.view = view;
    document.body.classList.toggle('onboarding-view', !data.user.name && view === 'login');
    syncNavActive(view);
    if (screenEl) screenEl.scrollTop = 0;

    if (view === 'login') {
      renderLogin(opts);
    } else if (view === 'home') {
      renderHome();
    } else if (view === 'practice') {
      if (state.session.active) {
        renderCurrentSessionPhase();
      } else {
        startNewSession();
      }
    } else if (view === 'challenges') {
      renderChallengesView(opts);
    } else if (view === 'mantras') {
      renderMantrasStudio(opts);
    } else if (view === 'history') {
      renderHistory();
    } else if (view === 'settings') {
      renderSettings();
    }
    syncMiniPlayer();
  }

  /* =====================================================
     1. LOGIN / EDIT PROFILE VIEW
  ===================================================== */
  function renderLogin({ isEdit = false } = {}) {
    state.view = 'login';
    const data = Storage.getHistory();
    document.body.classList.toggle('onboarding-view', !data.user.name);
    screenEl.replaceChildren(cloneTemplate('loginTemplate'));
    const currentName = data.user.name || '';
    const input = document.getElementById('userNameInput');
    const form = document.getElementById('loginForm');
    const err = document.getElementById('loginError');
    const cancelBtn = document.getElementById('cancelEditNameBtn');
    const importBtn = document.getElementById('importJsonLoginBtn');

    if (isEdit && currentName) {
      document.getElementById('loginEyebrow').textContent = t('loginEditEyebrow');
      document.getElementById('loginDesc').textContent = t('loginEditDesc');
      document.getElementById('saveNameBtn').textContent = t('loginUpdateSubmit');
      cancelBtn.textContent = t('cancel');
      cancelBtn.hidden = false;
      cancelBtn.onclick = () => navigate('home');
    } else {
      document.getElementById('loginEyebrow').textContent = t('loginEyebrow');
      document.getElementById('loginDesc').textContent = t('loginDesc');
      document.getElementById('saveNameBtn').textContent = t('loginSubmit');
    }
    const nameLbl = document.getElementById('loginNameLabel');
    if (nameLbl) nameLbl.textContent = t('loginNameLabel');
    const langLbl = document.getElementById('loginLangLabel');
    if (langLbl) langLbl.textContent = t('loginLangLabel');
    err.textContent = t('loginNameError');
    importBtn.textContent = t('loginRestore');

    // Language selector buttons on Login
    const langBtns = document.querySelectorAll('#loginLangChoices .lang-choice-btn');
    const paintLangChoices = () => langBtns.forEach(b => b.classList.toggle('active', b.dataset.lang === state.prefs.language));
    paintLangChoices();
    langBtns.forEach(b => {
      b.onclick = () => {
        savePrefs({ language: b.dataset.lang }, { silent: true });
        paintLangChoices();
        renderLogin({ isEdit });
      };
    });

    input.value = currentName;
    setTimeout(() => input.focus(), 60);
    input.addEventListener('input', () => { err.hidden = true; });
    importBtn.onclick = triggerImportJson;
    const cloudLoginBtn = document.getElementById('cloudLoginOnboardingBtn');
    if (cloudLoginBtn) cloudLoginBtn.onclick = () => openCloudAuthModal('login');

    form.onsubmit = e => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) {
        err.hidden = false;
        input.focus();
        return;
      }
      const hist = Storage.getHistory();
      const nowIso = new Date().toISOString();
      hist.user.name = val;
      hist.user.loggedIn = true;
      hist.user.firstVisitDate = hist.user.firstVisitDate || Storage.dateKey();
      hist.user.createdAt = hist.user.createdAt || nowIso;
      hist.user.preferences = { ...state.prefs };
      hist.history = hist.history.map(item => ({ ...item, userName: item.userName || val }));
      Storage.saveHistory(hist);
      syncSidebarProfile();
      AudioEngine.ensureAudioCtx();
      AudioEngine.bell();
      showToast(currentName ? '✓ Profile updated' : `🙏 Welcome, ${val}`);
      navigate('home');
    };
  }

  /* =====================================================
     2. HOME DASHBOARD VIEW
  ===================================================== */
  function formatModeSeqSummary(activeMantras, modeKey) {
    const reps = activeMantras.map(m => (m.counts && m.counts[modeKey]) || (m.defaultCounts && m.defaultCounts[modeKey]) || 3);
    if (reps.length <= 5) return reps.join(' • ');
    const sum = reps.reduce((a, b) => a + b, 0);
    return `${reps.length} mantras • ${sum} chants`;
  }

  function updateHomeDurationsIfVisible() {
    const activeMantras = getActiveMantras();
    const dDaily = document.getElementById('durDaily');
    const dQuick = document.getElementById('durQuick');
    const dDeep = document.getElementById('durDeep');
    if (dDaily) dDaily.textContent = `~ ${estimateModeMinutes('daily', state.prefs, activeMantras)} min`;
    if (dQuick) dQuick.textContent = `~ ${estimateModeMinutes('quick', state.prefs, activeMantras)} min`;
    if (dDeep) dDeep.textContent = `~ ${estimateModeMinutes('deep', state.prefs, activeMantras)} min`;
    const sDaily = document.getElementById('seqDaily');
    const sQuick = document.getElementById('seqQuick');
    const sDeep = document.getElementById('seqDeep');
    if (sDaily) sDaily.textContent = formatModeSeqSummary(activeMantras, 'daily');
    if (sQuick) sQuick.textContent = formatModeSeqSummary(activeMantras, 'quick');
    if (sDeep) sDeep.textContent = formatModeSeqSummary(activeMantras, 'deep');
  }

  function renderHome() {
    screenEl.replaceChildren(cloneTemplate('homeTemplate'));
    const data = Storage.getHistory();
    const today = Storage.dateKey();
    const todaySessions = (data.days[today] && data.days[today].prayers) || 0;

    document.getElementById('homeGreetingText').textContent = getGreeting(data.user.name);
    const homeTitleEl = screenEl.querySelector('.home-title');
    const homeTaglineEl = screenEl.querySelector('.home-tagline');
    if (homeTitleEl) homeTitleEl.textContent = t('homeTitle');
    if (homeTaglineEl) homeTaglineEl.textContent = t('homeTagline');
    const modeNameMap = { daily: t('modeDaily'), quick: t('modeQuick'), deep: t('modeDeep') };
    screenEl.querySelectorAll('.mode-card').forEach(c => {
      const strong = c.querySelector('strong');
      if (strong && modeNameMap[c.dataset.mode]) strong.textContent = modeNameMap[c.dataset.mode];
    });
    const guidedCopy = screenEl.querySelector('.guided-copy');
    if (guidedCopy) {
      guidedCopy.querySelector('strong').textContent = t('guidedTitle');
      guidedCopy.querySelector('span').textContent = t('guidedDesc');
    }
    const statLabels = screenEl.querySelectorAll('.stats-text span');
    if (statLabels[0]) statLabels[0].textContent = t('statStreak');
    if (statLabels[1]) statLabels[1].textContent = t('statChants');
    if (statLabels[2]) statLabels[2].textContent = t('statSessions');
    if (statLabels[3]) statLabels[3].textContent = t('statToday');
    const bannerCopy = screenEl.querySelector('.install-banner-copy');
    if (bannerCopy) {
      bannerCopy.querySelector('strong').textContent = t('installBannerTitle');
      bannerCopy.querySelector('span').textContent = t('installBannerDesc');
    }
    updateHomeDurationsIfVisible();

    if (state.recentCompletionGlow) {
      const diya = document.getElementById('homeDiyaHero');
      if (diya) {
        diya.classList.add('illuminated');
        setTimeout(() => diya.classList.remove('illuminated'), 3500);
      }
      state.recentCompletionGlow = false;
    }

    // Mode Cards
    const modeCards = document.querySelectorAll('.mode-card');
    const paintModes = () => modeCards.forEach(c => {
      const active = c.dataset.mode === state.prefs.mode;
      c.classList.toggle('active', active);
      c.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    paintModes();
    modeCards.forEach(card => {
      card.onclick = () => {
        if (state.prefs.mode === card.dataset.mode) return;
        savePrefs({ mode: card.dataset.mode });
        paintModes();
        showToast(`✓ ${card.querySelector('strong').textContent} mode`);
      };
    });

    // Guided Chanting / Auto Mode Toggle
    const autoToggle = document.getElementById('autoToggleHome');
    const autoStateLabel = document.getElementById('autoHomeState');
    const beginBtn = document.getElementById('beginBtn');

    const syncHomeCta = () => {
      autoToggle.checked = Boolean(state.prefs.auto);
      autoStateLabel.textContent = state.prefs.auto ? t('on') : t('off');
      if (state.session.active) {
        beginBtn.textContent = t('resumeSadhana');
      } else {
        beginBtn.textContent = state.prefs.auto ? t('beginGuided') : t('beginManual');
      }
    };
    syncHomeCta();

    autoToggle.onchange = () => {
      savePrefs({ auto: autoToggle.checked });
      syncHomeCta();
      showToast(`✓ ${t('guidedTitle')}: ${autoToggle.checked ? t('on') : t('off')}`);
    };

    beginBtn.onclick = () => {
      AudioEngine.ensureAudioCtx();
      if (state.prefs.ambience) AudioEngine.startAmbience();
      AudioEngine.bell();
      if (state.session.active) {
        navigate('practice');
      } else {
        startNewSession();
      }
    };

    // Live Practice Statistics
    document.getElementById('statStreak').textContent = Storage.currentStreak(data);
    document.getElementById('statChants').textContent = data.totalChants.toLocaleString('en-IN');
    document.getElementById('statSessions').textContent = data.totalPrayers;
    const todayEl = document.getElementById('statToday');
    if (todayEl) todayEl.textContent = todaySessions;

    // Active Challenge Card & Smart Reminder Banner on Home
    paintHomeChallengeWidget(data);
    paintHomeReminderBanner(data);

    // Mobile PWA Install Banner
    const homeInstallBtn = document.getElementById('homeInstallBtn');
    const dismissHomeInstallBtn = document.getElementById('dismissHomeInstallBtn');
    if (homeInstallBtn) {
      homeInstallBtn.textContent = t('installBtn');
      homeInstallBtn.onclick = triggerInstall;
    }
    if (dismissHomeInstallBtn) {
      dismissHomeInstallBtn.onclick = () => {
        state.installBannerDismissed = true;
        syncInstallUI();
      };
    }
    syncInstallUI();
  }

  function paintHomeReminderBanner(data = Storage.getHistory()) {
    const banner = document.getElementById('homeReminderBanner');
    if (!banner) return;
    const today = Storage.dateKey();
    if (state.challengesUI.reminderDismissedDate === today) {
      banner.hidden = true;
      return;
    }
    const due = (data.challenges || []).find(ch => Challenges.isReminderDue(ch, today));
    if (!due) {
      banner.hidden = true;
      return;
    }
    const st = Challenges.getStats(due, today);
    const title = Challenges.localizedField(due, 'title');
    document.getElementById('homeReminderTitle').textContent = t('reminderDuePrefix');
    document.getElementById('homeReminderDesc').textContent = t('reminderDueDesc', { title, day: st.currentDay, total: st.total });
    banner.hidden = false;
    document.getElementById('homeReminderStartBtn').onclick = () => startChallengeSession(due);
    document.getElementById('homeReminderDismissBtn').onclick = () => {
      state.challengesUI.reminderDismissedDate = today;
      banner.hidden = true;
    };
  }

  function paintHomeChallengeWidget(data = Storage.getHistory()) {
    const card = document.getElementById('homeChallengeCard');
    if (!card) return;
    const today = Storage.dateKey();
    const activeList = (data.challenges || []).filter(ch => ch.status === 'active');
    if (!activeList.length) {
      card.innerHTML = `
        <div class="home-ch-top">
          <div class="home-ch-left">
            <span class="home-ch-icon" aria-hidden="true">🎯</span>
            <div class="home-ch-copy">
              <strong>${escapeHtml(t('homeChallengeEmptyTitle'))}</strong>
              <span>${escapeHtml(t('homeChallengeEmptyDesc'))}</span>
            </div>
          </div>
          <button type="button" class="secondary-btn small-btn" id="homeExploreChBtn">${escapeHtml(t('homeChallengeExploreBtn'))}</button>
        </div>
      `;
      document.getElementById('homeExploreChBtn').onclick = () => navigate('challenges', { subtab: 'explore' });
      return;
    }

    const primary = activeList.find(ch => !(ch.completedDates || []).includes(today)) || activeList[0];
    const st = Challenges.getStats(primary, today);
    const title = Challenges.localizedField(primary, 'title');
    const timeLabel = Challenges.formatTime12h(primary.reminderTime);

    card.innerHTML = `
      <div class="home-ch-top">
        <div class="home-ch-left">
          <span class="home-ch-icon" aria-hidden="true">${escapeHtml(primary.icon || '🎯')}</span>
          <div class="home-ch-copy">
            <strong>${escapeHtml(title)}</strong>
            <span>${escapeHtml(t('chDayProgress', { done: st.doneCount, total: st.total }))} • ${escapeHtml(t('chReminderAt', { time: timeLabel }))}</span>
          </div>
        </div>
        <span class="status-badge">${escapeHtml(st.doneToday ? t('chTodayDone') : t('chTodayPending'))}</span>
      </div>
      <div class="home-ch-progress-track"><div class="home-ch-progress-fill" style="width:${st.pct}%"></div></div>
      <div class="home-ch-actions">
        <button type="button" class="${st.doneToday ? 'secondary-btn' : 'gold-cta-btn small-cta'} small-btn" id="homeStartChBtn">
          ${escapeHtml(st.doneToday ? t('homeChallengeDoneToday') : t('homeChallengeStartToday'))}
        </button>
        <button type="button" class="ghost-btn small-btn" id="homeManageChBtn">${escapeHtml(t('homeChallengeViewAll'))} (${activeList.length})</button>
      </div>
    `;
    document.getElementById('homeStartChBtn').onclick = () => startChallengeSession(primary);
    document.getElementById('homeManageChBtn').onclick = () => navigate('challenges', { subtab: 'active' });
  }

  /* =====================================================
     3. PRACTICE SESSION ENGINE
  ===================================================== */
  function cancelSessionTimers() {
    state.session.autoRunId++;
    clearTimeout(state.session.autoTimer);
    clearTimeout(state.session.prepTimer);
    clearInterval(state.session.meditationTimer);
    state.session.autoTimer = null;
    state.session.prepTimer = null;
    state.session.meditationTimer = null;
    AudioEngine.stopCurrentAudio();
  }

  function startNewSession({ overrideMantras = null, overrideMode = null, challengeId = null, customSankalpa = '' } = {}) {
    cancelSessionTimers();
    const mantras = (Array.isArray(overrideMantras) && overrideMantras.length) ? overrideMantras : getActiveMantras();
    const sessionMode = (overrideMode && MODES[overrideMode]) ? overrideMode : state.prefs.mode;
    state.session = {
      active: true,
      mode: sessionMode,
      mantras,
      challengeId,
      customSankalpa,
      phase: 'prep',
      stage: 0,
      counts: mantras.map(() => 0),
      stageRecorded: mantras.map(() => false),
      sessionRecorded: false,
      startedAt: Date.now(),
      auto: Boolean(state.prefs.auto),
      paused: false,
      meditationRemaining: state.prefs.meditationSeconds || 30,
      meditationPaused: false,
      meditationTimer: null,
      autoRunId: state.session.autoRunId + 1,
      autoTimer: null,
      prepTimer: null,
    };
    acquireWakeLock();
    state.view = 'practice';
    syncNavActive('practice');
    renderPrepPhase();
    syncMiniPlayer();
  }

  function startChallengeSession(challenge) {
    if (!challenge) return;
    const data = Storage.getHistory();
    const mantras = (challenge.mantraKeys || [])
      .map((k, idx) => {
        const base = Storage.resolveMantraByKey(k, data);
        if (!base) return null;
        const rawPill = String(base.pill || base.deity || 'Mantra').replace(/^Step\s+\d+\s*[•·-]\s*/i, '');
        return {
          ...base,
          pill: `Step ${idx + 1} • ${rawPill}`,
          counts: { ...(base.defaultCounts || { quick: 3, daily: 11, deep: 21 }) },
        };
      })
      .filter(Boolean);
    AudioEngine.ensureAudioCtx();
    if (state.prefs.ambience) AudioEngine.startAmbience();
    AudioEngine.bell();
    startNewSession({
      overrideMantras: mantras.length ? mantras : null,
      overrideMode: challenge.mode || state.prefs.mode,
      challengeId: challenge.id,
      customSankalpa: Challenges.localizedField(challenge, 'sankalpa'),
    });
  }

  function endActiveSession({ confirmFirst = true } = {}) {
    if (!state.session.active) return;
    if (confirmFirst && !confirm('End the current Sadhana session? Progress from incomplete mantras will not be saved.')) return;
    cancelSessionTimers();
    releaseWakeLock();
    state.session.active = false;
    state.session.phase = 'idle';
    syncNavActive(state.view);
    syncMiniPlayer();
    showToast('Session ended');
    if (state.view === 'practice') navigate('home');
    else if (state.view === 'home') renderHome();
  }

  function renderCurrentSessionPhase() {
    const phase = state.session.phase;
    if (phase === 'prep') renderPrepPhase();
    else if (phase === 'mantra') renderMantraPhase(state.session.stage, { autoStart: false });
    else if (phase === 'sankalpa') renderSankalpaPhase({ autoStart: false });
    else if (phase === 'meditation') renderMeditationPhase({ resumeOnly: true });
    else renderHome();
  }

  function renderPrepPhase() {
    state.session.phase = 'prep';
    if (state.view === 'practice') {
      if (screenEl) screenEl.scrollTop = 0;
      screenEl.replaceChildren(cloneTemplate('prepTemplate'));
      const eyebrow = screenEl.querySelector('.prep-card .eyebrow');
      const h2 = screenEl.querySelector('.prep-card h2');
      const rows = screenEl.querySelectorAll('.prep-row span:last-child');
      if (eyebrow) eyebrow.textContent = t('prepEyebrow');
      if (h2) h2.textContent = t('prepTitle');
      if (rows[0]) rows[0].textContent = t('prep1');
      if (rows[1]) rows[1].textContent = t('prep2');
      if (rows[2]) rows[2].textContent = t('prep3');
      const firstM = getSessionMantras()[0];
      const startBtn = document.getElementById('startChantingBtn');
      if (startBtn && firstM) startBtn.textContent = `Begin ${firstM.title} →`;
      const prepShankhBtn = document.getElementById('prepShankhBtn');
      if (prepShankhBtn) {
        prepShankhBtn.textContent = `🐚 ${t('shankhBtnLabel')}`;
        prepShankhBtn.onclick = triggerShankhNaad;
      }
      const cancelBtn = document.getElementById('cancelPrepBtn');
      if (cancelBtn) cancelBtn.textContent = t('prepReturnHome');
      startBtn.onclick = () => {
        clearTimeout(state.session.prepTimer);
        AudioEngine.ensureAudioCtx();
        enterMantraStage(0);
      };
      document.getElementById('cancelPrepBtn').onclick = () => {
        endActiveSession({ confirmFirst: false });
      };
    }
    if (state.session.auto) {
      clearTimeout(state.session.prepTimer);
      state.session.prepTimer = setTimeout(() => {
        if (state.session.active && state.session.phase === 'prep' && !state.session.paused) {
          enterMantraStage(0);
        }
      }, 3200);
    }
    syncMiniPlayer();
  }

  function enterMantraStage(index) {
    clearTimeout(state.session.autoTimer);
    AudioEngine.stopCurrentAudio();
    state.session.autoRunId++;
    state.session.phase = 'mantra';
    state.session.stage = index;
    state.session.paused = false;
    if (state.view === 'practice') {
      renderMantraPhase(index, { autoStart: true });
    } else if (state.session.auto) {
      state.session.autoTimer = setTimeout(() => runAutoCurrentMantra(), 350);
    }
    syncMiniPlayer();
  }

  function buildCircularMala(total) {
    const group = document.getElementById('malaBeadsGroup');
    if (!group) return;
    group.innerHTML = '';
    const cx = 110, cy = 110, r = 98;
    const beadR = total > 15 ? 4.2 : (total > 7 ? 5.2 : 6.2);
    for (let i = 0; i < total; i++) {
      const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', x.toFixed(2));
      c.setAttribute('cy', y.toFixed(2));
      c.setAttribute('r', String(beadR));
      c.setAttribute('class', 'mala-bead');
      c.dataset.i = String(i);
      group.appendChild(c);
    }
  }

  let deityPulseTimer = null;
  function updateDeityAura() {
    const bgEl = document.getElementById('mantraDeityBg');
    if (!bgEl) return;
    bgEl.classList.toggle('hidden-bg', !state.prefs.deityBg);
    const count = state.session.counts[state.session.stage] || 0;
    const total = Math.max(1, targetFor(state.session.stage));
    const ratio = Math.min(1, Math.max(0, count / total));
    bgEl.style.setProperty('--deity-opacity', (0.38 + ratio * 0.36).toFixed(3));
    bgEl.style.setProperty('--deity-bright', (0.90 + ratio * 0.24).toFixed(3));
    bgEl.style.setProperty('--deity-scale', (1 + ratio * 0.045).toFixed(4));
  }

  function pulseDeityAura() {
    const card = document.getElementById('mantraCard');
    if (!card || !state.prefs.animations) return;
    card.classList.remove('chant-pulse');
    void card.offsetWidth;
    card.classList.add('chant-pulse');
    clearTimeout(deityPulseTimer);
    deityPulseTimer = setTimeout(() => card.classList.remove('chant-pulse'), 950);
  }

  function highlightMantraLine(lineIdx) {
    const lines = document.querySelectorAll('#sanskritBlock .sanskrit-line');
    lines.forEach((el, idx) => {
      el.classList.toggle('active-line', lineIdx === -1 ? false : (lineIdx === 'all' || idx === lineIdx));
    });
  }

  function setPlaybackStatus(text, active = false) {
    const tx = document.getElementById('playbackStatusText');
    const pulse = document.getElementById('voicePulse');
    if (tx) tx.textContent = text;
    if (pulse) pulse.hidden = !active;
  }

  function syncPlayPauseButton() {
    const btn = document.getElementById('playPauseBtn');
    if (btn) {
      const playing = state.session.auto && !state.session.paused;
      btn.textContent = playing ? '⏸' : '▶';
      btn.title = playing ? 'Pause chanting' : 'Play / Resume chanting';
    }
    syncMiniPlayer();
  }

  function updateCounterUI() {
    const idx = state.session.stage;
    const count = state.session.counts[idx];
    const total = targetFor(idx);
    const countNowEl = document.getElementById('countNow');
    if (countNowEl) countNowEl.textContent = count;

    const ringEl = document.getElementById('ringProgress');
    if (ringEl) {
      const circumference = 2 * Math.PI * 84;
      ringEl.style.strokeDashoffset = circumference * (1 - count / total);
    }

    document.querySelectorAll('#malaBeadsGroup .mala-bead').forEach((b, i) => {
      b.classList.toggle('done', i < count);
      b.classList.toggle('current', i === count && count < total);
    });

    const list = getSessionMantras();
    const overallStep = idx + (count / total);
    const fill = document.getElementById('sessionProgressFill');
    if (fill) {
      const pct = Math.min(78, 8 + (overallStep / Math.max(1, list.length)) * 70);
      fill.style.width = `${pct.toFixed(1)}%`;
    }

    updateDeityAura();
    syncMiniPlayer();
  }

  function updateMantraHistoryStat(idx) {
    const el = document.getElementById('mantraHistoryStat');
    if (!el) return;
    const m = getSessionMantras()[idx];
    if (!m) return;
    const data = Storage.getHistory();
    const st = data.prayerCounts[m.key] || { completed: 0, chants: 0 };
    const sessLbl = st.completed === 1 ? 'session' : 'sessions';
    const chantLbl = st.chants === 1 ? 'chant' : 'chants';
    el.innerHTML = `Saved total: <strong>${st.completed}</strong> ${sessLbl} (${st.chants.toLocaleString('en-IN')} ${chantLbl})`;
  }

  function recordMantraComplete(idx) {
    if (state.session.stageRecorded[idx]) return;
    const m = getSessionMantras()[idx];
    if (!m) return;
    state.session.stageRecorded[idx] = true;
    const count = state.session.counts[idx] || targetFor(idx);
    const data = Storage.getHistory();
    if (!data.prayerCounts[m.key]) {
      data.prayerCounts[m.key] = { title: m.title, completed: 0, chants: 0 };
    }
    data.prayerCounts[m.key].completed += 1;
    data.prayerCounts[m.key].chants += count;
    data.totalChants += count;
    Storage.saveHistory(data);
    updateMantraHistoryStat(idx);
  }

  function renderMantraPhase(index, { autoStart = true } = {}) {
    const list = getSessionMantras();
    const m = list[index];
    if (!m) { enterSankalpa(); return; }
    const target = targetFor(index);
    const activeMode = state.session.mode || state.prefs.mode;
    if (screenEl) screenEl.scrollTop = 0;
    screenEl.replaceChildren(cloneTemplate('practiceTemplate'));

    const bgEl = document.getElementById('mantraDeityBg');
    if (bgEl) {
      if (m.image) {
        bgEl.classList.remove('aura-only');
        bgEl.style.backgroundImage = `url("${m.image}")`;
      } else {
        bgEl.style.backgroundImage = '';
        bgEl.classList.add('aura-only');
        bgEl.style.setProperty('--mantra-accent', m.accent || '#F5C36A');
      }
      bgEl.classList.toggle('hidden-bg', !state.prefs.deityBg);
      requestAnimationFrame(() => bgEl.classList.add('ready'));
    }

    document.getElementById('stagePill').textContent = m.pill;
    document.getElementById('practiceModeBadge').textContent = `${activeMode[0].toUpperCase() + activeMode.slice(1)} Mode`;
    document.getElementById('sessionStepLabel').textContent = `Mantra ${index + 1} of ${list.length}`;
    const endBtn = document.getElementById('endSessionBtn');
    if (endBtn) endBtn.onclick = () => endActiveSession({ confirmFirst: true });
    document.getElementById('stageSymbol').textContent = m.symbol || 'ॐ';
    document.getElementById('stageTitle').textContent = m.title;
    document.getElementById('stagePurpose').textContent = m.purpose || '';

    const sanskritBlock = document.getElementById('sanskritBlock');
    sanskritBlock.innerHTML = m.lines.map(line => `<div class="sanskrit-line">${escapeHtml(line)}</div>`).join('');

    const translitEl = document.getElementById('translitText');
    translitEl.textContent = m.translit || '';
    translitEl.hidden = !m.translit;

    const hiEl = document.getElementById('hindiMeaningText');
    const enEl = document.getElementById('meaningText');
    hiEl.textContent = m.hindiMeaning || '';
    hiEl.hidden = !m.hindiMeaning;
    enEl.textContent = m.meaning || '';
    enEl.hidden = !m.meaning;
    const meaningBox = hiEl.parentElement;
    if (meaningBox) meaningBox.hidden = !m.hindiMeaning && !m.meaning;

    document.getElementById('countTarget').textContent = target;
    document.getElementById('malaCenterHint').textContent = state.session.auto ? 'Guided chanting' : 'Tap to count';

    // Controls
    const autoToggle = document.getElementById('autoToggleMantra');
    const autoLabel = document.getElementById('autoMantraLabel');
    autoToggle.checked = state.session.auto;
    autoLabel.textContent = state.session.auto ? 'Auto On' : 'Auto';
    autoToggle.onchange = () => {
      state.session.auto = autoToggle.checked;
      state.session.paused = false;
      autoLabel.textContent = state.session.auto ? 'Auto On' : 'Auto';
      document.getElementById('malaCenterHint').textContent = state.session.auto ? 'Guided chanting' : 'Tap to count';
      savePrefs({ auto: state.session.auto });
      if (state.session.auto) {
        state.session.autoRunId++;
        clearTimeout(state.session.autoTimer);
        state.session.autoTimer = setTimeout(() => runAutoCurrentMantra(), 280);
      } else {
        state.session.autoRunId++;
        clearTimeout(state.session.autoTimer);
        AudioEngine.stopCurrentAudio();
        highlightMantraLine(-1);
        setPlaybackStatus('Manual counting mode', false);
      }
      syncPlayPauseButton();
    };

    const volSlider = document.getElementById('practiceVolumeSlider');
    volSlider.value = state.prefs.chantVolume;
    volSlider.oninput = () => {
      state.prefs.chantVolume = Number(volSlider.value);
      AudioEngine.applySettings(state.prefs);
    };
    volSlider.onchange = () => {
      savePrefs({ chantVolume: Number(volSlider.value) }, { silent: true });
    };

    document.getElementById('prevStepBtn').onclick = () => {
      if (index > 0) enterMantraStage(index - 1);
      else renderPrepPhase();
    };
    document.getElementById('nextStepBtn').onclick = () => {
      if (index < list.length - 1) enterMantraStage(index + 1);
      else enterSankalpa();
    };
    document.getElementById('playPauseBtn').onclick = () => togglePlayPause();
    document.getElementById('repeatAudioBtn').onclick = () => {
      if (state.session.auto) {
        state.session.autoRunId++;
        clearTimeout(state.session.autoTimer);
        AudioEngine.stopCurrentAudio();
        state.session.paused = false;
        runAutoCurrentMantra();
      } else {
        playSinglePreview(m);
      }
    };

    document.getElementById('minusBtn').onclick = () => changeCount(-1);
    document.getElementById('countBtn').onclick = () => changeCount(1);
    const ring = document.getElementById('counterRing');
    ring.onclick = () => changeCount(1);
    ring.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); changeCount(1); } };

    buildCircularMala(target);
    updateCounterUI();
    updateMantraHistoryStat(index);
    syncPlayPauseButton();

    if (autoStart && state.session.auto && !state.session.paused) {
      setPlaybackStatus('Preparing guided chanting…', true);
      state.session.autoTimer = setTimeout(() => runAutoCurrentMantra(), 320);
    } else if (state.session.auto && state.session.paused) {
      setPlaybackStatus('Chanting paused', false);
    } else {
      setPlaybackStatus('Tap the mala or press ▶ to chant', false);
    }
  }

  async function playSinglePreview(m) {
    AudioEngine.stopCurrentAudio();
    setPlaybackStatus(`Playing ${m.title}…`, true);
    highlightMantraLine(m.lines.length > 1 ? 0 : 'all');
    await AudioEngine.speakAsync(m.voice || m.lines.join(', '), {
      audioUrl: m.audio || null,
      customAudioKey: m.hasCustomAudio ? m.key : null,
      translit: m.translit || '',
      baseSeconds: m.baseSeconds || 8,
      onLineTick: ratio => {
        if (m.lines.length > 1) {
          highlightMantraLine(Math.min(m.lines.length - 1, Math.floor(ratio * m.lines.length)));
        }
      },
    });
    highlightMantraLine(-1);
    setPlaybackStatus('Ready to chant', false);
  }

  function togglePlayPause() {
    const s = state.session;
    if (s.phase === 'meditation') {
      s.meditationPaused = !s.meditationPaused;
      const btn = document.getElementById('pauseMeditationBtn');
      if (btn) btn.textContent = s.meditationPaused ? '▶ Resume' : '⏸ Pause';
      syncMiniPlayer();
      return;
    }
    if (s.phase === 'sankalpa' || s.phase === 'prep') {
      if (!s.paused) {
        s.paused = true;
        clearTimeout(s.prepTimer);
        clearTimeout(s.autoTimer);
        AudioEngine.pausePlayback();
      } else {
        s.paused = false;
        if (s.phase === 'sankalpa') {
          if (AudioEngine.engine.currentAudio && AudioEngine.engine.currentAudio.paused) {
            AudioEngine.resumePlayback();
          } else if (s.auto) {
            runAutoSankalpa();
          }
        } else if (s.phase === 'prep' && s.auto) {
          renderPrepPhase();
        }
      }
      syncMiniPlayer();
      return;
    }
    if (s.phase !== 'mantra') return;

    if (!s.auto) {
      // Turn on Auto mode and start chanting
      s.auto = true;
      s.paused = false;
      const t = document.getElementById('autoToggleMantra');
      if (t) t.checked = true;
      syncPlayPauseButton();
      runAutoCurrentMantra();
      return;
    }

    if (!s.paused) {
      s.paused = true;
      clearTimeout(s.autoTimer);
      AudioEngine.pausePlayback();
      setPlaybackStatus('Paused — press ▶ to resume', false);
      syncPlayPauseButton();
    } else {
      s.paused = false;
      setPlaybackStatus('Resuming guided chanting…', true);
      syncPlayPauseButton();
      if (AudioEngine.engine.currentAudio && AudioEngine.engine.currentAudio.paused) {
        AudioEngine.resumePlayback();
      } else {
        AudioEngine.stopCurrentAudio();
        runAutoCurrentMantra();
      }
    }
  }

  async function runAutoCurrentMantra() {
    const s = state.session;
    if (!s.active || s.phase !== 'mantra' || !s.auto || s.paused) return;
    const runId = ++s.autoRunId;
    const idx = s.stage;
    const list = getSessionMantras();
    const total = targetFor(idx);
    const m = list[idx];
    if (!m) { enterSankalpa(); return; }

    while (s.active && s.auto && !s.paused && runId === s.autoRunId && s.phase === 'mantra' && s.stage === idx && s.counts[idx] < total) {
      const next = s.counts[idx] + 1;
      setPlaybackStatus(`Chanting ${next} of ${total} • listen & chant along`, true);
      highlightMantraLine(m.lines.length > 1 ? 0 : 'all');

      const ok = await AudioEngine.speakAsync(m.voice || m.lines.join(', '), {
        audioUrl: m.audio || null,
        customAudioKey: m.hasCustomAudio ? m.key : null,
        translit: m.translit || '',
        baseSeconds: m.baseSeconds || 8,
        onLineTick: ratio => {
          if (runId !== s.autoRunId || s.paused) return;
          if (m.lines.length > 1) {
            highlightMantraLine(Math.min(m.lines.length - 1, Math.floor(ratio * m.lines.length)));
          }
        },
      });

      highlightMantraLine(-1);
      if (!s.active || !s.auto || s.paused || runId !== s.autoRunId || s.phase !== 'mantra' || s.stage !== idx) return;

      if (ok) {
        s.counts[idx] = Math.min(total, s.counts[idx] + 1);
        updateCounterUI();
        AudioEngine.softTick();
        pulseDeityAura();
      }

      if (s.counts[idx] >= total) {
        recordMantraComplete(idx);
        setPlaybackStatus('Mantra complete • transitioning…', false);
        AudioEngine.bell();
        s.autoTimer = setTimeout(() => {
          if (!s.active || !s.auto || s.paused || runId !== s.autoRunId) return;
          if (idx < list.length - 1) enterMantraStage(idx + 1);
          else enterSankalpa();
        }, state.prefs.transitionIntervalMs || 800);
        return;
      }

      await new Promise(r => { s.autoTimer = setTimeout(r, state.prefs.repIntervalMs || 400); });
    }
  }

  function changeCount(delta) {
    const s = state.session;
    if (s.phase !== 'mantra') return;
    // Pause Auto for this session to prevent duplicate counting
    if (s.auto) {
      s.auto = false;
      s.paused = false;
      s.autoRunId++;
      clearTimeout(s.autoTimer);
      AudioEngine.stopCurrentAudio();
      highlightMantraLine(-1);
      const t = document.getElementById('autoToggleMantra');
      if (t) t.checked = false;
      const lbl = document.getElementById('autoMantraLabel');
      if (lbl) lbl.textContent = 'Auto';
      setPlaybackStatus('Manual counting active', false);
      syncPlayPauseButton();
    }

    const idx = s.stage;
    const total = targetFor(idx);
    const prev = s.counts[idx];
    clearTimeout(s.autoTimer);
    s.counts[idx] = Math.min(total, Math.max(0, prev + delta));
    updateCounterUI();
    if (delta > 0 && s.counts[idx] > prev) {
      AudioEngine.softTick();
      vibrate(12);
      pulseDeityAura();
    }
    if (s.counts[idx] === total && prev < total) {
      AudioEngine.bell();
      vibrate([20, 40, 20]);
      s.autoTimer = setTimeout(() => {
        const list = getSessionMantras();
        if (state.session.phase !== 'mantra' || state.session.stage !== idx || state.session.counts[idx] < total) return;
        recordMantraComplete(idx);
        if (idx < list.length - 1) enterMantraStage(idx + 1);
        else enterSankalpa();
      }, 650);
    }
  }

  function enterSankalpa() {
    clearTimeout(state.session.autoTimer);
    AudioEngine.stopCurrentAudio();
    state.session.autoRunId++;
    state.session.phase = 'sankalpa';
    if (state.view === 'practice') {
      renderSankalpaPhase({ autoStart: true });
    } else if (state.session.auto) {
      runAutoSankalpa();
    }
    syncMiniPlayer();
  }

  function renderSankalpaPhase({ autoStart = true } = {}) {
    if (screenEl) screenEl.scrollTop = 0;
    screenEl.replaceChildren(cloneTemplate('sankalpaTemplate'));
    const pillEl = screenEl.querySelector('.stage-pill');
    const headEl = screenEl.querySelector('.sankalpa-card h2');
    const quoteEl = document.getElementById('sankalpaBlockquote');
    if (pillEl) pillEl.textContent = t('sankalpaStep');
    if (headEl) headEl.textContent = t('sankalpaHeading');

    const lang = I18n.getLang();
    if (quoteEl) {
      if (state.session.customSankalpa) {
        quoteEl.textContent = state.session.customSankalpa;
      } else if (lang === 'hinglish') {
        quoteEl.innerHTML = SANKALPA_VOICE.translit.split('. ').map(s => escapeHtml(s)).join('.<br><br>');
      } else if (lang === 'en') {
        quoteEl.innerHTML = `${SANKALPA_VOICE.text.split('। ').map(s => escapeHtml(s)).join('।<br>')}<br><br><span style="font-family:var(--font-ui);font-size:0.9rem;color:var(--text-secondary)">${escapeHtml(SANKALPA_VOICE.english)}</span>`;
      }
    }

    const sec = state.prefs.meditationSeconds || 30;
    document.getElementById('meditateBtn').textContent = lang === 'hi'
      ? `${sec} सेकंड मौन ध्यान आरम्भ करें →`
      : lang === 'hinglish'
        ? `${sec}-Second Maun Dhyan Shuru Karein →`
        : `Begin ${sec}-Second Silence →`;
    document.getElementById('meditateBtn').onclick = () => {
      AudioEngine.stopCurrentAudio();
      AudioEngine.bell();
      enterMeditation();
    };
    const listenBtn = document.getElementById('sankalpaListenBtn');
    listenBtn.textContent = t('sankalpaListen');
    listenBtn.onclick = () => {
      if (state.session.customSankalpa) {
        AudioEngine.speakAsync(state.session.customSankalpa, { translit: state.session.customSankalpa });
      } else {
        AudioEngine.speakAsync(SANKALPA_VOICE.text, { audioUrl: SANKALPA_VOICE.audio, translit: SANKALPA_VOICE.translit });
      }
    };
    if (autoStart && state.session.auto && !state.session.paused) {
      runAutoSankalpa();
    }
  }

  function runAutoSankalpa() {
    const s = state.session;
    const runId = ++s.autoRunId;
    s.autoTimer = setTimeout(async () => {
      if (!s.active || !s.auto || s.paused || runId !== s.autoRunId || s.phase !== 'sankalpa') return;
      await AudioEngine.speakAsync(SANKALPA_VOICE.text, { audioUrl: SANKALPA_VOICE.audio, translit: SANKALPA_VOICE.translit });
      if (!s.active || !s.auto || s.paused || runId !== s.autoRunId || s.phase !== 'sankalpa') return;
      AudioEngine.bell();
      s.autoTimer = setTimeout(() => enterMeditation(), state.prefs.transitionIntervalMs || 800);
    }, 600);
  }

  function enterMeditation() {
    clearTimeout(state.session.autoTimer);
    clearInterval(state.session.meditationTimer);
    AudioEngine.stopCurrentAudio();
    state.session.phase = 'meditation';
    state.session.meditationRemaining = state.prefs.meditationSeconds || 30;
    state.session.meditationPaused = false;
    if (state.view === 'practice') renderMeditationPhase({ resumeOnly: false });

    const totalSec = state.session.meditationRemaining;
    state.session.meditationTimer = setInterval(() => {
      if (!state.session.active || state.session.phase !== 'meditation') {
        clearInterval(state.session.meditationTimer);
        return;
      }
      if (state.session.meditationPaused) return;
      state.session.meditationRemaining--;
      const el = document.getElementById('meditationTime');
      if (el) el.textContent = state.session.meditationRemaining;
      const fill = document.getElementById('meditationProgressFill');
      if (fill) {
        const pct = 85 + ((totalSec - state.session.meditationRemaining) / Math.max(1, totalSec)) * 15;
        fill.style.width = `${Math.min(100, pct).toFixed(1)}%`;
      }
      syncMiniPlayer();
      if (state.session.meditationRemaining <= 0) {
        clearInterval(state.session.meditationTimer);
        AudioEngine.bell();
        enterComplete();
      }
    }, 1000);
    syncMiniPlayer();
  }

  function renderMeditationPhase() {
    if (screenEl) screenEl.scrollTop = 0;
    screenEl.replaceChildren(cloneTemplate('meditationTemplate'));
    const pill = screenEl.querySelector('.meditation-card .stage-pill');
    const h2 = screenEl.querySelector('.meditation-card h2');
    const sub = screenEl.querySelector('.meditation-sub');
    const sm = screenEl.querySelector('.meditation-card small');
    if (pill) pill.textContent = t('meditationStep');
    if (h2) h2.textContent = t('meditationTitle');
    if (sub) sub.textContent = t('meditationSub');
    if (sm) sm.textContent = t('meditationSecsLeft');
    document.getElementById('meditationTime').textContent = state.session.meditationRemaining;
    const pauseBtn = document.getElementById('pauseMeditationBtn');
    pauseBtn.textContent = state.session.meditationPaused ? t('meditationResume') : t('meditationPause');
    pauseBtn.onclick = () => togglePlayPause();
    const skipBtn = document.getElementById('skipMeditation');
    skipBtn.textContent = t('meditationSkip');
    skipBtn.onclick = () => {
      clearInterval(state.session.meditationTimer);
      AudioEngine.bell();
      enterComplete();
    };
  }

  function recordCompletedSessionOnce() {
    if (state.session.sessionRecorded) {
      const data = Storage.getHistory();
      return { data, entry: data.history[0] };
    }
    state.session.sessionRecorded = true;
    const data = Storage.getHistory();
    const mode = state.session.mode || state.prefs.mode;
    const list = getSessionMantras();
    const sessionCounts = {};

    list.forEach((m, idx) => {
      const c = Math.max(0, Number(state.session.counts[idx]) || 0);
      sessionCounts[m.key] = c;
      if (!state.session.stageRecorded[idx]) {
        state.session.stageRecorded[idx] = true;
        if (c > 0) {
          if (!data.prayerCounts[m.key]) {
            data.prayerCounts[m.key] = { title: m.title, completed: 0, chants: 0 };
          }
          if (c >= targetFor(idx)) {
            data.prayerCounts[m.key].completed += 1;
          }
          data.prayerCounts[m.key].chants += c;
          data.totalChants += c;
        }
      }
    });
    const sessionTotal = Object.values(sessionCounts).reduce((a, b) => a + b, 0);
    const durationSec = Math.max(1, Math.round((Date.now() - (state.session.startedAt || Date.now())) / 1000));
    const today = Storage.dateKey();
    const now = Date.now();
    const userName = data.user.name || 'Sadhak';

    data.totalPrayers += 1;
    const prevDay = data.days[today] || { prayers: 0, chants: 0 };
    data.days[today] = {
      prayers: (prevDay.prayers || 0) + 1,
      chants: (prevDay.chants || 0) + sessionTotal,
      mode,
      userName,
      ts: now,
    };

    const entry = {
      id: data.totalPrayers,
      userName,
      date: today,
      time: Storage.formatTime(now),
      timestamp: new Date(now).toISOString(),
      mode,
      durationSec,
      totalChants: sessionTotal,
      counts: sessionCounts,
    };
    data.history.unshift(entry);
    if (data.history.length > 365) data.history.length = 365;

    // Automatically check off today on active Life Challenges!
    const checkedChallenges = [];
    (data.challenges || []).forEach(ch => {
      if (ch.status !== 'active') return;
      if (!state.session.challengeId || state.session.challengeId === ch.id) {
        const res = Challenges.markDayComplete(ch, today);
        if (res.changed) checkedChallenges.push({ ch, justFinished: res.justFinished });
      }
    });

    const saved = Storage.saveHistory(data);
    syncChallengeDots(saved);
    if (Cloud && Cloud.isSignedIn()) Cloud.maybeAutoBatchSync('session_complete');
    if (checkedChallenges.length) {
      const finished = checkedChallenges.find(x => x.justFinished);
      if (finished) {
        showToast(`🏆 Challenge Complete: ${Challenges.localizedField(finished.ch, 'title')}!`);
      } else {
        const first = checkedChallenges[0].ch;
        const st = Challenges.getStats(first, today);
        showToast(`✓ ${Challenges.localizedField(first, 'title')} — ${t('chDayProgress', { done: st.doneCount, total: st.total })}`);
      }
    }
    return { data: saved, entry };
  }

  function enterComplete() {
    cancelSessionTimers();
    releaseWakeLock();
    const { data, entry } = recordCompletedSessionOnce();
    state.session.active = false;
    state.session.phase = 'complete';
    state.recentCompletionGlow = true;
    state.view = 'practice';
    syncNavActive('practice');
    syncMiniPlayer();
    if (screenEl) screenEl.scrollTop = 0;

    screenEl.replaceChildren(cloneTemplate('completeTemplate'));
    const cEyebrow = screenEl.querySelector('.complete-card .eyebrow');
    const cHead = screenEl.querySelector('.complete-heading');
    const cBless = screenEl.querySelector('.complete-blessing');
    if (cEyebrow) cEyebrow.textContent = t('completeEyebrow');
    if (cHead) cHead.textContent = t('completeHeading');
    if (cBless) cBless.textContent = t('completeBlessing');
    const todayCount = (data.days[Storage.dateKey()] && data.days[Storage.dateKey()].prayers) || 1;
    const mins = Math.floor((entry.durationSec || 60) / 60);
    const secs = (entry.durationSec || 0) % 60;
    const durLabel = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;

    document.getElementById('completeMetricsGrid').innerHTML = `
      <div class="complete-metric"><strong>${entry.mode[0].toUpperCase() + entry.mode.slice(1)}</strong><span>Mode</span></div>
      <div class="complete-metric"><strong>${entry.totalChants}</strong><span>${escapeHtml(t('statChants'))}</span></div>
      <div class="complete-metric"><strong>${durLabel}</strong><span>Duration</span></div>
      <div class="complete-metric"><strong>${todayCount}</strong><span>${escapeHtml(t('statToday'))}</span></div>
    `;

    const workBtn = document.getElementById('workBtn');
    workBtn.textContent = t('startWorkday');
    workBtn.onclick = () => {
      AudioEngine.bell();
      showToast(`ॐ ${data.user.name || 'Sadhak'}`);
      navigate('home');
    };
    const retHomeBtn = document.getElementById('returnHomeBtn');
    retHomeBtn.textContent = t('returnHome');
    retHomeBtn.onclick = () => navigate('home');
  }

  /* =====================================================
     3A. LIFE CHALLENGES (SANKALPA / ANUSHTHAN) & REMINDERS
  ===================================================== */
  async function requestNotificationPermission() {
    if (!('Notification' in window)) {
      showToast('Browser notifications not supported here — use Calendar Alarm (.ics)');
      return 'unsupported';
    }
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') {
      showToast('Notifications blocked in browser settings — use Calendar Alarm (.ics)');
      return 'denied';
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') showToast('✓ Daily browser reminders enabled');
      else showToast('You can still use Calendar Alarm (.ics) for phone alerts');
      return perm;
    } catch {
      return 'denied';
    }
  }

  async function fireChallengeNotification(challenge, { isTest = false } = {}) {
    const title = Challenges.localizedField(challenge, 'title');
    const st = Challenges.getStats(challenge, Storage.dateKey());
    const body = isTest
      ? `${t('chDayProgress', { done: st.doneCount, total: st.total })} • ${Challenges.localizedField(challenge, 'sankalpa') || t('reminderDuePrefix')}`
      : t('reminderDueDesc', { title, day: st.currentDay, total: st.total });
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      showToast(`🔔 ${title} — ${t('chReminderAt', { time: Challenges.formatTime12h(challenge.reminderTime) })}`);
      return false;
    }
    try {
      if (state.swRegistration && state.swRegistration.showNotification) {
        await state.swRegistration.showNotification(`ॐ ${title}`, {
          body,
          icon: './icons/icon-192.png',
          badge: './icons/icon-192.png',
          tag: `sadhana-${challenge.id}`,
        });
      } else {
        new Notification(`ॐ ${title}`, { body, icon: './icons/icon-192.png' });
      }
      return true;
    } catch {
      showToast(`🔔 ${title}`);
      return false;
    }
  }

  function downloadChallengeCalendarIcs(challenge) {
    const ics = Challenges.generateCalendarIcs(challenge, I18n.getLang());
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = String(challenge.title || 'challenge').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sadhana';
    a.href = url;
    a.download = `nitya-sadhana-${slug}-alarm.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('📅 Calendar alarm downloaded — open it to add daily phone reminders');
  }

  function checkChallengeReminders() {
    const data = Storage.getHistory();
    const today = Storage.dateKey();
    let dirty = false;
    (data.challenges || []).forEach(ch => {
      if (Challenges.isReminderDue(ch, today) && ch.lastNotifiedDate !== today) {
        ch.lastNotifiedDate = today;
        dirty = true;
        if ('Notification' in window && Notification.permission === 'granted') {
          fireChallengeNotification(ch, { isTest: false });
        }
      }
    });
    if (dirty) Storage.saveHistory(data);
    syncChallengeDots(data);
    if (state.view === 'home') paintHomeReminderBanner(data);
  }

  function renderChallengesView(opts = {}) {
    if (opts && opts.subtab) state.challengesUI.subtab = opts.subtab;
    screenEl.replaceChildren(cloneTemplate('challengesTemplate'));

    document.getElementById('chPageTitle').textContent = t('chPageTitle');
    document.getElementById('chPageDesc').textContent = t('chPageDesc');
    document.getElementById('chTabActiveLbl').textContent = t('chTabActive');
    document.getElementById('chTabExploreLbl').textContent = t('chTabExplore');
    document.getElementById('chTabCreateLbl').textContent = t('chTabCreate');
    document.getElementById('chCompletedHeading').textContent = t('chCompletedSection');
    document.getElementById('chCustomHeading').textContent = t('chCustomHeading');
    document.getElementById('chAiMatchBtn').textContent = t('chAiMatchBtn');
    document.getElementById('chSituationLabel').textContent = t('chSituationLabel');
    document.getElementById('chTitleInput').placeholder = t('chSituationPlaceholder');
    document.getElementById('chDurationLabel').textContent = t('chDurationLabel');
    document.getElementById('chTimeLabel').textContent = t('chTimeLabel');
    document.getElementById('chModeLabel').textContent = t('chModeLabel');
    document.getElementById('chSankalpaLabel').textContent = t('chSankalpaLabel');
    document.getElementById('chSankalpaInput').placeholder = t('chSankalpaPlaceholder');
    document.getElementById('chMantrasLabel').textContent = t('chMantrasLabel');
    document.getElementById('chCreateSubmitBtn').textContent = t('chCreateSubmit');

    const subBtns = document.querySelectorAll('#challengeSubtabs .subtab-btn');
    const panels = {
      active: document.getElementById('chSubActive'),
      explore: document.getElementById('chSubExplore'),
      create: document.getElementById('chSubCreate'),
    };

    const syncActiveBadge = () => {
      const data = Storage.getHistory();
      const cnt = (data.challenges || []).filter(c => c.status === 'active').length;
      const badge = document.getElementById('chActiveBadge');
      if (badge) badge.textContent = cnt;
    };

    const switchTab = tab => {
      state.challengesUI.subtab = tab;
      subBtns.forEach(b => {
        const active = b.dataset.chtab === tab;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      Object.entries(panels).forEach(([k, el]) => { if (el) el.hidden = k !== tab; });
      syncActiveBadge();
      if (tab === 'active') paintActiveChallenges();
      else if (tab === 'explore') paintChallengeTemplates();
      else if (tab === 'create') paintCustomChallengeForm();
    };

    subBtns.forEach(b => { b.onclick = () => switchTab(b.dataset.chtab); });

    function paintActiveChallenges() {
      const data = Storage.getHistory();
      const today = Storage.dateKey();
      const active = (data.challenges || []).filter(c => c.status === 'active');
      const completed = (data.challenges || []).filter(c => c.status === 'completed');
      const listEl = document.getElementById('activeChallengesList');
      const compWrap = document.getElementById('completedChallengesWrap');
      const compList = document.getElementById('completedChallengesList');

      if (!active.length) {
        listEl.innerHTML = `
          <div class="card ch-empty-card">
            <div style="font-size:2rem">🎯</div>
            <h3>${escapeHtml(t('chNoActiveTitle'))}</h3>
            <p>${escapeHtml(t('chNoActiveDesc'))}</p>
            <div class="setting-btn-row" style="justify-content:center">
              <button type="button" class="gold-cta-btn small-cta" id="emptyExploreChBtn">${escapeHtml(t('chBrowseBtn'))}</button>
              <button type="button" class="secondary-btn small-btn" id="emptyCreateChBtn">${escapeHtml(t('chCreateOwnBtn'))}</button>
            </div>
          </div>
        `;
        document.getElementById('emptyExploreChBtn').onclick = () => switchTab('explore');
        document.getElementById('emptyCreateChBtn').onclick = () => switchTab('create');
      } else {
        const notifGranted = ('Notification' in window) && Notification.permission === 'granted';
        listEl.innerHTML = active.map(ch => {
          const st = Challenges.getStats(ch, today);
          const title = Challenges.localizedField(ch, 'title');
          const situation = Challenges.localizedField(ch, 'situation');
          const sankalpa = Challenges.localizedField(ch, 'sankalpa');
          const visibleDots = Math.min(ch.durationDays, 21);
          const dotsHtml = Array.from({ length: visibleDots }, (_, i) => {
            const cls = i < st.doneCount ? 'ch-dot done' : (i === st.doneCount ? 'ch-dot current' : 'ch-dot');
            return `<span class="${cls}">${i < st.doneCount ? '✓' : (i + 1)}</span>`;
          }).join('') + (ch.durationDays > 21 ? `<span class="ch-dot">+${ch.durationDays - 21}</span>` : '');

          const mantraTags = (ch.mantraKeys || []).map(k => {
            const m = Storage.resolveMantraByKey(k, data);
            return `<span class="ch-mantra-tag">${escapeHtml(m ? m.title : k)}</span>`;
          }).join('');

          return `
            <article class="ch-card">
              <div class="ch-card-head">
                <div>
                  ${situation ? `<span class="ch-situation-pill">${escapeHtml(ch.icon || '🎯')} ${escapeHtml(situation)}</span>` : ''}
                  <h3>${escapeHtml(title)}</h3>
                  <span class="panel-sub">${escapeHtml(t('chDayProgress', { done: st.doneCount, total: st.total }))} (${st.pct}%)</span>
                </div>
                <span class="status-badge">${escapeHtml(st.doneToday ? t('chTodayDone') : t('chTodayPending'))}</span>
              </div>
              <div class="home-ch-progress-track"><div class="home-ch-progress-fill" style="width:${st.pct}%"></div></div>
              <div class="ch-days-dots">${dotsHtml}</div>
              ${sankalpa ? `<blockquote class="ch-sankalpa-quote">“${escapeHtml(sankalpa)}”</blockquote>` : ''}
              <div class="ch-mantra-tags">${mantraTags}</div>
              <div class="ch-schedule-row">
                <div class="ch-schedule-controls">
                  <label style="font-size:0.75rem;color:var(--text-secondary)">⏰ <input type="time" class="ch-time-mini" value="${escapeHtml(ch.reminderTime)}" data-ch-time="${escapeHtml(ch.id)}" aria-label="Daily reminder time" /></label>
                  <select class="ch-time-mini" data-ch-mode="${escapeHtml(ch.id)}" aria-label="Preferred mode">
                    <option value="quick"${ch.mode === 'quick' ? ' selected' : ''}>${escapeHtml(t('modeQuick'))}</option>
                    <option value="daily"${ch.mode === 'daily' ? ' selected' : ''}>${escapeHtml(t('modeDaily'))}</option>
                    <option value="deep"${ch.mode === 'deep' ? ' selected' : ''}>${escapeHtml(t('modeDeep'))}</option>
                  </select>
                </div>
                <label class="gold-toggle compact" title="Toggle daily reminder">
                  <input type="checkbox" ${ch.reminderEnabled ? 'checked' : ''} data-ch-remind="${escapeHtml(ch.id)}" />
                  <span class="toggle-track"><span class="toggle-thumb"></span></span>
                </label>
              </div>
              <div class="ch-actions-bar">
                <button type="button" class="gold-cta-btn small-cta small-btn" data-ch-practice="${escapeHtml(ch.id)}">${escapeHtml(t('chPracticeNow'))}</button>
                ${!st.doneToday ? `<button type="button" class="secondary-btn small-btn" data-ch-mark="${escapeHtml(ch.id)}">${escapeHtml(t('chMarkDone'))}</button>` : ''}
                <button type="button" class="ghost-btn small-btn" data-ch-ics="${escapeHtml(ch.id)}">${escapeHtml(t('chAddCalendar'))}</button>
                <button type="button" class="ghost-btn small-btn" data-ch-notif="${escapeHtml(ch.id)}">${escapeHtml(notifGranted ? t('chTestNotify') : t('chEnableNotify'))}</button>
                <button type="button" class="ghost-btn small-btn danger-btn" data-ch-del="${escapeHtml(ch.id)}" aria-label="Remove challenge">✕</button>
              </div>
            </article>
          `;
        }).join('');

        listEl.querySelectorAll('[data-ch-practice]').forEach(btn => {
          btn.onclick = () => {
            const ch = Storage.getHistory().challenges.find(x => x.id === btn.dataset.chPractice);
            if (ch) startChallengeSession(ch);
          };
        });
        listEl.querySelectorAll('[data-ch-mark]').forEach(btn => {
          btn.onclick = () => {
            const d = Storage.getHistory();
            const ch = d.challenges.find(x => x.id === btn.dataset.chMark);
            if (!ch) return;
            const res = Challenges.markDayComplete(ch, Storage.dateKey());
            if (res.changed) {
              Storage.saveHistory(d);
              AudioEngine.bell();
              syncChallengeDots(d);
              showToast(res.justFinished ? `🏆 Challenge Complete!` : `✓ ${t('chTodayDone')}`);
              syncActiveBadge();
              paintActiveChallenges();
            }
          };
        });
        listEl.querySelectorAll('[data-ch-time]').forEach(inp => {
          inp.onchange = () => {
            const d = Storage.getHistory();
            const ch = d.challenges.find(x => x.id === inp.dataset.chTime);
            if (ch && inp.value) {
              ch.reminderTime = inp.value;
              ch.lastNotifiedDate = null;
              Storage.saveHistory(d);
              showToast(t('chReminderAt', { time: Challenges.formatTime12h(ch.reminderTime) }));
            }
          };
        });
        listEl.querySelectorAll('[data-ch-mode]').forEach(sel => {
          sel.onchange = () => {
            const d = Storage.getHistory();
            const ch = d.challenges.find(x => x.id === sel.dataset.chMode);
            if (ch) { ch.mode = sel.value; Storage.saveHistory(d); }
          };
        });
        listEl.querySelectorAll('[data-ch-remind]').forEach(cb => {
          cb.onchange = async () => {
            const d = Storage.getHistory();
            const ch = d.challenges.find(x => x.id === cb.dataset.chRemind);
            if (ch) {
              ch.reminderEnabled = cb.checked;
              Storage.saveHistory(d);
              if (cb.checked) await requestNotificationPermission();
            }
          };
        });
        listEl.querySelectorAll('[data-ch-ics]').forEach(btn => {
          btn.onclick = () => {
            const ch = Storage.getHistory().challenges.find(x => x.id === btn.dataset.chIcs);
            if (ch) downloadChallengeCalendarIcs(ch);
          };
        });
        listEl.querySelectorAll('[data-ch-notif]').forEach(btn => {
          btn.onclick = async () => {
            const ch = Storage.getHistory().challenges.find(x => x.id === btn.dataset.chNotif);
            if (!ch) return;
            const perm = await requestNotificationPermission();
            if (perm === 'granted') {
              await fireChallengeNotification(ch, { isTest: true });
              paintActiveChallenges();
            }
          };
        });
        listEl.querySelectorAll('[data-ch-del]').forEach(btn => {
          btn.onclick = () => {
            if (!confirm('Remove this challenge from your list?')) return;
            const d = Storage.getHistory();
            d.challenges = d.challenges.filter(x => x.id !== btn.dataset.chDel);
            Storage.saveHistory(d);
            syncChallengeDots(d);
            syncActiveBadge();
            paintActiveChallenges();
          };
        });
      }

      if (completed.length) {
        compWrap.hidden = false;
        compList.innerHTML = completed.map(ch => `
          <div class="ch-card completed-ch">
            <div class="ch-card-head">
              <div>
                <span class="ch-situation-pill">🏆 ${ch.durationDays}/${ch.durationDays}</span>
                <h3>${escapeHtml(Challenges.localizedField(ch, 'title'))}</h3>
              </div>
              <button type="button" class="ghost-btn small-btn danger-btn" data-ch-del-comp="${escapeHtml(ch.id)}">✕</button>
            </div>
          </div>
        `).join('');
        compList.querySelectorAll('[data-ch-del-comp]').forEach(btn => {
          btn.onclick = () => {
            const d = Storage.getHistory();
            d.challenges = d.challenges.filter(x => x.id !== btn.dataset.chDelComp);
            Storage.saveHistory(d);
            paintActiveChallenges();
          };
        });
      } else {
        compWrap.hidden = true;
      }
    }

    function paintChallengeTemplates() {
      const data = Storage.getHistory();
      const activeTplIds = new Set((data.challenges || []).filter(c => c.status === 'active' && c.templateId).map(c => c.templateId));
      const grid = document.getElementById('challengeTemplatesGrid');
      const lang = I18n.getLang();

      grid.innerHTML = Challenges.TEMPLATES.map(tpl => {
        const isActive = activeTplIds.has(tpl.templateId);
        const mantraTags = tpl.mantraKeys.map(k => {
          const m = Storage.resolveMantraByKey(k, data);
          return `<span class="ch-mantra-tag">${escapeHtml(m ? m.title : k)}</span>`;
        }).join('');
        return `
          <article class="ch-card" data-tpl-card="${escapeHtml(tpl.templateId)}">
            <div>
              <span class="ch-situation-pill">${escapeHtml(tpl.icon)} ${escapeHtml(I18n.pick(tpl.situation, lang))}</span>
              <h3>${escapeHtml(I18n.pick(tpl.title, lang))}</h3>
              <p class="ch-card-desc">${escapeHtml(I18n.pick(tpl.desc, lang))}</p>
            </div>
            <blockquote class="ch-sankalpa-quote">“${escapeHtml(I18n.pick(tpl.sankalpa, lang))}”</blockquote>
            <div class="ch-mantra-tags">${mantraTags}</div>
            <div class="ch-tpl-config">
              <select data-tpl-days="${escapeHtml(tpl.templateId)}" aria-label="Duration">
                <option value="7"${tpl.defaultDays === 7 ? ' selected' : ''}>7 Days</option>
                <option value="11"${tpl.defaultDays === 11 ? ' selected' : ''}>11 Days</option>
                <option value="21"${tpl.defaultDays === 21 ? ' selected' : ''}>21 Days</option>
                <option value="40"${tpl.defaultDays === 40 ? ' selected' : ''}>40 Days</option>
              </select>
              <input type="time" value="${escapeHtml(tpl.defaultTime)}" data-tpl-time="${escapeHtml(tpl.templateId)}" aria-label="Reminder time" />
              <button type="button" class="${isActive ? 'secondary-btn' : 'gold-cta-btn small-cta'} small-btn" style="margin-left:auto" data-accept-tpl="${escapeHtml(tpl.templateId)}">
                ${escapeHtml(isActive ? t('chAcceptedBadge') : t('chAcceptBtn'))}
              </button>
            </div>
          </article>
        `;
      }).join('');

      grid.querySelectorAll('[data-accept-tpl]').forEach(btn => {
        btn.onclick = async () => {
          const tplId = btn.dataset.acceptTpl;
          const d = Storage.getHistory();
          if (d.challenges.some(c => c.status === 'active' && c.templateId === tplId)) {
            switchTab('active');
            return;
          }
          const daysEl = grid.querySelector(`[data-tpl-days="${tplId}"]`);
          const timeEl = grid.querySelector(`[data-tpl-time="${tplId}"]`);
          const ch = Challenges.createFromTemplate(tplId, {
            durationDays: daysEl ? Number(daysEl.value) : undefined,
            reminderTime: timeEl ? timeEl.value : undefined,
            todayKey: Storage.dateKey(),
          });
          if (!ch) return;
          d.challenges.unshift(ch);
          Storage.saveHistory(d);
          AudioEngine.bell();
          syncChallengeDots(d);
          showToast(`🎯 Accepted: ${Challenges.localizedField(ch, 'title')}`);
          switchTab('active');
        };
      });
    }

    function paintCustomChallengeForm() {
      const data = Storage.getHistory();
      const picker = document.getElementById('chMantraPicker');
      const allMantras = [...Library.CATALOG, ...(data.customMantras || [])];
      const paintChips = () => {
        const selSet = new Set(state.challengesUI.selectedMantraKeys);
        picker.innerHTML = allMantras.map(m =>
          `<button type="button" class="ch-pick-chip${selSet.has(m.key) ? ' selected' : ''}" data-pick-m="${escapeHtml(m.key)}">${escapeHtml(m.symbol || 'ॐ')} ${escapeHtml(m.title)}</button>`
        ).join('');
        picker.querySelectorAll('[data-pick-m]').forEach(btn => {
          btn.onclick = () => {
            const k = btn.dataset.pickM;
            const arr = state.challengesUI.selectedMantraKeys;
            if (arr.includes(k)) {
              if (arr.length > 1) state.challengesUI.selectedMantraKeys = arr.filter(x => x !== k);
            } else {
              state.challengesUI.selectedMantraKeys = [...arr, k];
            }
            paintChips();
          };
        });
      };
      paintChips();

      document.getElementById('chAiMatchBtn').onclick = () => {
        const q = `${document.getElementById('chTitleInput').value} ${document.getElementById('chSankalpaInput').value}`.trim();
        const plan = AI.buildSadhanaPlan(q || 'peace focus strength', { customMantras: data.customMantras, count: 3 });
        state.challengesUI.selectedMantraKeys = plan.items.map(i => i.mantra.key);
        document.getElementById('chModeInput').value = plan.detectedMode;
        paintChips();
        showToast(`✨ AI matched ${plan.items.length} mantras for your challenge`);
      };

      const form = document.getElementById('customChallengeForm');
      const errEl = document.getElementById('chFormError');
      form.onsubmit = e => {
        e.preventDefault();
        const title = document.getElementById('chTitleInput').value.trim();
        if (!title) { errEl.hidden = false; return; }
        errEl.hidden = true;
        const ch = Challenges.createCustom({
          title,
          situation: title,
          sankalpa: document.getElementById('chSankalpaInput').value.trim(),
          durationDays: Number(document.getElementById('chDurationInput').value) || 21,
          reminderTime: document.getElementById('chTimeInput').value || '07:30',
          mode: document.getElementById('chModeInput').value || 'daily',
          mantraKeys: state.challengesUI.selectedMantraKeys,
          reminderEnabled: document.getElementById('chRemindToggle').checked,
          todayKey: Storage.dateKey(),
        });
        if (!ch) return;
        const d = Storage.getHistory();
        d.challenges.unshift(ch);
        Storage.saveHistory(d);
        AudioEngine.bell();
        syncChallengeDots(d);
        form.reset();
        showToast(`🎯 Challenge started: ${ch.title}`);
        switchTab('active');
      };
    }

    switchTab(state.challengesUI.subtab || 'active');
  }

  /* =====================================================
     3B. MANTRAS AI STUDIO & CUSTOMIZER VIEW
  ===================================================== */
  function addMantraToSequence(mantraKey, { silent = false } = {}) {
    const data = Storage.getHistory();
    if (data.activeSequence.some(item => item.key === mantraKey)) return false;
    const m = Storage.resolveMantraByKey(mantraKey, data);
    if (!m) return false;
    const dc = m.defaultCounts || { quick: 3, daily: 11, deep: 21 };
    data.activeSequence.push({
      key: m.key,
      enabled: true,
      counts: { quick: dc.quick, daily: dc.daily, deep: dc.deep },
      hasCustomAudio: Boolean(m.hasCustomAudio),
    });
    Storage.saveHistory(data);
    if (!silent) showToast(`✓ Added "${m.title}" to your Sadhana`);
    return true;
  }

  function removeMantraFromSequence(mantraKey) {
    const data = Storage.getHistory();
    const enabledCount = data.activeSequence.filter(x => x.enabled !== false).length;
    const target = data.activeSequence.find(x => x.key === mantraKey);
    if (!target) return false;
    if (enabledCount <= 1 && target.enabled !== false) {
      showToast('Keep at least 1 mantra in your Sadhana sequence');
      return false;
    }
    data.activeSequence = data.activeSequence.filter(x => x.key !== mantraKey);
    Storage.saveHistory(data);
    const m = Storage.resolveMantraByKey(mantraKey, data);
    showToast(`Removed "${m ? m.title : mantraKey}" from sequence`);
    return true;
  }

  function renderMantrasStudio(opts = {}) {
    if (opts && opts.subtab) state.mantrasUI.subtab = opts.subtab;
    screenEl.replaceChildren(cloneTemplate('mantrasTemplate'));
    const mH1 = screenEl.querySelector('.mantras-page .page-header h1');
    const mP = screenEl.querySelector('.mantras-page .page-header p');
    if (mH1) mH1.textContent = t('mPageTitle');
    if (mP) mP.textContent = t('mPageDesc');
    const mBuildBtn = document.getElementById('aiBuildRoutineBtn');
    if (mBuildBtn) mBuildBtn.textContent = t('mBuildRoutine');

    const subtabBtns = document.querySelectorAll('#mantraSubtabs .subtab-btn');
    const panels = {
      discover: document.getElementById('mantraSubDiscover'),
      sequence: document.getElementById('mantraSubSequence'),
      create: document.getElementById('mantraSubCreate'),
    };

    const syncSeqBadge = () => {
      const data = Storage.getHistory();
      const badge = document.getElementById('seqCountBadge');
      if (badge) badge.textContent = data.activeSequence.filter(x => x.enabled !== false).length;
    };

    const switchSubtab = tab => {
      if (tab !== 'create') stopActiveRecorderIfAny();
      state.mantrasUI.subtab = tab;
      subtabBtns.forEach(b => {
        const active = b.dataset.subtab === tab;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      Object.entries(panels).forEach(([k, el]) => {
        if (el) el.hidden = k !== tab;
      });
      syncSeqBadge();
      if (tab === 'discover') paintDiscoverResults();
      else if (tab === 'sequence') paintMySequence();
      else if (tab === 'create') paintCustomForm();
    };

    subtabBtns.forEach(btn => {
      btn.onclick = () => switchSubtab(btn.dataset.subtab);
    });

    // --- Subtab 1: AI Finder ---
    const queryInput = document.getElementById('aiQueryInput');
    const quickChipsEl = document.getElementById('aiQuickChips');
    const catPillsEl = document.getElementById('mantraCatPills');
    const buildBtn = document.getElementById('aiBuildRoutineBtn');
    const routineCard = document.getElementById('aiRoutineCard');
    const closeRoutineBtn = document.getElementById('closeAiRoutineBtn');

    queryInput.value = state.mantrasUI.query || '';
    quickChipsEl.innerHTML = AI.QUICK_PROMPTS.map((qp, i) =>
      `<button type="button" class="ai-chip" data-qp="${i}">${escapeHtml(qp.label)}</button>`
    ).join('');
    quickChipsEl.querySelectorAll('.ai-chip').forEach(btn => {
      btn.onclick = () => {
        const qp = AI.QUICK_PROMPTS[Number(btn.dataset.qp)];
        if (!qp) return;
        state.mantrasUI.query = qp.query;
        state.mantrasUI.category = 'all';
        queryInput.value = qp.query;
        paintCatPills();
        paintDiscoverResults();
      };
    });

    function paintCatPills() {
      catPillsEl.innerHTML = Library.CATEGORIES.map(c => {
        const active = state.mantrasUI.category === c.id;
        return `<button type="button" class="filter-pill${active ? ' active' : ''}" role="tab" aria-selected="${active}" data-cat="${c.id}">${escapeHtml(c.label)}</button>`;
      }).join('');
      catPillsEl.querySelectorAll('.filter-pill').forEach(btn => {
        btn.onclick = () => {
          state.mantrasUI.category = btn.dataset.cat;
          paintCatPills();
          paintDiscoverResults();
        };
      });
    }
    paintCatPills();

    queryInput.oninput = () => {
      state.mantrasUI.query = queryInput.value;
      paintDiscoverResults();
    };
    queryInput.onkeydown = e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        triggerBuildRoutine();
      }
    };

    function paintRoutineCard() {
      const plan = state.mantrasUI.lastPlan;
      if (!plan) { routineCard.hidden = true; return; }
      routineCard.hidden = false;
      document.getElementById('aiRoutineHeadline').textContent = `${plan.headline} (~${plan.estimatedMinutes} min)`;
      document.getElementById('aiRoutineNote').textContent = plan.note;
      const mode = plan.detectedMode;
      document.getElementById('aiRoutineList').innerHTML = plan.items.map((item, idx) => {
        const m = item.mantra;
        const reps = (m.defaultCounts && m.defaultCounts[mode]) || 3;
        return `
          <div class="ai-routine-item">
            <div class="ai-routine-item-left">
              <span class="ai-routine-step">${idx + 1}</span>
              <div class="ai-routine-item-copy">
                <strong>${escapeHtml(m.title)}</strong>
                <small>${escapeHtml(item.reason)}</small>
              </div>
            </div>
            <span class="ai-routine-reps">${reps}× ${mode}</span>
          </div>
        `;
      }).join('');

      document.getElementById('applyAiRoutineReplaceBtn').onclick = () => {
        const data = Storage.getHistory();
        data.activeSequence = plan.items.map(item => {
          const m = item.mantra;
          const dc = m.defaultCounts || { quick: 3, daily: 11, deep: 21 };
          return { key: m.key, enabled: true, counts: { ...dc }, hasCustomAudio: Boolean(m.hasCustomAudio) };
        });
        Storage.saveHistory(data);
        savePrefs({ mode: plan.detectedMode });
        AudioEngine.bell();
        showToast(`✨ Applied AI routine (${plan.items.length} mantras • ${plan.detectedMode} mode)`);
        syncSeqBadge();
        paintDiscoverResults();
      };

      document.getElementById('applyAiRoutineAppendBtn').onclick = () => {
        let added = 0;
        plan.items.forEach(item => {
          if (addMantraToSequence(item.mantra.key, { silent: true })) added++;
        });
        AudioEngine.bell();
        showToast(added ? `✓ Added ${added} new mantra${added === 1 ? '' : 's'} to your sequence` : 'All recommended mantras are already in your sequence');
        syncSeqBadge();
        paintDiscoverResults();
      };
    }

    function triggerBuildRoutine() {
      const data = Storage.getHistory();
      const activeKeys = new Set(data.activeSequence.map(x => x.key));
      state.mantrasUI.lastPlan = AI.buildSadhanaPlan(queryInput.value, {
        customMantras: data.customMantras,
        activeKeys,
      });
      paintRoutineCard();
      routineCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    buildBtn.onclick = triggerBuildRoutine;
    closeRoutineBtn.onclick = () => { state.mantrasUI.lastPlan = null; routineCard.hidden = true; };
    paintRoutineCard();

    function paintDiscoverResults() {
      const data = Storage.getHistory();
      const activeKeys = new Set(data.activeSequence.map(x => x.key));
      const res = AI.search(state.mantrasUI.query, {
        category: state.mantrasUI.category,
        customMantras: data.customMantras,
        activeKeys,
      });

      const metaEl = document.getElementById('aiResultsMeta');
      const gridEl = document.getElementById('aiMantraGrid');
      if (metaEl) {
        metaEl.textContent = res.query
          ? `${res.results.length} AI match${res.results.length === 1 ? '' : 'es'} for "${res.query}"`
          : `${res.results.length} mantras • tuned for ${res.timeSlot}`;
      }

      if (!res.results.length) {
        gridEl.innerHTML = `<div class="empty-state" style="grid-column:1/-1">No catalog matches found. Try a broader term (e.g. "peace", "focus", "health") or create your own mantra in <strong>＋ Create Custom</strong>!</div>`;
        return;
      }

      gridEl.innerHTML = res.results.map(item => {
        const m = item.mantra;
        const inSeq = activeKeys.has(m.key);
        const dc = m.defaultCounts || { quick: 3, daily: 11, deep: 21 };
        const audioTag = m.hasCustomAudio ? '🎵 Custom Audio' : (m.audio ? '🎧 Studio MP3' : '🔊 Offline Voice');
        return `
          <article class="catalog-card${inSeq ? ' in-seq' : ''}">
            <div class="catalog-head">
              <div class="catalog-title-wrap">
                <span class="catalog-sym" aria-hidden="true">${escapeHtml(m.symbol || 'ॐ')}</span>
                <div class="catalog-title-text">
                  <strong>${escapeHtml(m.title)}</strong>
                  <span>${escapeHtml(m.deity || 'Vedic')}${m.custom ? ' • Custom' : ''}</span>
                </div>
              </div>
              ${res.query ? `<span class="match-pill">${item.matchPct}% match</span>` : ''}
            </div>
            <div class="catalog-sanskrit">${m.lines.map(l => escapeHtml(l)).join('<br>')}</div>
            <div class="catalog-reason">${escapeHtml(item.reason)}</div>
            <div class="catalog-meta-row">
              <span>${audioTag}</span>
              <span>Reps: ${dc.quick} / ${dc.daily} / ${dc.deep}</span>
            </div>
            <div class="catalog-actions">
              <div class="catalog-actions-left">
                <button type="button" class="ghost-btn small-btn" data-preview="${escapeHtml(m.key)}">▶ Preview</button>
                ${m.custom ? `<button type="button" class="ghost-btn small-btn" data-edit-custom="${escapeHtml(m.key)}">✎ Edit</button>` : ''}
              </div>
              <button type="button" class="${inSeq ? 'secondary-btn' : 'gold-cta-btn small-cta'} small-btn" data-toggle-seq="${escapeHtml(m.key)}">
                ${inSeq ? '✓ In Sadhana' : '+ Add to Sadhana'}
              </button>
            </div>
          </article>
        `;
      }).join('');

      gridEl.querySelectorAll('[data-preview]').forEach(btn => {
        btn.onclick = () => {
          const m = Storage.resolveMantraByKey(btn.dataset.preview);
          if (!m) return;
          AudioEngine.ensureAudioCtx();
          AudioEngine.speakAsync(m.voice || m.lines.join(', '), {
            audioUrl: m.audio || null,
            customAudioKey: m.hasCustomAudio ? m.key : null,
            translit: m.translit || '',
            baseSeconds: m.baseSeconds || 8,
          });
          showToast(`▶ Previewing ${m.title}`);
        };
      });

      gridEl.querySelectorAll('[data-toggle-seq]').forEach(btn => {
        btn.onclick = () => {
          const key = btn.dataset.toggleSeq;
          const d = Storage.getHistory();
          if (d.activeSequence.some(x => x.key === key)) {
            removeMantraFromSequence(key);
          } else {
            addMantraToSequence(key);
          }
          syncSeqBadge();
          paintDiscoverResults();
        };
      });

      gridEl.querySelectorAll('[data-edit-custom]').forEach(btn => {
        btn.onclick = () => {
          state.mantrasUI.editingKey = btn.dataset.editCustom;
          state.mantrasUI.pendingAudioBlob = null;
          state.mantrasUI.pendingAudioCleared = false;
          switchSubtab('create');
        };
      });
    }

    // --- Subtab 2: My Active Sequence ---
    document.getElementById('resetSequenceBtn').onclick = () => {
      if (!confirm('Reset your active Sadhana sequence back to the 4 default mantras? Your custom mantras and history remain saved.')) return;
      const data = Storage.getHistory();
      data.activeSequence = Storage.defaultActiveSequence();
      Storage.saveHistory(data);
      syncSeqBadge();
      paintMySequence();
      showToast('✓ Reset to default 4 mantras');
    };
    document.getElementById('startFromSequenceBtn').onclick = () => {
      AudioEngine.ensureAudioCtx();
      if (state.prefs.ambience) AudioEngine.startAmbience();
      startNewSession();
    };

    function paintMySequence() {
      const data = Storage.getHistory();
      const seq = data.activeSequence;
      const listEl = document.getElementById('mySequenceList');
      const activeList = getActiveMantras(data);
      const estDaily = estimateModeMinutes('daily', state.prefs, activeList);
      const summaryEl = document.getElementById('sequenceSummaryTitle');
      if (summaryEl) summaryEl.textContent = `${seq.length} Mantra${seq.length === 1 ? '' : 's'} in Your Sadhana (~${estDaily} min Daily)`;

      listEl.innerHTML = seq.map((item, idx) => {
        const m = Storage.resolveMantraByKey(item.key, data);
        if (!m) return '';
        const hasCustom = Boolean(item.hasCustomAudio || m.hasCustomAudio);
        const audioLabel = hasCustom ? '🎵 Custom Audio' : (m.audio ? '🎧 Studio MP3' : '🔊 Offline TTS');
        return `
          <div class="seq-card">
            <div class="seq-top">
              <div class="seq-head-left">
                <span class="seq-order-badge">${idx + 1}</span>
                <div class="seq-title-copy">
                  <strong>${escapeHtml(m.symbol || 'ॐ')} ${escapeHtml(m.title)}</strong>
                  <span>${escapeHtml(m.deity || 'Devotional')} • ${audioLabel}</span>
                </div>
              </div>
              <div class="seq-order-btns">
                <button type="button" class="seq-icon-btn" data-move-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up" aria-label="Move up">↑</button>
                <button type="button" class="seq-icon-btn" data-move-down="${idx}" ${idx === seq.length - 1 ? 'disabled' : ''} title="Move down" aria-label="Move down">↓</button>
                <button type="button" class="seq-icon-btn danger-btn" data-remove-seq="${escapeHtml(item.key)}" ${seq.length <= 1 ? 'disabled' : ''} title="Remove from sequence" aria-label="Remove">✕</button>
              </div>
            </div>
            <div class="seq-controls-row">
              <div class="seq-reps-group">
                <label class="rep-chip-input">Quick <input type="number" min="1" max="108" value="${item.counts.quick}" data-rep-key="${escapeHtml(item.key)}" data-rep-mode="quick" /></label>
                <label class="rep-chip-input">Daily <input type="number" min="1" max="108" value="${item.counts.daily}" data-rep-key="${escapeHtml(item.key)}" data-rep-mode="daily" /></label>
                <label class="rep-chip-input">Deep <input type="number" min="1" max="108" value="${item.counts.deep}" data-rep-key="${escapeHtml(item.key)}" data-rep-mode="deep" /></label>
              </div>
              <div class="seq-action-btns">
                <button type="button" class="ghost-btn small-btn" data-seq-preview="${escapeHtml(item.key)}">▶ Preview</button>
                <button type="button" class="ghost-btn small-btn" data-attach-audio="${escapeHtml(item.key)}">🎵 ${hasCustom ? 'Replace' : 'Add'} Audio</button>
                ${hasCustom ? `<button type="button" class="ghost-btn small-btn danger-btn" data-clear-audio="${escapeHtml(item.key)}">Clear Audio</button>` : ''}
                ${m.custom ? `<button type="button" class="ghost-btn small-btn" data-seq-edit="${escapeHtml(item.key)}">✎ Edit</button>` : ''}
              </div>
            </div>
          </div>
        `;
      }).join('');

      listEl.querySelectorAll('[data-move-up]').forEach(btn => {
        btn.onclick = () => {
          const i = Number(btn.dataset.moveUp);
          const d = Storage.getHistory();
          if (i <= 0 || i >= d.activeSequence.length) return;
          [d.activeSequence[i - 1], d.activeSequence[i]] = [d.activeSequence[i], d.activeSequence[i - 1]];
          Storage.saveHistory(d);
          paintMySequence();
        };
      });

      listEl.querySelectorAll('[data-move-down]').forEach(btn => {
        btn.onclick = () => {
          const i = Number(btn.dataset.moveDown);
          const d = Storage.getHistory();
          if (i < 0 || i >= d.activeSequence.length - 1) return;
          [d.activeSequence[i], d.activeSequence[i + 1]] = [d.activeSequence[i + 1], d.activeSequence[i]];
          Storage.saveHistory(d);
          paintMySequence();
        };
      });

      listEl.querySelectorAll('[data-remove-seq]').forEach(btn => {
        btn.onclick = () => {
          if (removeMantraFromSequence(btn.dataset.removeSeq)) {
            syncSeqBadge();
            paintMySequence();
          }
        };
      });

      listEl.querySelectorAll('[data-rep-key]').forEach(inp => {
        inp.onchange = () => {
          const val = Math.max(1, Math.min(108, Number(inp.value) || 1));
          inp.value = val;
          const d = Storage.getHistory();
          const row = d.activeSequence.find(x => x.key === inp.dataset.repKey);
          if (row) {
            row.counts[inp.dataset.repMode] = val;
            Storage.saveHistory(d);
            paintMySequence();
          }
        };
      });

      listEl.querySelectorAll('[data-seq-preview]').forEach(btn => {
        btn.onclick = () => {
          const d = Storage.getHistory();
          const m = Storage.resolveMantraByKey(btn.dataset.seqPreview, d);
          const item = d.activeSequence.find(x => x.key === btn.dataset.seqPreview);
          if (!m) return;
          AudioEngine.ensureAudioCtx();
          AudioEngine.speakAsync(m.voice || m.lines.join(', '), {
            audioUrl: m.audio || null,
            customAudioKey: (item && item.hasCustomAudio) || m.hasCustomAudio ? m.key : null,
            translit: m.translit || '',
            baseSeconds: m.baseSeconds || 8,
          });
          showToast(`▶ Playing ${m.title}`);
        };
      });

      listEl.querySelectorAll('[data-attach-audio]').forEach(btn => {
        btn.onclick = () => {
          state.mantrasUI.attachTargetKey = btn.dataset.attachAudio;
          if (seqAudioFileInput) {
            seqAudioFileInput.value = '';
            seqAudioFileInput.click();
          }
        };
      });

      listEl.querySelectorAll('[data-clear-audio]').forEach(btn => {
        btn.onclick = async () => {
          const key = btn.dataset.clearAudio;
          await AudioEngine.clearCustomAudioBlob(key);
          const d = Storage.getHistory();
          const seqItem = d.activeSequence.find(x => x.key === key);
          if (seqItem) seqItem.hasCustomAudio = false;
          const cm = d.customMantras.find(x => x.key === key);
          if (cm) cm.hasCustomAudio = false;
          Storage.saveHistory(d);
          paintMySequence();
          showToast('✓ Custom audio removed');
        };
      });

      listEl.querySelectorAll('[data-seq-edit]').forEach(btn => {
        btn.onclick = () => {
          state.mantrasUI.editingKey = btn.dataset.seqEdit;
          state.mantrasUI.pendingAudioBlob = null;
          state.mantrasUI.pendingAudioCleared = false;
          switchSubtab('create');
        };
      });
    }

    // --- Subtab 3: Create / Edit Custom Mantra ---
    const form = document.getElementById('customMantraForm');
    const cmEditKey = document.getElementById('cmEditKey');
    const cmTitle = document.getElementById('cmTitle');
    const cmDeity = document.getElementById('cmDeity');
    const cmCategory = document.getElementById('cmCategory');
    const cmSymbol = document.getElementById('cmSymbol');
    const cmSanskrit = document.getElementById('cmSanskrit');
    const cmTranslit = document.getElementById('cmTranslit');
    const cmHindi = document.getElementById('cmHindi');
    const cmMeaning = document.getElementById('cmMeaning');
    const cmQuick = document.getElementById('cmQuick');
    const cmDaily = document.getElementById('cmDaily');
    const cmDeep = document.getElementById('cmDeep');
    const cmAudioStatus = document.getElementById('cmAudioStatus');
    const cmUploadAudioBtn = document.getElementById('cmUploadAudioBtn');
    const cmRecordAudioBtn = document.getElementById('cmRecordAudioBtn');
    const cmTestAudioBtn = document.getElementById('cmTestAudioBtn');
    const cmClearAudioBtn = document.getElementById('cmClearAudioBtn');
    const cmAudioFile = document.getElementById('cmAudioFile');
    const cmFormError = document.getElementById('cmFormError');
    const cmSubmitBtn = document.getElementById('cmSubmitBtn');
    const cmCancelEditBtn = document.getElementById('cmCancelEditBtn');
    const cmFormHeading = document.getElementById('cmFormHeading');

    function syncAudioBadge(hasExisting) {
      const hasAny = Boolean(state.mantrasUI.pendingAudioBlob || (hasExisting && !state.mantrasUI.pendingAudioCleared));
      cmAudioStatus.textContent = hasAny ? '✓ Custom Audio Ready' : 'Offline TTS Voice';
      cmClearAudioBtn.hidden = !hasAny;
    }

    function paintCustomForm() {
      cmFormError.hidden = true;
      const editKey = state.mantrasUI.editingKey;
      const data = Storage.getHistory();
      const existing = editKey ? data.customMantras.find(m => m.key === editKey) : null;

      if (existing) {
        cmFormHeading.textContent = `Edit Custom Mantra`;
        cmSubmitBtn.textContent = 'Update Custom Mantra';
        cmCancelEditBtn.hidden = false;
        cmEditKey.value = existing.key;
        cmTitle.value = existing.title;
        cmDeity.value = existing.deity || '';
        cmCategory.value = existing.category || 'devotion';
        cmSymbol.value = existing.symbol || 'ॐ';
        cmSanskrit.value = (existing.lines || []).join('\n');
        cmTranslit.value = existing.translit || '';
        cmHindi.value = existing.hindiMeaning || '';
        cmMeaning.value = existing.meaning || '';
        cmQuick.value = (existing.defaultCounts && existing.defaultCounts.quick) || 3;
        cmDaily.value = (existing.defaultCounts && existing.defaultCounts.daily) || 11;
        cmDeep.value = (existing.defaultCounts && existing.defaultCounts.deep) || 21;
        syncAudioBadge(existing.hasCustomAudio);
      } else {
        cmFormHeading.textContent = 'Create Your Own Mantra';
        cmSubmitBtn.textContent = 'Save & Add to My Sadhana';
        cmCancelEditBtn.hidden = true;
        cmEditKey.value = '';
        if (!state.mantrasUI.pendingAudioBlob) {
          form.reset();
          cmQuick.value = 3;
          cmDaily.value = 11;
          cmDeep.value = 21;
        }
        syncAudioBadge(false);
      }
      if (!AudioEngine.isRecordingSupported()) {
        cmRecordAudioBtn.hidden = true;
      }
    }

    cmCancelEditBtn.onclick = () => {
      state.mantrasUI.editingKey = null;
      state.mantrasUI.pendingAudioBlob = null;
      state.mantrasUI.pendingAudioCleared = false;
      paintCustomForm();
    };

    document.getElementById('cmAiSuggestBtn').onclick = () => {
      const suggestion = AI.suggestMantraMetadata({
        title: cmTitle.value,
        sanskrit: cmSanskrit.value,
        meaning: cmMeaning.value,
      });
      if (!cmDeity.value.trim()) cmDeity.value = suggestion.deity;
      cmCategory.value = suggestion.category;
      cmSymbol.value = suggestion.symbol;
      if (!cmMeaning.value.trim()) cmMeaning.value = suggestion.purpose;
      cmQuick.value = suggestion.defaultCounts.quick;
      cmDaily.value = suggestion.defaultCounts.daily;
      cmDeep.value = suggestion.defaultCounts.deep;
      showToast('✨ AI filled category, deity & recommended counts');
    };

    cmUploadAudioBtn.onclick = () => { cmAudioFile.value = ''; cmAudioFile.click(); };
    cmAudioFile.onchange = () => {
      const f = cmAudioFile.files && cmAudioFile.files[0];
      if (!f) return;
      state.mantrasUI.pendingAudioBlob = f;
      state.mantrasUI.pendingAudioCleared = false;
      syncAudioBadge(false);
      showToast(`✓ Loaded "${f.name}"`);
    };

    cmRecordAudioBtn.onclick = async () => {
      if (state.mantrasUI.activeRecorder) {
        const rec = state.mantrasUI.activeRecorder;
        state.mantrasUI.activeRecorder = null;
        cmRecordAudioBtn.classList.remove('recording-active');
        cmRecordAudioBtn.textContent = '🎙 Record Voice';
        try {
          const blob = await rec.stop();
          if (blob && blob.size > 0) {
            state.mantrasUI.pendingAudioBlob = blob;
            state.mantrasUI.pendingAudioCleared = false;
            syncAudioBadge(false);
            showToast('✓ Voice recording saved to draft');
          }
        } catch {
          showToast('Could not save recording');
        }
        return;
      }
      try {
        const rec = await AudioEngine.startRecording();
        state.mantrasUI.activeRecorder = rec;
        cmRecordAudioBtn.classList.add('recording-active');
        cmRecordAudioBtn.textContent = '⏹ Stop Recording';
        showToast('🎙 Recording… chant your mantra, then tap Stop');
      } catch {
        showToast('Microphone access unavailable or denied');
      }
    };

    cmClearAudioBtn.onclick = () => {
      state.mantrasUI.pendingAudioBlob = null;
      state.mantrasUI.pendingAudioCleared = true;
      syncAudioBadge(false);
      showToast('Audio cleared — will use offline TTS voice');
    };

    cmTestAudioBtn.onclick = async () => {
      AudioEngine.ensureAudioCtx();
      if (state.mantrasUI.pendingAudioBlob) {
        const tmpUrl = URL.createObjectURL(state.mantrasUI.pendingAudioBlob);
        const a = new Audio(tmpUrl);
        a.volume = state.prefs.chantVolume;
        a.onended = () => URL.revokeObjectURL(tmpUrl);
        a.play().catch(() => URL.revokeObjectURL(tmpUrl));
        showToast('▶ Playing custom audio draft');
        return;
      }
      const txt = cmSanskrit.value.trim() || cmTitle.value.trim();
      if (!txt) { showToast('Enter mantra text first to test voice'); return; }
      const editKey = cmEditKey.value;
      const d = Storage.getHistory();
      const existing = editKey ? d.customMantras.find(x => x.key === editKey) : null;
      AudioEngine.speakAsync(txt, {
        customAudioKey: (existing && existing.hasCustomAudio && !state.mantrasUI.pendingAudioCleared) ? existing.key : null,
        translit: cmTranslit.value.trim(),
      });
      showToast('▶ Testing mantra voice');
    };

    form.onsubmit = async e => {
      e.preventDefault();
      stopActiveRecorderIfAny();
      const title = cmTitle.value.trim();
      const lines = cmSanskrit.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      if (!title || !lines.length) {
        cmFormError.hidden = false;
        return;
      }
      cmFormError.hidden = true;
      const suggestion = AI.suggestMantraMetadata({ title, sanskrit: cmSanskrit.value, meaning: cmMeaning.value });
      const data = Storage.getHistory();
      const isEdit = Boolean(cmEditKey.value);
      const key = isEdit ? cmEditKey.value : `custom-${Date.now().toString(36)}`;
      const existing = isEdit ? data.customMantras.find(x => x.key === key) : null;

      let hasCustomAudio = Boolean(existing && existing.hasCustomAudio);
      if (state.mantrasUI.pendingAudioCleared) {
        await AudioEngine.clearCustomAudioBlob(key);
        hasCustomAudio = false;
      }
      if (state.mantrasUI.pendingAudioBlob) {
        await AudioEngine.setCustomAudioBlob(key, state.mantrasUI.pendingAudioBlob);
        hasCustomAudio = true;
      }

      const newMantra = Storage.sanitizeCustomMantra({
        key,
        title,
        deity: cmDeity.value.trim() || suggestion.deity,
        category: cmCategory.value || suggestion.category,
        pill: cmDeity.value.trim() || 'Custom Mantra',
        purpose: cmMeaning.value.trim() || suggestion.purpose,
        symbol: cmSymbol.value || suggestion.symbol,
        lines,
        translit: cmTranslit.value.trim(),
        hindiMeaning: cmHindi.value.trim(),
        meaning: cmMeaning.value.trim(),
        voice: lines.join(', '),
        accent: suggestion.accent,
        baseSeconds: suggestion.baseSeconds,
        defaultCounts: {
          quick: Math.max(1, Math.min(108, Number(cmQuick.value) || 3)),
          daily: Math.max(1, Math.min(108, Number(cmDaily.value) || 11)),
          deep: Math.max(1, Math.min(108, Number(cmDeep.value) || 21)),
        },
        hasCustomAudio,
      });

      if (isEdit && existing) {
        const idx = data.customMantras.findIndex(x => x.key === key);
        data.customMantras[idx] = newMantra;
        const seqRow = data.activeSequence.find(x => x.key === key);
        if (seqRow) {
          seqRow.counts = { ...newMantra.defaultCounts };
          seqRow.hasCustomAudio = hasCustomAudio;
        }
      } else {
        data.customMantras.push(newMantra);
        data.activeSequence.push({
          key: newMantra.key,
          enabled: true,
          counts: { ...newMantra.defaultCounts },
          hasCustomAudio,
        });
      }

      Storage.saveHistory(data);
      state.mantrasUI.editingKey = null;
      state.mantrasUI.pendingAudioBlob = null;
      state.mantrasUI.pendingAudioCleared = false;
      AudioEngine.bell();
      showToast(isEdit ? `✓ Updated "${newMantra.title}"` : `✓ Created & added "${newMantra.title}"`);
      switchSubtab('sequence');
    };

    switchSubtab(state.mantrasUI.subtab || 'discover');
  }

  /* =====================================================
     4. HISTORY DASHBOARD VIEW
  ===================================================== */
  function filterSessions(history, filter) {
    const today = Storage.dateKey();
    if (filter === 'today') return history.filter(h => h.date === today);
    if (filter === 'week') {
      const cut = new Date();
      cut.setDate(cut.getDate() - 6);
      const cutKey = Storage.dateKey(cut);
      return history.filter(h => h.date >= cutKey);
    }
    if (filter === 'month') {
      const prefix = today.slice(0, 7);
      return history.filter(h => (h.date || '').startsWith(prefix));
    }
    return history;
  }

  function renderHistory() {
    screenEl.replaceChildren(cloneTemplate('historyTemplate'));
    const hH1 = screenEl.querySelector('.history-page .page-header h1');
    const hP = screenEl.querySelector('.history-page .page-header p');
    if (hH1) hH1.textContent = t('hPageTitle');
    if (hP) hP.textContent = t('hPageDesc');
    const filterMap = { today: t('hToday'), week: t('hWeek'), month: t('hMonth'), all: t('hAll') };
    document.querySelectorAll('#historyFilterPills .filter-pill').forEach(btn => {
      if (filterMap[btn.dataset.filter]) btn.textContent = filterMap[btn.dataset.filter];
    });
    const data = Storage.getHistory();
    const today = Storage.dateKey();
    const todaySessions = (data.days[today] && data.days[today].prayers) || 0;

    // Filter Pills
    document.querySelectorAll('#historyFilterPills .filter-pill').forEach(btn => {
      const active = btn.dataset.filter === state.historyFilter;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.onclick = () => {
        state.historyFilter = btn.dataset.filter;
        renderHistory();
      };
    });

    const filtered = filterSessions(data.history || [], state.historyFilter);
    const filteredChants = filtered.reduce((s, x) => s + (Number(x.totalChants) || 0), 0);

    document.getElementById('historyKpiGrid').innerHTML = `
      <div class="kpi-card"><strong>${state.historyFilter === 'all' ? data.totalPrayers : filtered.length}</strong><span>${escapeHtml(t('hKpiSessions'))}</span></div>
      <div class="kpi-card"><strong>${(state.historyFilter === 'all' ? data.totalChants : filteredChants).toLocaleString('en-IN')}</strong><span>${escapeHtml(t('hKpiChants'))}</span></div>
      <div class="kpi-card"><strong>${Storage.currentStreak(data)}</strong><span>${escapeHtml(t('hKpiStreak'))}</span></div>
      <div class="kpi-card"><strong>${Storage.longestStreak(data)}</strong><span>${escapeHtml(t('hKpiLongest'))}</span></div>
      <div class="kpi-card"><strong>${todaySessions}</strong><span>${escapeHtml(t('hKpiToday'))}</span></div>
    `;

    // Calendar
    renderHistoryCalendar(data);
    document.getElementById('calPrevBtn').onclick = () => {
      state.calMonth--;
      if (state.calMonth < 0) { state.calMonth = 11; state.calYear--; }
      renderHistoryCalendar(Storage.getHistory());
    };
    document.getElementById('calNextBtn').onclick = () => {
      state.calMonth++;
      if (state.calMonth > 11) { state.calMonth = 0; state.calYear++; }
      renderHistoryCalendar(Storage.getHistory());
    };

    // Individual Mantra Totals (active sequence + any practiced catalog/custom mantras)
    const activeList = getActiveMantras(data);
    const seenKeys = new Set(activeList.map(m => m.key));
    const displayMantras = [...activeList];
    Object.entries(data.prayerCounts || {}).forEach(([k, st]) => {
      if (seenKeys.has(k) || !st || !st.chants) return;
      const resolved = Storage.resolveMantraByKey(k, data);
      displayMantras.push(resolved || { key: k, symbol: 'ॐ', title: st.title || k });
      seenKeys.add(k);
    });

    const maxChants = Math.max(1, ...displayMantras.map(m => (data.prayerCounts[m.key] && data.prayerCounts[m.key].chants) || 0));
    document.getElementById('historyMantraList').innerHTML = displayMantras.map(m => {
      const st = data.prayerCounts[m.key] || { completed: 0, chants: 0 };
      const pct = Math.round((st.chants / maxChants) * 100);
      const sessLbl = st.completed === 1 ? 'session' : 'sessions';
      const chantLbl = st.chants === 1 ? 'chant' : 'chants';
      return `
        <div class="mantra-row">
          <div class="mantra-row-top">
            <strong>${escapeHtml(m.symbol || 'ॐ')} ${escapeHtml(m.title)}</strong>
            <span>${st.completed} ${sessLbl} • ${st.chants.toLocaleString('en-IN')} ${chantLbl}</span>
          </div>
          <div class="mantra-bar-track"><div class="mantra-bar-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    }).join('');

    // Weekly Activity Bars (Last 7 days)
    const weekDays = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = Storage.dateKey(d);
      const lbl = new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(d).slice(0, 3);
      const cnt = (data.days[k] && data.days[k].prayers) || 0;
      weekDays.push({ lbl, cnt });
    }
    const maxW = Math.max(1, ...weekDays.map(w => w.cnt));
    document.getElementById('historyWeeklyBars').innerHTML = weekDays.map(w => {
      const h = w.cnt ? Math.max(16, Math.round((w.cnt / maxW) * 64)) : 4;
      return `
        <div class="week-col" title="${w.lbl}: ${w.cnt} session(s)">
          <div class="week-bar ${w.cnt ? '' : 'zero'}" style="height:${h}px"></div>
          <span>${w.lbl}</span>
        </div>
      `;
    }).join('');

    // Sessions List
    document.getElementById('historyFilterCount').textContent = `${filtered.length} session${filtered.length === 1 ? '' : 's'}`;
    const listEl = document.getElementById('historySessionsList');
    if (!filtered.length) {
      listEl.innerHTML = `<div class="empty-state">No completed sessions in this timeframe yet.</div>`;
    } else {
      listEl.innerHTML = filtered.slice(0, 50).map(item => {
        const countEntries = Object.entries(item.counts || {});
        const summaryParts = countEntries.slice(0, 5).map(([k, v]) => {
          const m = Storage.resolveMantraByKey(k, data);
          const shortName = m ? m.title.replace(/^Shri\s+/i, '').split(/\s+/)[0].slice(0, 8) : k.slice(0, 8);
          return `${escapeHtml(shortName)}:${v}`;
        });
        if (countEntries.length > 5) summaryParts.push(`+${countEntries.length - 5} more`);
        return `
        <div class="session-row">
          <div>
            <strong>Session #${item.id}</strong> · <span class="session-mode-tag">${escapeHtml((item.mode || 'daily').toUpperCase())}</span>
            <small>${escapeHtml(item.date)} at ${escapeHtml(item.time)}</small>
          </div>
          <div class="session-right">
            <strong>${item.totalChants} ${item.totalChants === 1 ? 'chant' : 'chants'}</strong>
            <small>${summaryParts.join(' · ')}</small>
          </div>
        </div>
      `;
      }).join('');
    }
  }

  function renderHistoryCalendar(data) {
    const label = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date(state.calYear, state.calMonth, 1));
    document.getElementById('calMonthLabel').textContent = label;
    const firstDay = new Date(state.calYear, state.calMonth, 1).getDay();
    const daysInMonth = new Date(state.calYear, state.calMonth + 1, 0).getDate();
    const todayKey = Storage.dateKey();
    const cells = [];

    for (let i = 0; i < firstDay; i++) cells.push(`<div class="cal-day empty"></div>`);
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${state.calYear}-${String(state.calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const prayers = (data.days[key] && data.days[key].prayers) || 0;
      const cls = `cal-day${prayers > 0 ? ' done' : ''}${key === todayKey ? ' today' : ''}`;
      cells.push(`<div class="${cls}" title="${key}: ${prayers} session(s)">${d}</div>`);
    }
    document.getElementById('historyCalendarGrid').innerHTML = cells.join('');
  }

  /* =====================================================
     5. SETTINGS VIEW
  ===================================================== */
  function renderSettings() {
    screenEl.replaceChildren(cloneTemplate('settingsTemplate'));
    const sH1 = screenEl.querySelector('.settings-page .page-header h1');
    const sP = screenEl.querySelector('.settings-page .page-header p');
    if (sH1) sH1.textContent = t('sPageTitle');
    if (sP) sP.textContent = t('sPageDesc');
    const secHeads = screenEl.querySelectorAll('.settings-section h3');
    const secKeys = ['sProfile', 'sChanting', 'sAudio', 'sAppearance', 'sApplication', 'sCloudTitle', 'sDataBackup'];
    secHeads.forEach((h, i) => { if (secKeys[i]) h.textContent = t(secKeys[i]); });
    const data = Storage.getHistory();
    const p = state.prefs;

    // Profile
    const nameInput = document.getElementById('setProfileName');
    nameInput.value = data.user.name || '';
    document.getElementById('saveProfileNameBtn').onclick = () => {
      const val = nameInput.value.trim();
      if (!val) { showToast('Please enter a valid name'); return; }
      const d = Storage.getHistory();
      d.user.name = val;
      d.user.loggedIn = true;
      Storage.saveHistory(d);
      syncSidebarProfile();
      showToast('✓ Name updated');
      refreshSettingsJsonPreview();
    };

    const langSel = document.getElementById('setLanguage');
    langSel.value = I18n.normalizeLang(p.language);
    langSel.onchange = () => {
      switchLanguageLive(langSel.value);
    };

    const notifBtn = document.getElementById('setNotifBtn');
    const notifStatus = document.getElementById('setNotifStatus');
    if (notifBtn && notifStatus) {
      const syncNotifRow = () => {
        if (!('Notification' in window)) {
          notifStatus.textContent = 'Browser alerts unavailable — use Calendar Alarm (.ics) inside Challenges';
          notifBtn.disabled = true;
        } else if (Notification.permission === 'granted') {
          notifStatus.textContent = '✓ Daily browser alerts enabled (+ Calendar Alarm .ics in Challenges)';
          notifBtn.textContent = 'Enabled ✓';
        } else if (Notification.permission === 'denied') {
          notifStatus.textContent = 'Blocked in browser settings — use Calendar Alarm (.ics) in Challenges';
        } else {
          notifBtn.textContent = t('sEnableNotifBtn');
        }
      };
      syncNotifRow();
      notifBtn.onclick = async () => {
        await requestNotificationPermission();
        syncNotifRow();
      };
    }

    const greetTog = document.getElementById('setGreetingToggle');
    greetTog.checked = p.personalizedGreeting;
    greetTog.onchange = () => { savePrefs({ personalizedGreeting: greetTog.checked }); refreshSettingsJsonPreview(); };

    // Chanting Preferences
    const modeSel = document.getElementById('setDefaultMode');
    modeSel.value = p.mode;
    modeSel.onchange = () => { savePrefs({ mode: modeSel.value }); showToast('✓ Default mode saved'); refreshSettingsJsonPreview(); };

    const autoTog = document.getElementById('setDefaultAuto');
    autoTog.checked = p.auto;
    autoTog.onchange = () => { savePrefs({ auto: autoTog.checked }); showToast('✓ Default Auto Mode saved'); refreshSettingsJsonPreview(); };

    const speedSlider = document.getElementById('setSpeed');
    const speedVal = document.getElementById('setSpeedVal');
    speedSlider.value = p.chantSpeed;
    speedVal.textContent = `${p.chantSpeed.toFixed(2)}×`;
    speedSlider.oninput = () => { speedVal.textContent = `${Number(speedSlider.value).toFixed(2)}×`; };
    speedSlider.onchange = () => { savePrefs({ chantSpeed: Number(speedSlider.value) }); refreshSettingsJsonPreview(); };

    const repSlider = document.getElementById('setRepGap');
    const repVal = document.getElementById('setRepGapVal');
    repSlider.value = p.repIntervalMs;
    repVal.textContent = `${(p.repIntervalMs / 1000).toFixed(1)}s pause between repetitions`;
    repSlider.oninput = () => { repVal.textContent = `${(Number(repSlider.value) / 1000).toFixed(1)}s pause between repetitions`; };
    repSlider.onchange = () => { savePrefs({ repIntervalMs: Number(repSlider.value) }); refreshSettingsJsonPreview(); };

    const transSlider = document.getElementById('setTransGap');
    const transVal = document.getElementById('setTransGapVal');
    transSlider.value = p.transitionIntervalMs;
    transVal.textContent = `${(p.transitionIntervalMs / 1000).toFixed(1)}s pause before next mantra`;
    transSlider.oninput = () => { transVal.textContent = `${(Number(transSlider.value) / 1000).toFixed(1)}s pause before next mantra`; };
    transSlider.onchange = () => { savePrefs({ transitionIntervalMs: Number(transSlider.value) }); refreshSettingsJsonPreview(); };

    const medSel = document.getElementById('setMeditationSec');
    medSel.value = String(p.meditationSeconds);
    medSel.onchange = () => { savePrefs({ meditationSeconds: Number(medSel.value) }); showToast('✓ Meditation duration saved'); refreshSettingsJsonPreview(); };

    // Audio Settings
    const voiceSel = document.getElementById('setVoiceSelect');
    const populateVoices = () => {
      const sel = document.getElementById('setVoiceSelect');
      if (!sel) return;
      const voices = AudioEngine.getVoices();
      sel.innerHTML = `<option value="">Auto (Best Hindi / Local Voice)</option>` +
        voices.map(v => `<option value="${escapeHtml(v.name)}">${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`).join('');
      sel.value = state.prefs.voiceName || '';
    };
    populateVoices();
    if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = populateVoices;
    voiceSel.onchange = () => { savePrefs({ voiceName: voiceSel.value }); refreshSettingsJsonPreview(); };

    const chantVol = document.getElementById('setChantVol');
    const chantVolVal = document.getElementById('setChantVolVal');
    chantVol.value = p.chantVolume;
    chantVolVal.textContent = `${Math.round(p.chantVolume * 100)}%`;
    chantVol.oninput = () => {
      const v = Number(chantVol.value);
      chantVolVal.textContent = `${Math.round(v * 100)}%`;
      state.prefs.chantVolume = v;
      AudioEngine.applySettings(state.prefs);
    };
    chantVol.onchange = () => { savePrefs({ chantVolume: Number(chantVol.value) }, { silent: true }); refreshSettingsJsonPreview(); };

    const ambTog = document.getElementById('setAmbienceToggle');
    ambTog.checked = p.ambience;
    ambTog.onchange = () => {
      savePrefs({ ambience: ambTog.checked });
      AudioEngine.setAmbience(ambTog.checked);
      refreshSettingsJsonPreview();
    };

    const ambVol = document.getElementById('setAmbienceVol');
    const ambVolVal = document.getElementById('setAmbienceVolVal');
    ambVol.value = p.ambienceVolume;
    ambVolVal.textContent = `${Math.round(p.ambienceVolume * 100)}%`;
    ambVol.oninput = () => {
      const v = Number(ambVol.value);
      ambVolVal.textContent = `${Math.round(v * 100)}%`;
      state.prefs.ambienceVolume = v;
      AudioEngine.applySettings(state.prefs);
    };
    ambVol.onchange = () => { savePrefs({ ambienceVolume: Number(ambVol.value) }, { silent: true }); refreshSettingsJsonPreview(); };

    const bellTog = document.getElementById('setBellToggle');
    bellTog.checked = p.bellEnabled;
    bellTog.onchange = () => { savePrefs({ bellEnabled: bellTog.checked }); refreshSettingsJsonPreview(); };

    const bellVol = document.getElementById('setBellVol');
    const bellVolVal = document.getElementById('setBellVolVal');
    bellVol.value = p.bellVolume;
    bellVolVal.textContent = `${Math.round(p.bellVolume * 100)}%`;
    bellVol.oninput = () => {
      const v = Number(bellVol.value);
      bellVolVal.textContent = `${Math.round(v * 100)}%`;
      state.prefs.bellVolume = v;
      AudioEngine.applySettings(state.prefs);
    };
    bellVol.onchange = () => { savePrefs({ bellVolume: Number(bellVol.value) }, { silent: true }); refreshSettingsJsonPreview(); };

    document.getElementById('testChantBtn').onclick = () => {
      const m = MANTRAS[0];
      AudioEngine.speakAsync(m.voice, { audioUrl: m.audio, translit: m.translit });
      showToast('▶ Testing Ganesh Mantra audio');
    };
    document.getElementById('testBellBtn').onclick = () => {
      AudioEngine.bell(true);
    };
    const testShankhBtn = document.getElementById('testShankhBtn');
    if (testShankhBtn) testShankhBtn.onclick = triggerShankhNaad;

    // Appearance
    const deityTog = document.getElementById('setDeityBgToggle');
    deityTog.checked = p.deityBg;
    deityTog.onchange = () => { savePrefs({ deityBg: deityTog.checked }); refreshSettingsJsonPreview(); };

    const animTog = document.getElementById('setAnimationsToggle');
    animTog.checked = p.animations;
    animTog.onchange = () => { savePrefs({ animations: animTog.checked }); refreshSettingsJsonPreview(); };

    document.getElementById('setFullscreenBtn').onclick = toggleFullscreen;

    // Application
    document.getElementById('setAppVersion').textContent = `Nitya Sadhana v${APP_VERSION}`;
    const isStandalone = isStandaloneMode();
    const installBtn = document.getElementById('setInstallBtn');
    const guideText = document.getElementById('installGuideText');
    if (isStandalone) {
      installBtn.textContent = 'Installed ✓';
      installBtn.disabled = true;
      guideText.textContent = 'Running in standalone application mode';
    } else if (!state.installPrompt) {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      guideText.textContent = isIOS
        ? 'On iPhone/iPad Safari: tap Share → Add to Home Screen'
        : 'Tap Install App for guided mobile or desktop installation steps';
    }
    installBtn.onclick = () => triggerInstall();

    const onlineBadge = document.getElementById('setOnlineBadge');
    onlineBadge.textContent = navigator.onLine ? 'Online' : 'Offline';
    document.getElementById('checkUpdateBtn').onclick = async () => {
      if (state.session.active) {
        showToast('Finish your active session before updating');
        return;
      }
      showToast('Checking for updates…');
      const found = await checkForAppUpdate({ userInitiated: true });
      if (found) {
        showToast('✨ New update ready — click "Update Now" at the top!');
      } else if (!navigator.onLine) {
        showToast('Offline — using cached version');
      } else {
        showToast(`✓ Nitya Sadhana v${APP_VERSION} is up to date`);
      }
    };

    // Cloud Sync & Multi-Device Account
    const syncCloudSettingsCard = () => {
      const sess = Cloud ? Cloud.getSession() : null;
      const titleEl = document.getElementById('setCloudAccountTitle');
      const subEl = document.getElementById('setCloudAccountSub');
      const badgeEl = document.getElementById('setCloudBadge');
      const signInBtn = document.getElementById('setCloudSignInBtn');
      const syncNowBtn = document.getElementById('setCloudSyncNowBtn');
      const signOutBtn = document.getElementById('setCloudSignOutBtn');
      const modeRow = document.getElementById('setCloudModeRow');
      const modeSel = document.getElementById('setCloudSyncMode');
      const pendingText = document.getElementById('setCloudPendingText');
      const urlInp = document.getElementById('setCloudUrlInput');
      if (urlInp && Cloud) urlInp.value = Cloud.getApiUrl();
      if (sess) {
        const pending = Cloud.getPendingCount();
        if (titleEl) titleEl.textContent = sess.email;
        const last = sess.lastSyncAt ? Storage.formatTime(Date.parse(sess.lastSyncAt) || Date.now()) : 'Just now';
        if (subEl) subEl.textContent = `Multi-device batch sync active • Last synced ${last}`;
        if (badgeEl) badgeEl.textContent = pending > 0 ? `${pending} Pending` : 'Synced ✓';
        if (signInBtn) signInBtn.hidden = true;
        if (syncNowBtn) { syncNowBtn.hidden = false; syncNowBtn.textContent = t('sCloudSyncNow'); }
        if (signOutBtn) { signOutBtn.hidden = false; signOutBtn.textContent = t('sCloudSignOut'); }
        if (modeRow) modeRow.hidden = false;
        if (modeSel) {
          modeSel.value = Cloud.getSyncMode();
          modeSel.onchange = () => {
            Cloud.setSyncMode(modeSel.value);
            showToast(`✓ Sync mode: ${modeSel.options[modeSel.selectedIndex].text}`);
          };
        }
        if (pendingText) {
          pendingText.textContent = pending > 0
            ? `${pending} offline change${pending === 1 ? '' : 's'} queued for batch sync`
            : 'All offline changes synced';
        }
      } else {
        if (titleEl) titleEl.textContent = 'Local-Only Guest Mode';
        if (subEl) subEl.textContent = 'Sign in with email to sync streaks, mantras & challenges across desktop and mobile.';
        if (badgeEl) badgeEl.textContent = 'Local';
        if (signInBtn) { signInBtn.hidden = false; signInBtn.textContent = t('sCloudSignInBtn'); }
        if (syncNowBtn) syncNowBtn.hidden = true;
        if (signOutBtn) signOutBtn.hidden = true;
        if (modeRow) modeRow.hidden = true;
      }
    };
    syncCloudSettingsCard();

    const setCloudSignInBtn = document.getElementById('setCloudSignInBtn');
    const setCloudSyncNowBtn = document.getElementById('setCloudSyncNowBtn');
    const setCloudSignOutBtn = document.getElementById('setCloudSignOutBtn');
    const setCloudSaveUrlBtn = document.getElementById('setCloudSaveUrlBtn');
    if (setCloudSignInBtn) setCloudSignInBtn.onclick = () => openCloudAuthModal('login');
    if (setCloudSyncNowBtn) {
      setCloudSyncNowBtn.onclick = async () => {
        await triggerManualBatchSync();
        syncCloudSettingsCard();
        refreshSettingsJsonPreview();
      };
    }
    if (setCloudSignOutBtn) {
      setCloudSignOutBtn.onclick = () => {
        Cloud.logout();
        syncCloudSettingsCard();
        showToast('Signed out — local data kept safely on this device');
      };
    }
    if (setCloudSaveUrlBtn) {
      setCloudSaveUrlBtn.onclick = async () => {
        const val = document.getElementById('setCloudUrlInput').value.trim();
        Cloud.setApiUrl(val);
        if (!val) { showToast('Cleared custom Catalyst URL'); return; }
        try {
          await Cloud.testConnection();
          showToast('✓ Connected to Zoho Catalyst sync server!');
        } catch (err) {
          showToast(`Saved URL (test failed: ${err && err.message ? err.message : 'unreachable'})`);
        }
      };
    }

    // Data & Backup
    document.getElementById('downloadJsonBtn').onclick = downloadHistoryJson;
    document.getElementById('importJsonBtn').onclick = triggerImportJson;
    document.getElementById('resetSettingsBtn').onclick = () => {
      if (!confirm('Reset all chanting, audio, and appearance settings to defaults? Your prayer history will be kept.')) return;
      savePrefs({ ...DEFAULT_PREFS });
      AudioEngine.setAmbience(state.prefs.ambience);
      showToast('✓ Settings reset to defaults');
      renderSettings();
    };
    document.getElementById('clearHistoryBtn').onclick = () => {
      if (!confirm('Clear all prayer history, streaks, and mantra totals? Your profile name and settings will be kept.')) return;
      const d = Storage.getHistory();
      d.totalPrayers = 0;
      d.totalChants = 0;
      d.prayerCounts = Storage.defaultPrayerCounts();
      d.days = {};
      d.history = [];
      Storage.saveHistory(d);
      showToast('✓ Practice history cleared');
      refreshSettingsJsonPreview();
    };

    refreshSettingsJsonPreview();
  }

  function refreshSettingsJsonPreview() {
    const pre = document.getElementById('settingsJsonPreview');
    if (pre) pre.textContent = JSON.stringify(Storage.getHistory(), null, 2);
  }

  /* =====================================================
     DATA EXPORT & IMPORT
  ===================================================== */
  function downloadHistoryJson() {
    const data = Storage.getHistory();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeUser = (data.user && data.user.name)
      ? data.user.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      : 'sadhak';
    a.href = url;
    a.download = `nitya-sadhana-${safeUser}-${Storage.dateKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('✓ JSON backup downloaded');
  }

  function triggerImportJson() {
    jsonFileInput.value = '';
    jsonFileInput.click();
  }

  jsonFileInput.addEventListener('change', async e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!Storage.validateImportedJson(parsed)) {
        showToast('Invalid backup file — missing Sadhana data');
        return;
      }
      if (state.session.active) {
        cancelSessionTimers();
        releaseWakeLock();
        state.session.active = false;
        state.session.phase = 'idle';
      }
      const normalized = Storage.saveHistory(parsed);
      state.prefs = { ...normalized.user.preferences };
      applyAppPreferences();
      AudioEngine.setAmbience(state.prefs.ambience);
      syncSidebarProfile();
      AudioEngine.bell();
      showToast(`✓ Backup restored (${normalized.totalPrayers} sessions)`);
      navigate(normalized.user.name ? 'home' : 'login');
    } catch {
      showToast('Could not parse JSON file');
    }
  });

  if (seqAudioFileInput) {
    seqAudioFileInput.addEventListener('change', async e => {
      const file = e.target.files && e.target.files[0];
      const key = state.mantrasUI.attachTargetKey;
      state.mantrasUI.attachTargetKey = null;
      if (!file || !key) return;
      const ok = await AudioEngine.setCustomAudioBlob(key, file);
      if (!ok) {
        showToast('Could not save custom audio');
        return;
      }
      const d = Storage.getHistory();
      const seqItem = d.activeSequence.find(x => x.key === key);
      if (seqItem) seqItem.hasCustomAudio = true;
      const cm = d.customMantras.find(x => x.key === key);
      if (cm) cm.hasCustomAudio = true;
      Storage.saveHistory(d);
      showToast(`✓ Attached custom audio (${file.name})`);
      if (state.view === 'mantras') renderMantrasStudio({ subtab: 'sequence' });
    });
  }

  /* =====================================================
     SHELL EVENTS, PWA INSTALL & INITIALIZATION
  ===================================================== */
  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      showToast('Fullscreen is not supported in this browser');
    }
  }

  function openInstallSheet() {
    if (!installSheetModal || !installSheetBody) return;
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);

    if (state.installPrompt) {
      installSheetBody.innerHTML = `
        <div class="install-step-row"><span class="install-step-num">✓</span><span>Your device supports one-tap installation. Add <strong>Nitya Sadhana</strong> directly to your home screen for a full-screen mobile app interface.</span></div>
      `;
      if (installSheetNativeBtn) installSheetNativeBtn.hidden = false;
    } else if (isIOS) {
      installSheetBody.innerHTML = `
        <div class="install-step-row"><span class="install-step-num">1</span><span>Tap the <strong>Share</strong> icon (square with upward arrow) in Safari’s bottom toolbar.</span></div>
        <div class="install-step-row"><span class="install-step-num">2</span><span>Scroll down and tap <strong>Add to Home Screen</strong>.</span></div>
        <div class="install-step-row"><span class="install-step-num">3</span><span>Tap <strong>Add</strong> — launch Nitya Sadhana from your Home Screen like a native app.</span></div>
        <p class="install-sheet-note">Tip: Use Safari on iPhone/iPad for standalone full-screen PWA installation.</p>
      `;
      if (installSheetNativeBtn) installSheetNativeBtn.hidden = true;
    } else if (isAndroid) {
      installSheetBody.innerHTML = `
        <div class="install-step-row"><span class="install-step-num">1</span><span>Tap the browser menu <strong>⋮</strong> in the top-right corner of Chrome or Edge.</span></div>
        <div class="install-step-row"><span class="install-step-num">2</span><span>Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>).</span></div>
        <div class="install-step-row"><span class="install-step-num">3</span><span>Confirm <strong>Install</strong> to add Nitya Sadhana to your app drawer and home screen.</span></div>
        <p class="install-sheet-note">Note: Mobile PWA install requires accessing the site over HTTPS (or localhost).</p>
      `;
      if (installSheetNativeBtn) installSheetNativeBtn.hidden = true;
    } else {
      installSheetBody.innerHTML = `
        <div class="install-step-row"><span class="install-step-num">1</span><span>On <strong>Android Chrome</strong>: tap menu <strong>⋮</strong> → <strong>Install app</strong>.</span></div>
        <div class="install-step-row"><span class="install-step-num">2</span><span>On <strong>iPhone / iPad Safari</strong>: tap <strong>Share</strong> → <strong>Add to Home Screen</strong>.</span></div>
        <div class="install-step-row"><span class="install-step-num">3</span><span>On <strong>Desktop Chrome / Edge</strong>: click the <strong>Install</strong> icon in the address bar.</span></div>
        <p class="install-sheet-note">Note: Hosting over HTTPS enables one-tap native installation on mobile devices.</p>
      `;
      if (installSheetNativeBtn) installSheetNativeBtn.hidden = true;
    }

    installSheetModal.hidden = false;
  }

  function closeInstallSheet() {
    if (installSheetModal) installSheetModal.hidden = true;
  }

  async function triggerInstall() {
    if (isStandaloneMode()) {
      showToast('✓ Already running as an installed app');
      return;
    }
    if (state.installPrompt) {
      try {
        state.installPrompt.prompt();
        const choice = await state.installPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          state.installPrompt = null;
          closeInstallSheet();
          syncInstallUI();
          showToast('🙏 Installing Nitya Sadhana…');
        }
      } catch {
        openInstallSheet();
      }
    } else {
      openInstallSheet();
    }
  }

  document.querySelectorAll('.nav-item, .bottom-nav-item').forEach(btn => {
    btn.onclick = () => navigate(btn.dataset.nav);
  });
  brandHomeBtn.onclick = () => navigate('home');
  headerSettingsBtn.onclick = () => navigate('settings');
  if (headerLangBtn) {
    headerLangBtn.onclick = () => {
      const next = I18n.nextLang(state.prefs.language);
      switchLanguageLive(next);
    };
  }
  sidebarProfileBtn.onclick = () => navigate('login', { isEdit: true });
  fullscreenBtn.onclick = toggleFullscreen;
  installHeaderBtn.onclick = triggerInstall;
  if (closeInstallSheetBtn) closeInstallSheetBtn.onclick = closeInstallSheet;
  if (dismissInstallSheetBtn) dismissInstallSheetBtn.onclick = closeInstallSheet;
  if (installSheetNativeBtn) installSheetNativeBtn.onclick = triggerInstall;
  if (installSheetModal) {
    installSheetModal.onclick = e => {
      if (e.target === installSheetModal) closeInstallSheet();
    };
  }

  function triggerShankhNaad() {
    AudioEngine.ensureAudioCtx();
    const started = AudioEngine.playShankh({
      onStart: () => {
        if (shankhBtn) {
          shankhBtn.classList.add('shankh-ringing');
          shankhBtn.setAttribute('aria-pressed', 'true');
        }
        vibrate([18, 30, 18]);
        showToast(t('shankhPlayingToast'));
      },
      onEnd: () => {
        if (shankhBtn) {
          shankhBtn.classList.remove('shankh-ringing');
          shankhBtn.setAttribute('aria-pressed', 'false');
        }
      },
    });
    if (!started && shankhBtn) {
      shankhBtn.classList.remove('shankh-ringing');
      shankhBtn.setAttribute('aria-pressed', 'false');
    }
  }

  if (shankhBtn) {
    shankhBtn.title = t('shankhTitle');
    shankhBtn.onclick = triggerShankhNaad;
  }

  soundBtn.onclick = () => {
    const next = !state.prefs.ambience;
    savePrefs({ ambience: next });
    AudioEngine.setAmbience(next);
    showToast(`✓ Ambience ${next ? 'On' : 'Off'}`);
  };

  miniPlayerReturn.onclick = () => navigate('practice');
  miniPlayerReturn.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('practice'); } };
  miniOpenPracticeBtn.onclick = () => navigate('practice');
  miniPlayPauseBtn.onclick = () => togglePlayPause();
  miniAudioBtn.onclick = () => soundBtn.click();
  if (miniEndBtn) miniEndBtn.onclick = () => endActiveSession({ confirmFirst: true });

  document.addEventListener('pointerdown', () => {
    if (state.prefs.ambience) AudioEngine.startAmbience();
  }, { once: true });

  function showUpdateAvailable(worker = null, versionLabel = '') {
    if (worker) state.waitingWorker = worker;
    if (versionLabel) state.remoteVersionAvailable = versionLabel;
    if (updateHeaderBtn) updateHeaderBtn.hidden = false;
    if (updateBanner) updateBanner.hidden = false;
    if (updateBannerText) {
      updateBannerText.textContent = versionLabel
        ? `${t('updateBannerText')} (v${versionLabel})`
        : t('updateBannerText');
    }
  }

  async function applyAppUpdate() {
    if (state.session.active && !confirm('An update is ready. Reload Nitya Sadhana now?')) return;
    state.reloadingForUpdate = true;
    showToast('Updating Nitya Sadhana…');
    try {
      if (state.waitingWorker) {
        state.waitingWorker.postMessage({ type: 'SKIP_WAITING' });
        setTimeout(() => window.location.reload(), 1500);
        return;
      }
      if (state.swRegistration) {
        await state.swRegistration.update();
        if (state.swRegistration.waiting) {
          state.swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
          setTimeout(() => window.location.reload(), 1500);
          return;
        }
      }
      // Fallback: clear old caches and reload fresh from server
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
    } catch {}
    window.location.reload();
  }

  function compareVersions(a, b) {
    const pa = String(a || '0').split('.').map(Number);
    const pb = String(b || '0').split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const diff = (pa[i] || 0) - (pb[i] || 0);
      if (diff !== 0) return diff;
    }
    return 0;
  }

  async function checkForAppUpdate({ userInitiated = false } = {}) {
    if (!navigator.onLine) return false;
    let found = false;
    if (state.swRegistration) {
      try {
        await state.swRegistration.update();
        if (state.swRegistration.waiting) {
          showUpdateAvailable(state.swRegistration.waiting);
          found = true;
        } else if (state.swRegistration.installing) {
          const worker = state.swRegistration.installing;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              showUpdateAvailable(worker);
            }
          });
          found = true;
        }
      } catch {}
    }
    // Dual check against fresh client-package.json (catches CDN/SW edge cases)
    try {
      const res = await fetch(`./client-package.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res && res.ok) {
        const pkg = await res.json();
        if (pkg && pkg.version && compareVersions(pkg.version, APP_VERSION) > 0) {
          showUpdateAvailable(state.waitingWorker, pkg.version);
          found = true;
        }
      }
    } catch {}
    if (userInitiated && found && updateBanner) updateBanner.hidden = false;
    return found;
  }

  function openCloudAuthModal(mode = 'login') {
    if (!cloudAuthModal) return;
    cloudAuthMode = mode === 'register' ? 'register' : 'login';
    const paintAuthMode = () => {
      const isReg = cloudAuthMode === 'register';
      document.querySelectorAll('#cloudAuthModeTabs .lang-choice-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.authmode === cloudAuthMode);
      });
      if (cloudNameWrap) cloudNameWrap.hidden = !isReg;
      if (cloudNameInput && isReg && !cloudNameInput.value) {
        cloudNameInput.value = Storage.getHistory().user.name || '';
      }
      if (cloudAuthSubmitBtn) cloudAuthSubmitBtn.textContent = isReg ? 'Create Account & Sync' : 'Sign In & Sync';
      if (cloudPassInput) cloudPassInput.autocomplete = isReg ? 'new-password' : 'current-password';
      if (cloudAuthError) cloudAuthError.hidden = true;
      const hasUrl = Boolean(Cloud && Cloud.getApiUrl());
      if (cloudModalUrlWrap) cloudModalUrlWrap.hidden = hasUrl;
      if (cloudModalUrlInput) cloudModalUrlInput.value = (Cloud && Cloud.getApiUrl()) || '';
    };
    paintAuthMode();
    document.querySelectorAll('#cloudAuthModeTabs .lang-choice-btn').forEach(b => {
      b.onclick = () => { cloudAuthMode = b.dataset.authmode; paintAuthMode(); };
    });
    cloudAuthModal.hidden = false;
    setTimeout(() => cloudEmailInput && cloudEmailInput.focus(), 50);
  }

  function closeCloudAuthModal() {
    if (cloudAuthModal) cloudAuthModal.hidden = true;
  }

  if (closeCloudAuthBtn) closeCloudAuthBtn.onclick = closeCloudAuthModal;
  if (cloudAuthModal) {
    cloudAuthModal.onclick = e => { if (e.target === cloudAuthModal) closeCloudAuthModal(); };
  }
  if (cloudAuthForm) {
    cloudAuthForm.onsubmit = async e => {
      e.preventDefault();
      if (cloudAuthError) cloudAuthError.hidden = true;
      if (cloudModalUrlInput && !cloudModalUrlWrap.hidden && cloudModalUrlInput.value.trim()) {
        Cloud.setApiUrl(cloudModalUrlInput.value.trim());
      }
      const email = cloudEmailInput.value.trim();
      const password = cloudPassInput.value;
      const name = cloudNameInput ? cloudNameInput.value.trim() : '';
      if (!email || !password) {
        cloudAuthError.textContent = 'Please enter your email and password.';
        cloudAuthError.hidden = false;
        return;
      }
      cloudAuthSubmitBtn.disabled = true;
      try {
        if (cloudAuthMode === 'register') {
          await Cloud.register({ email, password, name });
          showToast('✓ Account created & data synced to Zoho Catalyst!');
        } else {
          const { merged } = await Cloud.login({ email, password });
          state.prefs = { ...merged.user.preferences };
          applyAppPreferences();
          showToast('✓ Signed in & synced across devices!');
        }
        syncSidebarProfile();
        closeCloudAuthModal();
        cloudPassInput.value = '';
        navigate(state.view === 'login' ? 'home' : state.view);
      } catch (err) {
        cloudAuthError.textContent = (err && err.message) ? err.message : 'Authentication failed.';
        cloudAuthError.hidden = false;
      } finally {
        cloudAuthSubmitBtn.disabled = false;
      }
    };
  }

  function syncCloudHeaderPill() {
    if (!cloudSyncHeaderBtn || !Cloud) return;
    const signedIn = Cloud.isSignedIn();
    cloudSyncHeaderBtn.hidden = !signedIn;
    if (!signedIn) return;
    const pending = Cloud.getPendingCount();
    cloudSyncHeaderBtn.classList.toggle('has-pending', pending > 0);
    if (cloudSyncHeaderLabel) {
      if (!navigator.onLine) cloudSyncHeaderLabel.textContent = pending > 0 ? `${pending}` : 'Offline';
      else cloudSyncHeaderLabel.textContent = pending > 0 ? `${pending}` : '✓';
    }
    cloudSyncHeaderBtn.title = pending > 0
      ? `${pending} unsynced change(s) — tap to batch sync now`
      : 'Synced with Zoho Catalyst — tap to sync now';
  }

  async function triggerManualBatchSync() {
    if (!Cloud || !Cloud.isSignedIn()) return;
    if (!navigator.onLine) {
      showToast('Offline — changes stay saved locally until you reconnect');
      return;
    }
    try {
      showToast('☁️ Batch syncing with Zoho Catalyst…');
      const res = await Cloud.batchSyncNow({ force: true });
      if (res && res.merged) {
        state.prefs = { ...res.merged.user.preferences };
        applyAppPreferences();
        syncSidebarProfile();
        syncChallengeDots(res.merged);
      }
      syncCloudHeaderPill();
      showToast('✓ All devices synced');
    } catch (err) {
      showToast(err && err.message ? err.message : 'Sync failed');
    }
  }

  if (cloudSyncHeaderBtn) cloudSyncHeaderBtn.onclick = triggerManualBatchSync;
  if (Cloud) Cloud.onStatusChange(syncCloudHeaderPill);

  window.addEventListener('sadhana:saved', () => {
    if (Cloud && Cloud.isSignedIn()) Cloud.markPending();
  });

  if (updateHeaderBtn) updateHeaderBtn.onclick = applyAppUpdate;
  if (applyUpdateBtn) applyUpdateBtn.onclick = applyAppUpdate;
  if (dismissUpdateBtn) dismissUpdateBtn.onclick = () => { if (updateBanner) updateBanner.hidden = true; };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      if (state.session.active) acquireWakeLock();
      checkChallengeReminders();
      checkForAppUpdate();
      if (Cloud && Cloud.isSignedIn()) Cloud.maybeAutoBatchSync('visibility');
    }
  });

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    state.installPrompt = e;
    syncInstallUI();
  });

  window.addEventListener('appinstalled', () => {
    state.installPrompt = null;
    closeInstallSheet();
    syncInstallUI();
    showToast('✓ Nitya Sadhana installed!');
  });

  function updateOnlineStatus() {
    offlineState.hidden = navigator.onLine;
    offlineState.textContent = t('offlineReady');
    const badge = document.getElementById('setOnlineBadge');
    if (badge) badge.textContent = navigator.onLine ? 'Online' : 'Offline';
  }
  window.addEventListener('online', () => {
    updateOnlineStatus();
    checkForAppUpdate();
    syncCloudHeaderPill();
    if (Cloud && Cloud.isSignedIn()) Cloud.maybeAutoBatchSync('online');
  });
  window.addEventListener('offline', updateOnlineStatus);

  window.addEventListener('beforeunload', e => {
    if (state.session.active && state.session.phase !== 'complete') {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (state.reloadingForUpdate) {
        window.location.reload();
      } else if (!state.session.active) {
        showUpdateAvailable(null);
      }
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then(reg => {
          state.swRegistration = reg;
          if (reg.waiting) showUpdateAvailable(reg.waiting);
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                showUpdateAvailable(newWorker);
              }
            });
          });
          // Periodically check for updates every 15 minutes
          setInterval(() => checkForAppUpdate(), 15 * 60 * 1000);
          setTimeout(() => checkForAppUpdate(), 3500);
        })
        .catch(() => {});
    });
  }

  async function initApp() {
    updateOnlineStatus();
    const data = await Storage.initStorage();
    state.prefs = { ...data.user.preferences };
    applyAppPreferences();
    AudioEngine.preloadAssets();
    syncSidebarProfile();
    syncInstallUI();
    syncChallengeDots(data);
    syncCloudHeaderPill();
    checkChallengeReminders();
    setInterval(checkChallengeReminders, 60000);
    if (Cloud && Cloud.isSignedIn() && navigator.onLine) {
      Cloud.maybeAutoBatchSync('startup');
    }

    if (data.user && data.user.name) {
      const params = new URLSearchParams(window.location.search);
      const action = params.get('action');
      const modeParam = params.get('mode');
      if (modeParam && MODES[modeParam]) {
        savePrefs({ mode: modeParam }, { silent: true });
      }
      if (action || modeParam) {
        try { window.history.replaceState({}, '', window.location.pathname); } catch {}
      }
      if (action === 'practice') {
        navigate('practice');
      } else if (action === 'challenges') {
        navigate('challenges');
      } else if (action === 'history') {
        navigate('history');
      } else {
        navigate('home');
      }
    } else {
      navigate('login', { isEdit: false });
    }
  }

  initApp();
})();
