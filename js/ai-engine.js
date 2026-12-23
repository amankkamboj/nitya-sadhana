/* Nitya Sadhana — 100% Local Offline JavaScript Semantic AI Mantra Engine */
window.NityaAI = (() => {
  const Library = window.NityaLibrary;

  // Semantic Concept & Hinglish/English Synonym Expansion Map
  const CONCEPT_MAP = {
    anxiety: ['stress', 'calm', 'peace', 'shanti', 'overthinking', 'worry', 'tension', 'breath', 'meditation', 'chinta', 'ghabrahat', 'panic', 'burnout', 'nervous', 'relax'],
    stress: ['anxiety', 'calm', 'peace', 'shanti', 'relax', 'breath', 'tension', 'burnout', 'pressure', 'overwhelmed', 'soham'],
    work: ['office', 'kaam', 'career', 'job', 'focus', 'obstacles', 'karma', 'discipline', 'productivity', 'meeting', 'presentation', 'deadline', 'interview', 'success', 'project'],
    focus: ['concentration', 'clarity', 'intellect', 'buddhi', 'ekagrata', 'study', 'exam', 'memory', 'mind', 'distraction', 'padhai', 'learning', 'coding', 'writing'],
    study: ['exam', 'padhai', 'student', 'learning', 'knowledge', 'gyan', 'vidya', 'saraswati', 'gayatri', 'focus', 'memory', 'clarity'],
    wealth: ['money', 'prosperity', 'abundance', 'finance', 'income', 'business', 'dhan', 'paisa', 'samriddhi', 'vyapar', 'lakshmi', 'kubera', 'debt', 'savings', 'growth'],
    health: ['healing', 'recovery', 'sick', 'illness', 'sehat', 'swasthya', 'rog', 'bimar', 'immunity', 'vitality', 'pain', 'mahamrityunjaya', 'dhanvantari', 'wellness', 'body'],
    courage: ['confidence', 'fear', 'strength', 'protection', 'himmat', 'dar', 'raksha', 'shakti', 'hanuman', 'durga', 'narasimha', 'negativity', 'willpower', 'brave'],
    morning: ['sunrise', 'subah', 'pratah', 'wake', 'energy', 'vitality', 'surya', 'urja', 'fresh', 'tired', 'laziness', 'daily', 'start'],
    sleep: ['night', 'insomnia', 'neend', 'raat', 'calm', 'peace', 'shanti', 'relax', 'evening', 'sandhya', 'rest', 'unwind'],
    family: ['home', 'harmony', 'parivar', 'ghar', 'relationships', 'love', 'compassion', 'blessing', 'gratitude', 'peace', 'happiness'],
    devotion: ['bhakti', 'love', 'surrender', 'spiritual', 'guru', 'krishna', 'rama', 'shiva', 'vishnu', 'devi', 'joy', 'anand', 'gratitude'],
    obstacles: ['vighna', 'stuck', 'delay', 'problem', 'ganesh', 'vakratunda', 'navagraha', 'hard times', 'new', 'begin', 'start', 'launch'],
    sadness: ['depression', 'heavy', 'lonely', 'loneliness', 'uplift', 'joy', 'light', 'clarity', 'krishna', 'pavamana', 'hope', 'happiness'],
  };

  const STOPWORDS = new Set([
    'a', 'an', 'the', 'for', 'to', 'of', 'in', 'on', 'with', 'and', 'or', 'my', 'me', 'i', 'am', 'is', 'are',
    'want', 'need', 'find', 'give', 'show', 'best', 'good', 'mantra', 'mantras', 'please', 'help', 'feeling',
    'feel', 'very', 'some', 'more', 'about', 'before', 'after', 'during', 'that', 'this', 'can', 'you', 'routine', 'plan',
    'min', 'mins', 'minute', 'minutes', 'sec', 'second', 'seconds', 'hour', 'hours', 'hr', 'time', 'day',
    'mujhe', 'liye', 'chahiye', 'ka', 'ki', 'ke', 'mein', 'se', 'aur', 'hai', 'hoon',
  ]);

  const QUICK_PROMPTS = [
    { label: 'Focus & Work', query: 'focus clarity before office work and meetings' },
    { label: 'Calm & Stress Relief', query: 'anxiety stress relief calm mind peace' },
    { label: 'Health & Healing', query: 'health healing immunity recovery strength' },
    { label: 'Wealth & Prosperity', query: 'wealth prosperity fair income business abundance' },
    { label: 'Courage & Protection', query: 'courage confidence remove fear protection' },
    { label: 'Study & Exams', query: 'study exam concentration memory knowledge' },
    { label: 'Morning Energy', query: 'morning energy gratitude sunrise vitality' },
    { label: 'Peaceful Sleep', query: 'night peaceful sleep unwind calm thoughts' },
  ];

  function currentTimeSlot() {
    const hr = new Date().getHours();
    if (hr >= 4 && hr < 12) return 'morning';
    if (hr >= 12 && hr < 17) return 'afternoon';
    if (hr >= 17 && hr < 21) return 'evening';
    return 'night';
  }

  function tokenize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
      .split(/\s+/)
      .map(t => t.trim())
      .filter(t => t.length > 1 && !STOPWORDS.has(t));
  }

  function expandQueryTokens(tokens) {
    const expanded = new Map(); // token -> weight
    tokens.forEach(tok => {
      expanded.set(tok, Math.max(expanded.get(tok) || 0, 1.0));
      // Expand via semantic concept map
      for (const [concept, synonyms] of Object.entries(CONCEPT_MAP)) {
        const matchesConcept = concept === tok || concept.startsWith(tok) || (tok.length >= 4 && tok.startsWith(concept));
        const matchesSyn = synonyms.some(s => s === tok || (tok.length >= 4 && (s.startsWith(tok) || tok.startsWith(s))));
        if (matchesConcept || matchesSyn) {
          expanded.set(concept, Math.max(expanded.get(concept) || 0, 0.85));
          synonyms.forEach(s => {
            expanded.set(s, Math.max(expanded.get(s) || 0, 0.52));
          });
        }
      }
    });
    return expanded;
  }

  function detectModeHint(query) {
    const q = String(query || '').toLowerCase();
    const minMatch = q.match(/(\d+)\s*(min|minute|minutes|m)\b/);
    if (minMatch) {
      const mins = Number(minMatch[1]);
      if (mins <= 5) return 'quick';
      if (mins >= 15) return 'deep';
      return 'daily';
    }
    if (/\b(quick|short|fast|brief|busy|instant|2 min|3 min)\b/.test(q)) return 'quick';
    if (/\b(deep|long|extended|intense|full|20 min|30 min)\b/.test(q)) return 'deep';
    return 'daily';
  }

  function buildDocText(m) {
    return {
      title: (m.title || '').toLowerCase(),
      deity: (m.deity || '').toLowerCase(),
      category: (m.category || '').toLowerCase(),
      purpose: (m.purpose || '').toLowerCase(),
      meaning: `${m.meaning || ''} ${m.hindiMeaning || ''}`.toLowerCase(),
      translit: `${m.translit || ''} ${(m.lines || []).join(' ')}`.toLowerCase(),
      intents: (m.intents || []).map(x => String(x).toLowerCase()),
    };
  }

  function containsToken(haystack, term) {
    if (!haystack || !term) return false;
    if (term.length <= 3) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, 'iu').test(haystack);
    }
    return haystack.includes(term);
  }

  function scoreMantra(mantra, rawTokens, expandedMap, { timeSlot, activeKeys = new Set() } = {}) {
    const doc = buildDocText(mantra);
    let score = 0;
    const matchedTerms = new Set();

    if (!rawTokens.length) {
      // Contextual discovery scoring when no query is typed
      score = 45;
      if (Array.isArray(mantra.timeOfDay) && mantra.timeOfDay.includes(timeSlot)) score += 28;
      else if (Array.isArray(mantra.timeOfDay) && mantra.timeOfDay.includes('any')) score += 12;
      if (mantra.builtin) score += 10;
      if (!activeKeys.has(mantra.key)) score += 6;
      const reason = Array.isArray(mantra.timeOfDay) && mantra.timeOfDay.includes(timeSlot)
        ? `Well-suited for ${timeSlot} practice • ${mantra.purpose}`
        : mantra.purpose;
      return { score, matchPct: Math.min(98, Math.round(score)), matchedTerms: [], reason };
    }

    for (const [term, weight] of expandedMap.entries()) {
      const isDirect = rawTokens.includes(term);
      let termScore = 0;

      if (containsToken(doc.title, term)) { termScore += isDirect ? 22 : 9; }
      if (containsToken(doc.deity, term)) { termScore += isDirect ? 24 : 10; }
      if (doc.category === term || containsToken(doc.category, term)) { termScore += isDirect ? 16 : 8; }
      if (doc.intents.some(i => i === term || (term.length >= 4 && i.includes(term)))) {
        termScore += isDirect ? 18 : 9;
      }
      if (containsToken(doc.purpose, term)) { termScore += isDirect ? 12 : 5; }
      if (containsToken(doc.meaning, term)) { termScore += isDirect ? 8 : 3; }
      if (containsToken(doc.translit, term)) { termScore += isDirect ? 10 : 3; }

      if (termScore > 0) {
        score += termScore * weight;
        if (isDirect) matchedTerms.add(term);
      }
    }

    // Small contextual bonus for matching current time of day
    if (score > 0 && Array.isArray(mantra.timeOfDay) && mantra.timeOfDay.includes(timeSlot)) {
      score += 3.5;
    }

    const matchPct = score <= 0 ? 0 : Math.min(99, Math.max(58, Math.round(52 + Math.min(47, score * 1.15))));
    let reason = mantra.purpose;
    if (matchedTerms.size > 0) {
      const top = [...matchedTerms].slice(0, 3).join(', ');
      reason = `Matches "${top}" • ${mantra.purpose}`;
    } else if (score > 0) {
      reason = `Aligned with your intent • ${mantra.purpose}`;
    }

    return { score, matchPct, matchedTerms: [...matchedTerms], reason };
  }

  function search(query, { category = 'all', customMantras = [], activeKeys = new Set() } = {}) {
    const all = [...Library.CATALOG, ...(Array.isArray(customMantras) ? customMantras : [])];
    const timeSlot = currentTimeSlot();
    const rawTokens = tokenize(query);
    const expandedMap = expandQueryTokens(rawTokens);

    const results = all
      .filter(m => category === 'all' || m.category === category)
      .map(m => {
        const evalRes = scoreMantra(m, rawTokens, expandedMap, { timeSlot, activeKeys });
        return {
          mantra: m,
          ...evalRes,
          inSequence: activeKeys.has(m.key),
        };
      })
      .filter(r => !rawTokens.length || r.score > 0)
      .sort((a, b) => b.score - a.score);

    return {
      query: String(query || '').trim(),
      timeSlot,
      detectedMode: detectModeHint(query),
      results,
    };
  }

  function buildSadhanaPlan(query, { customMantras = [], activeKeys = new Set(), count = 4 } = {}) {
    const trimmed = String(query || '').trim();
    const timeSlot = currentTimeSlot();
    const effectiveQuery = trimmed || (
      timeSlot === 'morning' ? 'morning focus clarity auspicious work prosperity'
        : timeSlot === 'afternoon' ? 'focus clarity karma work calm reset'
          : timeSlot === 'evening' ? 'evening calm peace gratitude family lamp'
            : 'night peaceful sleep calm unwind'
    );

    const { results, detectedMode } = search(effectiveQuery, { customMantras, activeKeys });
    const chosen = [];
    const usedCategories = new Set();

    // Start with an auspicious Ganesh mantra if user asks for work/new start/morning and it scored well
    const ganeshCandidate = results.find(r => r.mantra.key === 'ganesh' || r.mantra.key === 'vakratunda');
    if (ganeshCandidate && ganeshCandidate.score >= 12) {
      chosen.push(ganeshCandidate);
      usedCategories.add(ganeshCandidate.mantra.category);
    }

    // Pick diverse top scoring mantras
    for (const r of results) {
      if (chosen.length >= count) break;
      if (chosen.some(c => c.mantra.key === r.mantra.key)) continue;
      if (!usedCategories.has(r.mantra.category) || chosen.length >= 2) {
        chosen.push(r);
        usedCategories.add(r.mantra.category);
      }
    }

    // Fallback fill if query was very narrow
    if (chosen.length < 3) {
      for (const m of Library.CATALOG) {
        if (chosen.length >= 3) break;
        if (chosen.some(c => c.mantra.key === m.key)) continue;
        chosen.push({
          mantra: m,
          score: 20,
          matchPct: 75,
          matchedTerms: [],
          reason: `Complementary balance • ${m.purpose}`,
          inSequence: activeKeys.has(m.key),
        });
      }
    }

    const totalChants = chosen.reduce((sum, item) => {
      const dc = item.mantra.defaultCounts || { quick: 3, daily: 11, deep: 21 };
      return sum + (dc[detectedMode] || 3);
    }, 0);

    const estSec = chosen.reduce((sum, item) => {
      const dc = item.mantra.defaultCounts || { quick: 3, daily: 11, deep: 21 };
      const reps = dc[detectedMode] || 3;
      return sum + reps * ((item.mantra.baseSeconds || 8) + 0.5) + 1;
    }, 55);

    const headline = trimmed
      ? `Personalized ${detectedMode[0].toUpperCase() + detectedMode.slice(1)} Sadhana for "${trimmed}"`
      : `Recommended ${timeSlot[0].toUpperCase() + timeSlot.slice(1)} Sadhana Sequence`;

    return {
      headline,
      detectedMode,
      estimatedMinutes: Math.max(2, Math.round(estSec / 60)),
      totalChants,
      items: chosen,
      note: `Selected ${chosen.length} complementary mantras (${totalChants} chants in ${detectedMode} mode) tailored to your intention.`,
    };
  }

  // AI Auto-Fill Metadata Helper for Custom Mantra Creator
  function suggestMantraMetadata({ title = '', sanskrit = '', meaning = '' } = {}) {
    const combined = `${title} ${sanskrit} ${meaning}`.toLowerCase();
    const lines = String(sanskrit || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const wordCount = (sanskrit || title).trim().split(/\s+/).filter(Boolean).length;

    let category = 'devotion';
    let deity = 'Personal Devotion';
    let symbol = 'ॐ';
    let accent = '#F5C36A';
    let purpose = 'Cultivates focused devotion, stillness & inner clarity';

    if (/ganesh|ganapati|vakratunda|vinayak|गणेश|गणपत/.test(combined)) {
      category = 'beginnings'; deity = 'Ganesha'; symbol = 'ॐ'; accent = '#F5B567';
      purpose = 'Removes obstacles & steadies the mind before action';
    } else if (/gayatri|surya|sun|गायत्री|सूर्य|आदित्य/.test(combined)) {
      category = 'morning'; deity = 'Surya / Gayatri'; symbol = '☀'; accent = '#FFD07A';
      purpose = 'Awakens clarity, vitality & illumined intellect';
    } else if (/saraswati|vidya|gyan|study|exam|सरस्वती|विद्या/.test(combined)) {
      category = 'focus'; deity = 'Saraswati'; symbol = '✧'; accent = '#E2C9FF';
      purpose = 'Refines thought, learning & creative expression';
    } else if (/lakshmi|shri|kubera|wealth|prosper|लक्ष्मी|श्री|कुबेर/.test(combined)) {
      category = 'prosperity'; deity = 'Lakshmi'; symbol = '✺'; accent = '#F7C272';
      purpose = 'Invokes fair abundance, stability & family harmony';
    } else if (/shiva|mahadev|mrityunjay|health|heal|शिव|मृत्युंजय|धन्वन्तरि/.test(combined)) {
      category = 'health'; deity = 'Shiva'; symbol = 'ॐ'; accent = '#B59EFF';
      purpose = 'Restores inner strength, healing & calm vitality';
    } else if (/hanuman|durga|devi|kali|narasimha|courage|protect|हनुमान|दुर्गा|देवी/.test(combined)) {
      category = 'courage'; deity = 'Shakti / Hanuman'; symbol = '⚡'; accent = '#FF9B6A';
      purpose = 'Builds fearlessness, resilience & protection';
    } else if (/shanti|peace|calm|sleep|soham|शान्ति|शांति|सोऽहम्/.test(combined)) {
      category = 'peace'; deity = 'Peace & Stillness'; symbol = '🪷'; accent = '#9AD0A4';
      purpose = 'Calms restless thoughts & nurtures deep peace';
    } else if (/krishna|ram|vishnu|guru|कृष्ण|राम|विष्णु|गुरु/.test(combined)) {
      category = 'devotion'; deity = 'Bhakti / Guru'; symbol = '☸'; accent = '#9EC5FF';
      purpose = 'Deepens gratitude, devotion & steady joy';
    }

    // Recommend repetition counts based on mantra length
    const isShort = lines.length <= 1 && wordCount <= 8;
    const defaultCounts = isShort
      ? { quick: 5, daily: 11, deep: 21 }
      : lines.length <= 2
        ? { quick: 3, daily: 7, deep: 11 }
        : { quick: 1, daily: 3, deep: 7 };

    const baseSeconds = Math.max(3.2, Math.min(18, Math.round((wordCount * 0.85 + 1.8) * 10) / 10));

    return { category, deity, symbol, accent, purpose, defaultCounts, baseSeconds };
  }

  return {
    QUICK_PROMPTS,
    currentTimeSlot,
    search,
    buildSadhanaPlan,
    suggestMantraMetadata,
  };
})();
