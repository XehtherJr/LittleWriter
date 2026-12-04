# Ferdinand — authored-construction study (second experiment cut, December 2026)

> **Current status:** the authored-pixel direction is provisionally accepted, but this historical construction study is not production-art approval. The current character-refinement milestone and gate are documented in [ferdinand-refinement.md](ferdinand-refinement.md); its live preview is `experiments/ferdinand-authored/refinement-preview.html`.
>
> Answers the December 3 challenge: *"Why'd you make it out of shapes?"*
> Evidence: rendered frames + GIFs under `experiments/ferdinand-authored/out/`
> (regenerable: `node experiments/ferdinand-authored/render2.mjs`, then
> `--zoom 4`). Live head-to-head in the compact shell:
> `experiments/ferdinand-authored/head-to-head.html`. Companion documents:
> `docs/art-direction/ferdinand-evaluation.md` (revised),
> `docs/art-direction/ferdinand.html`. Nothing here ships; `src/` untouched.

## Why this study exists

The first Ferdinand study concluded "authored frames beat code-drawn tweening"
and implicitly blessed the code-drawn construction itself. That conclusion was
not supported: both compared animations lived inside one procedural
construction, so the comparison ranked two animation *timings*, not two
*artwork methods*. This cut builds a deliberately authored character and asks
the construction question directly.

Two decisions are kept separate throughout:

1. **How the artwork is made** — authored pixels vs geometric drawing code.
2. **How the animation is made** — authored frames vs articulated/skeletal.

## What was built (evidence)

- **Authored pixel assets** (`experiments/ferdinand-authored/`): head, 9 face
  overlays, torso (wrap-coat waistcoat), standing/seated/diagonal/walk leg
  sets, ladderback chair, bowtie/scarf/cap/glasses overlays — every visible
  pixel placed by hand as explicit row runs (symmetric parts use a
  mirror-half helper; the mirror is a symmetry shortcut, not shape
  generation). Assets are text (`sprites.mjs`, `scene.mjs`) — diffable,
  reviewable, editable in a text editor, no binary art toolchain required.
- **Desk scene** composed from layers: room (shared, see below) → chair
  (independent, static in every pose/frame) → desk back → paper (accumulates
  written ticks) → inkwell → torso → neck → head → face overlay → accessories
  → arm keyframe → desk front. Character-local layers with integer scene
  offsets; one origin; no absolute-coordinate anatomy.
- **Movement strip**: rise (seated → unweight → diagonal stance → standing)
  and walk (4 phases, +32 px displacement per frame, planted/passing/trailing
  foot poses, contact shadow travelling with the figure).
- **Faces at native 1×**: open, down, focused, closed, happy, think, smile,
  sleepy, surprised — authored overlays; distinct at 1× for open/down/
  focused/closed/happy; sleepy≈closed and surprised≈open at a glance (honest
  limitation).

## The six construction weaknesses — status

| # | Weakness (from review) | Status in this study |
|---|---|---|
| 1 | Furniture drawn as part of seated/rising pose | **Fixed.** Chair is an independent layer, byte-identical in every frame (rise, seated, writing, outfit shots). Desk is scene furniture, not character geometry. |
| 2 | Accessories vanish/change mid-animation | **Fixed.** Bowtie/scarf/cap/glasses are independent overlay layers drawn in *every* compose path; all four persist on top of head/torso across the full 8-frame write loop. Glasses never cover pupils; cap sits between ears; bowtie/scarf never cover the face. |
| 3 | Anatomy anchored to absolute scene coordinates | **Fixed in the refinement cut.** The writing arm keyframes are now authored in torso-local pixels and translated with the torso origin. The older scene-anchored implementation described here has been superseded. |
| 4 | Seated vs standing silhouette weak | **Fixed.** Seated: no leg pixels below desk slab; standing: legs + shoes + floor contact shadow; strips show both on the same floor reference. Rise makes the transition explicit. |
| 5 | Walk evaluated without displacement/floor contact | **Fixed.** Walk frames displace +32 px/frame over a floor-line reference with a travelling contact shadow; plant/pass/trail-toe leg sets distinguish gait phases. |
| 6 | Face expressive range at native size | **Refined, not resolved.** The new compact preview includes concentration, happiness, curiosity, fatigue, and surprise overlays with native-size stills. Happiness and fatigue remain weakest at a glance; human review at actual display size and target scaling is still required. |

## Artwork method: what the evidence shows

At 320×180 native:

- The **authored** head reads as one intentional mass (solid dome, brow line,
  cream muzzle) where the **procedural** head read as ellipse scans with a
  wedge stuck on. The authored construction is more coherent at 1× — better
  silhouette discipline, flatter ink, fewer artifacts (the procedural ellipse
  stack produced visible scanline steps and a floating snout seam).
