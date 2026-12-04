/* Deterministic scene renderer for Linux/CI validation (not Windows pixels).
 *
 * The whole Bram world is drawn in code, so Node can rasterize it exactly the
 * way the app does — no image assets are involved. Output PNGs land in
 * docs/scenes/ for review. They are Canvas renders, not screenshots of an
 * installed Windows build; visual acceptance still needs a native machine.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs', 'scenes');
fs.mkdirSync(OUT, { recursive: true });

import { Canvas, encodePNG } from './headless-canvas.mjs';
const { drawScene } = await import(pathToFileURL(path.join(ROOT, 'src/ui/scene.js')).href);
const { createSession, noteWriting, beginBreak } = await import(pathToFileURL(path.join(ROOT, 'src/core/activity.js')).href);
const { createRestTimer } = await import(pathToFileURL(path.join(ROOT, 'src/core/restTimer.js')).href);
const { getLocation, OUTFITS } = await import(pathToFileURL(path.join(ROOT, 'src/core/economy.js')).href);
const { drawBram } = await import(pathToFileURL(path.join(ROOT, 'src/ui/scene/bram.js')).href);
const { drawNook } = await import(pathToFileURL(path.join(ROOT, 'src/ui/scene/nook.js')).href);

const NOW = Date.parse('2026-12-02T15:00:00Z');
const sessions = {};
function baseState(room = 'nook', outfit = 'hoodie') {
  return {
    room, outfit, decorations: [], projects: [],
    furniture: getLocation(room).furniture,
    totalKeystrokes: 12500,
    restTimer: createRestTimer(),
    session: createSession(NOW, () => 0.5),
  };
}
function countColors(canvas) {
  const colors = new Set();
  for (let i = 0; i < canvas.data.length; i += 4) colors.add(`${canvas.data[i]},${canvas.data[i + 1]},${canvas.data[i + 2]},${canvas.data[i + 3]}`);
  return colors.size;
}
function render(name, state, time = NOW) {
  const canvas = new Canvas(320, 180);
  const ctx = canvas.getContext();
  drawScene(ctx, { ...state, now: time }, time);
  const colors = countColors(canvas);
  if (colors < 20) throw new Error(`${name}: scene has only ${colors} colors`);
  fs.writeFileSync(path.join(OUT, `${name}.png`), encodePNG(canvas));
  return { name, colors, data: canvas.data, width: canvas.width, height: canvas.height };
}
function renderFrame(name, frame, outfit = 'hoodie') {
  // Isolated Bram portrait for frame-by-frame review.
  const canvas = new Canvas(128, 80);
  const ctx = canvas.getContext();
  ctx.fillStyle = '#f2ecdd'; ctx.fillRect(0, 0, 128, 80);
  drawBram(ctx, { x: 64, feetY: 74, frame, outfit, time: NOW });
  fs.writeFileSync(path.join(OUT, `${name}.png`), encodePNG(canvas));
  return { name, colors: countColors(canvas), data: canvas.data, width: canvas.width, height: canvas.height };
}
/** Blit src into dst at (dx, dy) with integer scale, nearest neighbor. */
function blit(dst, src, dx, dy, scale = 1) {
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
    const si = (y * src.width + x) * 4;
    for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) {
      const tx = dx + x * scale + sx, ty = dy + y * scale + sy;
      if (tx < 0 || ty < 0 || tx >= dst.width || ty >= dst.height) continue;
      const ti = (ty * dst.width + tx) * 4;
      const a = src.data[si + 3] / 255;
      dst.data[ti] = Math.round(src.data[si] * a + dst.data[ti] * (1 - a));
      dst.data[ti + 1] = Math.round(src.data[si + 1] * a + dst.data[ti + 1] * (1 - a));
      dst.data[ti + 2] = Math.round(src.data[si + 2] * a + dst.data[ti + 2] * (1 - a));
      dst.data[ti + 3] = Math.min(255, dst.data[ti + 3] + src.data[si + 3]);
    }
  }
}

