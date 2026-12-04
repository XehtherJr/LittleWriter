/**
 * One scene entry point shared by every surface. All art is authored in code:
 * the room is drawn, then Bram, then a subtle night ink. No image assets, no
 * network, fully deterministic given the same inputs.
 */
import { activityView } from '../core/activity.js';
import { drawBram } from './scene/bram.js';
import { drawNook, drawDeskFront } from './scene/nook.js';

export const sceneClock = (state, fallback = Date.now()) =>
  Number.isFinite(state?.now) ? state.now : fallback;
const box = (c, x, y, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

const POSE_FRAME = {
  writing: 'writing', reading: 'reading', drinking: 'drinking', rest: 'rest',
  think: 'think', stretch: 'stretch', greeting: 'greeting', celebrate: 'celebrate',
  walk: 'walk', walk2: 'walk2', travel: 'walk', idle: 'idle', sleep: 'sleep',
};

export function drawScene(ctx, state = {}, time = performance.now()) {
  const now = sceneClock(state);
  ctx.clearRect(0, 0, 320, 180);
  ctx.imageSmoothingEnabled = false;
  const view = activityView(state.session, state, now);
  const journey = view.journey;
  const x = Math.max(30, Math.min(290, journey.x));
  const night = new Date(now).getHours() >= 19 || new Date(now).getHours() < 6;
  const publishedCount = Number.isFinite(state.publishedCount) ? state.publishedCount
    : (state.projects || []).filter(p => p.status === 'published').length;
  drawNook(ctx, { room: state.room || 'nook', decorations: state.decorations || [], publishedCount, night });

  // Contact shadow, then Bram. Travel faces the direction of travel; at the
  // desk he faces his notebook (right).
  const traveling = journey.phase === 'travel';
  const facing = traveling ? (journey.to >= journey.from ? 1 : -1) : 1;
  const onCouch = journey.station === 'couch' && journey.phase !== 'travel';
  const feetY = onCouch ? 140 : 158; // couch seat height; otherwise floor
  box(ctx, x - 13, feetY + 3, 26, 2, 'rgba(28,23,20,.22)');
  box(ctx, x - 9, feetY + 1, 18, 1, 'rgba(28,23,20,.16)');
  const frame = POSE_FRAME[view.pose] || 'idle';
  const cx = Math.round(x);
  if (facing === -1) {
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
    drawBram(ctx, { x: 0, feetY, frame, outfit: state.outfit, time });
    ctx.restore();
  } else {
    drawBram(ctx, { x: cx, feetY, frame, outfit: state.outfit, time });
  }
  if (journey.phase === 'idle' || (journey.station === 'desk' && journey.phase !== 'travel')) drawDeskFront(ctx);
  if (night) {
    ctx.fillStyle = 'rgba(30,38,56,.16)';
    ctx.fillRect(0, 0, 320, 180);
  }
}
