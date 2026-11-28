// One scene entry point shared by the corner window, Buddy's Room and setup.
import { drawIllustrated } from './scene/illustrated.js';
import { drawStudy } from './scene/study.js';
export function drawScene(ctx,state={},time=performance.now()) {
  if(!drawIllustrated(ctx,state,time))drawStudy(ctx,state,time);
}
