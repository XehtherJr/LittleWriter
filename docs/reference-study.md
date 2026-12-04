# Reference study — Little Writer Desktop Companion (official sources)

Independent examination for the v0.8 candidate, December 2026. Sources: the
official Steam store page, the official demo store page, the official
article [Why This Game Makes You Write More](https://jslegenddev.substack.com/p/why-this-game-makes-you-write-more)
(JSLegendDev, 16 Nov 2026), and image mirrors reachable from this workspace.
The original game is by JSLegendDev (Steam app 4672770; demo app 5236990).
No assets, layouts, wording, or character designs from it are reused in
LittleWriter; it was studied as a design reference only. See CREDITS.md.

## What was inspectable, and what was not

Store page text (fetched 2026-12-03):

- Full game: not yet released at review time (planned release **Jan 6, 2027**,
  "approximately 4 weeks" per the page). Genre Casual/Indie/Simulation;
  platforms Windows and macOS; Single-player, Steam Cloud, Family Sharing;
  English only; minimum 8 GB RAM; Windows 10 or 11 / Apple M-series.
  Tags: Desktop Companion, Idler, Typing, Utilities, Simulation, Cozy,
  Casual, 2D, Cute, Minimalist, Pixel Graphics, 1990s, Resource Management.
  Wishlist count not shown; "Steam is learning about this game".
  Official short description: "Your little companion is an ambitious writer
  with very little discipline. Type, and they'll write too."
- Demo (released 2026-09-22): **Very Positive, 94% of 178 reviews**
  (89% of the last-30-day reviews at review time). Full game plans to
  release Jan 6, 2027 with the same systems.

Gallery inventory (Steam `appdetails` API, `screenshots`, both apps). The
full-game gallery contains **10 screenshots** (ids 0–9) at 1920×1080; the
demo gallery also lists several. **Direct CDN access from this workspace
fails (HTTP 500 on `shared.akamai.steamstatic.com`)**, so the gallery was
not viewable at native resolution. (Reconciliation: `docs/redesign-notes.md`
previously said "11 screenshots"; that counted an early manual enumeration
rather than the API result and has been corrected — the API inventory here
is authoritative.) Through search-engine image mirrors we
could inspect, at reduced resolution:

| # | File in `docs/reference/` | What it depicts | Resolution seen |
|---|---|---|---|
| 1 | `little-writer-desktop-companion-gameplay-4.jpg` | **Full game, gallery screenshot #1** (ss_fa11a97…): the compact companion card floating over a real word processor. `$0`, hamburger `≡`, manuscript line "…y My First Story -- Short Story", `121 / 500 words` in stencil figures, `24%`, then the scene (round-headed figure typing at a desk, arched window, bookshelf) filling the card's lower half. Hard drop shadow, sage panel, rounded corners. | 1920×1080 source, viewed via mirror |
| 2 | `little-writer-desktop-companion-inbox-ma-3.jpg` | **Demo gallery** (ss_56b375…): the **expanded** window over a dimmed text page. `$59,950`, manuscript line "Dragon Quest -- Short Story", `1006 / 3000 words`, `33%`; scene bottom-left (curved-neck floor lamp, character typing, floating "Z"s); right-side menu overlay listing **Inbox · Cancel Project · Upgrade Abilities · Goals · Archive · Work Locations · Outfits · Wishlist Here!**; footer icon trio **eye / pause / minus** (toggle visibility, pause counting, hide). | 500 px proxy |
| 3 | `little-writer-desktop-companion-inbox-ma-4.jpg` | **Demo gallery** (ss_b241f9…): **WORK LOCATIONS** sheet over the scene. Search box ("Search for work locations"), "Filters ▾ · 11 results", grid/list toggle, 3-column card grid with price tags ($500…$2,550); owned/current location on the left, locked/priced cards to its right; × close below the ≡ button; scrollbar. | 500 px proxy |
| 4 | `little-writer-desktop-companion-inbox-ma-5.jpg` | **Demo gallery** (ss_6432f7…): **SELECT PROJECT** sheet. "Short Story (3,000 words)" selected; below list **Novella (25,000) req. 3 scope handling · Novel (80,000) req. 6 · Duology (200,000) req. 9 · Trilogy (300,000) req. 12 · Series 4+ Books (1,000,000) req. 15** with unaffordable entries greyed; × close; footer eye/− icons. | 500 px proxy |
| 5 | `little-writer-desktop-companion-steam-sc-2.png` | **In-page About image** (extras/df48a8aa…): three UI panels — left: `$188`, **UPGRADES** panel (Typing Speed 1→2 $50, Writing Quality 1→2 $100, Scope Handling 1→2 $175) with footer copy about scope unlocking bigger projects; middle: `$188`, **SELECT PROJECT** (Tiny Story 500 … Novel 25,000 selected/dark, locked tiers greyed); right: `$12,068`, publication ceremony modal **"The Hero's Journey earned $11,000!"** with cover art and × button. | inline 180 px height |
| 6 | `little-writer-desktop-companion-steam-sc-3.png` | **In-page About image** (extras/23fe1f…): left panel `$0` SELECT PROJECT with **Tiny Story (500)** selected and room+character behind; middle panel: HUD over scene — **"The … Hero's Journey -- Ty…" · `449 / 500 words` · `90%`** (progress bar implied); right panel: `$500`, ceremony **"The Little Story earned $500"**. | inline 180 px height |
| 7 | `little-writer-desktop-companion-steam-sc-5.png` | **In-page About image** (extras/3bc2a50d…): left `$992,570`, UPGRADES at level 5→6 (Typing Speed $400, Writing Quality $101, Scope Handling $1,100) with tier pips; middle `$84,570` SELECT PROJECT (Novel selected; Duology/Trilogy visible; **Series locked — "Needs 15 scope handling"**); right `$138,570`, ceremony **"The Hero's Journey earned $4,000"**. | inline 180 px height |
| 8 | `little-writer-desktop-companion-steam-sc-1.jpg` | **Key art / header** (header.jpg): "Little Writer — Desktop Companion", sage background, single-color dark-brown line illustration: round-headed figure typing at a small desk with lamp, arched hatched window, bookshelf and armchair. | 460 px |
| 9 | `little-writer-desktop-companion-steam-sc-4.jpg` | **Demo header** with green "DEMO" ribbon, same illustration. | 460 px |
| 10 | `little-writer-desktop-companion-gameplay-1.webp` | Key art variant (800×400), same illustration. | 800 px |
| 11 | `little-writer-desktop-companion-gameplay-2.jpg`, `-gameplay-3.jpg`, `-inbox-ma-{1,2}.jpg` | Demo/player capsule images (same key art; tiny and demographic duplicates). | 180–500 px |
| 12 | `little-writer-desktop-companion-gameplay-4.jpg` | (listed above as #1) | |

**Could not access (disclosed, not guessed):** the remaining 9 full-game
gallery screenshots at native resolution (ids 0, 2–9; CDN HTTP 500); the
demo gallery beyond the three 500 px proxies above; the YouTube trailer
(JSLegendDev channel; no video viewing in this environment); Substack
inline images at native size (article text was read in full via fetch);
Steam user reviews beyond the summary counts (demo: Very Positive, 178);
wishlist/follower counts (not public on the page). Nothing in this study
is inferred from an image we could not see.

## Design principles extracted (all observed, none invented)

1. **The compact card is the product.** The flagship screenshot shows the
   companion as a small floating card *over a real writing app*: balance,
   `words / goal`, percent, and the scene — no dashboard required to
   understand the game.
2. **The game is the interface.** Inside the card, menus are an overlay on
   the scene (demo screenshot #2/#3/#4), not separate pages or windows. One
   frame, two densities.
3. **Persistent, anonymous word counter.** `121 / 500 words` and `24%` stay
   visible while writing; it is explicitly an estimate ("What you type is
   not recorded"), which is both honest and the core motivator.
4. **Balance pill always visible** (`$…`, top-left, both densities).
5. **Stencil/typewriter figures + serif manuscript lines** ("Dragon Quest
   -- Short Story"): figures in a type/stencil face, titles in italic serif.
6. **Single-color line art.** The room is one ink color on sage; dot eyes;
   hatched night sky; ~40 px readable character. No gradients, no realism.
7. **Project tiers gated by Scope Handling**, shown before purchase with
   the requirement ("req. 3 scope handling", "Needs 15 scope handling",
   greyed). Typing Speed shortens projects; Writing Quality raises sales;
   Scope Handling unlocks bigger projects. Fictional upgrades are visibly
   fictional.
8. **Publication is a ceremony.** Completion opens a modal: earnings in
   large figures ("$11,000!"), cover art, × close. Money lands in the pill.
9. **Reward-phase anticipation.** Locked outfits/locations previewed with
   prices; mail arrives only after publication and can unlock secrets.
10. **Sage + cream + dark brown**, one accent (green DEMO ribbon / price
    tags), hard 2 px borders and offset shadows.
11. **Footer icon trio** (eye / pause / minus) in the expanded shell —
    constant, physical window controls.
12. **Body-double premise with ambition + low discipline** — the companion
    is relatable, not decorative; players write *for* it. (Substack.)

## How this influenced the LittleWriter redesign (v0.8)

- **Bram** (the hedgehog): single silhouette, dot eyes, code-authored
  scalloped-spine outline — the same one-ink discipline as the reference,
  with original geometry (no copied sprite or character design).
- **Animation system** (`src/ui/scene/bram.js`): typing is hand/pen motion
  (pen bob on the writing paw), not body bobbing; rest is "z" glyphs;
  two-gait walk; deterministic frames so the model never drifts.
- **Gameplay visibility**: the counter, manuscript title, `words / goal`,
  percent and progress bar persist in compact mode; balance pill persists
  in both modes; the room scene is continuous between modes.
- **Progression**: project tiers with scope gates (`maxScopeWords` in
  `src/core/economy.js`), publication earnings, upgrade trio (Typing
  Speed / Writing Quality / Scope Handling) — same economics shape,
  original tuning and copy.
- **Interface**: one frameless window; compact card ↔ expanded rail+view;
  right-side view menu (Manuscript/Wardrobe/Room/Shelf/Inbox/Settings…);
  publication ceremony sheet with earnings; tray-only hide; the menu is
  an in-window overlay, never a separate window; goal/shelf/inbox live in
  views, not hidden behind Settings.
- **Privacy-first**: the anonymous counter is disclosed at first launch
  with an uncheckable opt-out; nothing reads document text. (This is
  LittleWriter's own commitment, aligned with — not copied from — the
  reference game's same public privacy posture.)

## What we deliberately did not copy

No artwork, no character, no exact layout metrics, no copy verbatim, no
price points, and no genre mechanics beyond the shared "idle productivity
loop" idea (which predates the reference in Idler games generally). LWDC's
specific UI composition (rail placement, icon choices, stencil numerals)
is reimplemented with original code and geometry. The redesigned art was
authored in-code for LittleWriter and shares no pixels with the reference.

## Addendum (December 2026): native reference screenshots supplied by the reviewer

The reviewer supplied twelve native-resolution screenshots of the original game
(2026-11-26/27), covering both compact and expanded shells, goals, mail,
select-project, publish and reward moments, outfit/work-location sheets, and the
"About"-style character close-up. These are committed under
`docs/reference/user-supplied/` and analysed in
`docs/art-direction/original-study.md`. The CDN-blocking limitation above no
longer applies to these frames; the announcement trailer remains unviewed.
