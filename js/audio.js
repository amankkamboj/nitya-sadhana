/* Nitya Sadhana — Audio, Ambience, Bell & Voice Engine */
window.NityaAudio = (() => {
  const { MANTRAS, SANKALPA_VOICE } = window.NityaConfig;
  const Storage = window.NityaStorage;

  const engine = {
    audioCtx: null,
    masterGain: null,
    droneNodes: [],
    currentAudio: null,
    audioCache: {},
    audioBlobUrls: {},
    customBlobUrls: {},
    speaking: false,
    paused: false,
    ambienceOn: true,
    ambienceVolume: 0.55,
    chantVolume: 0.92,
    bellEnabled: true,
    bellVolume: 0.7,
    chantSpeed: 0.66,
    voiceName: '',
    toneTimer: null,
    ttsTimer: null,
    ttsLineInterval: null,
    cancelActiveResolve: null,
    mediaRecorder: null,
    mediaStream: null,
  };

  function applySettings(prefs) {
    if (!prefs) return;
    engine.ambienceOn = Boolean(prefs.ambience);
    engine.ambienceVolume = typeof prefs.ambienceVolume === 'number' ? prefs.ambienceVolume : 0.55;
    engine.chantVolume = typeof prefs.chantVolume === 'number' ? prefs.chantVolume : 0.92;
    engine.bellEnabled = typeof prefs.bellEnabled === 'boolean' ? prefs.bellEnabled : true;
    engine.bellVolume = typeof prefs.bellVolume === 'number' ? prefs.bellVolume : 0.7;
    engine.chantSpeed = typeof prefs.chantSpeed === 'number' ? prefs.chantSpeed : 0.66;
    engine.voiceName = prefs.voiceName || '';
    if (engine.masterGain && engine.audioCtx) {
      engine.masterGain.gain.setTargetAtTime(0.09 * engine.ambienceVolume, engine.audioCtx.currentTime, 0.08);
    }
    if (engine.currentAudio) {
      engine.currentAudio.volume = engine.chantVolume;
    }
  }

  function preloadAssets() {
    MANTRAS.forEach(m => {
      if (m.image) {
        const img = new Image();
        img.src = m.image;
      }
    });
    const urls = [...MANTRAS.map(m => m.audio), SANKALPA_VOICE.audio].filter(Boolean);
    urls.forEach(async url => {
      if (engine.audioBlobUrls[url]) return;
      try {
        const res = await fetch(url);
        if (res.ok) {
          const blob = await res.blob();
          const blobUrl = URL.createObjectURL(blob);
          engine.audioBlobUrls[url] = blobUrl;
          const a = new Audio();
          a.preload = 'auto';
          a.src = blobUrl;
          engine.audioCache[url] = a;
        }
      } catch {}
    });
  }

  function ensureAudioCtx() {
    if (!engine.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      engine.audioCtx = new AC();
      engine.masterGain = engine.audioCtx.createGain();
      engine.masterGain.gain.value = 0.09 * engine.ambienceVolume;
      engine.masterGain.connect(engine.audioCtx.destination);
    }
    if (engine.audioCtx.state === 'suspended') {
      engine.audioCtx.resume().catch(() => {});
    }
    return engine.audioCtx;
  }

  function startAmbience() {
    if (!engine.ambienceOn) return;
    const ctx = ensureAudioCtx();
    if (!ctx || engine.droneNodes.length) return;
    [146.83, 220].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = i ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      filter.frequency.value = 500;
      gain.gain.value = i ? 0.16 : 0.23;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(engine.masterGain);
      osc.start();
      engine.droneNodes.push(osc, gain, filter);
    });
  }

  function stopAmbience() {
    engine.droneNodes.forEach(n => { try { if (n.stop) n.stop(); } catch {} });
    engine.droneNodes = [];
  }

  function setAmbience(on) {
    engine.ambienceOn = Boolean(on);
    if (engine.ambienceOn) startAmbience();
    else stopAmbience();
  }

  function softTick() {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 660;
    g.gain.setValueAtTime(0.022, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.11);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.12);
  }

  function bell(force = false) {
    if (!force && !engine.bellEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.max(0.01, engine.bellVolume);
    [784, 1176, 1568].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime((0.09 * vol) / (i + 1), now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.35 + i * 0.15);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 1.75);
    });
  }

  function stopCurrentAudio() {
    clearTimeout(engine.toneTimer);
    engine.toneTimer = null;
    clearTimeout(engine.ttsTimer);
    engine.ttsTimer = null;
    clearInterval(engine.ttsLineInterval);
    engine.ttsLineInterval = null;
    if (engine.currentAudio) {
      try {
        engine.currentAudio.onended = null;
        engine.currentAudio.onerror = null;
        engine.currentAudio.ontimeupdate = null;
        engine.currentAudio.pause();
        engine.currentAudio.currentTime = 0;
      } catch {}
      engine.currentAudio = null;
    }
    if ('speechSynthesis' in window) {
      try { speechSynthesis.cancel(); } catch {}
    }
    engine.speaking = false;
    engine.paused = false;
    if (typeof engine.cancelActiveResolve === 'function') {
      const cb = engine.cancelActiveResolve;
      engine.cancelActiveResolve = null;
      cb('aborted');
    }
  }

  function pausePlayback() {
    engine.paused = true;
    if (engine.currentAudio && !engine.currentAudio.paused) {
      try { engine.currentAudio.pause(); } catch {}
    }
    if ('speechSynthesis' in window && speechSynthesis.speaking) {
      try { speechSynthesis.pause(); } catch {}
    }
  }

  function resumePlayback() {
    engine.paused = false;
    if (engine.currentAudio && engine.currentAudio.paused) {
      engine.currentAudio.play().catch(() => {});
    }
    if ('speechSynthesis' in window && speechSynthesis.paused) {
      try { speechSynthesis.resume(); } catch {}
    }
  }

  function getVoices() {
    if (!('speechSynthesis' in window)) return [];
    return speechSynthesis.getVoices() || [];
  }

  function pickVoice(requireLocal = !navigator.onLine) {
    const voices = getVoices();
    if (engine.voiceName) {
      const exact = voices.find(v => v.name === engine.voiceName);
      if (exact) return exact;
    }
    const pool = requireLocal ? voices.filter(v => v.localService) : voices;
    const pick = list =>
      list.find(v => v.lang.toLowerCase() === 'hi-in') ||
      list.find(v => v.lang.toLowerCase().startsWith('hi')) ||
      list.find(v => v.lang.toLowerCase() === 'sa-in') ||
      list.find(v => /india|hindi|sanskrit/i.test(v.name));
    return pick(voices.filter(v => v.localService)) || (!requireLocal && pick(voices)) || pool[0] || null;
  }

  function isIndicVoice(voice) {
    if (!voice) return false;
    const lang = (voice.lang || '').toLowerCase();
    return lang.startsWith('hi') || lang.startsWith('sa') || lang.startsWith('mr') || lang.startsWith('ne') || /india|hindi|sanskrit/i.test(voice.name || '');
  }

  function playAudioFileAsync(audioUrl, { onLineTick } = {}) {
    return new Promise(resolve => {
      if (!audioUrl) { resolve(false); return; }
      stopCurrentAudio();
      const resolvedSrc = engine.audioBlobUrls[audioUrl] || audioUrl;
      const audio = engine.audioCache[audioUrl] || new Audio(resolvedSrc);
      if (engine.audioBlobUrls[audioUrl] && audio.src !== engine.audioBlobUrls[audioUrl]) {
        audio.src = engine.audioBlobUrls[audioUrl];
      }
      engine.audioCache[audioUrl] = audio;
      engine.currentAudio = audio;
      audio.volume = engine.chantVolume;
      // Subtle playbackRate adjustment relative to default 0.66 speed
      audio.playbackRate = Math.min(1.35, Math.max(0.75, engine.chantSpeed / 0.66));
      try { audio.currentTime = 0; } catch {}

      let settled = false;
      const finish = ok => {
        if (settled) return;
        settled = true;
        if (engine.cancelActiveResolve === finish) engine.cancelActiveResolve = null;
        audio.onended = null;
        audio.onerror = null;
        audio.ontimeupdate = null;
        if (engine.currentAudio === audio) engine.currentAudio = null;
        engine.speaking = false;
        resolve(ok);
      };
      engine.cancelActiveResolve = finish;

      if (typeof onLineTick === 'function') {
        audio.ontimeupdate = () => {
          if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
            onLineTick(audio.currentTime / audio.duration);
          }
        };
      }
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      engine.speaking = true;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.catch(() => finish(false));
      }
    });
  }

  function chantToneFallback(durationMs = 2800) {
    return new Promise(resolve => {
      const ctx = ensureAudioCtx();
      if (ctx) {
        const now = ctx.currentTime;
        [293.66, 440, 587.33].forEach((f, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = i === 0 ? 'triangle' : 'sine';
          o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, now);
          g.gain.exponentialRampToValueAtTime((0.045 * engine.chantVolume) / (i + 1), now + 0.15);
          g.gain.exponentialRampToValueAtTime(0.0001, now + (durationMs / 1000) * 0.9);
          o.connect(g);
          g.connect(ctx.destination);
          o.start(now);
          o.stop(now + durationMs / 1000);
        });
      }
      const finish = ok => {
        clearTimeout(engine.toneTimer);
        engine.toneTimer = null;
        if (engine.cancelActiveResolve === finish) engine.cancelActiveResolve = null;
        resolve(ok);
      };
      engine.cancelActiveResolve = finish;
      engine.toneTimer = setTimeout(() => finish(true), durationMs);
    });
  }

  async function setCustomAudioBlob(key, blob) {
    if (!key || !blob) return false;
    if (engine.customBlobUrls[key]) {
      try { URL.revokeObjectURL(engine.customBlobUrls[key]); } catch {}
    }
    const url = URL.createObjectURL(blob);
    engine.customBlobUrls[key] = url;
    const cacheKey = `custom:${key}`;
    engine.audioBlobUrls[cacheKey] = url;
    delete engine.audioCache[cacheKey];
    if (Storage && Storage.saveCustomAudio) {
      return Storage.saveCustomAudio(key, blob);
    }
    return true;
  }

  async function clearCustomAudioBlob(key) {
    if (!key) return;
    if (engine.customBlobUrls[key]) {
      try { URL.revokeObjectURL(engine.customBlobUrls[key]); } catch {}
      delete engine.customBlobUrls[key];
    }
    const cacheKey = `custom:${key}`;
    delete engine.audioBlobUrls[cacheKey];
    delete engine.audioCache[cacheKey];
    if (Storage && Storage.deleteCustomAudio) {
      await Storage.deleteCustomAudio(key);
    }
  }

  async function resolveCustomAudioUrl(key) {
    if (!key) return null;
    const cacheKey = `custom:${key}`;
    if (engine.audioBlobUrls[cacheKey]) return cacheKey;
    if (!Storage || !Storage.loadCustomAudio) return null;
    const blob = await Storage.loadCustomAudio(key);
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    engine.customBlobUrls[key] = url;
    engine.audioBlobUrls[cacheKey] = url;
    return cacheKey;
  }

  function isRecordingSupported() {
    return Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  }

  async function startRecording() {
    if (!isRecordingSupported()) {
      throw new Error('Voice recording is not supported in this browser');
    }
    stopCurrentAudio();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    engine.mediaStream = stream;
    const chunks = [];
    const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']
      .find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    engine.mediaRecorder = recorder;
    recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };

    const donePromise = new Promise((resolve, reject) => {
      recorder.onstop = () => {
        try { stream.getTracks().forEach(t => t.stop()); } catch {}
        engine.mediaStream = null;
        engine.mediaRecorder = null;
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        resolve(blob);
      };
      recorder.onerror = err => {
        try { stream.getTracks().forEach(t => t.stop()); } catch {}
        engine.mediaStream = null;
        engine.mediaRecorder = null;
        reject(err);
      };
    });
    recorder.start();
    return {
      stop: () => {
        if (recorder.state !== 'inactive') recorder.stop();
        return donePromise;
      },
    };
  }

  async function speakAsync(text, { audioUrl = null, customAudioKey = null, translit = '', baseSeconds = 8, onLineTick = null } = {}) {
    if (customAudioKey) {
      const customCacheKey = await resolveCustomAudioUrl(customAudioKey);
      if (customCacheKey) {
        const res = await playAudioFileAsync(customCacheKey, { onLineTick });
        if (res === true) return true;
        if (res === 'aborted') return false;
      }
    }
    if (audioUrl) {
      const res = await playAudioFileAsync(audioUrl, { onLineTick });
      if (res === true) return true;
      if (res === 'aborted') return false;
    }
    const ttsRes = await new Promise(resolve => {
      if (!('speechSynthesis' in window)) { resolve(false); return; }
      try { speechSynthesis.cancel(); } catch {}
      const voice = pickVoice(!navigator.onLine);
      const useTranslit = translit && (!voice || (!isIndicVoice(voice) && (!navigator.onLine || voice.localService)));
      const utterText = useTranslit ? translit.replace(/·/g, ',') : text;
      const u = new SpeechSynthesisUtterance(utterText);
      u.lang = voice ? voice.lang : (useTranslit ? 'en-IN' : 'hi-IN');
      u.rate = engine.chantSpeed;
      u.pitch = 0.96;
      u.volume = engine.chantVolume;
      if (voice) u.voice = voice;

      let settled = false;
      const startedAt = Date.now();
      const estMs = Math.max(2400, (baseSeconds || 8) * (0.66 / Math.max(0.45, engine.chantSpeed)) * 1000);
      if (typeof onLineTick === 'function') {
        clearInterval(engine.ttsLineInterval);
        engine.ttsLineInterval = setInterval(() => {
          if (engine.paused) return;
          const ratio = Math.min(0.99, (Date.now() - startedAt) / estMs);
          onLineTick(ratio);
        }, 250);
      }

      const finish = ok => {
        if (settled) return;
        settled = true;
        clearTimeout(engine.ttsTimer);
        engine.ttsTimer = null;
        clearInterval(engine.ttsLineInterval);
        engine.ttsLineInterval = null;
        if (engine.cancelActiveResolve === finish) engine.cancelActiveResolve = null;
        engine.speaking = false;
        if (ok === true && (Date.now() - startedAt) < 180) {
          resolve(false);
          return;
        }
        resolve(ok);
      };
      engine.cancelActiveResolve = finish;
      u.onend = () => finish(true);
      u.onerror = () => finish(false);
      engine.speaking = true;
      speechSynthesis.speak(u);
      engine.ttsTimer = setTimeout(() => finish(true), Math.max(5000, utterText.length * 200));
    });
    if (ttsRes === true) return true;
    if (ttsRes === 'aborted') return false;
    const toneRes = await chantToneFallback(Math.max(2400, Math.min(6000, text.length * 55)));
    return toneRes === true;
  }

  return {
    engine,
    applySettings,
    preloadAssets,
    ensureAudioCtx,
    startAmbience,
    stopAmbience,
    setAmbience,
    softTick,
    bell,
    stopCurrentAudio,
    pausePlayback,
    resumePlayback,
    getVoices,
    setCustomAudioBlob,
    clearCustomAudioBlob,
    resolveCustomAudioUrl,
    isRecordingSupported,
    startRecording,
    speakAsync,
  };
})();
