# Gameplay evidence — the full loop, exercised for real

How this was produced (2026-12-03, commit range `e563972..`, branch
`arena/b715ea86-littlewriter`, PR #18): `scripts/capture-interface.mjs`
boots the **real** `index.html` + `src/ui/app.js` in jsdom from a cold
first launch (no save), drives the actual DOM with real events, and asserts
the whole journey. jsdom cannot rasterize the live canvas, so the
pre-serialized captures substitute each scene canvas with a headless
production-code render of an equivalent state — composition preview, never
native pixels. Assertions in code; images and text viewable under
`docs/evidence/`.

**Result: 34/34 assertions passed; 23 captures committed.** Every figure in
this document comes from the capture manifests (`docs/evidence/*.json`) or
from the assertion log, not from aspiration.

## The journey, step by step

| # | Step (capture) | What happened, asserted |
|---|---|---|
| 1 | Cold first launch (`01`) | Onboarding appears before any counting; helper never started (`counterCalls === 0`) |
| 2 | Meet Bram → appearance (`02`) | Companion step names Bram; flannel pajamas chosen, marked selected; **ownership granted** (`ownedOutfits` includes `pajamas`) |
| 3 | Choose manuscript (`03`) | Custom project **"The Small Hours"**, 1,500 words, created through the onboarding form and persisted |
| 4 | Privacy (`04`) | Disclosure text shown; counting **selected on by default**; helper started exactly once **after** the user pressed the privacy step's Continue |
| 5 | Compact window (`05`) | Full compact card renders; `body[data-mode=compact]`; Expand/Minimize paths respond |
| 6 | Expanded window (`06`) | Full shell renders; manuscript label, counter, meter, break, sound, counting status, room navigation, menu |
| 7 | Writing (`07`, `08`) | 2,500 anonymous presses → **~500/1,500 estimated words (~33%)**; compact meter and expanded meter both > 25; today's estimate ≥ 400; the caption and line reflect typing |
| 8 | Finish + Publish (`09`, `10`) | After 7,500 presses the manuscript flips to `manuscript` (never paid twice), the **Publish** bar appears in both shells, the explicit Publish click opens the ceremony: **“In print!” — The Small Hours — Royalties earned: $180** (24% quality multiplier base × 1.0), `projectsPublished = 1`, coins 0 → 180 |
| 9 | Ability upgrade (`11`, `12`) | Upgrades ("Abilities") sheet showed Typing Speed L1 $100 → bought through the button; level becomes 2, coins 180 → **80** |
| 10 | Accessory purchase (`14`) | Shop ("Room & furniture"): **Lucky Mug $60** bought with publish earnings; coins 80 → **20**; auto-placed (`placedDecorations: ["mug"]`); appears in the scene render |
| 11 | Wardrobe (`13`) | Pajamas owned + equipped; locked outfits show real prices; secrets hidden |
| 12 | Location selection (`15`) | Lamplit Nook current; priced rooms preview; secret Mountain Cabin unpurchasable |
| 13 | Begin another manuscript (`16`, `17`) | "Writing goal" sheet → **Daily Journal** (150 words) chosen and begun; meter reset; scope-gated templates (Novella+) shown unlocked/locked by Scope Handling |
| 14 | Upgrade separation verified (`18`) | After buying Typing Speed L2, **+100 real presses produced exactly +20 estimated words today** (5/word, upgrade ignored) and `totalEstimatedWords` agreed; the fictional balance now estimates `floor(balance/4)` vs `floor(balance/5)` for the companion — e.g. 25 vs 20 for 100 fictional presses' balance |
| 15 | Settings (`19`) | Opens, lists privacy controls — **the loop never opened it** |
| 16–18 | Milestones, Letters, Sound, Keepsakes (`20`–`23`) | All reachable directly from the rail menu |

## What stays visible in compact mode

Identity (name + balance pill), hide/quit/expand chrome, the scene, the
one-line context caption, the current manuscript title, percent complete, a
compact progress meter, a compact `words / goal` line, the **Publish →** slot
when a manuscript is ready, and Break / Music / Pause controls. That is a
complete game: you can write, see progress, rest, mute, pause counting, publish,
and expand — without the expanded window.

## What expanding adds

Large typewriter serif session title, the always-on **estimated words today**
counter, the project meter with label and "Change writing goal →", sound
selection, the counting resume/pause with a plain-language status line, room
navigation (Room · Goals · Collection · Locations), the full rail menu
(Writing goal · Abilities · Wardrobe · Room & furniture · Milestones · Letters ·
Sound · Keepsakes & history · Settings), and the app footer (version, update
note, Quit).

## Fictional vs. real-world numbers — the separation that matters

`countExternal()` in `src/core/globalCount.js` converts anonymous presses to the
real-world estimate at a **fixed** 5 presses/word and never receives the
Typing Speed multiplier (see the comment in `src/core/globalCount.js:12` and
the call site `src/ui/app.js`); a unit test
(`src/core/globalCount.test.js`, “the real-world estimate stays fixed at the
reference rate”) and the end-to-end check above (`18`, +100 presses → +20
words) both hold. The Typing Speed upgrade only changes
`keystrokesPerWord(level)` used by `externalProjectWords()` — the fictional
companion's manuscript progress and reward math. Nothing the player buys makes
their own typing count as more words than it is.

## What this evidence is not

- Not native-Windows pixels; not an installed-app screenshot; not proof of
  installer, DPI, tray, updater, or hook behavior. Those need a physical
  Windows review (see `docs/recovery-report.md` checklist).
- Not proof of artistic quality. The captures are the app's layout and the
  production code's palette/geometry discipline; a human has not approved the
  aesthetic, and the headless rasterizer cannot represent gradients or type.
- Not a release. The public v0.7.0 installer is untouched; CI for this branch
  builds `LittleWriter-Setup-0.8.0-candidate.0.exe` for review only.

## Reproduce

```bash
npm ci
npm run capture:evidence   # rewrites docs/evidence/ deterministically
```
