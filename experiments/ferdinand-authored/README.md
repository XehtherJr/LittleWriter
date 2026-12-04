# Ferdinand — authored construction and refinement studies

These files are isolated, reversible experiments. The authored-pixel direction
is provisionally accepted; this character is **not** approved for production.
`src/`, gameplay, economy, manuscript systems, and the production renderer
remain untouched.

## Current native-size preview

Serve the repository root and open:

```
/experiments/ferdinand-authored/refinement-preview.html
```

The 320×180 canvas is held at 320 CSS pixels at desktop browser zoom 100%.
Controls compare concentration, happiness, satisfaction, curiosity, fatigue,
and surprise; choose outfits; hold Idle; trigger the simulated completion
reaction; or run the repeating **room round trip**. That ~36-second sequence
writes, rises from the chair, walks continuously to the reading nook, rests for
12 seconds, stands, returns to the desk, and sits to write again. Choose “Stop
after return” to finish at the desk. Leave the route active for multi-minute
repetition review.

The motion remains experimental; the preview is not an implementation in the
app. Native Windows, fractional-scale, and high-DPI validation remain open.

## Files

- `sprites.mjs` — authored pixel assets: head, expression overlays, torso,
  legs, chair, accessories, shadows.
- `scene.mjs` — independent scene furniture and torso-local arm sprites/poses,
  including four across-page writing keys, contact/lift/return, and hang/rest.
- `compose.mjs` — desk and shared continuous room composition; chair-to-stand,
  nook settle, walking, and seat return use authored poses and stationary
  independent furniture. No general-purpose animation engine.
- `refinement-preview.html` — current compact-interface review surface.
- `render2.mjs` — 320×180 native stills for writing, expressions, transition,
  and route checkpoints.
- `render-motion-evidence.mjs` — writing, rise, displacement, and complete
  round-trip motion GIFs.
- `docs/art-direction/ferdinand-refinement.md` — current assessment, evidence,
  unresolved issues, and production approval gate.

## Reproduce

```
node experiments/ferdinand-authored/render2.mjs
node experiments/ferdinand-authored/render-motion-evidence.mjs
# serve repo root; open /experiments/ferdinand-authored/refinement-preview.html
```
