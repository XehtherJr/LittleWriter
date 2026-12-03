# Ferdinand — construction spec (experimental, not yet production)

> Status: motion-study construction living in `experiments/ferdinand/`.
> Nothing here ships; production adoption is gated on the recommendation in
> `ferdinand-evaluation.md` and on your review.

## Stage and scale

- Canvas **320 × 180** native pixels, rendered with hard-edged `fillRect` /
  scanline ellipses only (no `arc()`, no anti-aliasing), scaled by CSS with
  `image-rendering: pixelated` — identical constraints to the current code-drawn
  scene, so the experiment can drop into the existing render path later.
- Seated Ferdinand is **~94 px tall** ear-tip to floor — roughly 52% of stage
  height. (Current committed art: ~26 px. The review's "too small" note is
  addressed by construction, not by camera tricks.)
- Compact card preview: the same 320×180 art inside the real compact shell
  markup at 384 px window width (`experiments/ferdinand/compact-preview.html`).

## Layer stack (back → front)

1. Room (wall, paper strie, arched niche, shelf + books + frame + trailing plant,
   swing-arm lamp, light pool, baseboard, floor boards, rug)
2. Desk back (trestles, feet, stretcher, slab, notebook, ink pot, manuscript stack)
3. Chair (post, two slats, seat slab, legs, feet)
4. Tail (counter-sways with stride/motion)
5. Far leg → torso (waistcoat, shirt strip, coat edge, buttons, collar) → near leg
6. Neck bridge → far arm (paw resting on page edge)
7. Ears (far, then near — both with inked outline) → head (outline, skull,
   snout wedge, cheek muzzle, nose, mouth shadow) → face (brow + eye variants)
8. Glasses (stepped round ring, temple arm, bridge stub) — item slot: `glasses`
9. Near arm (shoulder → elbow → paw) → pen (1 px stepped diagonal, brass glint)
10. Accessories that ride above (cap) or below the chin (bowtie default, scarf)
11. Desk front slab + drawer (occludes the lap — literal furniture contact)

## Palette (warm, single-ink discipline over parchment)

| Role | Hex | Role | Hex |
|---|---|---|---|
| Ink / outlines | `#2b2118` | Niche back | `#e4d9c2` |
| Wall paper | `#ece4d2` | Arch ring | `#c9b992` |
| Floor | `#b98a5a` | Floor line | `#8a6238` |
| Fur | `#8d6b4a` | Fur shade | `#6f543a` |
| Cream (shirt/collar) | `#efe3c8` / `#f2ead8` | Muzzle | `#e3cba4` |
| Waistcoat sage | `#5f7261` / shade `#46564b` | Bowtie ochre | `#b3783a` |
| Brasses/lamp | `#c9a24b` / `#e8c96a` | Lamp shade | `#b3783a` |
| Book spines (restrained set) | `#5d6f8a #a6482f #6f8579 #b3743a #47606f #8a5a44` | Rug rust | `#9c5b3c` |

One warm ink family; no cool accents except the muted book spines (inherited
from the current room's bookshelf language).

## Proportions (seated)

- Feet at y = 168 (floor), chair seat top y = 142, hip y = 138
- Skull center y = 96, rx 10.5; snout tip x = 130, nose y = 98
- Near ear center (101, 82) r 6; far ear (114, 78) r 4.5 (darker)
- Torso center (104, 121) rx 11 ry 13; collar y = 110
- Glasses ring r ≈ 4.5 around the eye at (112, 92)

## Faces (4 + blink)

`open` (brow + 2×2 eye + glint) · `down` (half-lid, writing) · `happy` (∧ arc,
mouth line widened) · `closed` (flat lid, rest/blink) · `think` (raised brow,
eye up). Blink = frame-swap `open`↔`closed` for 2–3 frames.

## Accessories (slot-based, face always clear)

- **Bowtie (default)** — ochre, at the collar; never overlaps the muzzle
- **Cap** — slate flat cap above the skull; face untouched
- **Scarf** — terracotta wraps the neck *below* the chin; fringe on the chest
- **Glasses** — round, dark; item slot `glasses: 'round' | 'none'`
Outfit rule, enforced by draw order: nothing may cover the brow→muzzle zone.

## Poses / activities (current study)

Writing (authored 8-frame loop) · Idle (seated + blink/breath) · Rest (closed
eyes) · Standing · Walk cycle (4 frames, 2 contact + 2 passage) · Sit↔stand
(4 frames: seated → dip → half-rise → standing).

## The room — "The Alcove Study" (one room, both bribes)

Merges Compact Alcove's focal discipline with Storybook Nook's warmth:
arched niche (single focal), one shelf with considered objects (varied book
heights, one leaning book, trailing plant, small framed print), swing-arm brass
lamp with a lit pool on the desk, trestle desk with shallow drawer, rag rug
grounding chair + desk, board-and-batten floor. ~60% deliberate empty paper;
no prop competes with the writing anchor. The writing anchor (notebook, ink pot,
manuscript stack) sits at Ferdinand's paw line.
