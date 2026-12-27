/* Nitya Sadhana — Life Challenges (Sankalpa / Anushthan) & Daily Reminder Engine */
window.NityaChallenges = (() => {
  const I18n = window.NityaI18n;

  const TEMPLATES = [
    {
      templateId: 'financial-clarity',
      icon: '✺',
      accent: '#F5C36A',
      defaultDays: 21,
      defaultTime: '07:30',
      defaultMode: 'daily',
      mantraKeys: ['ganesh', 'lakshmi', 'kubera-mantra'],
      situation: {
        en: 'Financial Tough Time',
        hi: 'आर्थिक कठिनाई का समय',
        hinglish: 'Financial Tough Time',
      },
      title: {
        en: 'Financial Clarity & Stability',
        hi: 'आर्थिक स्थिरता एवं समृद्धि संकल्प',
        hinglish: 'Financial Clarity & Stability Challenge',
      },
      desc: {
        en: 'Stay grounded through financial pressure with daily steadiness, clear decision-making, and right opportunities.',
        hi: 'आर्थिक दबाव के समय शांत मन, स्पष्ट निर्णय, सही अवसर और ईमानदार समृद्धि की दिशा में 21-दिवसीय साधना।',
        hinglish: 'Financial pressure mein ghabrane ke bajay shant dimaag, sahi decisions aur naye avsar ke liye 21-din ka Sankalpa.',
      },
      sankalpa: {
        en: 'Today I release financial fear. With a steady mind, honest effort, and wise decisions, I welcome fair opportunities and lasting stability.',
        hi: 'आज मैं आर्थिक चिंता को छोड़कर शांत बुद्धि, ईमानदार परिश्रम और सही निर्णयों के साथ शुभ अवसर व स्थिर समृद्धि की ओर बढ़ता हूँ।',
        hinglish: 'Aaj main financial tension chhodkar shant dimaag, imaandar mehnat aur sahi faislon se stability aur naye avsar ki taraf badhta hoon.',
      },
    },
    {
      templateId: 'calm-mind',
      icon: '🪷',
      accent: '#9AD0A4',
      defaultDays: 11,
      defaultTime: '08:00',
      defaultMode: 'quick',
      mantraKeys: ['panchakshari', 'shanti-path', 'soham-breath'],
      situation: {
        en: 'Stress & Overthinking',
        hi: 'तनाव और अत्यधिक चिंता',
        hinglish: 'Stress & Overthinking',
      },
      title: {
        en: 'Calm Mind & Anxiety Reset',
        hi: 'तनाव मुक्ति एवं शांत मन अनुष्ठान',
        hinglish: 'Calm Mind & Stress Relief Challenge',
      },
      desc: {
        en: 'Quiet restless thoughts, ease mental fatigue, and rebuild emotional balance with calming Vedic chants.',
        hi: 'अशांत विचारों को शांत करने, मानसिक थकान दूर करने और भीतरी संतुलन पाने के लिए 11-दिवसीय साधना।',
        hinglish: 'Overthinking, anxiety aur mental stress ko shant karke man ka balance wapas laane ke liye 11-din ki Sadhana.',
      },
      sankalpa: {
        en: 'I breathe slowly and let go of what I cannot control. Calmness, clarity, and patience guide every step I take today.',
        hi: 'मैं गहरी श्वास के साथ अनावश्यक चिंता छोड़ता हूँ। आज मेरे हर कदम में शांति, धैर्य और स्पष्टता रहे।',
        hinglish: 'Main gehri saans ke saath bekaar ki chinta chhodta hoon. Aaj mere har kadam mein shanti, patience aur clarity rahegi.',
      },
    },
    {
      templateId: 'health-vitality',
      icon: '🌿',
      accent: '#8FD6B0',
      defaultDays: 21,
      defaultTime: '07:00',
      defaultMode: 'daily',
      mantraKeys: ['mahamrityunjaya', 'dhanvantari', 'surya-mantra'],
      situation: {
        en: 'Health & Recovery',
        hi: 'स्वास्थ्य एवं आरोग्य लाभ',
        hinglish: 'Health & Recovery',
      },
      title: {
        en: 'Health, Healing & Vitality',
        hi: 'स्वास्थ्य एवं आरोग्य अनुष्ठान',
        hinglish: 'Health & Vitality Anushthan',
      },
      desc: {
        en: 'Support physical recovery, resilience, and daily vitality with Mahamrityunjaya, Dhanvantari, and Surya prayers.',
        hi: 'शारीरिक व मानसिक आरोग्य, ऊर्जा और रोग-प्रतिरोधक शक्ति के समर्थन हेतु 21-दिवसीय महामृत्युंजय एवं धन्वन्तरि साधना।',
        hinglish: 'Body aur mind ki healing, energy aur recovery ko support karne ke liye 21-din ki Mahamrityunjaya aur Surya Sadhana.',
      },
      sankalpa: {
        en: 'Every breath nourishes my strength and healing. I care for my body with discipline, gratitude, and calm resilience.',
        hi: 'मेरी प्रत्येक श्वास शरीर और मन में आरोग्य व ऊर्जा का संचार करती है। मैं अनुशासन और कृतज्ञता से अपने स्वास्थ्य की रक्षा करता हूँ।',
        hinglish: 'Meri har saans body aur mind mein strength aur healing bhar rahi hai. Main discipline aur gratitude se apni sehat ka khayal rakhta hoon.',
      },
    },
    {
      templateId: 'career-focus',
      icon: '☀',
      accent: '#FFD07A',
      defaultDays: 7,
      defaultTime: '08:30',
      defaultMode: 'daily',
      mantraKeys: ['ganesh', 'gayatri', 'saraswati', 'karma-yoga'],
      situation: {
        en: 'Career / Job / Exams',
        hi: 'करियर, नौकरी या परीक्षा दबाव',
        hinglish: 'Career, Job ya Exam Pressure',
      },
      title: {
        en: 'Pre-Work & Exam Focus Sprint',
        hi: 'कार्य एवं विद्या एकाग्रता संकल्प',
        hinglish: 'Career & Exam Focus Sprint',
      },
      desc: {
        en: 'Sharpen concentration, beat procrastination, and deliver high-value work or exam preparation with calm confidence.',
        hi: 'आलस्य दूर कर एकाग्रता बढ़ाने और कार्य, इंटरव्यू या परीक्षा में श्रेष्ठ प्रदर्शन हेतु 7-दिवसीय साधना।',
        hinglish: 'Distraction aur procrastination hatakar office work, interview ya exams mein full focus ke liye 7-din ka sprint.',
      },
      sankalpa: {
        en: 'I focus wholeheartedly on meaningful effort without anxiety over results. My clarity and discipline create real value today.',
        hi: 'मैं परिणाम की चिंता किए बिना पूर्ण निष्ठा से कर्म करता हूँ। मेरी एकाग्रता और ज्ञान आज सार्थक परिणाम उत्पन्न करें।',
        hinglish: 'Main result ki tension chhodkar poore focus aur imaandari se apna kaam karta hoon. Aaj meri mehnat asli value create karegi.',
      },
    },
    {
      templateId: 'inner-courage',
      icon: '⚡',
      accent: '#FF9B6A',
      defaultDays: 11,
      defaultTime: '07:15',
      defaultMode: 'daily',
      mantraKeys: ['hanuman-beej', 'durga-mangala', 'narasimha-kavach'],
      situation: {
        en: 'Fear & Low Confidence',
        hi: 'भय और आत्मविश्वास की कमी',
        hinglish: 'Dar & Low Confidence',
      },
      title: {
        en: 'Fearlessness & Inner Strength',
        hi: 'निडरता एवं आत्मबल साधना',
        hinglish: 'Himmat & Confidence Challenge',
      },
      desc: {
        en: 'Overcome self-doubt, fear, and difficult obstacles by anchoring yourself in Hanuman and Shakti prayers.',
        hi: 'भय, संकोच और नकारात्मकता को दूर कर अटल आत्मविश्वास और साहस जगाने के लिए 11-दिवसीय साधना।',
        hinglish: 'Self-doubt, dar aur negativity ko door karke andar se himmat aur confidence jagane ke liye 11-din ka challenge.',
      },
      sankalpa: {
        en: 'I face every challenge with courage, dignity, and steady strength. No difficulty is greater than my calm determination.',
        hi: 'मैं हर चुनौती का सामना साहस, संयम और आत्मबल से करता हूँ। कोई भी बाधा मेरे शांत संकल्प से बड़ी नहीं है।',
        hinglish: 'Main har mushkil ka samna himmat aur shant confidence se karta hoon. Koi bhi problem mere sankalpa se badi nahi hai.',
      },
    },
    {
      templateId: 'family-harmony',
      icon: '🕯',
      accent: '#F7C272',
      defaultDays: 11,
      defaultTime: '19:30',
      defaultMode: 'quick',
      mantraKeys: ['sarve-bhavantu', 'deepa-jyoti', 'annapurna'],
      situation: {
        en: 'Family & Home Peace',
        hi: 'परिवार में शांति और सामंजस्य',
        hinglish: 'Family & Ghar ki Shanti',
      },
      title: {
        en: 'Home Harmony & Gratitude',
        hi: 'परिवार कल्याण एवं कृतज्ञता साधना',
        hinglish: 'Family Peace & Gratitude Challenge',
      },
      desc: {
        en: 'Nurture warmth, patience, and positive energy at home with gentle evening diya and gratitude prayers.',
        hi: 'घर-परिवार में प्रेम, धैर्य, सकारात्मक ऊर्जा और आपसी सद्भाव बढ़ाने के लिए संध्या साधना।',
        hinglish: 'Ghar aur parivar mein pyar, patience aur positive mahol banane ke liye evening diya aur gratitude Sadhana.',
      },
      sankalpa: {
        en: 'May my words bring warmth and patience to my home. I am grateful for my family and contribute peace to everyone around me.',
        hi: 'मेरी वाणी और व्यवहार से घर में प्रेम व शांति बढ़े। मैं अपने परिवार के लिए कृतज्ञ हूँ और सबके कल्याण की कामना करता हूँ।',
        hinglish: 'Meri baaton aur vyavahar se ghar mein shanti aur pyar badhe. Main apne parivar ke liye shukraguzar hoon.',
      },
    },
  ];

  function getTemplateById(id) {
    return TEMPLATES.find(t => t.templateId === id) || null;
  }

  function localizedField(challenge, field, lang = I18n.getLang()) {
    if (!challenge) return '';
    if (challenge.templateId) {
      const tpl = getTemplateById(challenge.templateId);
      if (tpl && tpl[field] && typeof tpl[field] === 'object') {
        return I18n.pick(tpl[field], lang);
      }
    }
    const val = challenge[field];
    if (val && typeof val === 'object') return I18n.pick(val, lang);
    return String(val || '');
  }

  function createFromTemplate(templateId, {
    durationDays,
    reminderTime,
    mode,
    reminderEnabled = true,
    todayKey,
  } = {}) {
    const tpl = getTemplateById(templateId);
    if (!tpl) return null;
    const days = Math.max(1, Math.min(365, Number(durationDays) || tpl.defaultDays));
    return {
      id: `ch-${tpl.templateId}-${Date.now().toString(36)}`,
      templateId: tpl.templateId,
      custom: false,
      icon: tpl.icon,
      accent: tpl.accent,
      title: tpl.title.en,
      situation: tpl.situation.en,
      sankalpa: tpl.sankalpa.en,
      durationDays: days,
      startDate: todayKey,
      completedDates: [],
      mantraKeys: [...tpl.mantraKeys],
      mode: mode || tpl.defaultMode || 'daily',
      reminderEnabled: Boolean(reminderEnabled),
      reminderTime: reminderTime || tpl.defaultTime || '07:30',
      lastNotifiedDate: null,
      status: 'active', // 'active' | 'completed'
      createdAt: new Date().toISOString(),
    };
  }

  function createCustom({
    title,
    situation,
    sankalpa,
    durationDays = 21,
    reminderTime = '07:30',
    mode = 'daily',
    mantraKeys = ['ganesh', 'gayatri'],
    reminderEnabled = true,
    icon = '🎯',
    todayKey,
  } = {}) {
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) return null;
    const keys = Array.isArray(mantraKeys) && mantraKeys.length ? [...new Set(mantraKeys)] : ['ganesh', 'gayatri'];
    return {
      id: `ch-custom-${Date.now().toString(36)}`,
      templateId: null,
      custom: true,
      icon: icon || '🎯',
      accent: '#F5C36A',
      title: cleanTitle.slice(0, 80),
      situation: String(situation || cleanTitle).trim().slice(0, 80),
      sankalpa: String(sankalpa || '').trim().slice(0, 420),
      durationDays: Math.max(1, Math.min(365, Number(durationDays) || 21)),
      startDate: todayKey,
      completedDates: [],
      mantraKeys: keys,
      mode: ['quick', 'daily', 'deep'].includes(mode) ? mode : 'daily',
      reminderEnabled: Boolean(reminderEnabled),
      reminderTime: /^\d{2}:\d{2}$/.test(String(reminderTime || '')) ? reminderTime : '07:30',
      lastNotifiedDate: null,
      status: 'active',
      createdAt: new Date().toISOString(),
    };
  }

  function sanitizeChallenge(ch, fallbackTodayKey) {
    if (!ch || typeof ch !== 'object' || !ch.id) return null;
    const completedDates = Array.isArray(ch.completedDates)
      ? [...new Set(ch.completedDates.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(String(d))))].sort()
      : [];
    const durationDays = Math.max(1, Math.min(365, Number(ch.durationDays) || 21));
    const status = (ch.status === 'completed' || completedDates.length >= durationDays) ? 'completed' : 'active';
    return {
      id: String(ch.id),
      templateId: ch.templateId || null,
      custom: Boolean(ch.custom || !ch.templateId),
      icon: String(ch.icon || '🎯').slice(0, 4),
      accent: String(ch.accent || '#F5C36A'),
      title: String(ch.title || 'Sadhana Challenge').slice(0, 80),
      situation: String(ch.situation || '').slice(0, 80),
      sankalpa: String(ch.sankalpa || '').slice(0, 420),
      durationDays,
      startDate: /^\d{4}-\d{2}-\d{2}$/.test(String(ch.startDate || '')) ? ch.startDate : fallbackTodayKey,
      completedDates,
      mantraKeys: Array.isArray(ch.mantraKeys) && ch.mantraKeys.length ? ch.mantraKeys.map(String) : ['ganesh', 'gayatri'],
      mode: ['quick', 'daily', 'deep'].includes(ch.mode) ? ch.mode : 'daily',
      reminderEnabled: ch.reminderEnabled !== false,
      reminderTime: /^\d{2}:\d{2}$/.test(String(ch.reminderTime || '')) ? ch.reminderTime : '07:30',
      lastNotifiedDate: ch.lastNotifiedDate || null,
      status,
      createdAt: ch.createdAt || new Date().toISOString(),
    };
  }

  function getStats(challenge, todayKey) {
    const doneCount = (challenge.completedDates || []).length;
    const total = Math.max(1, challenge.durationDays || 21);
    const doneToday = (challenge.completedDates || []).includes(todayKey);
    const pct = Math.min(100, Math.round((doneCount / total) * 100));
    const currentDay = Math.min(total, doneToday ? doneCount : doneCount + 1);
    return { doneCount, total, doneToday, pct, currentDay, isCompleted: doneCount >= total };
  }

  function markDayComplete(challenge, todayKey) {
    if (!challenge) return { changed: false, justFinished: false };
    const dates = Array.isArray(challenge.completedDates) ? challenge.completedDates : [];
    if (dates.includes(todayKey)) return { changed: false, justFinished: false };
    dates.push(todayKey);
    dates.sort();
    challenge.completedDates = dates;
    const justFinished = dates.length >= challenge.durationDays;
    if (justFinished) challenge.status = 'completed';
    return { changed: true, justFinished };
  }

  function isReminderDue(challenge, todayKey, now = new Date()) {
    if (!challenge || challenge.status !== 'active' || !challenge.reminderEnabled) return false;
    if ((challenge.completedDates || []).includes(todayKey)) return false;
    const parts = String(challenge.reminderTime || '07:30').split(':');
    const targetMins = Number(parts[0]) * 60 + Number(parts[1]);
    const nowMins = now.getHours() * 60 + now.getMinutes();
    return nowMins >= targetMins;
  }

  function formatTime12h(hhmm = '07:30') {
    const [hStr, mStr] = String(hhmm).split(':');
    const h = Number(hStr) || 0;
    const m = Number(mStr) || 0;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  }

  // Generate RFC 5545 recurring daily .ics calendar alarm for Android & iOS native alerts
  function generateCalendarIcs(challenge, lang = I18n.getLang()) {
    const title = localizedField(challenge, 'title', lang);
    const sankalpa = localizedField(challenge, 'sankalpa', lang);
    const [hh, mm] = String(challenge.reminderTime || '07:30').split(':');
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(hh) || 7, Number(mm) || 30, 0);
    const end = new Date(start.getTime() + 15 * 60000);
    const pad = n => String(n).padStart(2, '0');
    const fmtLocal = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const fmtUtc = d => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
    const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const remaining = Math.max(1, challenge.durationDays - (challenge.completedDates || []).length);

    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Nitya Sadhana PWA//Sadhana Challenge//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${challenge.id}@nityasadhana.pwa`,
      `DTSTAMP:${fmtUtc(now)}`,
      `DTSTART:${fmtLocal(start)}`,
      `DTEND:${fmtLocal(end)}`,
      `RRULE:FREQ=DAILY;COUNT=${remaining}`,
      `SUMMARY:${esc(`ॐ Nitya Sadhana — ${title}`)}`,
      `DESCRIPTION:${esc(`${sankalpa ? sankalpa + '\n\n' : ''}Open Nitya Sadhana to complete today's ${challenge.durationDays}-day challenge.`)}`,
      'BEGIN:VALARM',
      'TRIGGER:PT0M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(`Time for Nitya Sadhana: ${title}`)}`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
  }

  return {
    TEMPLATES,
    getTemplateById,
    localizedField,
    createFromTemplate,
    createCustom,
    sanitizeChallenge,
    getStats,
    markDayComplete,
    isReminderDue,
    formatTime12h,
    generateCalendarIcs,
  };
})();
