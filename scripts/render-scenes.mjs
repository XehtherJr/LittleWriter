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

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type, 'ascii');
  const body = Buffer.concat([name, data]);
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), 8 + data.length);
  return out;
}
function encodePNG(canvas) {
  const raw = Buffer.alloc((canvas.width * 4 + 1) * canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    const row = y * (canvas.width * 4 + 1);
    raw[row] = 0;
    Buffer.from(canvas.data.buffer, canvas.data.byteOffset + y * canvas.width * 4, canvas.width * 4).copy(raw, row + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(canvas.width, 0);
  ihdr.writeUInt32BE(canvas.height, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}
function color(value) {
  if (Array.isArray(value)) return value;
  const text = String(value || '#000').trim();
  let match = text.match(/^#([0-9a-f]{3})$/i);
  if (match) return [...match[1]].map(c => parseInt(c + c, 16)).concat(255);
  match = text.match(/^#([0-9a-f]{6})$/i);
  if (match) return [0, 2, 4].map(i => parseInt(match[1].slice(i, i + 2), 16)).concat(255);
  match = text.match(/^#([0-9a-f]{8})$/i);
  if (match) return [0, 2, 4].map(i => parseInt(match[1].slice(i, i + 2), 16)).concat(parseInt(match[1].slice(6, 8), 16));
  match = text.match(/^rgba?\(([^)]+)\)$/i);
  if (match) {
    const parts = match[1].split(',').map(part => part.trim());
    return [Number(parts[0]), Number(parts[1]), Number(parts[2]), parts[3] === undefined ? 255 : Math.round(Number(parts[3]) * 255)];
  }
  throw new Error(`Unsupported color ${value}`);
}
const identity = () => [1, 0, 0, 1, 0, 0];
const multiply = (m, n) => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];

class Context {
  constructor(canvas) {
    this.canvas = canvas;
    this.fillStyle = '#000';
    this.strokeStyle = '#000';
    this.lineWidth = 1;
    this.imageSmoothingEnabled = false;
    this.transform = identity();
    this.stack = [];
    this.clipRect = null;
    this.path = [];
  }
  save() { this.stack.push({ transform: [...this.transform], fillStyle: this.fillStyle, clip: this.clipRect }); }
  restore() { const state = this.stack.pop(); if (state) { this.transform = state.transform; this.fillStyle = state.fillStyle; this.clipRect = state.clip; } }
  translate(x, y) { this.transform = multiply(this.transform, [1, 0, 0, 1, x, y]); }
  scale(x, y) { this.transform = multiply(this.transform, [x, 0, 0, y, 0, 0]); }
  beginPath() { this.path = []; }
  rect(x, y, w, h) {
    const [a, b, c, d, e, f] = this.transform;
    const points = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([px, py]) => [a * px + c * py + e, b * px + d * py + f]);
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    this.path.push({ x: Math.min(...xs), y: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) });
  }
  clip() {
    for (const rect of this.path) {
      this.clipRect = this.clipRect ? {
        x: Math.max(this.clipRect.x, rect.x), y: Math.max(this.clipRect.y, rect.y),
        right: Math.min(this.clipRect.right, rect.right), bottom: Math.min(this.clipRect.bottom, rect.bottom),
      } : { ...rect };
    }
  }
  clearRect(x, y, w, h) {
    const [a, b, c, d, e, f] = this.transform;
    if (a === 1 && b === 0 && c === 0 && d === 1) {
      for (let py = Math.max(0, Math.round(y + f)); py < Math.min(this.canvas.height, Math.round(y + f + h)); py++) {
        this.canvas.data.fill(0, py * this.canvas.width * 4 + Math.max(0, Math.round(x + e)) * 4, py * this.canvas.width * 4 + Math.min(this.canvas.width, Math.round(x + e + w)) * 4);
      }
    }
  }
  _clip(x, y) {
    const clip = this.clipRect;
    return !clip || (x >= clip.x && x < clip.right && y >= clip.y && y < clip.bottom);
  }
  fillRect(x, y, w, h, fill) {
    const rgba = color(fill ?? this.fillStyle);
    const [a, b, c, d, e, f] = this.transform;
    const corners = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([px, py]) => [a * px + c * py + e, b * px + d * py + f]);
    const minX = Math.max(0, Math.floor(Math.min(...corners.map(p => p[0]))));
    const maxX = Math.min(this.canvas.width, Math.ceil(Math.max(...corners.map(p => p[0]))));
    const minY = Math.max(0, Math.floor(Math.min(...corners.map(p => p[1]))));
    const maxY = Math.min(this.canvas.height, Math.ceil(Math.max(...corners.map(p => p[1]))));
    const alpha = rgba[3] / 255;
    for (let py = minY; py < maxY; py++) for (let px = minX; px < maxX; px++) {
      if (!this._clip(px, py)) continue;
      const index = (py * this.canvas.width + px) * 4;
      const data = this.canvas.data;
      data[index] = Math.round(rgba[0] * alpha + data[index] * (1 - alpha));
      data[index + 1] = Math.round(rgba[1] * alpha + data[index + 1] * (1 - alpha));
      data[index + 2] = Math.round(rgba[2] * alpha + data[index + 2] * (1 - alpha));
      data[index + 3] = Math.round(255 * alpha + data[index + 3] * (1 - alpha));
    }
  }
  strokeRect(x, y, w, h) {
    const lw = Math.max(1, Math.round(this.lineWidth));
    this.fillRect(x, y, w, lw); this.fillRect(x, y + h - lw, w, lw);
    this.fillRect(x, y, lw, h); this.fillRect(x + w - lw, y, lw, h);
  }
  fillText() {} // headless rasterizer draws no type; cover typography is reviewed in-app
  measureText() { return { width: 10 }; }
  getImageData(x, y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray(this.canvas.data) }; }
  putImageData(image) { this.canvas.data.set(image.data); }
}
class Canvas {
  constructor(width = 320, height = 180) { this._context = new Context(this); this.width = width; this.height = height; }
  set width(value) { this._width = value; this.data = new Uint8ClampedArray(this._width * this._height * 4); }
  get width() { return this._width; }
  set height(value) { this._height = value; this.data = new Uint8ClampedArray(this._width * this._height * 4); }
  get height() { return this._height; }
  getContext() { return this._context; }
}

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
