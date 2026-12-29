/* Nitya Sadhana — Zoho Catalyst Cloud Auth & Multi-Device Sync Client */
window.NityaCloud = (() => {
  const Config = window.NityaConfig;
  const Storage = window.NityaStorage;

  const SESSION_KEY = 'sadhanaCloudSession';
  const API_URL_KEY = 'sadhanaCloudApiUrl';

  let pushTimer = null;
  let syncing = false;
  let statusListeners = [];

  function lsGet(k) {
    try { return localStorage.getItem(k); } catch { return null; }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, v); } catch {}
  }
  function lsRemove(k) {
    try { localStorage.removeItem(k); } catch {}
  }

  function getApiUrl() {
    const custom = (lsGet(API_URL_KEY) || '').trim();
    const raw = custom || (Config && Config.CLOUD_API_URL) || '';
    return raw.replace(/\/+$/, '');
  }

  function setApiUrl(url) {
    const clean = String(url || '').trim().replace(/\/+$/, '');
    if (clean) lsSet(API_URL_KEY, clean);
    else lsRemove(API_URL_KEY);
    return getApiUrl();
  }

  function getSession() {
    try {
      const parsed = JSON.parse(lsGet(SESSION_KEY) || 'null');
      if (parsed && parsed.token && parsed.email) return parsed;
    } catch {}
    return null;
  }

  function saveSession(session) {
    if (!session) {
      lsRemove(SESSION_KEY);
    } else {
      lsSet(SESSION_KEY, JSON.stringify(session));
    }
    notifyListeners();
  }

  function isSignedIn() {
    return Boolean(getSession());
  }

  function onStatusChange(fn) {
    if (typeof fn === 'function') statusListeners.push(fn);
  }

  function notifyListeners() {
    const info = { signedIn: isSignedIn(), session: getSession(), syncing, apiUrl: getApiUrl() };
    statusListeners.forEach(fn => { try { fn(info); } catch {} });
  }

  // Non-destructive merge of Local + Cloud Sadhana JSON (never loses chants, streaks, or challenges)
  function mergeLocalAndCloud(localRaw, cloudRaw) {
    const local = Storage.normalizeHistoryData(localRaw || {});
    if (!cloudRaw || typeof cloudRaw !== 'object') return local;
    const cloud = Storage.normalizeHistoryData(cloudRaw || {});

    const localTs = Date.parse(local.user.updatedAt || '') || 0;
    const cloudTs = Date.parse(cloud.user.updatedAt || '') || 0;
    const preferCloud = cloudTs > localTs;

    // 1. Merge days (keep higher prayers/chants per date)
    const mergedDays = { ...local.days };
    for (const [k, cv] of Object.entries(cloud.days || {})) {
      const lv = mergedDays[k];
      if (!lv) {
        mergedDays[k] = { ...cv };
      } else {
        mergedDays[k] = {
          prayers: Math.max(Number(lv.prayers) || 0, Number(cv.prayers) || 0),
          chants: Math.max(Number(lv.chants) || 0, Number(cv.chants) || 0),
          mode: (cv.ts || 0) >= (lv.ts || 0) ? (cv.mode || lv.mode) : (lv.mode || cv.mode),
          userName: lv.userName || cv.userName,
          ts: Math.max(Number(lv.ts) || 0, Number(cv.ts) || 0),
        };
      }
    }

    // 2. Merge history (dedupe by timestamp+mode+totalChants)
    const histMap = new Map();
    [...local.history, ...cloud.history].forEach(item => {
      if (!item) return;
      const sig = `${item.timestamp || item.date}|${item.mode}|${item.totalChants}`;
      if (!histMap.has(sig)) histMap.set(sig, item);
    });
    const mergedHistory = [...histMap.values()]
      .sort((a, b) => (Date.parse(b.timestamp || '') || 0) - (Date.parse(a.timestamp || '') || 0))
      .slice(0, 365);

    // 3. Merge prayerCounts (max per mantra key)
    const mergedPrayerCounts = { ...local.prayerCounts };
    for (const [k, cv] of Object.entries(cloud.prayerCounts || {})) {
      const lv = mergedPrayerCounts[k];
      if (!lv) {
        mergedPrayerCounts[k] = { ...cv };
      } else {
        mergedPrayerCounts[k] = {
          title: lv.title || cv.title,
          completed: Math.max(Number(lv.completed) || 0, Number(cv.completed) || 0),
          chants: Math.max(Number(lv.chants) || 0, Number(cv.chants) || 0),
        };
      }
    }

    // 4. Merge customMantras (union by key)
    const cmMap = new Map();
    (preferCloud ? [...local.customMantras, ...cloud.customMantras] : [...cloud.customMantras, ...local.customMantras])
      .forEach(m => { if (m && m.key) cmMap.set(m.key, m); });

    // 5. Merge challenges (union by id + merge completedDates sets)
    const chMap = new Map();
    const allChallenges = preferCloud
      ? [...(local.challenges || []), ...(cloud.challenges || [])]
      : [...(cloud.challenges || []), ...(local.challenges || [])];
    allChallenges.forEach(ch => {
      if (!ch || !ch.id) return;
      const prev = chMap.get(ch.id);
      if (!prev) {
        chMap.set(ch.id, { ...ch, completedDates: [...(ch.completedDates || [])] });
      } else {
        const dates = [...new Set([...(prev.completedDates || []), ...(ch.completedDates || [])])].sort();
        const done = dates.length >= (ch.durationDays || prev.durationDays || 21);
        chMap.set(ch.id, {
          ...prev,
          ...ch,
          completedDates: dates,
          status: (done || prev.status === 'completed' || ch.status === 'completed') ? 'completed' : 'active',
        });
      }
    });

    const firstDates = [local.user.firstVisitDate, cloud.user.firstVisitDate].filter(Boolean).sort();
    const merged = {
      schemaVersion: 4,
      user: {
        name: (preferCloud ? (cloud.user.name || local.user.name) : (local.user.name || cloud.user.name)) || 'Sadhak',
        loggedIn: true,
        firstVisitDate: firstDates[0] || Storage.dateKey(),
        createdAt: local.user.createdAt || cloud.user.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        preferences: preferCloud ? { ...cloud.user.preferences } : { ...local.user.preferences },
      },
      customMantras: [...cmMap.values()],
      activeSequence: preferCloud ? cloud.activeSequence : local.activeSequence,
      challenges: [...chMap.values()],
      totalPrayers: Math.max(local.totalPrayers, cloud.totalPrayers, mergedHistory.length),
      totalChants: Math.max(local.totalChants, cloud.totalChants),
      prayerCounts: mergedPrayerCounts,
      days: mergedDays,
      history: mergedHistory,
    };

    return Storage.normalizeHistoryData(merged);
  }

  async function apiRequest(path, { method = 'GET', body = null, auth = false } = {}) {
    const base = getApiUrl();
    if (!base) {
      throw new Error('Cloud Sync URL is not configured yet. Deploy the Catalyst function and paste its URL in Settings → Cloud Sync.');
    }
    const headers = { 'Content-Type': 'application/json' };
    if (auth) {
      const sess = getSession();
      if (!sess || !sess.token) throw new Error('Not signed in.');
      headers.Authorization = `Bearer ${sess.token}`;
    }
    const res = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && auth) saveSession(null);
      throw new Error(json.error || `Request failed (${res.status})`);
    }
    return json;
  }

  async function testConnection() {
    return apiRequest('/health', { method: 'GET' });
  }

  async function register({ email, password, name }) {
    syncing = true;
    notifyListeners();
    try {
      const localData = Storage.getHistory();
      if (name && !localData.user.name) {
        localData.user.name = name;
        localData.user.loggedIn = true;
      }
      const res = await apiRequest('/auth/register', {
        method: 'POST',
        body: { email, password, name: name || localData.user.name || 'Sadhak', localData },
      });
      saveSession({
        token: res.token,
        email: res.user.email,
        displayName: res.user.displayName,
        lastSyncAt: res.updatedAt || new Date().toISOString(),
      });
      return res;
    } finally {
      syncing = false;
      notifyListeners();
    }
  }

  async function login({ email, password }) {
    syncing = true;
    notifyListeners();
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      const localData = Storage.getHistory();
      const merged = mergeLocalAndCloud(localData, res.data);
      if (!merged.user.name && res.user && res.user.displayName) {
        merged.user.name = res.user.displayName;
      }
      Storage.saveHistory(merged, { skipCloudNotify: true });
      saveSession({
        token: res.token,
        email: res.user.email,
        displayName: merged.user.name || res.user.displayName,
        lastSyncAt: new Date().toISOString(),
      });
      // Push merged state back so both devices have the unified record
      try {
        await apiRequest('/sync/push', { method: 'POST', auth: true, body: { data: merged } });
      } catch {}
      return { res, merged };
    } finally {
      syncing = false;
      notifyListeners();
    }
  }

  async function pullAndMerge() {
    if (!isSignedIn() || !navigator.onLine || !getApiUrl()) return null;
    syncing = true;
    notifyListeners();
    try {
      const res = await apiRequest('/sync/pull', { method: 'GET', auth: true });
      const localData = Storage.getHistory();
      const merged = mergeLocalAndCloud(localData, res.data);
      Storage.saveHistory(merged, { skipCloudNotify: true });
      const sess = getSession();
      if (sess) {
        sess.lastSyncAt = new Date().toISOString();
        saveSession(sess);
      }
      return merged;
    } finally {
      syncing = false;
      notifyListeners();
    }
  }

  async function pushNow() {
    if (!isSignedIn() || !navigator.onLine || !getApiUrl()) return false;
    syncing = true;
    notifyListeners();
    try {
      const data = Storage.getHistory();
      const res = await apiRequest('/sync/push', { method: 'POST', auth: true, body: { data } });
      const sess = getSession();
      if (sess) {
        sess.lastSyncAt = res.updatedAt || new Date().toISOString();
        saveSession(sess);
      }
      return true;
    } finally {
      syncing = false;
      notifyListeners();
    }
  }

  function schedulePush(delayMs = 3000) {
    if (!isSignedIn() || !getApiUrl()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushNow().catch(() => {});
    }, delayMs);
  }

  function logout() {
    clearTimeout(pushTimer);
    saveSession(null);
  }

  return {
    getApiUrl,
    setApiUrl,
    getSession,
    isSignedIn,
    onStatusChange,
    mergeLocalAndCloud,
    testConnection,
    register,
    login,
    pullAndMerge,
    pushNow,
    schedulePush,
    logout,
  };
})();
