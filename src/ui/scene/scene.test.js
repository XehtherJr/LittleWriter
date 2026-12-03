/**
 * drawScene smoke tests: the production scene entry point, run against a
 * minimal fillRect-only Canvas stub. These assert structure (non-trivial
 * output, expected anchors respected, occlusion passes run) — they never
 * compare pixels, which would prove nothing about native rendering.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawScene } from '../scene.js';
import { drawBram } from './bram.js';
import { OUTFITS, getLocation } from '../../core/economy.js';
import { createSession, noteWriting, beginBreak, activityView } from '../../core/activity.js';
import { createRestTimer } from '../../core/restTimer.js';

class StubContext {
  constructor(w, h) { this.canvas = { width: w, height: h }; this.fillStyle = '#000'; this.imageSmoothingEnabled = true; this._fills = 0; }
  clearRect() {}
  fillRect(x, y, w, h) { if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) this._fills += 1; }
  save() {} restore() {} translate() {} scale() {} rotate() {}
  beginPath() {} closePath() {} moveTo() {} lineTo() {} arc() {} ellipse() {}
  fill() {} stroke() {} fillText() {} strokeRect() {}
}
class StubCanvas {
  constructor(w, h) { this.width = w; this.height = h; this._ctx = new StubContext(w, h); }
  getContext() { return this._ctx; }
}
const NOW = Date.parse('2026-12-02T15:00:00Z');
const stateFor = (room = 'nook', outfit = 'hoodie') => ({
  room, outfit, decorations: [], projects: [],
  furniture: getLocation(room).furniture,
  restTimer: createRestTimer(),
  session: createSession(NOW, () => 0.5),
  publishedCount: 3,
});
test('every room renders a non-trivial scene through production code', () => {
  for (const room of ['nook', 'cafe', 'library', 'garden', 'loft', 'cabin']) {
    const canvas = new StubCanvas(320, 180);
    const ctx = canvas.getContext();
    const seen = new Set();
    const origFill = ctx.fillRect.bind(ctx);
    ctx.fillRect = (x, y, w, h) => { seen.add(ctx.fillStyle); origFill(x, y, w, h); };
    assert.doesNotThrow(() => drawScene(ctx, { ...stateFor(room), now: NOW }, NOW));
    assert.ok(seen.size >= 12, `${room}: only ${seen.size} distinct fill colors — scene looks broken`);
  }
});

test('Bram renders every frame and every outfit without throwing or going blank', () => {
  for (const frame of ['idle', 'writing', 'greeting', 'think', 'stretch', 'drinking', 'reading', 'rest', 'celebrate', 'walk', 'walk2']) {
    const canvas = new StubCanvas(128, 80);
    const ctx = canvas.getContext();
    assert.doesNotThrow(() => drawBram(ctx, { x: 64, feetY: 74, frame, outfit: 'hoodie', time: NOW }), frame);
    assert.ok(ctx._fills > 40, `${frame}: only ${ctx._fills} fills — frame looks empty`);
  }
  for (const outfit of OUTFITS) {
    const canvas = new StubCanvas(128, 80);
    const ctx = canvas.getContext();
    assert.doesNotThrow(() => drawBram(ctx, { x: 64, feetY: 74, frame: 'writing', outfit: outfit.id, time: NOW }), outfit.id);
    assert.ok(ctx._fills > 40, `${outfit.id}: only ${ctx._fills} fills`);
  }
});

test('rest pose is held at every rest station during a break', () => {
  const base = stateFor('nook');
  const started = beginBreak(base.session, { restTimer: createRestTimer(), furniture: base.furniture, room: 'nook' }, NOW);
  const atFridge = activityView(started.session, { ...base, restTimer: started.restTimer }, NOW + 1600);
  const atCouch = activityView(started.session, { ...base, restTimer: started.restTimer }, NOW + 26000);
  assert.equal(atFridge.pose, 'rest');
  assert.equal(atCouch.pose, 'rest');
});

test('writing session keeps the typing pose at the desk', () => {
  const base = stateFor('nook');
  const session = noteWriting(base.session, { restTimer: base.restTimer, furniture: base.furniture, room: 'nook' }, NOW, 12).session;
  const view = activityView(session, base, NOW);
  assert.equal(view.pose, 'writing');
  assert.equal(view.atDesk, true);
});
