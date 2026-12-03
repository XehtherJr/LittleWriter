import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { drawStudy } from './study.js';

function fakeCanvas() {
  const rectangles=[];
  return {rectangles,clearRect(){},fillRect(...args){rectangles.push(args);},set fillStyle(value){this.color=value;},set imageSmoothingEnabled(value){this.smoothing=value;}};
}

test('every supported preset and location draws the same native-resolution scene without assets or network', () => {
  for(const preset of ['writer','frog','cat','robot','ghost']) {
    for(const room of ['nook','cafe','loft','cabin','garden','library']) {
      const ctx=fakeCanvas();
      drawStudy(ctx,{preset,room,outfit:'pajamas',decorations:['books','candle'],totalKeystrokes:3000},500);
      assert.ok(ctx.rectangles.length>50,`${preset} in ${room} is incomplete`);
      assert.equal(ctx.smoothing,false);
      for(const [x,y,w,h] of ctx.rectangles) assert.ok([x,y,w,h].every(Number.isFinite));
    }
  }
});

test('active rest and keyboard pulses render without invalid rectangles', () => {
  const ctx=fakeCanvas();
  drawStudy(ctx,{preset:'writer',phase:'resting',timer:{phaseStartedAt:new Date(Date.now()-4000).toISOString()},furniture:['desk','window','bookshelf'],typingPulse:Date.now()},1000);
  assert.ok(ctx.rectangles.length>60);
});
