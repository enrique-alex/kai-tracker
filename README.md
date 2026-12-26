<div align="center">
  <img src="public/icon-512.png" width="76" height="76" alt="KAI Triade Kamon emblem" />
  <h1>KAI (改) — Corps · Mental · Esprit</h1>
  <p>
    <strong>An offline-first, mobile-first Progressive Web App for progressive strength training, knee-pain autoregulation, iOS-safe timer audio, and daily discipline — optionally synced with your own private Google Sheet.</strong>
  </p>

  <p>
    <a href="https://github.com/enrique-alex/kai-tracker/actions/workflows/deploy.yml">
      <img src="https://github.com/enrique-alex/kai-tracker/actions/workflows/deploy.yml/badge.svg" alt="Deploy KAI PWA to GitHub Pages" />
    </a>
    <a href="https://github.com/enrique-alex/kai-tracker/actions/workflows/ci.yml">
      <img src="https://github.com/enrique-alex/kai-tracker/actions/workflows/ci.yml/badge.svg" alt="CI Tests, Lint & Build" />
    </a>
    <img src="https://img.shields.io/badge/React-19-0B0B0D?logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-7.0-0B0B0D?logo=typescript&logoColor=3178C6" alt="TypeScript 7" />
    <img src="https://img.shields.io/badge/Vite-8-0B0B0D?logo=vite&logoColor=C89B54" alt="Vite 8" />
    <img src="https://img.shields.io/badge/PWA-Offline--First-4A9B7F" alt="Offline-First PWA" />
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-C89B54" alt="MIT License" />
    </a>
  </p>

  <p>
    <a href="https://enrique-alex.github.io/kai-tracker/"><strong>Open Live App (GitHub Pages)</strong></a>
    &nbsp;·&nbsp;
    <a href="#screenshots">Screenshots</a>
    &nbsp;·&nbsp;
    <a href="#core-features">Features</a>
    &nbsp;·&nbsp;
    <a href="#security--data-safety">Security</a>
    &nbsp;·&nbsp;
    <a href="#self-hosting--google-sheets-setup">Setup</a>
  </p>
</div>

> **Try it immediately without setup:** Open the live app, go to **Réglages**, and tap **Démo S17–S18** to explore the session logger, progressive overload suggestions, analytics charts, and biometric trends locally in your browser.
>
> *Note: The in-app UI copy, curated quotes, and default 8-week mesocycle (`Phase 3 · S17–S24`) are written in French and can be customized in [`src/data/program.ts`](src/data/program.ts) and [`src/data/quotes.ts`](src/data/quotes.ts).*

---

## Screenshots

| Séance — Focus Mode & Quotes | Bilan — Analytics & Daily Reflection | Corps — Biometrics & Recovery |
| :---: | :---: | :---: |
| <img src="docs/screenshots/workout-mobile.png" width="250" alt="KAI workout logging screen with pillar quote filter and overload suggestion" /> | <img src="docs/screenshots/dashboard-mobile.png" width="250" alt="KAI overview dashboard with KPI strip, daily reflection quote, tonnage and Epley 1RM charts" /> | <img src="docs/screenshots/biometrics-mobile.png" width="250" alt="KAI biometrics screen tracking weekly weight, waist and knee pain" /> |

---

## Philosophy & Visual Identity

**KAI (`改` — continuous transformation)** started as a seasonal training tracker (*Winter Arc*) and evolved into a timeless companion built around three pillars: **Corps** (Body), **Mental** (Mind), and **Esprit** (Spirit).

- **Triade Kamon Emblem**: Three concentric `120°` arcs surrounding a matte bronze core — minimalist geometry with zero visual noise.
- **Editorial Seinen / Dojo Palette**: Deep Ink (`#0B0B0D`), Parchment Ivory (`#F1EDE4`), Matte Bronze (`#C89B54`), and Nordic Jade (`#4A9B7F`) for high legibility under dim gym lighting without neon fatigue.
- **Progressive Focus Mode**: Completed exercises automatically collapse into single-line summaries so your active movement, weight/rep steppers, RPE pills, and `Valider` button stay front and center on a `390×844` phone screen.

---

## Core Features

### 1. Gym-First Logging & Offline-First PWA
- **Hybrid Set Entry**: Fast `+/-` steppers (`2.5 kg` / `1 rep`) and tactile RPE pills (`7`–`10`) by default, with an expandable **per-set breakdown** whenever weight or reps vary across sets.
- **Instant Local Persistence**: Every change writes synchronously to `localStorage` (with `pagehide` & `visibilitychange` flush hooks for iOS) and queues offline edits until connectivity returns.
- **Custom Service Worker ([`public/sw.js`](public/sw.js))**: Caches the full app shell for instant offline launch in basement gyms while bypassing Google Apps Script sync requests.
- **iOS Standalone Ready**: Full `viewport-fit=cover`, `safe-area-inset-*`, comma-to-dot decimal handling, Screen Wake Lock during active timers/routines, and haptic feedback.

