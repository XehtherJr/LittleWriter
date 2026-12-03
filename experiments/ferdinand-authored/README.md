# Ferdinand — authored construction study (experiment, reversible)

Second experiment cut, answering the challenge: *"Why'd you make it out of shapes?"*
Nothing here is production. `src/` is untouched; PR #18 stays draft.

## What this is

A hand-authored pixel construction of the Ferdinand character as **text
assets**: explicit row-run lists in `sprites.mjs` (1 cell = 1 native px).
Symmetric parts use a mirror-half helper (a symmetry shortcut, not shape
generation). Layers compose at scene time in `compose.mjs` with integer
offsets only — no solver, no engine.

- `sprites.mjs` — palette + every asset (head, 9 face overlays, torso
  long/short, legs seated/standing/diagonal/walk A/B/pass, chair, accessories:
  bowtie, scarf, cap, glasses)
- `author.mjs` — row-run helpers (`R`, `px`, `dither`, `mirrorX`)
- `grid.mjs` — string-row grid loader + drawer (auditioned, barely used)
- `scene.mjs` — desk back/front, paper with advancing letter ticks, inkwell,
  arm keyframes, face/accessory layer plumbing, contact shadow
- `compose.mjs` — desk scene; wall-strip scenes for rise and walk; all
  character layers assembled around one origin
- `render2.mjs` — native PNGs + `--zoom 4` inspection
- `preview.mjs` — single-asset inspection (`node preview.mjs 10 paintHead`)
- `head-to-head.html` — live A/B in the real compact shell (serve repo root)

## Status

Unfinished on purpose; honest list in
`docs/art-direction/ferdinand-authored-study.md` (recommendation + remaining
weaknesses). Head-to-head not yet reviewed by the author/user.

## Reproduce

```
node experiments/ferdinand-authored/render2.mjs
node experiments/ferdinand-authored/render2.mjs --zoom 4
# serve repo root statically; open /experiments/ferdinand-authored/head-to-head.html
```
