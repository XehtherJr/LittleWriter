# Ferdinand — authored-construction study (second experiment cut, December 2026)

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
| 3 | Anatomy anchored to absolute scene coordinates | **Mostly fixed.** Character = local layers + one integer origin translate; pose changes are layer selections/offsets, never scene-absolute redraws. **Residual:** the arm keyframes are scene-anchored (shoulder/paw in scene px), so moving the character origin requires re-deriving arms. Fix is known (author arm in torso-local space) — not done this cut; disclosed. |
| 4 | Seated vs standing silhouette weak | **Fixed.** Seated: no leg pixels below desk slab; standing: legs + shoes + floor contact shadow; strips show both on the same floor reference. Rise makes the transition explicit. |
| 5 | Walk evaluated without displacement/floor contact | **Fixed.** Walk frames displace +32 px/frame over a floor-line reference with a travelling contact shadow; plant/pass/trail-toe leg sets distinguish gait phases. |
| 6 | Face expressive range at native size | **Improved, not solved.** 9 overlays authored; at 1× open/down/focused/closed/happy read distinctly. sleepy≈closed, surprised≈open. A production pass should workshop 2–3 hero expressions at 1× against the real compact shell on a 4K display. |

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

## Recommendation (provisional, nothing approved)

1. **Artwork method:** adopt the **authored construction** for the character
   (layered, row-run assets in text form). Keep the room as flat deliberate
   code-drawn geometry. The character should **not** remain code-drawn
   ellipses.
2. **Animation method:** adopt **authored keyframes + reusable layers** for
   poses/loops; no engine. Do not eliminate skeletal/mesh on principle — they
   are untested here and stay available if a future cut gives them a reason
   to exist.
3. **Do not integrate yet.** Gate remains: this head-to-head reviewed in the
   compact shell at real display size, then your explicit sign-off. `src/`
   untouched; PR #18 stays draft; reversible experiment.
4. If B is approved, the production cut should (a) move the arm to
   torso-local coordinates, (b) workshop the 3 weakest faces at 1×, (c) port
   the tick/page-advance as data, not bake it into art, (d) add celebration
   frames before any release consideration.

## Remaining weaknesses / unresolved decisions

- Arm keyframes are scene-anchored (fix known, not done).
- Arm is visibly stepped at 4×; fine at 1×, but a pass to thicken the forearm
  join would remove the "rope" read without new keys.
- The brow line is heavy; intentional, but if the room ships darker scenes
  (night variant), eye contrast drops — needs a night-palette face variant.
- Glasses frame pixels are 1-px; on some displays they moiré — untested at
  136%/4K scaling; production needs a real-display pass.
- Only one body (Ferdinand). A second authored character would test whether
  the row-run method scales to a cast or if an artist must drive it.
- No evidence yet that the authored asset text survives repeated edits
  without drift — 6 torso rewrites this session is encouraging but N=1 author.
- Walk GIF loops teleport the figure back to frame 0 (+0 px); fine for a
  study strip, not acceptable UX if travel ships.
- The page "tick" advance is charming but hardcodes 9 letters per stroke
  pass; production must come from word state.
- GIFs here are previews, not the runtime path.

## Reproduce

```
node experiments/ferdinand-authored/render2.mjs          # native PNGs
node experiments/ferdinand-authored/render2.mjs --zoom 4 # 4× inspection
node experiments/ferdinand-authored/preview.mjs 10 paintHead   # asset inspection
# head-to-head: serve repo root statically, open /experiments/ferdinand-authored/head-to-head.html
# GIFs are prebuilt and committed under out/
```
