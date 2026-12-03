# LittleWriter recovery report — v0.7.0 candidate

Date: 2026-12-02
Branch: `arena/b715ea86-littlewriter`
Status: **implementation candidate, not a stable release**

## Why the public download and development reports disagreed

The public **v0.6.1** release was published on 2026-11-26 and targets `main` at
`f113523f020c6ecadd28ff4dd7e8f5014e605dc7`. The illustrated overhaul is still
open PR **#11**, whose head is
`d9e90a2dd8d4966a1043629291dbfbab6544ed66`; its successful Actions run was a
branch/PR artifact, not the public release.

The tagged v0.6.1 source was fetched from GitHub and compared with this
checkout. That source has only `assets/icon.png` and `assets/icon.svg`, a
procedural scene, a sheet-based `onboardingSheet()`, and automatic Windows
counting at boot. It does not contain the illustrated room assets,
`src/core/activity.js`, the dedicated onboarding controller, or the shared room
geometry in `src/core/rooms.js`. This is a concrete release/branch mismatch, not
a user setting. It does not by itself prove every runtime symptom in the
unavailable recording.

The v0.6.1 installer binary could not be downloaded through this sandbox's
network allowlist, so no claim is made about executing or unpacking that
binary. Release metadata, its tagged source, and the PR artifact metadata were
inspected instead. The candidate's own `app.asar` was inspected locally.

## What the candidate changes

- **Real first-launch setup.** A dedicated full-window flow introduces the
  companion, offers Writer/Storyteller/Frog plus the classic procedural
  companions, supports naming and starting outfits, previews two starter rooms,
  offers an optional project/goal, and explains counting before setup can
  finish. It has a keyboard focus trap and a visible save-error state.
- **Counting on by default, with disclosure and an opt-out.** The first-launch
  privacy step selects counting for you and explains exactly what is and is not
  captured (no typed text, documents, app names, or telemetry) before
  continuing; unchecking the box there opts out and nothing is counted. The
  renderer persists the choice before asking the main process to start the
  helper. `electron/consent-state.cjs` independently requires
  `onboardingDone`, `setupPromptSeen`, and `settings.globalCounting` in the
  persisted save. Closing a legacy consent prompt leaves counting off. The
  Windows smoke fixture represents a disclosed, persisted preference rather
  than an inherited one.
- **One activity authority.** `src/core/activity.js` owns writing, idle,
  greeting, autonomous activity, breaks, return journeys, poses, and captions.
  `src/core/rooms.js` owns coordinates and travel shared by the renderer, corner
  window, and Buddy's Room. Taking a break starts from the current position;
  writing during a break or choosing Back to work returns home without a
  teleport.
- **Illustrated but honest rendering.** Six original room backgrounds, three
  illustrated companions, authored pose frames, and per-pose clothing masks
  are bundled. Classic Cat/Robot/Ghost remain intentionally procedural. Missing
  assets produce an in-app diagnostic and a deliberate pixel fallback rather
  than silently appearing to be an older release.
- **Preserved data and identity.** Schema v6 distinguishes setup from a save's
  mere existence, preserves legacy progress, names, coins, and preferences, and
  requires a one-time privacy confirmation for inherited default-on counting.
  Version, build commit, packaged/development state, and asset health are
  visible in Settings.
- **Repeatable validation.** The real DOM controller is exercised through
  first launch, returning consent, secondary views, writing, breaks, and
  back-to-work. Scene rendering now uses an explicit activity instant so a
  "writing" validation image really is in the writing pose instead of silently
  advancing to the wall clock.

## Validation performed here

- `npm test`: **200 passing tests**.
- `npm run render:scenes`: loaded **58/58** assets; produced 49 scene images,
  a contact sheet, and `docs/performance.json`. A 324-combination
  room/identity/outfit/moment sweep completed without exceptions or blank output. These are production-renderer
  Canvas images, **not native Windows screenshots**.
- Local Linux electron-builder directory package: inspected `app.asar` for the
  onboarding controller, activity model, consent gate, build identity, room
  backgrounds, and character sprites. Test sources are excluded.
- `npm audit --audit-level=moderate --omit=dev`: no production dependency
  findings. Development-only electron-builder tooling still pulls legacy
  `minimatch`; a global override was tried and rejected because it broke ASAR
  creation. The production dependency audit is therefore separate rather than
  hidden by an unsafe override.
- `git diff --check`: clean.

The headless timing sweep is useful only for relative renderer regressions. It
is not a Windows FPS, startup, memory, DPI, transparency, tray, updater, or
low-level keyboard-hook measurement.

## Still required before calling this a Windows fix

1. Run the Windows CI job and retain its installer artifact as a **0.7.0
   candidate**. Confirm the installer, blockmap, `latest.yml`, helper, and
   packaged assets all belong to that build.
2. Install on a real Windows account/profile and exercise fresh setup,
   opting out of counting, enabling it later, quitting from the corner window, and
   a legacy v0.6.1 save. Verify no helper starts before consent and none
   survives Quit.
3. Review native DPI/non-integer scaling, sprite/furniture contact, focus,
   transparency, tray behavior, and sleep/resume. Review the generated scene
   images as compositions, not as proof of native appearance.
4. Test update handoff from an older installed version before enabling any
   stable update channel. Do not merge/tag/publish stable solely on the basis
   of these tests or Canvas output.

No native Windows session was available here, and the unavailable screen
recording was not watched.
