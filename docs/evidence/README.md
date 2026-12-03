# Interface evidence captures

Static captures of the real LittleWriter interface at each milestone of the
publish → purchase → next-manuscript loop. Produced by
`npm run capture:evidence` (`scripts/capture-interface.mjs`), which drives the
real controller (`src/ui/app.js`) and the real DOM from a cold first launch in
jsdom, asserting as it goes, then serializes each milestone.

**To view:** open any `NN-slug.html` in any browser. No server or build step
is needed; CSS is inlined, scripts are removed, and each capture carries an
on-page banner saying what it is. The scene pictures inside them are headless
production-code renders of the equivalent state (composition preview, not
native Windows pixels) — see the banner in each file. `manifest.json` lists
every assertion that passed (34/34) and the exact capture conditions.

| Capture | What it shows |
| --- | --- |
| 01 … | Meet Bram (first launch, before counting is enabled) |
| 02 … | Appearance step — pajamas chosen (granted + equipped) |
| 03 … | Choosing the manuscript (custom, 1,500 words) |
| 04 … | Privacy disclosure — counting selected on by default, opt-out available; helper stopped until answered |
| 05 … | The complete compact window (idle) |
| 06 … | The complete expanded window (idle) |
| 07 … | Writing — ~500 / 1,500 estimated words (~33%), meter moving |
| 08 … | The same moment in the compact card |
| 09 … | Manuscript finished — Publish appears (explicit decision required) |
| 10 … | Publication ceremony: title, ~1,500 words, **Royalties earned: $180** |
| 11–12 … | Abilities shop before/after buying Typing Speed L2 ($100) |
| 13 … | Wardrobe — pajamas owned + equipped; priced outfits |
| 14 … | Accessory shop — Lucky Mug bought ($60) and placed |
| 15 … | Locations — the Lamplit Nook current; priced rooms; cabin secret |
| 16 … | Writing-goal picker — Daily Journal chosen next |
| 17 … | A fresh manuscript begun (meter reset) |
| 18 … | Upgrade separation verified (see `18-upgrade-separation-verified.json`) |
| 19–23 … | Settings, Milestones, Letters, Sound, Keepsakes |

Honesty limits: these are static DOM captures, not interactive builds and not
screenshots from an installed Windows app. Layout and paint are whatever the
committed styles.css produces in a standards browser; the embedded scene
previews are fillRect rasters. Nothing here evidences installer, DPI, tray,
updater, or keyboard-hook behavior on Windows.
