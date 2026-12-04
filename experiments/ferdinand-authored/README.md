# Ferdinand — authored construction and refinement studies

These files are isolated, reversible experiments. The authored-pixel direction
is provisionally accepted; this character is **not** approved for production.
`src/`, gameplay, economy, and the production renderer remain untouched.

## Current preview

Serve the repository root and open:

```
/experiments/ferdinand-authored/refinement-preview.html
```

At 100% browser zoom the compact-interface canvas is 320×180 logical pixels.
Controls cover Writing, Idle, Walk, Sit, Stand; five expressions; and three
accessory combinations. It demonstrates local-space writing-arm poses,
independent manuscript-demo state, a subtle idle rhythm, continuous camera-
follow walking, and authored sit/stand transition drawings. The preview remains
experimental and needs native Windows / fractional-scale / high-DPI validation.

## Files

- `sprites.mjs` — authored pixel assets: head, expression overlays, torso,
  legs, chair, accessories, shadows.
- `scene.mjs` — independent desk/environment pieces and character-local arm
  pixel keyframes (stroke, lift, rest, hang).
- `compose.mjs` — independent layer composition for desk, standing, transition,
  and walk poses; integer offsets; no general-purpose animation engine.
- `refinement-preview.html` — current compact-interface milestone preview.
- `head-to-head.html` — earlier authored-vs-procedural construction comparison.
- `render2.mjs` — native PNG evidence; `render-motion-evidence.mjs` — motion GIFs
  including the no-teleport camera-follow walk loop.
- `docs/art-direction/ferdinand-refinement.md` — current work, evidence,
  limitations, validation boundaries, and approval gate.

## Reproduce

```
node experiments/ferdinand-authored/render2.mjs
node experiments/ferdinand-authored/render-motion-evidence.mjs
# serve repo root; open /experiments/ferdinand-authored/refinement-preview.html
```
