# Ferdinand character refinement — milestone 1

**Status:** experimental, isolated, and not a production-art approval. The authored-pixel direction is provisionally accepted; this particular artwork and motion are still under review. `src/`, gameplay, economy, and the production Canvas renderer were not changed.

## Preview

Open [`experiments/ferdinand-authored/refinement-preview.html`](../../experiments/ferdinand-authored/refinement-preview.html) at browser zoom 100%. It presents one compact LittleWriter interface with a native **320 × 180** canvas. Use the controls to inspect:

- **Writing**, quiet **Idle**, **Walk**, **Sit**, and **Stand**; Sit/Stand activity changes play the four existing authored rise/settle drawings rather than interpolating a pose engine.
- **Concentration, Happiness, Curiosity, Fatigue, and Surprise** overlays in the live compact scene. Clicking an expression holds a reaction briefly so it can be judged at 1×.
- **Bowtie**, **Cap + bowtie**, and **Scarf + glasses** through writing, rest, transition, and travel drawing paths.

Native-size stills are regenerable in `experiments/ferdinand-authored/out/`: `write-*.png`, `rise-*.png`, `stand.png`, `walk-*.png`, and `refine-face-{focused,happy,curious,fatigue,surprise}.png`. Updated motion files include `study-writing-authored.gif`, `study-rise.gif`, the older displaced `study-walk.gif` strip, and `refinement-walk-loop.gif`. The strip remains useful for seeing authored foot poses; the new loop is the no-teleport check.

## Refinement work in this cut

### Writing contact and local-space anatomy

The remaining writing-arm keys now live in **torso-local coordinates** in `scene.mjs` and are translated with the torso origin by `compose.mjs`. The writing poses explicitly author elbow/forearm runs, wrist/hand clusters, pen pixels, and nib positions for left stroke, right stroke, lift, rest, and hang. Both down-stroke nibs land at local y=38, corresponding to scene row y=120 over the notebook; the lift pose raises the nib to y=31. Furniture remains separate: chair, desk, paper, and inkwell are drawn as scene layers, never baked into the character pose.

The stills show contact and clearance, not yet a production-quality hand. The grip remains mitten-like at 1×; no native Windows pen-tip/display test has been made. Treat the gesture as a refinement candidate, not a finished writing performance.

### Expression range at native size

The five requested expressions have differentiated authored overlays: lowered/gathered concentration brows, a closed-eye broad smile, asymmetric lifted-brow curiosity, uneven heavy lids for fatigue, and high brows/wide eyes/round mouth for surprise. The assets are in `sprites.mjs`; PNG stills show the whole 320×180 compact scene rather than only a magnified face.

At 1×, the brow/eye changes are more legible than before, but the 30×24 head leaves little room for mouth design. Happiness and fatigue are the weakest distinctions in the full scene; the 10× face sheet is useful for craft inspection, not proof of native-size readability. Native-size human review remains necessary.

### Idle and motion

- Idle uses a held, one-pixel breath offset and two infrequent blinks in a 4.2-second cycle. It is intentionally quiet, but a longer dwell is needed to judge whether the cadence feels repetitive.
- The compact preview's walk keeps Ferdinand at a camera-follow position while the wall and floor-plank joints scroll continuously. The 4-frame authored gait advances without sending the character back to a start coordinate. `refinement-walk-loop.gif` is generated from that camera-follow composition. This is a continuous loop demonstration, not a tested route through a production room; departure, arrival, obstacles, and interaction with furniture remain unresolved.
- Sit/Stand controls use four authored transition drawings in sequence at 210 ms per drawing. The transition sample demonstrates posture change, but staging still cuts between the desk room and the plain travel wall. It does not yet show a polished room-to-room or desk-to-walk handoff.

### Customization and progress separation

The accessory controls select independent overlays. Their layer data is passed to seated, standing, transition, and walk composers rather than repainted into keyframes. The compact preview is a visual check, not a full outfit compatibility matrix; all future outfit/color variants still need review against every relevant head and pose.

The preview's word count is explicitly simulated demo data. It updates on its own timer; paper ticks are derived from that word state, **not** from the writing-frame index. No words, marks, page progression, or output are baked into sprite assets. This preserves the boundary needed for real manuscript progression to remain gameplay/state data.

## Rendering and validation boundaries

- Canvas stage: 320×180 logical pixels, CSS pixelated rendering, animation on the existing Canvas-style drawing path in this isolated experiment.
- Regenerate native stills: `node experiments/ferdinand-authored/render2.mjs`.
- Regenerate motion GIFs: `node experiments/ferdinand-authored/render-motion-evidence.mjs` (Pillow required).
- Full repository unit suite: **162/162 passed** on this cut. These tests cover existing app behavior; they do not score artistic quality.
- **Not tested:** native Windows/Electron rendering, fractional scaling, 4K/high-DPI displays, Windows font/window behavior, or hardware-specific pixel interpolation. A Linux-side 1× canvas study is not evidence for those environments.

## Still open / do not call finished

Review priority is **expressive quality, not animation quantity**. Do not add frames merely to make the character appear busier.

1. Rework the hand/grip and pen arc until it reads naturally at 1×, including deliberate stroke direction, nib pressure/contact, and lifts that are neither too small nor too large. Add an occasional head dip toward the notebook and subtle torso support only if they strengthen the act of writing.
2. Revisit concentration, satisfaction/happiness, curiosity, and fatigue at the compact size. They must remain recognizable in the 320×180 scene without exaggerated facial features; test more than one accessory combination and actual target monitor scales.
3. Observe idle for several minutes; vary the breath/blink cadence only if the current held rhythm attracts attention.
4. Add a believable spatial walk-in/walk-out path and reconcile the scrolling travel stage with the fixed desk room. The seamless camera-follow loop solves the start-position snap in this preview, not full production locomotion.
5. Refine transitions around clear weight shifts, foot movement, and settling into the new posture. Keep furniture independent and present; verify chair/desk overlap, floor contact, accessories, and silhouette throughout. The current staging cut is not finished.
6. Validate accessories over the whole relevant pose/outfit matrix; current examples are samples, not exhaustive compatibility proof.
7. Test on native Windows and representative fractional/high-DPI configurations. This cannot be claimed from the current environment.

## Boundary and approval gate

This milestone stays under `experiments/ferdinand-authored/` with evidence and docs. There is no new engine, no asset migration into `src/`, no production Canvas integration, and no gameplay/economy edit. **Production integration remains a separate gate and requires the user's explicit approval after review of this refinement preview.** Passing tests and complete render files do not constitute that approval or establish finished art.
