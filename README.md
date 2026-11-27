# ✍️ LittleWriter

A cozy **Windows desktop writing companion**. You type — your little buddy writes too.
Every keystroke moves their work forward. Built for **casual writers**: journalers,
hobbyists, students, office workers, report writers, storytellers, bloggers — anyone
who needs a gentle body double to get words on the page.

> Inspired by **Little Writer Desktop Companion**
> ([Steam](https://store.steampowered.com/app/4672770/Little_Writer_Desktop_Companion/)).
> Same premise, mechanics, and motivating loop — but a Windows app with real writing
> help, procedural focus music, and a rest timer. See [CREDITS.md](CREDITS.md).

---

## ⬇️ Download (Windows)

**Latest release:** https://github.com/XehtherJr/LittleWriter/releases/latest

- **Installer (recommended):** [`LittleWriter-Setup-0.1.0.exe`](https://github.com/XehtherJr/LittleWriter/releases/latest/download/LittleWriter-Setup-0.1.0.exe)
  — NSIS installer, desktop + Start Menu shortcuts.
- **Portable:** [`LittleWriter-Setup-0.1.0.exe` (portable target)](https://github.com/XehtherJr/LittleWriter/releases/latest/download/LittleWriter-Setup-0.1.0.exe)
  — same file, choose “portable” during install, or run from `dist/` after a local build.

> No account, no subscription, no payment — ever. Works offline (free APIs are optional).

### Run without installing (browser preview)
Open `index.html` in any modern browser. The full editor + writing help + music +
rest timer work in the browser; the floating buddy window is an Electron feature
(in the browser, use the “👁️ Buddy window” button to open `companion.html` in a popup).

---

## ✨ Features

### 🎯 Body doubling, leveled up (no AI)
Your buddy is ambitious but undisciplined — just like you on a Tuesday. They type
along, get sleepy when you stop, celebrate when you finish. But unlike a passive
companion, LittleWriter **actually helps you write** — with **zero AI, zero training
data, zero payment**:

- **Grammar fixes** — deterministic rules: repeated words, a/an, double spaces,
  space-before-punctuation, capitalization, its/it's + your/you're + their/there/they're
  hints, basic subject-verb (he go → he goes). One-click “Fix grammar” applies safe fixes.
- **Vibe profile** — sentence length, formality (formal ↔ casual), pace, first-person
  ratio, passive voice, filler words, readability (Flesch ease + grade), lexical diversity.
- **Reword to fit the vibe** — select a sentence → reword toward *formal / casual /
  shorter / vivid* using a curated local thesaurus (220+ words). Word-level swap tool too.
- **Serendipitous clarity ideas** — long-sentence splits, filler cuts, passive→active
  nudges, repeated-phrase detection, readability boosts. A few at a time, never nagging.
- **Optional free APIs** (all free, no key, no payment, offline fallback):
  LanguageTool grammar check, Datamuse live synonyms, DictionaryAPI definitions.
  Local rules always run first; nothing is trained on your writing.

### 🔁 Productivity ↔ reward loop (same game theory as the original)
1. **Pick a project** — Daily Journal (150w), Hobby Note (200w), Email (100w),
   Story Snippet (300w), Work Report (400w), School Essay (500w), Blog Post (600w), Custom.
2. **Write** — progress bar + word counter stay visible (short-term motivator).
   Buddy types along; Zs appear when you drift.
3. **Finish → reward phase** — earn 🪙 coins + XP in Focus / Vocabulary / Clarity /
   Discipline (skills boost future rewards up to +50%).
4. **Spend** — 8 outfits (incl. 2 secrets) + 6 rooms (incl. 1 secret). Locked previews
   stay visible to build anticipation.
5. **Mail** — 45% chance after each project. Mail **only** arrives in the reward phase
   (never mid-project, so it can’t distract you). Senders (café cat, librarian, teacher…)
   can unlock secrets.
6. **Goals** — long-term direction: first project → 10 projects, 1k → 10k words,
   3/7-day streaks, rest breaks, rooms, outfits, skills.

### ☕ Rest timer (buddy walks the room!)
Pomodoro-style (default 25 min work / 5 min rest, adjustable 1–120 / 1–30):

- During **rest**, buddy leaves the desk and **walks around your room**, interacting
  with furniture: opens the **fridge for cola** 🥤, flops on the **couch** 🛋️,
  daydreams at the **window** 🪟, reads the **bookshelf** 📖, waters the **plant** 🪴,
  makes **espresso** ☕, pets the **café cat** 🐈, climbs the **library ladder** 🪜…
  New rooms = new interactions (garden squirrel, cabin fireplace, loft rain…).
- When the timer ends, buddy **returns to the desk** and **reminds you** (chime + speech).
- If you don’t come back, buddy **taps impatiently** (foot-tap animation + soft
  synthesized tap sounds) and escalates: gentle → tapping → tapping + noises → full tap-tap-tap.

### 🎵 Focus music (procedural, no AI, no copyrighted songs)
Built-in tracks are **original Web Audio synthesis** — no files, no downloads, no AI:

| Track | What it is |
|---|---|
| ☕ Coffee Shop | Brown-noise room tone + murmur + cup clinks |
| 🎧 Lofi Beats | Dusty chords, soft drums, vinyl crackle |
| 🎸 Chill Guitar | Karplus-Strong plucked strings, pentatonic (original, royalty-free) |
| 🌧️ Rain on Window | Filtered rain + distant thunder |
| 🔇 Silent | Opt out entirely |

Chill-guitar style is an **original engine**, not RJ Pasin / Connor Elgie recordings
(those are copyrighted and intentionally not bundled — support them on YouTube/Spotify).
Load your own local audio file anytime. See [CREDITS.md](CREDITS.md).

### 🪟 Windows app
- Electron shell: editor window + transparent always-on-top buddy window (drag to move,
  double-click to hide), system tray, single-instance, NSIS installer + portable.
- Save file in `%APPDATA%/LittleWriter/` (JSON). Export/import anytime.
- No telemetry, no cloud, no account.

---

## 🧪 Test it (the little test)

Automated (58 tests, pure domain logic — runs everywhere):

```bash
npm test
```

Manual checklist (5 minutes):

1. **Write** — start a Daily Journal, type 20 words. Buddy animates typing, progress bar moves, WPM counts.
2. **Grammar** — type `a apple  is  red .` → Suggest tab flags a/an + double space. Hit “🛠️ Fix grammar”.
3. **Vibe** — type a paragraph. HUD shows vibe/pace/ease. Select a sentence → “🔀 Reword selection” (formal).
4. **Rest** — set Work 1 min / Rest 1 min → Start work → wait. Buddy walks to fridge, grabs cola. After rest, buddy taps impatiently until you click “Start work”.
5. **Music** — Music tab → Play Coffee Shop, then Chill Guitar, then Silent. Volume + mute work.
6. **Reward** — finish a project (set Custom goal to 25 words). Coins + XP arrive, mail may appear, shop unlocks.
7. **Offline** — disconnect Wi-Fi. Everything still works (APIs degrade gracefully).

---

## 🛠️ Build from source

**Requirements:** Node.js 22+, Windows (for the `.exe`; tests run anywhere).

```bash
npm ci
npm test          # 58 domain-logic tests
npm start         # run in dev (Electron)
npm run dist:win  # build NSIS installer + portable into dist/
```

Or push a `v*` tag — GitHub Actions (`.github/workflows/build-windows.yml`) tests,
builds on `windows-latest`, and publishes the release automatically.

### Architecture (FretHub-style modular design)
```
src/core/      pure domain logic — browser + Node executable, no DOM/network
  stats.js     word counts, readability, diversity, WPM
  grammar.js   rule-based grammar (+ optional LanguageTool free API)
  style.js     vibe profiler, clarity, rewording
  thesaurus.js local synonyms (+ optional Datamuse / DictionaryAPI free APIs)
  projects.js  casual-writer project templates
  economy.js   coins, outfits, rooms, skills
  goals.js     long-term goals
  mail.js      reward-phase mail (never mid-project)
  restTimer.js Pomodoro state machine + room interactions
  buddy.js     buddy states + speech (curated, stats-aware)
  music.js     procedural Web Audio engine (no AI, no copyrighted audio)
  storage.js   local save/load (schema-versioned)
src/ui/        thin UI controllers (app.js, companion.js)
electron/      Windows shell (main.js, preload.js)
```
Every `src/core/*.js` has a matching `*.test.js` (`node --test`). No AI models,
no training data, no paid services — only free, keyless public APIs (optional).

---

## 🔒 Privacy
- **Offline-first.** Your writing never leaves your machine unless you enable an
  optional free API (LanguageTool / Datamuse / DictionaryAPI) — and even then only
  the text you explicitly check is sent, over HTTPS, to that free endpoint.
- **No training.** Nothing is collected, stored in the cloud, or used to train anything.
- **No payment.** No accounts, no subscriptions, no API keys, no paid tiers.

## 🗺️ Roadmap
- Global typing detection (count keystrokes anywhere on Windows, opt-in) via a native hook.
- More rooms/outfits, seasonal events, buddy nicknames + personality slider.
- Import/export drafts as Markdown; printable project summaries.
- Accessibility: high-contrast theme, keyboard shortcuts, screen-reader labels.

## 📄 License
Apache-2.0 — see [LICENSE](LICENSE). Credits & music notes: [CREDITS.md](CREDITS.md).