const made = [];
// Primary moments: one room, the whole loop readable at a glance.
const writingSession = createSession(NOW, () => 0.5);
sessions.writing = noteWriting(writingSession, { restTimer: createRestTimer(), furniture: getLocation('nook').furniture, room: 'nook' }, NOW, 24).session;
made.push(render('scene-writing', { ...baseState('nook'), session: sessions.writing }));
const restSession = createSession(NOW, () => 0.5);
const resting = beginBreak(restSession, { restTimer: createRestTimer(), furniture: getLocation('nook').furniture, room: 'nook' }, NOW);
made.push(render('scene-rest', { ...baseState('nook'), session: resting.session, restTimer: resting.restTimer }, NOW + 26000));
made.push(render('scene-idle', { ...baseState('nook'), decorations: ['mug', 'plant2'] }));
made.push(render('scene-celebrate-preview', { ...baseState('nook', 'tux'), publishedCount: 0 }));
// Bram, frame by frame.
for (const frame of ['idle', 'writing', 'greeting', 'think', 'stretch', 'drinking', 'reading', 'rest', 'celebrate', 'walk', 'walk2']) {
  made.push(renderFrame(`bram-${frame}`, frame));
}
// Seated writing cycle in sequence: the paw bobs on a 140 ms toggle, so
// these are two unique frames shown across two slots each — honest 2-frame animation.
[0, 140, 280, 420].forEach((offset, index) => {
  const canvas = new Canvas(128, 80);
  const ctx = canvas.getContext();
  ctx.fillStyle = '#f2ecdd'; ctx.fillRect(0, 0, 128, 80);
  drawBram(ctx, { x: 64, feetY: 74, frame: 'writing', outfit: 'hoodie', time: NOW + offset });
  fs.writeFileSync(path.join(OUT, `writing-seq-${index + 1}.png`), encodePNG(canvas));
  made.push({ name: `writing-seq-${index + 1}`, data: canvas.data, width: 128, height: 80 });
});
// Every outfit renders on the writing pose — no invisible or empty purchases.
const outfitCells = [];
for (const outfit of OUTFITS) {
  outfitCells.push(renderFrame(`outfit-${outfit.id}`, 'writing', outfit.id));
}
// Room palette/geometry check for all six locations.
for (const room of ['nook', 'cafe', 'library', 'garden', 'loft', 'cabin']) {
  made.push(render(`room-${room}`, baseState(room)));
}

// Contact sheet: 4x-scaled Bram frames, two rows.
const frames = made.filter(item => item.name.startsWith('bram-'));
const cols = Math.ceil(frames.length / 2);
const cw = 128 * 3, ch = 80 * 3;
const sheet = new Canvas(cw * cols, ch * 2);
{ // paper background
  const ctx = sheet.getContext();
  ctx.fillStyle = '#f2ecdd'; ctx.fillRect(0, 0, sheet.width, sheet.height);
}
frames.forEach((frame, index) => {
  blit(sheet, { data: frame.data, width: frame.width, height: frame.height }, (index % cols) * cw, Math.floor(index / cols) * ch, 3);
});
fs.writeFileSync(path.join(OUT, 'contact-sheet.png'), encodePNG(sheet));

// Outfit sheet: 2x grid of every writing pose outfit.
const ocols = Math.ceil(Math.sqrt(outfitCells.length * (128 / 80)));
const orows = Math.ceil(outfitCells.length / ocols);
const osheet = new Canvas(ocols * 128 * 2, orows * 80 * 2);
{ const ctx = osheet.getContext(); ctx.fillStyle = '#f2ecdd'; ctx.fillRect(0, 0, osheet.width, osheet.height); }
outfitCells.forEach((cell, index) => blit(osheet, cell, (index % ocols) * 128 * 2, Math.floor(index / ocols) * 80 * 2, 2));
fs.writeFileSync(path.join(OUT, 'outfit-sheet.png'), encodePNG(osheet));

// Relative benchmark for regression purposes (not a Windows FPS promise).
function benchmark(label, state, frames = 240) {
  const canvas = new Canvas(320, 180);
  const ctx = canvas.getContext();
  const start = process.hrtime.bigint();
  for (let i = 0; i < frames; i++) drawScene(ctx, { ...state, now: NOW + i * 16 }, NOW + i * 16);
  const elapsed = Number(process.hrtime.bigint() - start) / 1e6;
  return { scene: label, frames, totalMs: Math.round(elapsed * 100) / 100, frameMs: Math.round((elapsed / frames) * 1000) / 1000 };
}
const benchmarks = [
  benchmark('nook idle', baseState('nook')),
  benchmark('nook writing', { ...baseState('nook'), session: sessions.writing }),
  benchmark('nook rest', { ...baseState('nook'), restTimer: resting.restTimer, session: resting.session }),
  benchmark('cabin writing (darkest palette)', { ...baseState('cabin'), session: sessions.writing }),
];
fs.writeFileSync(path.join(ROOT, 'docs', 'performance.json'), JSON.stringify({
  note: 'Production drawScene calls in the headless rasterizer (Node). Use for relative regressions, not a promise of Windows FPS.',
  date: new Date().toISOString(),
  results: benchmarks,
}, null, 2) + '\n');
console.log(`Rendered ${made.length + 2} images to docs/scenes; benchmarks written to docs/performance.json`);
for (const b of benchmarks) console.log(`  ${b.scene}: ${b.frameMs} ms/frame`);