### 2. iOS-Safe Audio Engine, Anime Soundscapes & Local OST Importer
- **Audible Even in iPhone Silent Mode**: Unlike pure Web Audio `AudioContext` timers (which iOS silences via the hardware mute switch), [`src/utils/audio.ts`](src/utils/audio.ts) uses pre-unlocked persistent `<audio>` elements paired with `navigator.audioSession.type = 'playback'` (iOS 17+).
- **3 Synthesized Stereo Soundscapes ([`src/utils/wavSynth.ts`](src/utils/wavSynth.ts))**: Normalized `16-bit` stereo PCM WAV clips generated client-side with zero external audio dependencies:
  - **Dojo** (*Baki / Vagabond*): *Hyōshigi* wood clacks, low *Taiko* strike, resonant bronze gong.
  - **Éveil** (*JJK / Solo Leveling*): Cinematic bass drop, dark brass swell, crystalline chime.
  - **Shōnen** (*Hajime no Ippo / Bleach*): Impact percussion and heroic brass fanfare.
- **100% Local Personal OST Importer ([`src/services/customAudioStore.ts`](src/services/customAudioStore.ts))**: Import your own `MP3`, `M4A`, or `WAV` tracks from your phone for **timer end (`00:00`)** and **session completion (`7/7`)**, with custom **drop start offset (seconds)** and **fade-out duration**. Files stay strictly in browser **IndexedDB** and are never uploaded to GitHub.
- **Timestamp-Accurate Rest Timer & Alerts**: Anchored to `Date.now()` so lock-screen sleep never drifts the countdown, with optional `3–2–1` countdown ticks, local PWA notifications, and `+15s` / `-15s` adjustments.

### 3. 54 Curated Transformation Quotes (Corps · Mental · Esprit)
- **Three-Pillar Library ([`src/data/quotes.ts`](src/data/quotes.ts))**: `54` French quotes featuring *Vinland Saga*, *Parasyte*, *Vagabond*, *Berserk*, *Monster*, *Mob Psycho 100*, *Baki*, *Hajime no Ippo*, *Bleach*, *Solo Leveling*, *Blue Lock*, *Jujutsu Kaisen*, *Attack on Titan*, *Hunter x Hunter*, *Demon Slayer*, *Naruto*, *One Punch Man*, and *Haikyuu!!*.
- **Context & Filtering**: Contextual quotes for **Forge**, **Pic S23**, **Deload S24**, and **Séance accomplie 7/7**, a discreet `Tous · Corps · Mental · Esprit` micro-filter in **Séance**, and a tap-to-cycle **« Pensée du jour »** reflection in **Bilan**.

### 4. Dynamic "Osgood-Proof" Knee Autoregulation & Guided Routines
- **Pre-Session Knee Check (`0–10`)** on lower-body days (Tuesday & Friday):
  - `0–2 / 10`: Standard progression targets.
  - `3–4 / 10`: Automatic **`-20%` load reduction** on knee-sensitive movements.
  - `≥ 5 / 10`: Automatic **substitution alert** to protect the patellar tendon.
- **Guided Interactive Modals ([`GuidedRoutineModal.tsx`](src/components/GuidedRoutineModal.tsx))**:
  - **Analgesic Knee Warm-Up (`6 min`)**: `3×40s` 60° wall sits, wall tibialis raises, and ankle mobility.
  - **Postural Routine (`8 min`)**: Active psoas stretches, controlled Dead Bug / Bird-Dog, and glute bridge / plank work.
  - **Spanish Squat Isometric Timer**: Built-in `45s` timer for tendon-loading work.

### 5. Progressive Overload Analytics & Data Portability
- **Smart Next-Week Suggestions**: Recommends weight or rep bumps from `S-1` logged performance and RPE.
- **Continuous Tracking**: Estimated **1RM (Epley)** per lift, weekly tonnage bar chart, effective sets per muscle group, **S23 Peak** (`RPE 9.5`), **S24 Deload** (`-20%` load), and weekly biometrics (weight, waist, chest/arm/thigh, knee & lumbar pain, nutrition adherence, hydration/creatine).
- **Portability**: One-tap `.CSV` workout export (`kai_phase3_*.csv`) and full `.JSON` local backup/restore (`kai_backup_*.json`).

---

## Architecture

