# Ferdinand — isolated experiment (not production)

Everything in this directory is a reversible art-direction study. It does not
import from `src/`, nothing in `src/` imports from it, and deleting this
directory changes nothing about the app. The production render path is
`src/ui/scene.js` + `src/ui/scene/*.js`.

## Reproduce the frames and GIFs

```
node experiments/ferdinand/render.mjs          # native 320×180 PNGs → out/
node experiments/ferdinand/render.mjs --zoom 4 # 4× inspection PNGs → out-zoom4x/
```

GIFs in `out/` were assembled from the native PNGs with nearest-neighbor
upscaling (`PIL`), ~125–260 ms/frame, infinite loop. They are previews of a
runtime that would select frames in JS — there is no sprite-sheet loader in the app.

## Interactive compact preview

`compact-preview.html` replicates the real compact companion shell
(`index.html`) with the experimental construction in its canvas, at 384 px
desktop width. ES modules require HTTP:

```
npx serve /home/user/LittleWriter        # then open /experiments/ferdinand/compact-preview.html
```

## What is deliberately unfinished

Face count (5), 6-frame walk upgrade, breath/ear-twitch idle, static room
(no day/night), no activity-model binding, no tests, no persistence of the
outfit slot. Wiring happens only after art-direction sign-off, per
`docs/art-direction/ferdinand-evaluation.md`.
