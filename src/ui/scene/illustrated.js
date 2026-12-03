import { activityView } from '../../core/activity.js';
import { roomAnchors } from './timeline.js';
import { drawLegacyCompanion } from './study.js';
import { drawRearProps, drawFrontProps } from './props.js';
import { contactY, faceFor } from './motion.js';
import { loadImage, assetReady } from './assets.js';

const backgrounds = {
  nook: 'room-nook.png', cafe: 'room-cafe.png', library: 'room-library.png',
  cabin: 'room-cabin.png', loft: 'room-loft.png', garden: 'room-garden.png',
};
const portraits = {
  writer: { idle: 'buddy-sprite.png', walk: 'buddy-walk.png', walk2: 'poses/writer-walk2.png', writing: 'poses/writer-writing.png', greeting: 'poses/writer-greeting.png', reading: 'poses/writer-reading.png', drinking: 'poses/writer-drinking.png', rest: 'poses/writer-rest.png', stretch: 'poses/writer-stretch.png' },
  frog: { idle: 'buddy-frog.png', walk: 'buddy-frog-walk.png', walk2: 'poses/frog-walk2.png', writing: 'poses/frog-writing.png', greeting: 'poses/frog-greeting.png', reading: 'poses/frog-reading.png', drinking: 'poses/frog-drinking.png', rest: 'poses/frog-rest.png', stretch: 'poses/frog-stretch.png' },
  juniper: { idle: 'buddy-juniper.png', walk: 'buddy-juniper-walk.png', walk2: 'poses/juniper-walk2.png', writing: 'poses/juniper-writing.png', greeting: 'poses/juniper-greeting.png', reading: 'poses/juniper-reading.png', drinking: 'poses/juniper-drinking.png', rest: 'poses/juniper-rest.png' },
};

// The near desk panel is repainted after the character. It starts below the
// hands so the writing surface and pen remain visible, while legs stay behind
// the furniture. Coordinates were checked against each 320x180 room.
const occlusion = {
  nook: [49, 132, 88, 27], cafe: [80, 132, 87, 26], library: [58, 132, 112, 32],
  cabin: [50, 132, 104, 27], loft: [43, 132, 108, 34], garden: [90, 132, 76, 28],
};

const roomImages = Object.fromEntries(Object.entries(backgrounds).map(([id, file]) => [id, loadImage(file)]));
const sprites = Object.fromEntries(Object.entries(portraits).map(([id, poses]) =>
  [id, Object.fromEntries(Object.entries(poses).map(([pose, file]) => [pose, loadImage(file)]))]));
const clothingMasks = Object.fromEntries(Object.entries(portraits).map(([id, poses]) =>
  [id, Object.fromEntries(Object.keys(poses).map(pose => [pose, loadImage(`masks/${id}/${pose}.png`)]))]));

const palettes = {
  pajamas: [167, 104, 82], scarf: [154, 91, 72], cap: [92, 120, 145], beanie: [145, 95, 91],
  sweater: [180, 153, 112], overalls: [88, 119, 151], apron: [182, 162, 128], tux: [52, 57, 61],
  suit: [78, 76, 84], dress: [150, 112, 139], onesie: [94, 142, 107], labcoat: [211, 205, 186],
  astronaut: [176, 191, 192], wizard: [107, 91, 137], crown: [164, 142, 82],
};
const tinted = new Map();

function dressedArt(art, preset, outfit, pose) {
  const target = palettes[outfit];
  const mask = clothingMasks[preset]?.[pose];
  if (!target || !assetReady(art) || !assetReady(mask) || typeof document === 'undefined') return art?.image || art;
  const key = `${preset}/${outfit}/${pose}`;
  if (tinted.has(key)) return tinted.get(key);
  const source = art.image;
  const c = document.createElement('canvas');
  c.width = source.naturalWidth;
  c.height = source.naturalHeight;
  const context = c.getContext('2d', { willReadFrequently: true });
  context.drawImage(source, 0, 0);
  const frame = context.getImageData(0, 0, c.width, c.height);
  const data = frame.data;
  const m = document.createElement('canvas');
  m.width = c.width;
  m.height = c.height;
  const mc = m.getContext('2d', { willReadFrequently: true });
  mc.drawImage(mask.image, 0, 0);
  const maskData = mc.getImageData(0, 0, c.width, c.height).data;
  for (let k = 0; k < data.length; k += 4) {
    if (data[k + 3] < 180 || maskData[k] < 128) continue;
    const shade = (data[k] + data[k + 1] + data[k + 2]) / 360;
    for (let i = 0; i < 3; i++) data[k + i] = Math.max(0, Math.min(255, Math.round(target[i] * shade)));
  }
  context.putImageData(frame, 0, 0);
  tinted.set(key, c);
  return c;
}

export const sceneClock = (state, fallback = Date.now()) =>
  Number.isFinite(state?.now) ? state.now : fallback;

const box = (c, x, y, w, h, color) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
};

