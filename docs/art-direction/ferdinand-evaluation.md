# Ferdinand — motion-study evaluation (experiment cut, December 2026)

> **Status after the authored-construction investigation (2026-12-03):**
> the method table below compared two *animations* inside one procedural
> construction. It said nothing about the construction itself. See
> `docs/art-direction/ferdinand-authored-study.md` for the construction
> head-to-head. Sections marked **[superseded in part]** are corrected there.
> The user has provisionally accepted the authored-pixel direction, not this
> artwork for production. Current refinement evidence and approval gate:
> `docs/art-direction/ferdinand-refinement.md` and
> `experiments/ferdinand-authored/refinement-preview.html`. Nothing on this
> page is approved for production.

> Evidence: rendered frames and animated GIFs under `experiments/ferdinand/out/`
> (regenerable: `node experiments/ferdinand/render.mjs`, then `--zoom 4`).
> Interactive compact-shell preview: `experiments/ferdinand/compact-preview.html`
> (needs a static server; e.g. `npx serve .`). Evaluation sheet:
> `docs/art-direction/ferdinand.html`. Nothing here ships; app untouched.

## What was built

- One composed room (**The Alcove Study**) — arch niche, shelf, swing-arm lamp,
  trestle desk, rug — designed *around* the writing pose.
- One character — rectangular brushes only; 5 faces, 4 accessories (bowtie
  default, cap, scarf, glasses toggle).
- Three motion studies: **writing** (primary), **walking**, **sit↔stand**;
  plus idle via blink swap.
- Two animation methods implemented side-by-side for writing, at the same
  display size: **authored keyframes** (method A) vs **articulated sine-solved
  arm** (method B). Skeletal/mesh deformation was **not** built or tested in
  this cut; it was declared out early on speculative grounds, which the
  reviewer correctly rejected. It remains **untested, not eliminated** — see
  the authored-study document.

## Method comparison — actual results

| Criterion | A · Authored keyframes | B · Articulated tween | Skeletal / mesh |
|---|---|---|---|
| Writing rhythm | Deliberate stroke arc **with a nib lift on the backstroke (frame 4)**; weights and pauses you can feel | Even sweep; mathematically uniform; no lift without extra keys | Unused |
| Pen–page contact | Tip planted per-frame (`penDown` flag) — ink logic possible later | Tip always down; 1 px "chatter" from `i % 2` on tipY (a cosmetic pin, not contact logic) | Hard to author contact by construction |
| Frame coherence | All frames share anatomy by construction (same code path) | Same code path + parametric arm | Part transforms would shear 1 px outlines |
| 1 px outline integrity | Intact | Intact | Untested (rotation resamples — expected, unmeasured) |
| Expressive ceiling | High — each frame can carry intent (brow, dip) | Medium — intent must be baked into curves | Untested — do not claim either way |
| Authoring cost | 8 keyframes, ~15 min to tune | ~5 min parameters, then stuck on easing feel | Not available in this cut |
| Runtime/memory | Identical — both are pre-baked frame selection in JS today | Identical | Untested |
| Accessory compatibility | Superset of B | Same | Untested |
| Ease of future activities | High (sit↔stand, walk are keyframe re-uses) | Medium | Low |
| Failure mode | Choppiness if ≥130 ms/frame not respected | Soulless uniformity on a 12 px arm | Untested |

**Recommendation (superseded in part): Method A (authored keyframes at a
modest frame rate) remains the preferred timing for the writing loop — that
is all this comparison ever showed.** Method B is kept as a reference and
would suit continuous secondary motion (lantern flicker, plant sway).
Skeletal/mesh is **not** eliminated — it is untested here, and eliminating it
on "rotated 1 px pixels are unauthorable" grounds was speculation, not
evidence. Whether the *construction* (not merely the timing) should change is
decided in `docs/art-direction/ferdinand-authored-study.md`: the authored
pixel construction won the artistic head-to-head; the animation-timing
question is orthogonal to it.

## Reading the evidence honestly

- **Character appeal:** Ferdinand reads immediately — ears + glasses + cream
  muzzle form a strong three-mass head; the sage waistcoat and ochre bowtie
  give a warm second color. He is unmistakably &quot;the little author&quot;.
- **Motion coherence:** writing loop is a real stroke (tip advances 128→140 px,
  nib lifts, head dips 1 px), walk has planted vs trailing feet with a 1 px
  body dip on contact, sit↔stand transfers weight through a dip and half-rise.
  No sliding; no disembodied pen.
- **Physical contact:** desk slab occludes the lap; feet flat on floor boards;
  chair under him; tail curls around the chair leg; pen tip on the page.