```mermaid
flowchart LR
    A["Mobile PWA\n(React 19 + TypeScript)"] -- "1. Instant local save" --> B["localStorage\n+ Offline Sync Queue"]
    A -- "Personal OST clips\n(never leaves device)" --> E["IndexedDB\n(Local Audio Store)"]
    A -- "2. POST JSON (text/plain)\nPIN in body, never in URL" --> C["Google Apps Script\n(apps-script/Code.gs)"]
    C -- "3. LockService +\nPIN & Input Validation" --> D["Private Google Sheet\n(Restricted Drive Access)"]
    D -- "Pull (Sheet -> App) / Biometrics" --> C
```

Because [`apps-script/Code.gs`](apps-script/Code.gs) runs under your Google account (`Execute as: Me`), your spreadsheet stays **completely private (Restricted)** in Google Drive while syncing bidirectionally with the PWA.

---

## Security & Data Safety

- **No Secrets in URLs**: `doGet` is disabled in [`apps-script/Code.gs`](apps-script/Code.gs) so the PIN never leaks into query strings or logs. Requests use `POST` with `Content-Type: text/plain;charset=utf-8` (no CORS preflight needed).
- **Script-Property PIN + Brute-Force Lockout**: Store `WINTER_ARC_PIN` in Apps Script Project Properties (never in source). Checked with constant-time comparison (`constantTimeEqual`) and locked out after `5` failed attempts for `10` minutes via `CacheService`.
- **Empty-State Anti-Overwrite Protection**:
  - Tapping the top-right **`Synchro OK`** pill when there are no pending local edits safely **imports from Google Sheets** (`Sheet → App`) instead of pushing empty data.
  - Clicking **`Envoyer (App → Sheet)`** when local workout & biometric state is empty triggers an explicit confirmation warning ([`hasAnyLocalWorkoutOrBioData`](src/services/storage.ts)).
- **Concurrency & Origin Guards**: Writes acquire `LockService.getScriptLock()`, and the client rejects non-HTTPS URLs or any host outside `script.google.com` / `.googleusercontent.com` ([`validateAppsScriptUrl`](src/services/sheetsSync.ts)).
- **Injection & Prototype Pollution Defense**: CSV exports (`escapeCSVCell`), Google Sheet notes (`sanitizeSheetText`), and JSON backup imports (`validateAndSanitizeBackupJSON`) neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`) and reject dangerous object keys (`__proto__`, `constructor`, `prototype`).
- **Zero Personal Data in Repo**: No personal Sheet IDs, PINs, or copyrighted audio files exist in the repository.

---

## Self-Hosting & Google Sheets Setup

You can use **KAI** purely locally or link it to your own private Google Sheet in a few minutes.

### 1. Local Development

**Prerequisites:** Node.js `22+` and `npm`.

```bash
git clone https://github.com/enrique-alex/kai-tracker.git
cd kai-tracker
npm ci
npm run dev
```

Available scripts in [`package.json`](package.json):

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite local development server |
| `npm run build` | Type-check (`tsc -b`) and build production bundle to `dist/` |
| `npm test` | Run Vitest unit, audio synthesis, quote & security test suite (`26` tests) |
| `npm run lint` | Run `oxlint` static analysis (`0` warnings / `0` errors) |
| `npm run preview` | Preview the production build locally |

### 2. Connect Your Own Private Google Sheet (Optional)

1. **Create a Google Sheet** with the expected worksheet tabs:
   - Weekly workout sheets: `Semaine_17` through `Semaine_23`, plus `S24_DELOAD`
     - Exercise rows map to `9–39` (`row = 9 + workoutIdx * 8 + exerciseIdx` for 4 workouts × 7 exercises), columns `J:N` (Weight, Reps, RPE, preserved Tonnage formula in `M`, Status in `N`, per-set note on `J`).
   - Biometrics sheet: `Biometrie_Nutrition_Genou`
     - Maps `S17–S24` to rows `6–13`, columns `B:O` (preserving calculated delta formulas in `D`, `E`, and `G`).
2. **Keep Drive Access Restricted**: Leave the Google Sheet set to **Restricted** in Drive.
3. **Install the Apps Script Bridge**:
   - Open **Extensions → Apps Script** in your Google Sheet.
   - Paste [`apps-script/Code.gs`](apps-script/Code.gs) (also copyable inside **Réglages → Guide d’installation Code.gs**).
   - Under **Project Settings → Script Properties**, add `WINTER_ARC_PIN` with a strong personal PIN (`6+` characters).
4. **Deploy as a Web App**:
   - Click **Deploy → New deployment → Web app**.
   - **Execute as**: `Me` · **Who has access**: `Anyone` *(guarded by PIN + rate limit)*.
   - Copy the `https://script.google.com/macros/s/.../exec` URL.
