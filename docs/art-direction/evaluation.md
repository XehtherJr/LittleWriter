# Art direction concepts — evaluation (December 2026)

> Status: **concepts for review — nothing in this directory is production art, and no artwork
> in the app has been replaced yet.** The PR remains a draft. Awaiting a human direction choice.

## Why now

The redesign fixed the gameplay architecture (one window, manuscript progression,
publication ceremonies, economy, real-vs-fictional word accounting) but the replacement
artwork — procedural primitives drawn on canvas — reads as "excessively primitive" rather
than deliberately simple. This document evaluates the concepts produced in response.

## Method

- Four genuinely distinct original mascot directions, generated as single concept
  illustrations in one consistent flat-storybook style (confident ink outlines, restrained
  warm palette, soft flat shading, paper grain, deliberate construction).
- Three room compositions with deliberate perspective and proportioned furniture.
- Evaluation at actual desktop scales: compact window **384×358 px**, character presence
  judged at **160 px / 240 px**, rooms at **384 px** (compact stage) and **640 px**
  (expanded window). The compact window size is from `electron/main.js`.
- `docs/art-direction/concepts.html` is the visual evaluation sheet (open it in a browser).

## What the concepts are and are not

They **are** evidence about appeal: silhouette strength, face readability, furniture
contact, room composition, focal clarity at small size.
They are **not** production assets: single generated illustrations, unverifiable palette
consistency across frames, some artifacts (e.g. concept A accidentally contains a mirrored
pair of hedgehogs; room images contain imagined frame texts and portrait details that are
generation artifacts, not designs). Any chosen direction must be redrawn as a locked,
hand-authored construction (layered vector/raster sprites + room backgrounds) with a model
sheet and expression set, then validated at the same desktop sizes before merge.

## Mascot evaluation

### A — Bram, properly built (hedgehog) — *evolutionary*
- Silhouette: elongated teardrop with a layered quill mass (center parting, visible quill
  tips) — a real fix for the "small circular ball" problem; the pointed snout and brow line
  carry expression.
- Appeal: strong "earnest little author" read; ink-stained apron + fountain pen at the chest
  is thematically exact. Reads kind and slightly flustered — companion-like.
- Risks: quill mass competes with bulky hats; production must keep the snout face fully
  clear of outfit layers. Concept file contains a duplicated mirrored figure + shelf set
  dressing — not usable as-is.
- Branding: keeps the established hedgehog concept from the redesign rather than starting
  over.

### B — Ferdinand (field mouse)
- Silhouette: the two upright round ears are the strongest small-size read of the four;
  unmistakable even at 160 px.
- Appeal: brightest, most earnest face; natural seated-at-desk posture with feet on the
  chair rung, tail around the chair leg — the best furniture contact of the set.
- Customization: highest headroom — ears never collide with outfits, hats, or scarves.
- Risks: replaces the established hedgehog identity entirely; large-eye earnestness borders
  on nursery-cute if over-softened in production.

### C — Opal (night-writing owl)
- Silhouette: round head with ear tufts; iconic at a glance.
- Appeal: the most expressive single glance of the set; "night owl novelist" is the most
  coherent personality pitch (writes after dark, candle glow supports it).
- Customization: glasses are core to the face; hats and glasses both occupying the head zone
  risks the "accessory obscures the face" problem the review flagged. Wings limit sleeve/
  clothing play somewhat.
- Risks: head-heavy silhouette; weakest sitting/leaning body-language range; slightly
  narrows tone toward nocturnal coziness.

### D — Bramwell (badger)
- Silhouette: broad, low, unmistakable; reads at small size.
- Appeal: strongest "editor" personality (red pencil as a walking stick, manuscript stacks,
  weary deadpan). Distinct from every other concept game on the reference study.
- Risks: standing pose is stiff and less desk-flexible; dark palette fights the cozy-bright
  default; the scarf covers the mouth — the exact outfit-obscures-face failure mode, so it
  must be cut or relocated in production. Charm is dry; fewer warm "yay" beats for
  celebrations.

## Room evaluation

### Room A — The Storybook Nook (daylight)
Arched window with deep sill + geranium, bookcase with genuine depth (varied heights,
leaning book, paper stacks), solid desk with turned legs, brass lamp pool, rag rug,
window seat. Single-point perspective, consistent light direction. **Best default
first impression**; brightest, friendliest; weakest contrast drama of the three.

### Room B — The Inkwell Study (evening)
Night window + moon, ladder bookcase, leather armchair + blanket, portrait, globe,
manuscript stack, lamp pool against cool room. **Best atmosphere**; busiest and darkest —
several focal points compete, and at 384 px the ladder/bookcase wall flattens into noise.
Best kept as an alternate "work location" (the original ships location unlocks), not the
default stage.

### Room C — The Compact Alcove (minimal)
One arched niche, one shelf (books + trailing plant + frame), swing-arm brass lamp,
curved-leg desk, stool, single focal point, big shapes, strong value contrast.
**Best at actual desktop size**; the sparsest composition is exactly what a 384 px stage
needs. Slightly severe without a warm accent (plant/books carry that).

## Recommendation (for human decision, not adopted yet)

1. **Mascot:** shortlist **A** (keeps the hedgehog the redesign established; most fixes are
   construction fixes) and **C** (strongest standalone identity). **B** is the alternate if
   a fresh identity is preferred over brand continuity. **D** is not recommended for the
   warm default tone.
2. **Rooms:** default/expand storybook world with **A** for first launch and keep **C** as
   the compact-optimized stage composition (arguably merge the two: A's warmth inside C's
   focal discipline). Keep **B** as a future "evening study" work-location candidate —
   explicitly not a default.
3. **Construction:** whichever is chosen, production art should be locked as layered
   hand-authored assets (body / face / expressions / held props / outfit layers), evaluated
   at 160/240/384 px before merge. Animation method must be chosen **after** construction
   is locked (named poses vs. articulated parts decided by which holds line quality) — not
   by procedural convenience.
4. **Scope discipline:** this is an art-direction milestone only. No gameplay changes, no
   new features, no test-count goals.

## Honest limits

- Concepts are AI-generated single illustrations; they cannot verify palette/line-work
  consistency across the 10+ frames a shipped companion actually needs.
- Small-size judgments here come from scaled previews, not from a native build; the chosen
  direction still needs validation in the real app at 100% scale (and on Windows).
- Generated frames contain artifacts and invented illegible "lettering" — production
  redraw is mandatory either way.
- Nothing in this directory has been wired into the app, uploaded anywhere, or approved
  for release. PR #18 remains a draft; v0.7.0 remains the public release.
