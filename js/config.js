/* Nitya Sadhana — Core Configuration, Mantras & Duration Estimator */
window.NityaConfig = (() => {
  const APP_VERSION = '2.1.0';

  const MODES = {
    quick: [3, 3, 1, 1],
    daily: [11, 11, 3, 3],
    deep: [21, 21, 7, 7],
  };

  const MANTRAS = [
    {
      key: 'ganesh',
      pill: 'Step 1 • Auspicious Beginning',
      purpose: 'Removes obstacles & steadies the mind before work',
      symbol: 'ॐ',
      title: 'Shri Ganesh Mantra',
      lines: ['ॐ गं गणपतये नमः'],
      sanskrit: 'ॐ गं गणपतये नमः',
      translit: 'Om Gam Ganapataye Namah',
      hindiMeaning: 'मैं श्री गणपति को नमन करता हूँ। मेरे कार्य के सभी विघ्न दूर हों और शुभ संकल्प के साथ आरम्भ हो।',
      meaning: 'I bow to Lord Ganapati. May obstacles be cleared and may my work begin with steadiness, wisdom and auspicious intent.',
      voice: 'ॐ गं गणपतये नमः',
      audio: './audio/ganesh.mp3',
      image: './images/ganesh.jpg',
      baseSeconds: 3.4,
    },
    {
      key: 'gayatri',
      pill: 'Step 2 • Illumined Intellect',
      purpose: 'Awakens clarity, focus & discernment',
      symbol: '☀',
      title: 'Gayatri Mantra',
      lines: [
        'ॐ भूर्भुवः स्वः ।',
        'तत्सवितुर्वरेण्यं',
        'भर्गो देवस्य धीमहि ।',
        'धियो यो नः प्रचोदयात् ॥',
      ],
      sanskrit: 'ॐ भूर्भुवः स्वः ।<br>तत्सवितुर्वरेण्यं<br>भर्गो देवस्य धीमहि ।<br>धियो यो नः प्रचोदयात् ॥',
      translit: 'Om Bhur Bhuvah Svah · Tat Savitur Varenyam · Bhargo Devasya Dhimahi · Dhiyo Yo Nah Prachodayat',
      hindiMeaning: 'हम उस परम तेजस्वी सविता देव का ध्यान करते हैं; वह दिव्य प्रकाश हमारी बुद्धि को सन्मार्ग की ओर प्रेरित करे।',
      meaning: 'We meditate upon the divine radiance of Savitr. May that light inspire and guide our intellect toward what is right.',
      voice: 'ॐ भूर्भुवः स्वः, तत्सवितुर्वरेण्यं, भर्गो देवस्य धीमहि, धियो यो नः प्रचोदयात्',
      audio: './audio/gayatri.mp3',
      image: './images/gayatri.jpg',
      baseSeconds: 11.2,
    },
    {
      key: 'saraswati',
      pill: 'Step 3 • Knowledge & Expression',
      purpose: 'Refines thought, learning & creative expression',
      symbol: '✧',
      title: 'Saraswati Vedic Prayer',
      lines: [
        'पावका नः सरस्वती',
        'वाजेभिर्वाजिनीवती ।',
        'यज्ञं वष्टु धियावसुः ॥',
      ],
      sanskrit: 'पावका नः सरस्वती<br>वाजेभिर्वाजिनीवती ।<br>यज्ञं वष्टु धियावसुः ॥',
      translit: 'Pavaka Nah Sarasvati · Vajebhir Vajinivati · Yajnam Vashtu Dhiyavasuh',
      hindiMeaning: 'पावन माँ सरस्वती हमारे विचार, वाणी और कर्म-यज्ञ को शुद्ध, समृद्ध तथा ज्ञान से परिपूर्ण करें।',
      meaning: 'May Saraswati purify and enrich thought, expression and inspired effort — supporting learning, communication and creative intelligence.',
      voice: 'पावका नः सरस्वती, वाजेभिर्वाजिनीवती, यज्ञं वष्टु धियावसुः',
      audio: './audio/saraswati.mp3',
      image: './images/saraswati.jpg',
      baseSeconds: 9.8,
    },
    {
      key: 'lakshmi',
      pill: 'Step 4 • Prosperity & Well-Being',
      purpose: 'Invokes fair abundance, stability & family harmony',
      symbol: '✺',
      title: 'Shri Sukta — Opening Verse',
      lines: [
        'हिरण्यवर्णां हरिणीं',
        'सुवर्णरजतस्रजाम् ।',
        'चन्द्रां हिरण्मयीं लक्ष्मीं',
        'जातवेदो म आवह ॥',
      ],
      sanskrit: 'हिरण्यवर्णां हरिणीं<br>सुवर्णरजतस्रजाम् ।<br>चन्द्रां हिरण्मयीं लक्ष्मीं<br>जातवेदो म आवह ॥',
      translit: 'Hiranyavarnam Harinim · Suvarna-Rajata-Srajam · Chandram Hiranmayim Lakshmim · Jatavedo Ma Avaha',
      hindiMeaning: 'स्वर्ण-कांति से शोभित, करुणामयी श्री लक्ष्मी का आह्वान — जो शुभ अवसर, ईमानदार समृद्धि और परिवार का कल्याण लाती हैं।',
      meaning: 'An invocation of radiant Shri/Lakshmi — prosperity understood as right opportunity, fair income, stability, abundance and family well-being.',
      voice: 'हिरण्यवर्णां हरिणीं सुवर्णरजतस्रजाम्, चन्द्रां हिरण्मयीं लक्ष्मीं जातवेदो म आवह',
      audio: './audio/lakshmi.mp3',
      image: './images/lakshmi.jpg',
      baseSeconds: 11.0,
    },
  ];

  const SANKALPA_VOICE = {
    text: 'आज मैं स्पष्ट बुद्धि, शांत मन और पूर्ण प्रयास के साथ कार्य करूंगा। मेरा ज्ञान दूसरों के लिए वास्तविक मूल्य उत्पन्न करे। मुझे अच्छे अवसर, उचित सम्मान और ईमानदार समृद्धि प्राप्त हो। मेरी प्रगति मेरे परिवार और दूसरों के कल्याण का कारण बने।',
    translit: 'Aaj main spasht buddhi, shant man aur purna prayas ke saath karya karunga. Mera gyan dusron ke liye vastavik mulya utpanna kare. Mujhe acche avsar, uchit samman aur imandar samriddhi prapt ho. Meri pragati mere parivar aur dusron ke kalyan ka karan bane.',
    audio: './audio/sankalpa.mp3',
    baseSeconds: 22,
  };

  const DEFAULT_PREFS = {
    mode: 'daily',
    auto: false,
    ambience: true,
    language: 'en-sa',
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

  function estimateModeMinutes(modeKey, prefs = DEFAULT_PREFS) {
    const counts = MODES[modeKey] || MODES.daily;
    const speedFactor = 0.66 / Math.max(0.45, Number(prefs.chantSpeed) || 0.66);
    const repGapSec = (Number(prefs.repIntervalMs) || 400) / 1000;
    const transGapSec = (Number(prefs.transitionIntervalMs) || 800) / 1000;
    const medSec = Number(prefs.meditationSeconds) || 30;
    let totalSec = SANKALPA_VOICE.baseSeconds + medSec + 10; // prep + sankalpa + meditation
    MANTRAS.forEach((m, i) => {
      const reps = counts[i] || 1;
      totalSec += reps * (m.baseSeconds * speedFactor + repGapSec) + transGapSec;
    });
    return Math.max(1, Math.round(totalSec / 60));
  }

  return {
    APP_VERSION,
    MODES,
    MANTRAS,
    SANKALPA_VOICE,
    DEFAULT_PREFS,
    estimateModeMinutes,
  };
})();
