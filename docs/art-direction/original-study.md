# Why the original Little Writer Desktop Companion works — observed, not assumed

> Based on twelve native-resolution screenshots **supplied by the reviewer**
> (2026-11-26 / 2026-11-27), committed under `docs/reference/user-supplied/`.
> These supersede the "Steam CDN blocked" limitation recorded in
> `docs/reference-study.md` for exactly these frames. The announcement trailer
> remains unviewed. Nothing here is a claim that our redesign reproduces the
> original; the goal is to understand the *construction choices* that make it
> appealing and then make an original companion with the same discipline.

## What the original actually is, visually

Every screenshot is the same two-tone world: a sage-green paper field
(~`#9aa78e`) and a single warm dark-brown ink (~`#3a2e26`), with a stencil-like
display face for numerals and headings ("$66,409", "SELECT PROJECT") and a
quiet humanist serif for body text. There is no third accent hue. The
interface, the world, and the character are all drawn in this ink on this
paper.

## The character construction

Seen close (`original-closeup-writing.png`, `original-night-farm-scene.png`,
`original-outdoor-hill-scene.png`):

- A **large, simple head** (rounded-square / arch dome) on a **tiny, bent body**.
  Head-to-body ratio is roughly 1:1.5 by height. The silhouette is readable at
  64 px or smaller.
- **Two-dot eyes** with optional short lid line (closed-happy). No nose, no
  mouth detail beyond a small line. Expression lives entirely in the eyes and
  the angle of the neck.
- The body is a small torso with **chunky mitt hands**; the writing hand holds
  a visible quill-like pen. Legs are two short columns; feet flat.
- **Motion is communicated by ticks**, not by blended animation: short stroke
  dashes near the hand when writing, "Z" stacks when sleeping, confetti squares
  on reward. This is the 1930s rubber-hose economy, not tween smoothing.
- The figure is drawn with **the same single-weight ink as the room**, so the
  character belongs to the world instead of sitting on top of it.

## Why it works (construction principles worth keeping)

1. **One ink, one paper, no exceptions.** Cohesion is enforced by construction.
   The review's "cohesion between the game interface and its illustrated world"
   goal is achieved by *not having* an art pipeline separate from the UI's
   palette. Our tokens (`--ink`, paper tones) should drive both.
2. **Silhouette first.** Round head + ear ticks + tiny body is recognizable
   from across the room of a desktop. Detail is earned only after the silhouette
   reads.
3. **Few, bold features.** Eyes-as-dots survive downscaling; pupils, iris,
   and highlights would not. Constraint is the style.
4. **Deliberate emptiness.** Compositions leave 50–70% of the canvas as empty
   paper. The eye rests; the character owns the stage. Our current nook is
   *denser* than the original — density is not richness.
5. **The world reacts to play.** Manuscript complete → confetti; sleeping → Z's;
   publishing → modal + falling squares. Feedback is diegetic and brief.
6. **Furniture contact is literal.** The chair meets the floor; the desk slab
   occludes the lap; feet are flat. The character is *placed*, never floated.
7. **Customization = head props.** Outfits are hats/caps/crowns drawn on the
   same dome; faces never obscured. Silhouette preserved across the wardrobe.
8. **Locations are the same drawing with different nouns.** Farm night scene,
   hill windmill, interior desk — same ink weight, different scenery.
   Environmental variety without a new art language.

## Where the original is weaker (do not copy)

- Extremely flat silhouettes can read as "sticker on paper"; there is little
  interior warmth in the body. Our Ferdinand adds warm fur/vest/collar warmth
  *without* leaving the single-ink discipline.
- Writing motion is a 2-frame bob with ticks; improved but modest in our
  study — see `ferdinand-evaluation.md`.
- Outfit variety leans on hats; torso customization is minimal. Ours keeps
  torso outfits (scarf/bowtie/apron) since our character has a visible torso.

## What this implies for LittleWriter's next step

Keep: one-ink-one-paper UI cohesion, silhouette-first construction, tick-based
motion accents, head-prop customization, locational variety as scenery swap,
diegetic reward feedback.
Replace/avoid: pure flat two-tone with zero interior shading, stamp-like body
with no furniture contact, and any animation scheme that slides a character
through space.
Original work: Ferdinand (mouse), the Alcove Study composition, and the warm
single-ink palette are ours; nothing above is copied artwork or assets.
