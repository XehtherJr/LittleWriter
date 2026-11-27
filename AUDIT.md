# LittleWriter code audit — 2026-11-27

## Executive assessment

Audited the current corner-companion Windows app (branch `arena/f7d1ff30-littlewriter`, baseline `4493778`) and its build/release path. The architecture has a useful boundary: Electron owns windows, persistence, the Windows key hook and updates; `src/core/` provides independently tested game rules; the dashboard and floating buddy share the room renderer. It avoids collecting typed characters. The main risk is not the number of files but that critical Windows interactions are only compile-/package-checked, while saves and state transitions cross the Electron/UI boundary. Two narrow reliability corrections were made during this audit (below). No broad rewrite is indicated.

The Linux workspace cannot run an interactive Windows desktop, so the global hook, tray and NSIS update-install sequence were **not** end-to-end verified. Passing unit tests and a successful installer build do not establish those behaviors.

## System model and coverage

`electron/global-keys.ps1` → anonymous `+`/`-` lines → `electron/main.js` (skips the focused dashboard) → IPC → `src/core/globalCount.js` → `src/ui/app.js` (daily estimate and optional project progress) → saved JSON and companion IPC → `src/ui/companion.js` and shared `src/ui/scene.js`. State is persisted under Electron `userData`; the renderer also stores a browser localStorage copy. `electron-updater` reads the public GitHub release's `latest.yml`, downloads a new NSIS installer and installs on an explicit restart. The CI workflow runs pure-domain tests, compiles the PowerShell hook, builds Windows artifacts, checks the packaged helper/manifest and publishes tagged releases.

Inspected main process, preload, hook, storage, global counting, projects/economy/mail/goals/rest/music, renderer, packaging and tests. Ran tests and JS syntax checks. Remaining `src/core` utilities (grammar, style, thesaurus, time capsules) were covered by their tests and interface references, not re-reviewed algorithm-by-algorithm. No live Windows runtime or actual update installation was available.

## Prioritized findings

**A1 — Save replacement was not crash-safe (confirmed; high; fixed).** `electron/main.js` used `writeFileSync` on the live JSON path. A crash or full disk after truncation could destroy the prior save; the loader would return `null` and fall back to potentially stale localStorage. Save writes now go to a same-directory temporary file and rename only after the full JSON has been written. Only the dashboard renderer can issue save/load IPC. Tests exercise replacement, failed rename and malformed/missing JSON on both CI platforms. This does not protect against a damaged disk or an older save already corrupted; users can still export their save.

**A2 — Timer could mutate the wrong save during startup (confirmed race; medium; fixed).** The old `setInterval` started before `loadRemote()` finished. A resumed timer reaching its deadline could persist default/browser state over the Electron save. The ticker now starts *after* loading and registering IPC listeners, and the counter listener is in place before starting the helper. Verify by manually launching with an existing, nearly-expired rest timer and checking that its projects and settings survive.

**A3 — Windows-wide key hook and update installation remain unverified in a real desktop session (plausible risk; high verification priority).** CI compiles the PowerShell/C# hook (`-ValidateOnly`), verifies that it exists outside `app.asar`, and checks the `latest.yml` file. It does not install the NSIS app, type in another program, close/relaunch the tray app, or download and apply a subsequent update. The helper writes one `+` or `-` per key event to a pipe; PowerShell startup, privilege boundaries, IME, secure inputs and callback scheduling could differ on user machines. Test on a clean Windows account: install, type in Notepad and a browser, check pause/resume and double-count prevention, quit, relaunch, then update from one signed-off release to the next. Keep the core counting-only privacy boundary intact.

**A4 — A transient counter failure becomes a persistent opt-out (confirmed; medium; deferred).** On helper exit, `src/ui/app.js` sets `save.settings.globalCounting=false` and persists it. On the next launch the default-on helper is not retried. This is particularly visible to users upgrading after a failed v0.4.x helper; however, saved `false` also represents an intentional pause. Do not silently re-enable every saved opt-out. A follow-up should separate *user preference* from *runtime health*, show a retry control, and test both failure/restart and deliberate pause/restart. For now a user can resume from the dashboard or Settings.

**A5 — Earlier features are preserved in data but not exposed in the simplified UI (confirmed regression/intent question; medium).** `defaultSave` and `migrate` preserve `capsules`, `personalGoals`, `writingMonth`, archived projects and drafts. The current `index.html` and `src/ui/app.js` have no navigation to most of these. The minimalist corner-buddy direction explains removing an editor, but removing access to previously created letters or goals was not explicitly specified. Do not delete stored data. Decide whether a single unobtrusive “Keepsakes/History” panel should restore access, or explicitly deprecate these features with an export path and user notice. Validate with an upgraded v0.4.x save.

**A6 — Word counts are estimates, not document measurements (supported limitation; not a defect).** `globalCount.js` estimates one word per five eligible presses. Paste, undo, selection deletion, IME input, and typing in non-writing fields cannot be measured accurately with the content-free hook. `dailyWords` records positive increments and does not subtract deletions, whereas `externalBalance` does. This is compatible with the privacy requirement but can surprise users. Preserve the “estimated” labels; avoid claiming accurate net document counts outside LittleWriter.

## Improvement order and next action

1. Keep the two low-risk fixes above and run the expanded tests in CI.
2. Before calling the Windows release fully validated, perform the A3 installed-app smoke test, including updates. This is the most consequential unknown.
3. Resolve the product decision in A5; implement only the smallest access path users need. After that, separate runtime hook health from the persisted preference (A4) with focused tests.
4. Avoid replacing pure core logic or adding telemetry/key content to solve measurement limits. No new framework or repository-wide redesign is justified by the evidence.

**Strengths to preserve:** isolated counting-only IPC, explicit pause, original/local audio, pure core modules with tests, schema-aware non-destructive migration, companion-first UI, and the tagged NSIS release/update manifest pipeline.
