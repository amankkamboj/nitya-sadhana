/* Nitya Sadhana — Backward-Compatible Persistent JSON Storage (LocalStorage + IndexedDB) */
window.NityaStorage = (() => {
  const { MODES, MANTRAS, DEFAULT_PREFS } = window.NityaConfig;
  const Library = window.NityaLibrary;
  const I18n = window.NityaI18n;
  const Challenges = window.NityaChallenges;

  const IDB_NAME = 'SadhanaPersistentDB';
  const IDB_VERSION = 2;
  const IDB_STORE = 'sadhana_json';
  const IDB_AUDIO_STORE = 'custom_audio';
  const IDB_KEY = 'sadhanaHistoryRoot';
  let idbPromise = null;

  function lsGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function lsSet(key, val) {
    try { localStorage.setItem(key, val); } catch {}
  }

  function dateKey(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function formatTime(ts = Date.now()) {
    return new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(ts));
  }

  function defaultPrayerCounts() {
    return {
      ganesh: { title: 'Shri Ganesh Mantra', completed: 0, chants: 0 },
      gayatri: { title: 'Gayatri Mantra', completed: 0, chants: 0 },
      saraswati: { title: 'Saraswati Vedic Prayer', completed: 0, chants: 0 },
      lakshmi: { title: 'Shri Sukta (Lakshmi)', completed: 0, chants: 0 },
    };
  }

  function openIdb() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise(resolve => {
      if (!('indexedDB' in window)) { resolve(null); return; }
      try {
        const req = indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
          if (!db.objectStoreNames.contains(IDB_AUDIO_STORE)) {
            db.createObjectStore(IDB_AUDIO_STORE);
          }
        };
        req.onsuccess = () => {
          const db = req.result;
          db.onclose = () => { idbPromise = null; };
          resolve(db);
        };
        req.onerror = () => { idbPromise = null; resolve(null); };
      } catch {
        idbPromise = null;
        resolve(null);
      }
    });
    return idbPromise;
  }

  async function saveCustomAudio(key, blob) {
    const db = await openIdb();
    if (!db || !key || !blob) return false;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(IDB_AUDIO_STORE, 'readwrite');
        tx.objectStore(IDB_AUDIO_STORE).put(blob, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async function loadCustomAudio(key) {
    const db = await openIdb();
    if (!db || !key) return null;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(IDB_AUDIO_STORE, 'readonly');
        const req = tx.objectStore(IDB_AUDIO_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  async function deleteCustomAudio(key) {
    const db = await openIdb();
    if (!db || !key) return false;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(IDB_AUDIO_STORE, 'readwrite');
        tx.objectStore(IDB_AUDIO_STORE).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async function listCustomAudioKeys() {
    const db = await openIdb();
    if (!db) return [];
    return new Promise(resolve => {
      try {
        const tx = db.transaction(IDB_AUDIO_STORE, 'readonly');
        const req = tx.objectStore(IDB_AUDIO_STORE).getAllKeys();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  async function saveJsonToIdb(data) {
    const db = await openIdb();
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(data, IDB_KEY);
    } catch {}
  }

  async function loadJsonFromIdb() {
    const db = await openIdb();
    if (!db) return null;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  async function requestPersistentStorage() {
    try {
      if (navigator.storage && navigator.storage.persist) {
        await navigator.storage.persist();
      }
    } catch {}
  }

  function normalizePrefs(rawPrefs = {}) {
    const p = (rawPrefs && typeof rawPrefs === 'object') ? rawPrefs : {};
    const legacyMode = lsGet('sadhanaMode');
    const legacyAuto = lsGet('autoChant');
    const legacyAmb = lsGet('ambience');

    const mode = MODES[p.mode] ? p.mode : (MODES[legacyMode] ? legacyMode : DEFAULT_PREFS.mode);
    const auto = typeof p.auto === 'boolean' ? p.auto : (legacyAuto === 'on');
    const ambience = typeof p.ambience === 'boolean' ? p.ambience : (legacyAmb !== 'off');

    const lang = I18n ? I18n.normalizeLang(p.language) : (p.language === 'hi' || p.language === 'hi-sa' ? 'hi' : (p.language === 'hinglish' ? 'hinglish' : 'en'));

    return {
      mode,
      auto,
      ambience,
      language: lang,
      personalizedGreeting: typeof p.personalizedGreeting === 'boolean' ? p.personalizedGreeting : DEFAULT_PREFS.personalizedGreeting,
      chantSpeed: typeof p.chantSpeed === 'number' ? Math.min(1, Math.max(0.5, p.chantSpeed)) : DEFAULT_PREFS.chantSpeed,
      repIntervalMs: typeof p.repIntervalMs === 'number' ? Math.min(3000, Math.max(150, p.repIntervalMs)) : DEFAULT_PREFS.repIntervalMs,
      transitionIntervalMs: typeof p.transitionIntervalMs === 'number' ? Math.min(3000, Math.max(300, p.transitionIntervalMs)) : DEFAULT_PREFS.transitionIntervalMs,
      meditationSeconds: typeof p.meditationSeconds === 'number' ? Math.min(300, Math.max(10, p.meditationSeconds)) : DEFAULT_PREFS.meditationSeconds,
      voiceName: typeof p.voiceName === 'string' ? p.voiceName : '',
      chantVolume: typeof p.chantVolume === 'number' ? Math.min(1, Math.max(0, p.chantVolume)) : DEFAULT_PREFS.chantVolume,
      ambienceVolume: typeof p.ambienceVolume === 'number' ? Math.min(1, Math.max(0, p.ambienceVolume)) : DEFAULT_PREFS.ambienceVolume,
      bellEnabled: typeof p.bellEnabled === 'boolean' ? p.bellEnabled : DEFAULT_PREFS.bellEnabled,
      bellVolume: typeof p.bellVolume === 'number' ? Math.min(1, Math.max(0, p.bellVolume)) : DEFAULT_PREFS.bellVolume,
      animations: typeof p.animations === 'boolean' ? p.animations : DEFAULT_PREFS.animations,
      deityBg: typeof p.deityBg === 'boolean' ? p.deityBg : DEFAULT_PREFS.deityBg,
    };
  }

  function defaultActiveSequence() {
    const keys = (Library && Library.DEFAULT_SEQUENCE_KEYS) || ['ganesh', 'gayatri', 'saraswati', 'lakshmi'];
    return keys.map((key, idx) => {
      const m = Library ? Library.getByKey(key) : null;
      return {
        key,
        enabled: true,
        counts: m && m.defaultCounts
          ? { ...m.defaultCounts }
          : { quick: MODES.quick[idx] || 3, daily: MODES.daily[idx] || 11, deep: MODES.deep[idx] || 21 },
      };
    });
  }

  function sanitizeCustomMantra(m, idx = 0) {
    if (!m || typeof m !== 'object') return null;
    const title = String(m.title || '').trim();
    const rawLines = Array.isArray(m.lines)
      ? m.lines.map(l => String(l || '').trim()).filter(Boolean)
      : String(m.sanskrit || m.voice || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (!title || !rawLines.length) return null;
    const key = String(m.key || `custom-${Date.now()}-${idx}`).replace(/[^a-zA-Z0-9_-]/g, '');
    const dc = (m.defaultCounts && typeof m.defaultCounts === 'object') ? m.defaultCounts : {};
    return {
      key,
      custom: true,
      deity: String(m.deity || 'Personal Devotion').trim().slice(0, 48),
      category: String(m.category || 'devotion').trim(),
      pill: String(m.pill || m.deity || 'Custom Mantra').trim().slice(0, 40),
      purpose: String(m.purpose || 'Personal devotional mantra').trim().slice(0, 140),
      symbol: String(m.symbol || 'ॐ').trim().slice(0, 4) || 'ॐ',
      title: title.slice(0, 80),
      lines: rawLines.slice(0, 12),
      translit: String(m.translit || '').trim().slice(0, 320),
      hindiMeaning: String(m.hindiMeaning || '').trim().slice(0, 360),
      meaning: String(m.meaning || '').trim().slice(0, 360),
      voice: String(m.voice || rawLines.join(', ')).trim().slice(0, 400),
      audio: null,
      image: null,
      accent: String(m.accent || '#F5C36A'),
      baseSeconds: Math.max(2.5, Math.min(30, Number(m.baseSeconds) || 7.5)),
      defaultCounts: {
        quick: Math.max(1, Math.min(108, Number(dc.quick) || 3)),
        daily: Math.max(1, Math.min(108, Number(dc.daily) || 11)),
        deep: Math.max(1, Math.min(108, Number(dc.deep) || 21)),
      },
      timeOfDay: Array.isArray(m.timeOfDay) && m.timeOfDay.length ? m.timeOfDay : ['any'],
      intents: Array.isArray(m.intents) ? m.intents.slice(0, 20) : [],
      hasCustomAudio: Boolean(m.hasCustomAudio),
    };
  }

  function normalizeHistoryData(raw = {}) {
    if (!raw || typeof raw !== 'object') raw = {};
    const rawUser = (raw.user && typeof raw.user === 'object') ? raw.user : {};
    const legacyName = lsGet('sadhanaUserName') || '';
    const userName = String(rawUser.name || raw.userName || legacyName || '').trim();
    const nowIso = new Date().toISOString();

    const customMantras = Array.isArray(raw.customMantras)
      ? raw.customMantras.map((m, i) => sanitizeCustomMantra(m, i)).filter(Boolean)
      : [];
    const customMap = new Map(customMantras.map(m => [m.key, m]));

    let activeSequence = [];
    if (Array.isArray(raw.activeSequence) && raw.activeSequence.length) {
      const seen = new Set();
      for (const item of raw.activeSequence) {
        if (!item || typeof item !== 'object' || !item.key) continue;
        const k = String(item.key);
        if (seen.has(k)) continue;
        const resolved = (Library && Library.getByKey(k)) || customMap.get(k);
        if (!resolved) continue;
        seen.add(k);
        const c = (item.counts && typeof item.counts === 'object') ? item.counts : {};
        const dc = resolved.defaultCounts || { quick: 3, daily: 11, deep: 21 };
        activeSequence.push({
          key: k,
          enabled: item.enabled !== false,
          counts: {
            quick: Math.max(1, Math.min(108, Number(c.quick) || dc.quick)),
            daily: Math.max(1, Math.min(108, Number(c.daily) || dc.daily)),
            deep: Math.max(1, Math.min(108, Number(c.deep) || dc.deep)),
          },
          hasCustomAudio: Boolean(item.hasCustomAudio || resolved.hasCustomAudio),
        });
      }
    }
    if (!activeSequence.length) {
      activeSequence = defaultActiveSequence();
    }

    const safeHistory = Array.isArray(raw.history)
      ? raw.history
        .filter(item => item && typeof item === 'object')
        .map((item, i) => ({
          id: Number(item.id) || (i + 1),
          userName: String(item.userName || userName || 'Sadhak'),
          date: typeof item.date === 'string' ? item.date : dateKey(),
          time: typeof item.time === 'string' ? item.time : formatTime(),
          timestamp: typeof item.timestamp === 'string' ? item.timestamp : nowIso,
          mode: MODES[item.mode] ? item.mode : 'daily',
          durationSec: Number(item.durationSec) || 0,
          totalChants: Number(item.totalChants) || 0,
          counts: (item.counts && typeof item.counts === 'object') ? { ...item.counts } : {},
        }))
      : [];

    const todayKey = dateKey();
    const challenges = Array.isArray(raw.challenges) && Challenges
      ? raw.challenges.map(ch => Challenges.sanitizeChallenge(ch, todayKey)).filter(Boolean)
      : [];

    const data = {
      schemaVersion: 4,
      user: {
        name: userName,
        loggedIn: Boolean(userName),
        firstVisitDate: rawUser.firstVisitDate || (userName ? todayKey : null),
        createdAt: rawUser.createdAt || (userName ? nowIso : null),
        updatedAt: rawUser.updatedAt || (userName ? nowIso : null),
        preferences: normalizePrefs(rawUser.preferences),
      },
      customMantras,
      activeSequence,
      challenges,
      totalPrayers: typeof raw.totalPrayers === 'number' ? raw.totalPrayers : 0,
      totalChants: typeof raw.totalChants === 'number' ? raw.totalChants : 0,
      prayerCounts: defaultPrayerCounts(),
      days: (raw.days && typeof raw.days === 'object') ? { ...raw.days } : {},
      history: safeHistory,
    };

    if (raw.prayerCounts && typeof raw.prayerCounts === 'object') {
      for (const [k, val] of Object.entries(raw.prayerCounts)) {
        if (!val || typeof val !== 'object') continue;
        const resolved = (Library && Library.getByKey(k)) || customMap.get(k);
        data.prayerCounts[k] = {
          title: String(val.title || (resolved && resolved.title) || k),
          completed: Number(val.completed) || 0,
          chants: Number(val.chants) || 0,
        };
      }
    }

    // Safe idempotent migration of legacy date-keyed root entries (e.g. "2026-10-25": {mode, ts})
    for (const [k, v] of Object.entries(raw)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v && typeof v === 'object') {
        if (!data.days[k]) {
          const mode = MODES[v.mode] ? v.mode : 'daily';
          const modeCounts = MODES[mode];
          const chants = modeCounts.reduce((a, b) => a + b, 0);
          data.days[k] = { prayers: 1, chants, mode, ts: v.ts || Date.now() };
          data.totalPrayers += 1;
          data.totalChants += chants;
          MANTRAS.forEach((m, idx) => {
            data.prayerCounts[m.key].completed += 1;
            data.prayerCounts[m.key].chants += modeCounts[idx];
          });
          data.history.push({
            id: data.history.length + 1,
            userName: userName || 'Sadhak',
            date: k,
            time: formatTime(v.ts || Date.now()),
            timestamp: new Date(v.ts || Date.now()).toISOString(),
            mode,
            totalChants: chants,
            counts: {
              ganesh: modeCounts[0],
              gayatri: modeCounts[1],
              saraswati: modeCounts[2],
              lakshmi: modeCounts[3],
            },
          });
        }
      }
    }

    return data;
  }

  function getHistory() {
    let raw = {};
    try { raw = JSON.parse(lsGet('sadhanaHistory') || '{}') || {}; } catch { raw = {}; }
    return normalizeHistoryData(raw);
  }

  function saveHistory(data, { skipCloudNotify = false } = {}) {
    const normalized = normalizeHistoryData(data);
    normalized.user.updatedAt = new Date().toISOString();
    if (normalized.user.name) {
      lsSet('sadhanaUserName', normalized.user.name);
    }
    const p = normalized.user.preferences;
    lsSet('sadhanaMode', p.mode);
    lsSet('autoChant', p.auto ? 'on' : 'off');
    lsSet('ambience', p.ambience ? 'on' : 'off');
    lsSet('sadhanaHistory', JSON.stringify(normalized, null, 2));
    saveJsonToIdb(normalized);
    if (!skipCloudNotify) {
      try { window.dispatchEvent(new CustomEvent('sadhana:saved')); } catch {}
    }
    return normalized;
  }

  function jsonRank(d) {
    if (!d || typeof d !== 'object') return [-1, -1, -1];
    const hasName = d.user && d.user.name ? 1 : 0;
    const updated = Date.parse((d.user && d.user.updatedAt) || '') || 0;
    return [hasName, Number(d.totalPrayers) || 0, updated];
  }

  function isBetter(a, b) {
    const ra = jsonRank(a), rb = jsonRank(b);
    for (let i = 0; i < ra.length; i++) {
      if (ra[i] !== rb[i]) return ra[i] > rb[i];
    }
    return false;
  }

  async function initStorage() {
    requestPersistentStorage();
    let localRaw = null;
    try { localRaw = JSON.parse(lsGet('sadhanaHistory') || 'null'); } catch { localRaw = null; }
    const idbData = await loadJsonFromIdb();
    if (idbData && isBetter(idbData, localRaw)) {
      const recovered = normalizeHistoryData(idbData);
      lsSet('sadhanaHistory', JSON.stringify(recovered, null, 2));
      if (recovered.user.name) lsSet('sadhanaUserName', recovered.user.name);
      return recovered;
    }
    const current = getHistory();
    if (localRaw) saveJsonToIdb(current);
    return current;
  }

  function currentStreak(data = getHistory()) {
    let streak = 0;
    const d = new Date();
    const maxDays = Math.max(366, Object.keys(data.days || {}).length + 2);
    for (let i = 0; i < maxDays; i++) {
      const key = dateKey(d);
      if (data.days[key] && data.days[key].prayers > 0) streak++;
      else if (i === 0) {
        // If today not yet practiced, still check if yesterday had an active streak
        d.setDate(d.getDate() - 1);
        continue;
      } else break;
      d.setDate(d.getDate() - 1);
    }
    return streak;
  }

  function longestStreak(data = getHistory()) {
    const keys = Object.keys(data.days || {})
      .filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && data.days[k] && data.days[k].prayers > 0)
      .sort();
    if (!keys.length) return 0;
    let best = 1, cur = 1;
    for (let i = 1; i < keys.length; i++) {
      const prev = new Date(keys[i - 1] + 'T00:00:00');
      const next = new Date(keys[i] + 'T00:00:00');
      const diffDays = Math.round((next - prev) / 86400000);
      if (diffDays === 1) {
        cur++;
        if (cur > best) best = cur;
      } else if (diffDays > 1) {
        cur = 1;
      }
    }
    return best;
  }

  function resolveMantraByKey(key, data = getHistory()) {
    const fromCustom = (data.customMantras || []).find(m => m.key === key);
    if (fromCustom) return fromCustom;
    return Library ? Library.getByKey(key) : null;
  }

  function resolveActiveMantras(data = getHistory(), { includeDisabled = false } = {}) {
    const seq = (data.activeSequence && data.activeSequence.length)
      ? data.activeSequence
      : defaultActiveSequence();
    const out = [];
    seq.forEach(item => {
      if (!includeDisabled && item.enabled === false) return;
      const base = resolveMantraByKey(item.key, data);
      if (!base) return;
      const stepNum = out.length + 1;
      const rawPill = String(base.pill || base.deity || 'Mantra').replace(/^Step\s+\d+\s*[•·-]\s*/i, '');
      out.push({
        ...base,
        pill: `Step ${stepNum} • ${rawPill}`,
        counts: { ...item.counts },
        enabled: item.enabled !== false,
        hasCustomAudio: Boolean(item.hasCustomAudio || base.hasCustomAudio),
      });
    });
    if (!out.length && !includeDisabled) {
      return defaultActiveSequence().map((item, i) => {
        const base = resolveMantraByKey(item.key, data) || MANTRAS[i];
        return { ...base, pill: `Step ${i + 1} • ${base.pill}`, counts: { ...item.counts }, enabled: true };
      });
    }
    return out;
  }

  function validateImportedJson(parsed) {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
    const hasKnownKey = 'user' in parsed || 'history' in parsed || 'totalPrayers' in parsed || 'prayerCounts' in parsed || 'days' in parsed || 'customMantras' in parsed || 'activeSequence' in parsed || 'challenges' in parsed;
    return hasKnownKey;
  }

  return {
    dateKey,
    formatTime,
    defaultPrayerCounts,
    defaultActiveSequence,
    sanitizeCustomMantra,
    resolveMantraByKey,
    resolveActiveMantras,
    normalizePrefs,
    normalizeHistoryData,
    getHistory,
    saveHistory,
    initStorage,
    saveCustomAudio,
    loadCustomAudio,
    deleteCustomAudio,
    listCustomAudioKeys,
    currentStreak,
    longestStreak,
    validateImportedJson,
  };
})();
