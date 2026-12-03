# Scene and UI validation — unreleased v0.8 candidate

## What these images are

Every `scenes/*.png` file is a **320 × 180 (portrait cells: 128 × 80) raster produced headlessly from the production `drawScene` code** via `npm run render:scenes` — never an artist's mock and never a native screenshot. The headless rasterizer implements `fillRect` only: it has no text, arc, gradient or image decoding, so rounded shapes read as stepped rectangles and no glyphs render at all. Use these images to review **composition, geometry, anchors, occlusion order and palette discipline** — not final pixels.

Current inventory:

- `scene-writing.png`, `scene-rest.png`, `scene-idle.png`, `scene-celebrate-preview.png` — the four primary moments, rendered through the real activity model at explicit activity instants.
- `room-{nook,cafe,library,garden,loft,cabin}.png` — the six locations (shared authored layout; palette/prop accents until individually designed).
- `bram-*.png` — every companion frame in isolation (idle, writing, greeting, think, stretch, drinking, reading, rest, celebrate, walk, walk2).
- `outfit-*.png` + `outfit-sheet.png` — every purchasable outfit rendered on the writing pose so no hidden/empty purchase ships.
- `contact-sheet.png` — frame review strip.

Known limitations carried into the candidate: the gait has exactly two frames; there are no sit/stand transition atlases; static backgrounds have no parallax; rooms share one authored layout (palette + prop accents only); the headless rasterizer cannot render text, arcs or gradients, so the sun/moon discs, the arch and the lamp neck appear as approximated steps; and `npm test` does not compare pixels. These require native-DPI human review on Windows before any release claim.

## Regression coverage

`npm test` currently runs **162 tests, all passing**. Coverage includes: domain logic, scene anchors, storage migrations/normalization and backups, economy, packaging globs, a real-DOM onboarding/controller integration suite (first launch, returning users, counting consent and opt-out), break-loop captions, and main-process consent-gate tests. The integration suite has repeatedly caught real defects (a missing `#onboarding-close` element, a returning-user rename).

The render sweep also fails loudly on empty output: each scene must exceed a minimum distinct-color count, which catches silent draw failures before images are committed.

## Performance

`docs/performance.json` records a relative headless-Canvas timing sweep (≈2.4 ms/frame for the room scenes at 240 frames). This is useful for regressions and allocation checks; it is **not a Windows FPS measurement**. The production renderer throttles settled scenes and skips hidden windows; actual GPU behavior, startup time, memory and frame pacing on Windows remain unmeasured.

## Not verified here

- No native Windows installer has been launched from this Linux workspace, so window chrome, DPI scaling, transparency, focus, tray behavior, updater handoff, and the low-level keyboard hook in a real desktop session remain unverified.
- No claim is made that any image in `docs/scenes/` matches the installed app pixel-for-pixel.
- **The public v0.7.0 installer remains the released build.** This candidate must be installed and exercised on Windows before it is called a fix, and publishing must follow the release checklist — Canvas output, unit tests, and CI alone are not a release.
