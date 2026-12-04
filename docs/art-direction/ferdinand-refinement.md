# Ferdinand character refinement — continuous room pass

**Status:** isolated, experimental work in the authored-pixel direction. The direction is provisionally accepted; Ferdinand is **not** production-ready. No `src/`, gameplay, economy, manuscript-progression, privacy, or production Canvas changes were made.

## Preview and review controls

Open [`experiments/ferdinand-authored/refinement-preview.html`](../../experiments/ferdinand-authored/refinement-preview.html) at browser zoom 100%. It holds a 320×180 canvas at 320 CSS pixels on desktop. The preview offers:

- Continuous writing, manual long-running idle, and authored stand/sit controls.
- Expression comparisons for concentration, happiness, satisfaction, curiosity, fatigue, and surprise.
- Independent accessory selections: bowtie, cap + bowtie, scarf + glasses.
- A simulated “Complete manuscript” action that demonstrates the satisfaction reaction without tying manuscript state to animation.
- A repeating, approximately **36-second full room round trip**: writing → rise/step clear of desk → continuous walk to the reading chair → 12-second break → stand → continuous return → sit and resume writing. “Stop after return” completes the current route and leaves Ferdinand at the desk. Leave it running for several minutes to evaluate repeated behavior.

The animation/GIF evidence is regenerable under `experiments/ferdinand-authored/out/`: writing keyframes, six desk-exit poses, expression stills, route checkpoints, `refinement-walk-loop.gif`, and `refinement-roundtrip.gif`. Static stills and passing tests do not establish artistic success; the route still needs human review in the live compact interface.

## What changed in this pass

### Writing should read as a performance, not arm-position cycling

The writing arm remains in torso-local pixel coordinates. It now uses distinct authored forearm/wrist keys (`writeA` through `writeD`) that carry the nib rightward across a short, visible notebook line, followed by a seven-pixel nib lift, a raised return, and a second lower line. The downstroke nib coordinates are local `(46,38)`, `(50,38)`, `(54,38)`, `(58,38)`; with the torso at `(109,82)`, these map to scene rows `(155,120)` through `(167,120)` on the page. The second line uses scene row 119. Pen contact and return/lift pixels remain in the drawing itself, not in manuscript output.

The grip has separate authored paw, crease, thumb, and highlight pixels. Head aim dips one pixel during contact, and there is one small torso-forward support pose at the end of a phrase—not a whole-torso bob on every stroke. The first interaction pass is stronger, but fingers remain very small at 1× and the exact grip, wrist flex, pressure, and pen arc still need inspection. It is not yet safe to call the act of writing convincing.

### A single personality across work, completion, and rest

Happiness and fatigue were adjusted with small eye/brow/ear/mouth differences plus a one-pixel posture nudge; the intent is readable mood without oversized features. Satisfaction is distinct from a broad happy reaction. The routine defaults to focused while writing, curiosity at a transition, fatigue on arriving at a break, satisfaction as the break settles, and focused/open on returning. A simulated completion event invokes satisfaction. This is a coherent proposed arc, not a claim that every expression is now clearly readable in the full 320×180 scene. Happiness/fatigue remain the most important expression comparison for human review.

### Chair-to-standing transition and a real in-room route

The room view now continues in world coordinates beyond the desk. Desk, chair, nook chair, and side table are stationary scene geometry; character poses are separately composed above or behind their depth edges. Six desk-exit drawings show weight shift, knees/feet changing from seated to diagonal/contact poses, emergence into the foreground, and a settled stance. Four nook-settle drawings handle sitting/rising at the destination. The exact same floor and wall continue during camera-follow travel; after the break, Ferdinand walks back through that same space and re-enters the desk sitting sequence. The short side table is a functional break prop; extra wall decoration and a path rug were deliberately omitted.

The new route addresses the earlier unrelated-scene switch and treadmill-only walk. It is still a straight, one-axis test path; it does not yet demonstrate obstacles, branching navigation, interaction with other objects, or a longer in-room walk. The transitions are authored pose selections and a fixed route timeline—not a new animation/navigation engine.

## State boundaries and customization

Paper ticks are derived from the preview's simulated word-count state, which updates on its own timer. The writing-frame index neither advances manuscript state nor emits page content. No manuscript marks, completion state, or output are baked into sprites. The application's real manuscript progression, economy, and privacy behavior are untouched.

Accessory choices are passed through writing, idle, each transition frame, walking, nook rest, and return; furniture remains outside every character layer. The current three combinations are sample compatibility coverage, not an exhaustive outfit/head/pose matrix.

## Evidence and validation boundaries

- Native render stage: 320×180 logical pixels, one CSS pixel per canvas pixel at desktop browser zoom 100%, image smoothing disabled.
- Regenerate stills: `node experiments/ferdinand-authored/render2.mjs`.
- Regenerate GIFs: `node experiments/ferdinand-authored/render-motion-evidence.mjs` (Pillow required).
- Repository tests: **162/162 pass**; these tests verify existing software behavior, not the appeal of the character.
- The repeating route is available for several minutes of manual browser review, but an automated multi-minute visual judgment is not claimed.
- **Not tested:** native Windows/Electron rendering, fractional display scaling, 4K/high-DPI hardware interpolation, or Windows window behavior. These need a separate on-device pass.

## Remaining priorities

1. Inspect the pen grip and arm at native size; improve finger wrap, wrist response, pressure, nib contact, and lift only where the gesture becomes more convincing.
2. Judge happiness and fatigue in the full 320×180 scene; adjust the eyes/brows/ears/mouth/posture subtly if they still collapse into one another.
3. Watch repeated cycles for several minutes: writing, quiet idle, completion/satisfaction, fatigue/rest, and return-to-work personality should feel like one character, not a list of poses.
4. Refine weight transfer and foot placement in both chair transitions. Review the start/end positions at the chair and desk, not only single keyframes.
5. Extend the room path only if the simple desk-to-nook route exposes a real interaction need; do not add frames or environmental decoration for their own sake.
6. Complete accessory compatibility review and native Windows/fractional/high-DPI validation.

## Production gate

No assets have been migrated into `src/`; no production code or systems have changed. **Production integration remains a separate gate requiring explicit user approval after reviewing this preview.** Passing tests and finished files are not approval, and this character is not declared finished.