/** The writing tool is part of the scene, not a detached hand rectangle. */
function drawDeskProp(ctx, state, view, time) {
  if (!view.atDesk || view.onBreak || view.overdue) return;
  const home = roomAnchors(state.room).desk;
  const pose = view.pose;
  if (pose === 'reading') {
    box(ctx, home - 14, 124, 14, 8, '#f5efdf');
    box(ctx, home + 1, 124, 14, 8, '#e7dcc4');
    box(ctx, home - 1, 124, 2, 8, '#82634d');
    box(ctx, home - 11, 127, 8, 1, '#677f90');
    box(ctx, home + 4, 127, 8, 1, '#677f90');
    return;
  }
  if (pose === 'drinking') {
    box(ctx, home + 10, 121, 8, 8, '#574d40');
    box(ctx, home + 11, 122, 6, 5, '#e7dcc4');
    box(ctx, home + 18, 123, 3, 4, '#695849');
    box(ctx, home + 12, 122, 4, 1, '#80654f');
    return;
  }
  if (pose === 'stretch' || pose === 'greeting') return;
  // Notebook and pen: the companion writes by hand. The pen travels a few
  // pixels while typing; the hand and arm come from the authored pose.
  box(ctx, home - 13, 125, 28, 8, '#383e35');
  box(ctx, home - 12, 125, 26, 6, '#f5efdf');
  box(ctx, home - 1, 125, 1, 6, '#d8cdb4');
  box(ctx, home - 9, 127, 7, 1, '#aab79c');
  box(ctx, home + 3, 127, 7, 1, '#aab79c');
  if (view.typing) {
    const penX = home + 5 + Math.round(Math.sin(time / 95) * 2);
    box(ctx, penX, 122, 2, 7, '#383e35');
    box(ctx, penX, 122, 2, 2, '#a76852');
  } else {
    box(ctx, home + 8, 124, 2, 6, '#383e35');
  }
}

/** Draws only when a matching original room and character are fully loaded. */
export function drawIllustrated(ctx, state = {}, time = performance.now()) {
  const room = roomImages[state.room];
  const pair = sprites[state.preset];
  if (!assetReady(room)) return false;
  // `state.now` lets the deterministic scene harness render the exact same
  // instant the activity model was given. The live app leaves it unset and
  // uses the wall clock.
  const now = sceneClock(state);
  const home = roomAnchors(state.room).desk;
  const view = activityView(state.session, state, now);
  const journey = view.journey;
  const x = Math.max(22, Math.min(298, journey.x));
  ctx.clearRect(0, 0, 320, 180);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(room.image, 0, 0, 320, 180);
  const night = new Date(now).getHours() >= 19 || new Date(now).getHours() < 6;
  drawRearProps(ctx, state);

  if (!pair || !assetReady(pair.idle) || !assetReady(pair.walk)) {
    drawLegacyCompanion(ctx, { ...state, station: journey.station }, x, 154, journey.phase, time, home);
    const [mx, my, mw, mh] = occlusion[state.room] || occlusion.nook;
    ctx.save();
    ctx.beginPath();
    ctx.rect(mx, my, mw, mh);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(room.image, 0, 0, 320, 180);
    ctx.restore();
    drawFrontProps(ctx, state);
    if (night) box(ctx, 0, 0, 320, 180, 'rgba(42,55,79,.14)');
    return true;
  }

  const pose = view.pose === 'stretch' && !pair.stretch ? 'idle' : view.pose;
  const baseRecord = assetReady(pair[pose]) ? pair[pose] : pair.idle;
  const art = dressedArt(baseRecord, state.preset, state.outfit, pose);
  const seated = ['idle', 'writing', 'reading', 'drinking', 'rest'].includes(pose);
  const h = state.preset === 'frog' ? (seated ? 65 : 72) : 75;
  const source = baseRecord.image;
  const w = Math.round(h * source.naturalWidth / source.naturalHeight);
  const ground = contactY(state.room, journey.station, journey.phase);
  const foot = journey.phase === 'travel' && (journey.from === home || journey.to === home)
    ? Math.round(145 + (ground - 145) * Math.min(1, Math.abs(x - home) / 12))
    : view.atDesk ? 145 : ground;
  const shadowY = view.atDesk ? 154 : Math.min(171, foot + 1);
  box(ctx, x - 13, shadowY, 26, 2, 'rgba(28,23,20,.25)');
  box(ctx, x - 9, shadowY - 1, 18, 1, 'rgba(28,23,20,.18)');
  ctx.imageSmoothingEnabled = false;
  if (faceFor(journey, home) === 'left' && !view.atDesk) {
    ctx.save();
    ctx.translate(Math.round(x), 0);
    ctx.scale(-1, 1);
    ctx.drawImage(art, -Math.round(w / 2), Math.round(foot - h), w, h);
    ctx.restore();
  } else {
    ctx.drawImage(art, Math.round(x - w / 2), Math.round(foot - h), w, h);
  }
  const [mx, my, mw, mh] = occlusion[state.room] || occlusion.nook;
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, mw, mh);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(room.image, 0, 0, 320, 180);
  ctx.restore();
  ctx.imageSmoothingEnabled = false;
  drawDeskProp(ctx, state, view, time);
  drawFrontProps(ctx, state);
  if (state.outfit === 'cap' || state.outfit === 'beanie') box(ctx, x - 13, foot - h + 4, 26, 4, state.outfit === 'cap' ? '#677f90' : '#a76852');
  if (state.outfit === 'crown') box(ctx, x - 11, foot - h + 4, 22, 3, '#e6c37e');
  if (night) box(ctx, 0, 0, 320, 180, 'rgba(42,55,79,.14)');
  return true;
}