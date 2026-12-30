/* Nitya Sadhana — Core Configuration, Mantras & Duration Estimator */
window.NityaConfig = (() => {
  const APP_VERSION = '2.5.0';
  // Live Zoho Catalyst Serverless function URL for Email Auth & Batch Cloud Sync
  const CLOUD_API_URL = 'https://presadhanaapp-60095751571.development.catalystserverless.in/server/sadhana_sync';

  const MODES = {
    quick: [3, 3, 1, 1],
    daily: [11, 11, 3, 3],
    deep: [21, 21, 7, 7],
  };

  const MANTRAS = (window.NityaLibrary && Array.isArray(window.NityaLibrary.CATALOG))
    ? window.NityaLibrary.DEFAULT_SEQUENCE_KEYS
      .map((k, idx) => {
        const m = window.NityaLibrary.getByKey(k);
        return m ? { ...m, pill: `Step ${idx + 1} • ${m.pill}` } : null;
      })
      .filter(Boolean)
    : [];

  const SANKALPA_VOICE = {
    text: 'आज मैं स्पष्ट बुद्धि, शांत मन और पूर्ण प्रयास के साथ कार्य करूंगा। मेरा ज्ञान दूसरों के लिए वास्तविक मूल्य उत्पन्न करे। मुझे अच्छे अवसर, उचित सम्मान और ईमानदार समृद्धि प्राप्त हो। मेरी प्रगति मेरे परिवार और दूसरों के कल्याण का कारण बने।',
    translit: 'Aaj main spasht buddhi, shant man aur purna prayas ke saath karya karunga. Mera gyan dusron ke liye vastavik mulya utpanna kare. Mujhe acche avsar, uchit samman aur imandar samriddhi prapt ho. Meri pragati mere parivar aur dusron ke kalyan ka karan bane.',
    english: 'Today I will work with clear intellect, a calm mind, and wholehearted effort. May my knowledge create genuine value for others. May I receive right opportunities, fair respect, and honest prosperity. May my progress support the well-being of my family and others.',
    audio: './audio/sankalpa.mp3',
    baseSeconds: 22,
  };

  const DEFAULT_PREFS = {
    mode: 'daily',
    auto: false,
    ambience: true,
    language: 'en',
    personalizedGreeting: true,
    chantSpeed: 0.66,
    repIntervalMs: 400,
    transitionIntervalMs: 800,
    meditationSeconds: 30,
    voiceName: '',
    chantVolume: 0.92,
    ambienceVolume: 0.55,
    bellEnabled: true,
    bellVolume: 0.7,
    animations: true,
    deityBg: true,
  };

  function estimateModeMinutes(modeKey, prefs = DEFAULT_PREFS, activeMantras = null) {
    const list = (Array.isArray(activeMantras) && activeMantras.length) ? activeMantras : MANTRAS;
    const countsFallback = MODES[modeKey] || MODES.daily;
    const speedFactor = 0.66 / Math.max(0.45, Number(prefs.chantSpeed) || 0.66);
    const repGapSec = (Number(prefs.repIntervalMs) || 400) / 1000;
    const transGapSec = (Number(prefs.transitionIntervalMs) || 800) / 1000;
    const medSec = Number(prefs.meditationSeconds) || 30;
    let totalSec = SANKALPA_VOICE.baseSeconds + medSec + 10; // prep + sankalpa + meditation
    list.forEach((m, i) => {
      const reps = (m.counts && m.counts[modeKey])
        || (m.defaultCounts && m.defaultCounts[modeKey])
        || countsFallback[i]
        || 3;
      totalSec += reps * ((m.baseSeconds || 8) * speedFactor + repGapSec) + transGapSec;
    });
    return Math.max(1, Math.round(totalSec / 60));
  }

  return {
    APP_VERSION,
    CLOUD_API_URL,
    MODES,
    MANTRAS,
    SANKALPA_VOICE,
    DEFAULT_PREFS,
    estimateModeMinutes,
  };
})();