- **Small-size readability:** at 1× (native) the face merges to brow+eye slot —
  acceptable for 4 px eyes, borderline. The **cap/scarf/bowtie keep silhouette
  integrity**; nothing covers the brow→muzzle zone.
- **Distraction budget:** 8-frame loop at ~125 ms is a slow pulse, sub-
  attentional; it will not nag.
- **Room:** The Alcove Study supports the character instead of competing; the
  desk is sized to his reach; the lamp's light pool lands on the notebook.
- **Runtime/memory:** 23 composed PNGs ≈ 0.5 MB native; GIF previews ≈ 20 KB
  each. Real runtime would be code-drawn rects (no image assets at all), same
  as current infrastructure.

## Remaining weaknesses (do not overclaim)

1. **Hands are mitts.** Ferdinand has no finger articulation; the pen-grip is
   implied by paw placement, not drawn. Fine at this size; a production pass
   should add 1–2 finger pixels if it still reads mushy natively.
2. **Face set is 5, not 12.** Celebration needs a distinct open-mouth smile;
   surprise (small o) would sell rewards. Add 2 faces in the production pass,
   not more.
3. **Walk is serviceable, not lovable.** 4 frames read as walking but the
   trail-toe frame is the weakest; a 6-frame cycle would improve it when
   travel matters more.
4. **Idle is a blink swap,** not a performance; breath (1 px shoulder) and the
   occasional ear twitch are specified but not yet authored.
5. **Room is one composition.** Light pool position, book colors and plant are
   static; production needs day/night variants and location re-rolls via the
   same scenery-swap discipline as the original.
6. **No gameplay integration yet** — by design. Activity rhythm, binding to
   `activityView()`, pose selection and persistence are untouched. The 
   acceptance gate for touching `src/` is your review of this study.
7. **Faces at native 1× are subtle** — see the face strip in
   `docs/art-direction/ferdinand.html`; if the compact card proves illegible on
   a real 4K/136% display, the whole character scales +8 px, not individual
   features.
8. **GIFs are previews**, not the runtime. Runtime would select frames in JS;
   we have not wired or profiled that path.

## Comparison vs current committed artwork

| | Current (Bram, canvas-drawn) | Ferdinand (this study) |
|---|---|---|
| Character height | ~26 px | **~94 px** |
| Head | circle + dot eyes | constructed skull + wedge muzzle + glasses |
| Face | 5 modes (good) | 5 modes (comparable) |
| Writing | arm lift 1 px, pen slides | authored stroke + nib lift + head dip |
| Room | flat primitives, weak perspective | one-point alcove, layered contact |
| Output | shipped in build | experiment, reversible |

## Recommendation

Proceed to production integration of Ferdinand + The Alcove Study **only after
your review of this study** — and only method A. Concrete next cut:

1. Lock the construction (this spec) as `src/ui/scene/ferdinand.mjs` +
   `alcove.mjs` behind no flag — full replacement of `bram.js`/`nook.js`
   renders, with `activityView()` pose mapping preserved
   (writing→writing, rest→closed, celebrate→happy-arc, etc.).
2. Port the 8-frame authored writing loop to the app's frame-selection clock.
3. Replace committed scene PNGs + evidence with the new construction; keep
   gameplay/tests untouched (162 tests must stay green; none are art assertions).
4. One celebration frame set (open-mouth smile) + 6-frame walk if travel is
   reviewed as weak.

## Reproduce

```
node experiments/ferdinand/render.mjs        # native frames + scenes
node experiments/ferdinand/render.mjs --zoom 4   # 4× inspection
# GIFs: see docs/art-direction/ferdinand.html (prebuilt, committed)
```


---

## Appendix — corrections from the December 3 review

- The A/B table above ranks **two animations inside one procedural
  construction**. It does not establish that code-drawn shapes are the right
  way to build the character. The authored-construction study
  (`ferdinand-authored-study.md`) builds the character as hand-placed pixels
  and wins the artistic comparison at 1×.
- "Skeletal/mesh eliminates cleanly / has zero expressive ceiling at this
  size" was **speculation** — no probe was run. It is recorded here as
  untested, not eliminated.
- "Authored frames are superior" survives **only** as a statement about the
  writing loop's timing quality; it was never a verdict on construction
  method, and it does not constrain which artwork pipeline production uses.
- The faces-at-1× weakness and the rise-frames furniture/accessory issues
  listed here were addressed in the authored study (accessories now persist
  as layers; chair is independent; faces widened to 9). See that document for
  what remains open.
