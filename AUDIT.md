# LittleWriter code audit — 2026-11-27

## Assessment and system model

Audited the corner-companion Windows app from the system keyboard hook through Electron IPC, word estimates, saved game state, the buddy window and the GitHub release updater. The architecture has a useful boundary: Electron owns OS access and persistence; `src/core/` contains independently tested game rules; the dashboard and corner buddy share the pixel room renderer. No typed characters or app names cross from the hook into Electron. The everyday UI has **no in-app writing box**; counting outside the app is on by default on Windows, and a user can pause it.

`global-keys.ps1` → anonymous `READY`, `+`, `-` lines → `electron/main.js` (filters out keys while the dashboard is focused) → IPC → `globalCount.js` → `app.js` (daily estimated words and optional project) → atomic JSON save and companion IPC → `companion.js`/`scene.js`. GitHub tagged NSIS releases carry `latest.yml`, which `electron-updater` reads for in-app updates.

The audit began at `4493778`; fixes were made incrementally on `arena/f7d1ff30-littlewriter`. Reviewed Electron entry points, hook, core counting/storage/game rules, UI, build/release configuration and tests. Grammar/style/thesaurus modules were checked via their tests and references, not re-reviewed algorithm-by-algorithm. No interactive installed Windows machine was available here, so an actual NSIS install, tray session and update installation remain outside the verified scope.

## Findings and actions

**A1 — Save replacement was not crash-safe (confirmed; fixed).** Electron wrote directly over the only JSON save file. A crash or full disk after truncation could lose the previous save. `electron/save-store.cjs` now writes to a temporary file in the same directory and renames on success; failed replacement leaves the old save intact. Save/load IPC is restricted to the dashboard. Tests cover replacement, failed rename, missing/bad JSON on Linux and Windows CI. A disk failure or already-corrupted old save still needs external backup.

**A2 — Startup timer could persist the wrong state (confirmed race; fixed).** The UI ticker previously ran before the Electron save finished loading. A resumed timer could overwrite it with default/browser state. Ticker and counter startup now follow save loading and IPC listener registration. A manual nearly-expired-timer relaunch remains a useful regression check.

**A3 — Background counting failure became an opt-out (confirmed; fixed for new failures).** Helper exit previously saved `globalCounting=false`, silently disabling the default on subsequent launches. The user's saved preference is now distinct from runtime health: the UI shows unavailable and offers Retry; an unexpected failure does not change the preference. Explicit Pause still survives relaunch. A *previously saved* `false` from older versions is indistinguishable from a deliberate pause, so migration does not silently override it; users in that position can Resume once.

**A4 — Hook verified with synthetic input, not with the installed app (supported limitation; highest remaining verification priority).** Windows CI now compiles the PowerShell/C# hook, runs it in a child PowerShell process, injects a synthetic printable key and Backspace, requires the hook's anonymous counts and `SELFTEST_OK`, and checks the packaged helper and `latest.yml`. Electron now waits for the helper's `READY` marker instead of reporting success as soon as PowerShell starts; failed startup times out and can be retried. This validates the OS hook on the CI runner but not the full installed-app → external writing app → IPC → save → corner animation path, nor update installation. Test on a clean Windows desktop with Notepad and a browser, pause/resume, close/relaunch, and update from one release to another. Do not collect key identities to improve the estimate.

**A5 — Previous saved features were unreachable after the minimalist redesign (confirmed; addressed without restoring clutter).** The save still contains time capsules, personal goals, writing-month state and archived projects. A single secondary **Keepsakes & history** menu view now exposes letters (including older word-unlocked notes), goals, monthly progress and project history. The editor itself remains removed as requested; old draft text remains in exported save JSON. Verify visually with a real v0.4.x save.

**A6 — Word totals are estimates (supported limitation, not a defect).** `globalCount.js` approximates one word per five eligible presses. Paste, undo, selection deletion, IME input and typing into unrelated fields cannot be measured accurately by a content-free hook. Daily effort only grows, while an active project's estimated balance responds to Backspace. UI labels must continue to say *estimated*, not claim another document's net word count.

## Next action and constraints

The most valuable next step is an **installed Windows desktop smoke test** of the full counting and update path. CI is stronger now, but passing tests and a packaged installer cannot prove the complete user workflow. Keep the privacy boundary, schema-aware preservation of old saves, and pure core modules. Target any failure found in the smoke test; no new framework or wholesale redesign is justified by this audit.
