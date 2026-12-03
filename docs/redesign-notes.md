# LittleWriter redesign — research and creative direction (v0.8 candidate)

This document records the Stage A reference study and the Stage B creative
decisions for the v0.8 redesign. It is a working record, not a release claim.

## Stage A — What the reference game gets right

Sources examined (September–December 2026, public pages; accessed from the
development sandbox through the same tools used for this repository):

| Source | Status | What was inspected |
| --- | --- | --- |
| Steam store page (app 4672770, “Little Writer Desktop Companion”, JSLegendDev, planned release Jan 6 2027) | Accessible as text | Full product description, features (Single-player, Cloud, Family Sharing), tags (cozy, pixel, idle, minimalist, 1990s/retro), demo link, "About This Game" sections with three inline images (project selection, skills, goals) |
| Official Steam full-game gallery, 10 screenshots (ids 0–9, per the `appdetails` API) | URLs enumerated; **full-size CDN fetch was refused/blocked from this environment**; 9 low-res thumbnails visible in the page, 8 of which were additionally recovered through image search at ≤500 px | Interface layout, HUD, menus |
| Official Substack (Why This Game Makes You Write More, Nov 2026) | Accessible as text + 6 inline images | Design intent: body-doubling, virtuous cycle of productivity/reward, word counter as short-term motivator, goals as long-term motivator, mail as anticipation device confined to the reward phase |
| Developer announcement Substack (Jun 2026) | Accessible | Release framing |
| Community/demo reviews quoted by the developer | Accessible | Players adopt the companion as an accountability partner |
| Announcement trailer (video) | **Not viewable from this environment** | — |
| User-supplied recordings of LittleWriter's installed experience | Unavailable in this session | Feedback quoted in the assignment is used directly |

Confirmed from accessible material (text and images):

1. **The game is the interface.** The compact window itself shows balance,
   manuscript title, `words / goal`, percent complete, and the scene. Projects,
   skills, locations, outfits, inbox, shelf, archive, goals, settings live one
   tap away in a side menu — no dashboard, no Settings archaeology.
2. **Ample single-color pixel art.** One silhouette, dark brown on sage-green,
   dot eyes, arc hatching for night sky and books. The character is a small
   round-headed figure whose body is readable at ~40 px.
3. **The loop is visible and celebratory.** Completion triggers a modal with
   the earnings ("The Hero's Journey earned $250!"), the inbox gains a letter
   badge, and saved works accumulate on a Shelf.
4. **Mail drives anticipation.** Letters arrive only in the reward phase and
   can unlock secret locations/outfits.
5. **Menu shape:** Inbox (badged) · Start a New Project · Upgrade Abilities ·
   Goals · Shelf · Archive · Work Locations · Outfits · Settings · Quit.
6. **Monetization feel without real money:** earnings fund skills (typing
   speed, writing quality, scope handling) and indulgence (outfits,
   locations). Visible locked items preview future rewards.
7. **The word counter stays visible** while a project is active — progress is
   the short-term motivator; goals provide the long-term one.
8. **The premise is character-first:** an ambitious, undisciplined author the
   player wants to help. Not an efficiency tool with a mascot.

Principles adopted (not copied assets): game-first interface, visible word
counter and manuscript, one color-disciplined pixel identity, celebratory
publication, reward-phase anticipation, calm ordinary use. No mascot design,
layout, wording, or artwork from the reference is reused.

## What LittleWriter had that was wrong

- AI-illustration look (disconnected shading, inconsistent anatomy, six
  unrelated "characters"), duplicated pen props, environments louder than the
  character, walking-in-place, bobbing instead of hand motion, gameplay hidden
  in Settings, silent auto-publish, dashboard-first layout, onboarding +
  corner window appearing together.
- Typing Speed upgrade inflating the user's real-world "words today" estimate.

## Stage B — Creative foundation for v0.8

- **One mascot: Bram the hedgehog.** Cream face, dark warm-brown spines with
  a scalloped silhouette, dot eyes, tiny nose, stub feet. Deliberately simple
  geometry so frames can never drift off-model; interchangeable headwear,
  glasses, and body palettes provide the customization line. All frames are
  authored as pixel maps in code — no generated illustrations, no per-frame
  drift, deterministic, tiny, and consistent at 320×180.
- **One initial room, done well: "The Lamplit Nook."** Single-color line art
  on warm paper with a restrained sage wash: floor lamp with curved neck,
  arched night window (hatched sky + stars), open notebook on the desk (the
  pen is held by Bram's paw — never duplicated), and a bookshelf that fills as
  published works accumulate. Additional locations reuse the layout with
  palette/prop accents until individually designed.
- **Interface language.** Typewriter serif for figures, italic serif for
  manuscript titles, tiny caps for labels. Dark brown ink (#2e2a25) on warm
  paper (#f2ecdd), sage stage (#a8b394), terracotta accent (#a76852). Buttons
  are physical: 2 px border, hard offset shadow, pressed state.
- **One window.** The corner card and the full experience are the same window
  collapsing/expanding (frameless, always-on-top only in compact mode). Scene
  continuity is literal — the same canvas never moves.
- **Game-first compact card:** balance · manuscript title · words/goal ·
  percent · progress bar · scene · one-line context line · Break/Music/Pause ·
  expand control. Expanded mode is a rail + view: Manuscript / Author /
  Wardrobe / Room / Shelf / Inbox / Settings.

## Deferred / out of scope for this candidate

- Additional bespoke rooms and full location art beyond palette accents.
- Native Windows install/DPI/updater QA (documented checklist required).
- Audio redesign (existing procedural audio retained; licences unchanged).

## Attribution

The original work Little Writer Desktop Companion is by JSLegendDev (Steam,
planned release 2027). It was studied as design reference only. All artwork
and code in this redesign are original to LittleWriter. See CREDITS.md.

## Stage C — What actually shipped in this candidate (2026-12-03)

- **One window, two densities.** The corner card and the full experience are the
  same frameless window; nothing is layered on top of a separate corner app.
  Compact mode is always-on-top by explicit user setting only.
- **Bram the hedgehog is the only companion.** All illustrated/illustrated-fallback
  art lines were removed; the scene, frames and outfits are authored as code
  (`src/ui/scene/bram.js`, `nook.js`) and are deterministic.
- **The Lamplit Nook was redone** after review renders showed a floating desk:
  the desk is slab + legs at Bram's lap level, the notebook sits at paw height,
  Bram sits on a stool (drawn anchored to the room's desk anchor), and the slab
  face renders *after* Bram so he sits behind the desk. The rest pose seats him
  on the couch at the couch anchor. The window became a stepped-arch frame with
  a two-band sky, full moon, rooftops with lit windows and mullions.
- **Scene validation loop:** `npm run render:scenes` renders every room, pose,
  outfit and the primary moments into `docs/scenes/` with a minimum-color
  assertion, plus a relative timing sweep (`docs/performance.json`; headless,
  not a Windows FPS claim). Geometry defects were found and fixed from these
  images; visual approval still requires native review.
- **Behavior fix:** breaks now keep the rest pose at any rest station (the pose
  previously fell through to idle while travelling or waiting at the desk).
- **Startup fix:** `ready-to-show` now shows the window for every real session;
  previously returning users could launch into a window that never appeared.
- **Save hardening:** publish-flow stat counters use `|| 0` guards.
- **Suite:** `npm test` — 158 tests, all passing.

Deferred, unchanged: bespoke room art beyond palette/prop accents, native
Windows QA (installer, DPI, updater, keyboard hook), audio redesign.