5. **Link in KAI**:
   - Open **Réglages → Synchronisation Google Sheets**, paste your URL and PIN, and tap **Tester**.
   - If your Sheet already contains history (e.g. after reinstalling the PWA on iOS), tap **`Importer (Sheet → App)`** first so your phone pulls your existing data.

### 3. Deploy Your Own Fork to GitHub Pages

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) automatically runs `npm ci`, `npm test`, `npm run lint`, `npm run build`, and publishes `dist/` to GitHub Pages on every push to `main`, while [`.github/workflows/ci.yml`](.github/workflows/ci.yml) verifies every Pull Request.

If you rename your fork, update the production `base` path in [`vite.config.ts`](vite.config.ts):

```ts
base: command === 'build' ? '/<your-repo-name>/' : '/',
```

Then enable **Settings → Pages → Source: GitHub Actions**.

---

## Tech Stack

- **Frontend**: React 19, TypeScript 7, Vite 8, Lucide React
- **State & Storage**: React state, `localStorage`, IndexedDB (local OST audio), offline sync queue, custom Service Worker
- **Backend Bridge**: Google Apps Script (`ContentService`, `PropertiesService`, `CacheService`, `LockService`)
- **Quality & CI**: Vitest (`26` tests), `oxlint`, GitHub Actions → GitHub Pages

## Project Structure

```text
├── .github/workflows/
│   ├── ci.yml                         # Automated PR checks (tests, lint, build)
│   └── deploy.yml                     # Main CI & GitHub Pages deployment
├── apps-script/Code.gs                # Hardened Google Apps Script sync bridge
├── docs/screenshots/                  # Mobile UI preview screenshots (390×844)
├── public/
│   ├── apple-touch-icon.png           # 180×180 iOS Home Screen icon
│   ├── icon-192.png                   # 192×192 maskable PWA icon
│   ├── icon-512.png                   # 512×512 Triade Kamon PWA icon
│   ├── icon.svg                       # Vector Triade Kamon emblem
│   ├── manifest.webmanifest           # PWA manifest ("KAI")
│   └── sw.js                          # Offline-first service worker
├── src/
│   ├── components/
│   │   ├── BiometricsView.tsx         # Weekly body metrics & knee/lumbar tracking
│   │   ├── BrandMark.tsx              # Inline Triade Kamon SVG emblem
│   │   ├── Charts.tsx                 # SVG tonnage, Epley 1RM & biometric charts
│   │   ├── ExerciseCard.tsx           # Focus-mode logger, steppers, RPE & Osgood rules
│   │   ├── GuidedRoutineModal.tsx     # Interactive knee & posture routine timers
│   │   ├── OverviewView.tsx           # KPI strip, Pensée du jour, 1RM & muscle volume
│   │   ├── RestTimerBar.tsx           # Timestamp-accurate floating rest timer dock
│   │   ├── SettingsView.tsx           # Audio/OST, quotes, Sheets sync & CSV/JSON tools
│   │   └── WorkoutView.tsx            # Week/day selectors, pillar quote filter & session
│   ├── data/
│   │   ├── program.ts                 # 8-week mesocycle templates (S17–S24)
│   │   ├── quotes.ts                  # 54 curated Corps · Mental · Esprit quotes
│   │   └── quotes.test.ts
│   ├── services/
│   │   ├── customAudioStore.ts        # IndexedDB store for local personal OST clips
│   │   ├── sheetsSync.ts              # Apps Script POST client & origin validator
│   │   ├── storage.ts                 # localStorage state, empty-guard & CSV/JSON export
│   │   └── securityAndSync.test.ts
│   ├── types/workout.ts               # TypeScript domain types
│   └── utils/
│       ├── audio.ts                   # iOS-safe HTMLAudioElement playback & haptics
│       ├── audio.test.ts
│       ├── calculations.ts            # Epley 1RM, tonnage, overload & Osgood rules
│       ├── calculations.test.ts
│       ├── notifications.ts           # Local PWA timer-end notifications
│       ├── wakeLock.ts                # Screen Wake Lock hook for active timers
│       ├── wavSynth.ts                # Stereo PCM WAV anime soundscape synthesizer
│       └── wavSynth.test.ts
├── LICENSE
├── index.html
├── package.json
└── vite.config.ts
```

## Customization

- **Training split, exercises, rest durations, and protocols**: Edit [`src/data/program.ts`](src/data/program.ts) (`WEEKS_META`, `BASE_WORKOUTS`, `PROTOCOL_CARDS`).
- **Quotes & pillars**: Edit [`src/data/quotes.ts`](src/data/quotes.ts).
- **Theme palette**: Edit the CSS custom properties at the top of [`src/index.css`](src/index.css).

## License

This project is licensed under the [MIT License](LICENSE).
