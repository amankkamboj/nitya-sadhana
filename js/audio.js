/* Nitya Sadhana — Audio, Ambience, Bell & Voice Engine */
window.NityaAudio = (() => {
  const { MANTRAS, SANKALPA_VOICE } = window.NityaConfig;

  const engine = {
    audioCtx: null,
    masterGain: null,
    droneNodes: [],
    currentAudio: null,
    audioCache: {},
    audioBlobUrls: {},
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
    cancelActiveResolve: null,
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

  async function speakAsync(text, { audioUrl = null, translit = '', onLineTick = null } = {}) {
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
      const finish = ok => {
        if (settled) return;
        settled = true;
        clearTimeout(engine.ttsTimer);
        engine.ttsTimer = null;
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
    speakAsync,
  };
})();
