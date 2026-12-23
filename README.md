# Nitya Sadhana — नित्य साधना (PWA)

A standalone, offline-first devotional application designed around **Prayer → Sankalpa → Karma**, built for Windows, macOS, Android, iOS, and desktop/mobile browsers.

## Features

- **Standalone App Shell**: Fixed top bar, desktop sidebar with profile card and ghat sunrise illustration, and native-feeling mobile bottom navigation with safe-area support.
- **Devotional Home Dashboard**: Animated glowing diya with lotus halo, time-based personalized greeting, 3 selectable practice modes (**Daily**, **Quick**, **Deep**) with dynamic duration estimates, Guided Chanting / Auto Mode toggle, and live practice statistics.
- **Immersive Practice Screen**:
  - Complete sequence: Preparation → Shri Ganesh → Gayatri → Saraswati → Shri Sukta (Lakshmi) → Final Sankalpa → Silent Meditation → Completion.
  - Interactive deity background artwork on each mantra card with progressive chant glow.
  - True circular SVG mala counter with glowing golden beads.
  - Line highlighting synced to audio playback, plus Play/Pause/Resume, Repeat, Previous/Next, Volume, and Manual Count/Undo.
  - **Persistent Mini Player** when navigating to Home, History, or Settings mid-session.
- **History Dashboard**: Timeframe filters (`Today`, `Last 7 days`, `This month`, `All time`), Current & Longest Streak, Monthly Calendar heatmap, Individual Mantra totals, 7-day activity bars, and recent session logs.
- **Settings & Data Backup**: Profile, Chanting preferences (speed, intervals, meditation duration), Audio controls (voice, volumes, ambience, temple bell, test buttons), Appearance toggles, PWA install & update status, and JSON backup export/import.
- **100% Backward-Compatible Storage**: Preserves existing `localStorage` keys (`sadhanaHistory`, `sadhanaUserName`, `sadhanaMode`, `autoChant`, `ambience`) and mirrors persistent JSON into `IndexedDB` (`SadhanaPersistentDB`).

## Project Structure

- [index.html](file:///d:/pre-work-sadhana-pwa/index.html) — App shell, navigation, and screen templates
- [styles.css](file:///d:/pre-work-sadhana-pwa/styles.css) — Design system (`#160B15`, `#240D1C`, `#3C1B2B`, `#F5C36A`, `#FFF0D9`), desktop & mobile responsive layouts
- [js/config.js](file:///d:/pre-work-sadhana-pwa/js/config.js) — Mantra metadata, modes, default preferences, and duration estimator
- [js/storage.js](file:///d:/pre-work-sadhana-pwa/js/storage.js) — Backward-compatible LocalStorage + IndexedDB persistence, streaks, and JSON validation
- [js/audio.js](file:///d:/pre-work-sadhana-pwa/js/audio.js) — Offline MP3 player, SpeechSynthesis fallback, Web Audio tanpura drone, and temple bell
- [app.js](file:///d:/pre-work-sadhana-pwa/app.js) — Navigation, chanting state machine, circular mala, mini player, History, and Settings views
- [manifest.webmanifest](file:///d:/pre-work-sadhana-pwa/manifest.webmanifest) & [sw.js](file:///d:/pre-work-sadhana-pwa/sw.js) — Standalone PWA manifest and offline Service Worker cache

## Run Locally & Install

PWA installation and offline Service Worker caching require HTTP/HTTPS:

```bash
python -m http.server 8080
```

Open `http://localhost:8080`:
- **Windows / macOS (Chrome / Edge)**: Click the **Install** button in the top bar or browser address bar.
- **Android (Chrome)**: Tap **Install** in the app header or browser menu → *Install app*.
- **iPhone / iPad (Safari)**: Tap **Share** → *Add to Home Screen*.