- The **authored** torso reads as a wrapped coat (wrap line, buttons, pocket
  ticks) vs the procedural vest's banded box edges.
- **Cost:** the authored character took real iteration (the dome was rebuilt 5
  times; the torso 6). Code-drawn is cheaper to *change globally*; authored is
  cheaper to make *specific*. Both are text; both are deterministic.
- The **room** was deliberately kept as flat code-drawn shapes in both
  constructions — the original game's environment language is flat, deliberate
  geometry; the construction question lives on the character. An all-authored
  room is not required by anything we saw and would cost the most for the
  least read at 1×.

## Animation method: what the evidence shows (and doesn't)

- **Authored keyframes + selectively reusable layers** (the hybrid) produced
  the writing loop, rise and walk with deliberate beats (nib lift on the
  backstroke; unweight → diagonal stance → standing; plant/pass/trail) that
  the sine-tween could not produce without becoming that tween.
- This study adds **no** engine, and skew/mesh was **not pursued**: nothing
  here demonstrates that skeletal or mesh techniques lack expressive potential
  at small sizes. The pipeline rotated nothing; there is no rotation artifact
  to report. Eliminating them would require evidence we have not gathered —
  e.g. a nearest-neighbor 1-px rotation probe, or a production constraint
  (runtime tooling). Treat them as **untested**, not **eliminated**.
- The prior "method A vs B" comparison limited itself to two timings inside
  the procedural construction and stays valid only as *that* comparison.

## Head-to-head (desktop size)

Open `experiments/ferdinand-authored/head-to-head.html` at 100% zoom (two
live compact-shell cards, identical 320×180 stages and Alcove backdrop; same
controls on both: Writing / Idle / Resting / Cap / Scarf). Static evidence:
`out/write-*.png`, `out/rise-*.png`, `out/walk-*.png`, `out/scene-*.png`,
`out/study-writing-authored.gif`, `out/study-rise.gif`, `out/study-walk.gif`.

Judged at 1×: **B (authored) is the stronger character** — silhouette, face
read, intentional shading, and pose legibility. **A is not incoherent**, and
it is cheaper to iterate in bulk; the room language it produced is kept here.

## Recommendation (updated after the second review)

The user provisionally accepts **authored pixel character artwork**, layered
construction with reusable accessories, authored expressive keyframes,
procedural secondary motion where appropriate, independent environmental
geometry, and the existing Canvas infrastructure. This is acceptance of the
direction only—not this artwork as production-ready.

1. Keep the authored character construction and authored keyframe approach as
   the provisional direction; do not add a general animation engine without a
   demonstrated need. The room remains independent, deliberate geometry.
2. The arm is now torso-local in the refinement cut. The paper/progress demo is
   separate state, not artwork or a keyframe output.
3. The current gate is review of `experiments/ferdinand-authored/refinement-preview.html`
   in the compact interface, including expressions, writing contact, idle,
   locomotion, transitions, and accessories. Native Windows, fractional-scale,
   and high-DPI validation remain unperformed.
4. No production integration until a separate explicit approval. Keep `src/`
   untouched; PR #18 remains draft; nothing ships.

## Remaining weaknesses / unresolved decisions

The list below is historical context; for the current prioritized open items,
see [the refinement milestone](ferdinand-refinement.md).

- The local-space arm remains a little long and the grip is mitten-like; this
  is an artistic issue, not an absolute-coordinate issue.
- The brow line is heavy; darker/night palettes have not been tested.
- Glasses frame pixels are 1-px; moiré at fractional/4K scaling is untested.
- Only one body (Ferdinand) has been authored; scaling to a cast is untested.
- Repeated asset-edit drift and multi-author handoff are untested.
- The older `study-walk.gif` is a displaced strip whose loop returns to frame
  zero. The refinement preview adds a seamless camera-follow loop, but does
  not yet test a real route, departure/arrival, obstacles, or furniture.
- The old study's page ticks were fixed examples. In the refinement preview,
  tick count is derived from simulated word-state data on a separate timer.
- GIFs are evidence, not the runtime path; native Windows, fractional scaling,
  and high-DPI validation remain open.

## Reproduce

```
node experiments/ferdinand-authored/render2.mjs          # native PNGs
node experiments/ferdinand-authored/render2.mjs --zoom 4 # 4× inspection
node experiments/ferdinand-authored/preview.mjs 10 paintHead   # asset inspection
# head-to-head: serve repo root statically, open /experiments/ferdinand-authored/head-to-head.html
# GIFs are prebuilt and committed under out/
```
