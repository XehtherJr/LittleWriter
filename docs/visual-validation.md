# Scene and UI validation — unreleased v0.7 candidate

## What these images are

The `scenes/scene-*.png` files and `scenes/` matrix are **320 × 180 Canvas renders produced by the production `drawScene` code** with `npm run render:scenes`. They are not screenshots of an installed Windows app. `scene-preview.png` and `scene-writing.png` show café/Writer with 12,500 anonymous presses, a mug and plant; `scene-rest.png` shows Storyteller in the library; `scene-walk.png` shows Frog in the garden. `scenes/contact-sheet.png` places those four moments in one review image.

The renderer loaded **58/58** required room, pose, and clothing-mask assets with no reported failures. The generated matrix covers six rooms × six identities (36 scenes), plus nine identity/outfit combinations and the four primary moments. The six illustrated rooms remain immutable base art. Rear decorations and earned book spines are separate props; desk occlusion is room-specific. Writer, Frog, and Storyteller use authored walk/write/greet/read/drink/rest frames; Writer and Frog also have stretch frames. Classic Cat, Robot, and Ghost intentionally retain procedural sprites in the illustrated rooms because they do not have dedicated pose or outfit art.

Known art limitations carried forward from the overhaul review: the gait has only two frames, there are no sit/stand transition atlases, Storyteller has no stretch frame, some generated rest poses may not sit perfectly on every furniture piece, and static backgrounds have no parallax. Those limitations require artist/native review rather than being treated as finished polish.

The render sweep uses an explicit activity instant so writing, rest, and walking poses are captured at the intended moment rather than falling back to the wall clock. It checks that every scene is non-empty, reports its color count, and fails on asset errors. A broader **324-render** room/identity/outfit/moment sweep completed without exceptions or blank output; this is runtime coverage, not visual approval of all 324 combinations. **This is runtime and composition evidence, not a claim that every image was artist-reviewed or that native Windows rendering was inspected.** The earlier visual notes were treated as claims to re-check, not as proof. The exact appearance still needs human review at native DPI, including the corner window's non-integer display scale, sprite/furniture contact, and any artifacts in the rest poses.

## Regression coverage

`npm test` currently runs **200 tests**. In addition to domain and scene geometry, the suite now includes:

- an activity-state test that keeps pose, caption, journey, and break transitions together;
- a real-DOM controller integration test that completes first-launch onboarding (companion, name, outfit, room, optional project, privacy), opens every secondary view, and verifies the persisted result, with counting selected on by default alongside the disclosure and an opt-out case that never requests the helper;
- a controller writing/break/back-to-work test proving that the corner caption and persisted timer use the shared activity model;
- returning-user consent tests proving an inherited counting preference is not activated before confirmation, dismissing the prompt leaves counting off, and the saved companion name/coins survive;
- startup-state tests for saves created before onboarding existed;
- a main-process consent-gate test suite proving that completed setup, a seen privacy explanation, and a recorded counting preference of true are all required before the keyboard helper may start.

The integration test previously caught a real first-launch crash: the controller referenced a missing `#onboarding-close` element. That control now exists and is hidden during the unskippable first meeting. The same tests also caught and fixed returning customization renaming a saved companion to the character default.

## Performance

`docs/performance.json` records a relative headless-Canvas timing sweep. This is useful for regressions and allocation checks; it is **not a Windows FPS measurement**. The production renderer already caches tinted outfit sprites, skips hidden windows, slows settled scenes to four updates per second, and caps active scenes at roughly 20 updates per second. Browser/Electron GPU behavior, startup time, memory, and actual frame pacing remain unmeasured on Windows.

## Not verified here

- No native Windows installer has been launched from this Linux workspace, so window chrome, DPI, transparency, focus, tray behavior, updater handoff, and the low-level hook in a real desktop session remain unverified.
- No claim is made about watching the unavailable screen recording.
- The public v0.6.1 installer and the unmerged illustrated branch were different source lines; this candidate must be installed and exercised before it is called a fix.
- Do not publish a stable release on the basis of Canvas output, unit tests, or CI alone.
