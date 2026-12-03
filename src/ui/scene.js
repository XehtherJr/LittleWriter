// One scene entry point shared by the corner window, Buddy's Room and setup.
import { drawIllustrated } from './scene/illustrated.js';
import { drawStudy } from './scene/study.js';

export { assetReport, onAssetsChanged, requiredAssetNames } from './scene/assets.js';

/** Returns true when the illustrated scene drew, false when the intentional
 * procedural fallback was used. Callers can surface that distinction. */
export function drawScene(ctx, state = {}, time = performance.now()) {
  if (drawIllustrated(ctx, state, time)) return true;
  drawStudy(ctx, state, time);
  return false;
}