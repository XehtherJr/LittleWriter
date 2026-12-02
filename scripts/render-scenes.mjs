/* Deterministic Canvas scene renderer for Linux/CI validation.
 *
 * The real renderer uses browser Canvas and Image. This script provides small
 * compatible implementations backed by the repository's PNGs, so the exact
 * production scene code can be exercised and inspected without claiming to be
 * a native Windows screenshot. Output is intentionally local and reviewable.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSET_ROOT = path.join(ROOT, 'assets');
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

export function encodePNG(canvas) {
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

function paeth(a, b, c) {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

export function decodePNG(file) {
  const bytes = fs.readFileSync(file);
  if (bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error(`${file} is not a PNG`);
  let offset = 8, ihdr, compressed = [];
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.subarray(offset + 4, offset + 8).toString('ascii');
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') ihdr = { width: data.readUInt32BE(0), height: data.readUInt32BE(4), depth: data[8], color: data[9], interlace: data[12] };
    if (type === 'IDAT') compressed.push(data);
    if (type === 'IEND') break;
    offset += length + 12;
  }
  if (!ihdr || ihdr.depth !== 8 || ihdr.interlace !== 0 || ![0, 2, 4, 6].includes(ihdr.color)) {
    throw new Error(`Unsupported PNG format in ${file}: ${JSON.stringify(ihdr)}`);
  }
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[ihdr.color];
  const { width, height } = ihdr;
  const stride = width * channels;
  const source = zlib.inflateSync(Buffer.concat(compressed));
  const raw = Buffer.alloc(stride * height);
  let input = 0;
  for (let y = 0; y < height; y++) {
    const filter = source[input++];
    const row = y * stride;
    const previous = row - stride;
    for (let x = 0; x < stride; x++) {
      const value = source[input++];
      const left = x >= channels ? raw[row + x - channels] : 0;
      const up = y ? raw[previous + x] : 0;
      const upLeft = y && x >= channels ? raw[previous + x - channels] : 0;
      let decoded;
      if (filter === 0) decoded = value;
      else if (filter === 1) decoded = value + left;
      else if (filter === 2) decoded = value + up;
      else if (filter === 3) decoded = value + Math.floor((left + up) / 2);
      else if (filter === 4) decoded = value + paeth(left, up, upLeft);
      else throw new Error(`Unknown PNG filter ${filter}`);
      raw[row + x] = decoded & 255;
    }
  }
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0, p = 0; i < width * height; i++) {
    if (ihdr.color === 6) {
      data[p++] = raw[i * 4]; data[p++] = raw[i * 4 + 1]; data[p++] = raw[i * 4 + 2]; data[p++] = raw[i * 4 + 3];
    } else if (ihdr.color === 2) {
      data[p++] = raw[i * 3]; data[p++] = raw[i * 3 + 1]; data[p++] = raw[i * 3 + 2]; data[p++] = 255;
    } else if (ihdr.color === 0) {
      data[p++] = data[p++] = data[p++] = raw[i]; data[p++] = 255;
    } else {
      data[p++] = data[p++] = data[p++] = raw[i * 2]; data[p++] = raw[i * 2 + 1];
    }
  }
  return { width, height, naturalWidth: width, naturalHeight: height, data };
}

function color(value) {
  if (Array.isArray(value)) return value;
  const text = String(value || '#000').trim();
  let match = text.match(/^#([0-9a-f]{3})$/i);
  if (match) return [...match[1]].map(c => parseInt(c + c, 16)).concat(255);
  match = text.match(/^#([0-9a-f]{6})$/i);
  if (match) return [0, 2, 4].map(i => parseInt(match[1].slice(i, i + 2), 16)).concat(255);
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
const invert = m => {
  const det = m[0] * m[3] - m[1] * m[2];
  return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det,
    (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det];
};

class Context {
  constructor(canvas) {
    this.canvas = canvas;
    this.fillStyle = '#000';
    this.imageSmoothingEnabled = false;
    this.transform = identity();
    this.stack = [];
    this.clipRect = null;
    this.path = [];
  }
  save() { this.stack.push({ transform: [...this.transform], fillStyle: this.fillStyle, clip: this.clipRect, smoothing: this.imageSmoothingEnabled }); }
  restore() { const state = this.stack.pop(); if (state) { this.transform = state.transform; this.fillStyle = state.fillStyle; this.clipRect = state.clip; this.imageSmoothingEnabled = state.smoothing; } }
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
  drawImage(image, dx, dy, dw = image.naturalWidth, dh = image.naturalHeight) {
    const source = image.data ? image : image.image?.data ? image.image : image;
    if (!source?.data) return;
    const inverse = invert(this.transform);
    const [a, b, c, d, e, f] = this.transform;
    const corners = [[dx, dy], [dx + dw, dy], [dx, dy + dh], [dx + dw, dy + dh]].map(([px, py]) => [a * px + c * py + e, b * px + d * py + f]);
    const minX = Math.max(0, Math.floor(Math.min(...corners.map(p => p[0]))));
    const maxX = Math.min(this.canvas.width, Math.ceil(Math.max(...corners.map(p => p[0]))));
    const minY = Math.max(0, Math.floor(Math.min(...corners.map(p => p[1]))));
    const maxY = Math.min(this.canvas.height, Math.ceil(Math.max(...corners.map(p => p[1]))));
    const sw = source.naturalWidth || source.width, sh = source.naturalHeight || source.height;
    for (let py = minY; py < maxY; py++) for (let px = minX; px < maxX; px++) {
      if (!this._clip(px, py)) continue;
      const lx = inverse[0] * (px + 0.5) + inverse[2] * (py + 0.5) + inverse[4];
      const ly = inverse[1] * (px + 0.5) + inverse[3] * (py + 0.5) + inverse[5];
      if (lx < dx || lx >= dx + dw || ly < dy || ly >= dy + dh) continue;
      const u = (lx - dx) / dw * sw, v = (ly - dy) / dh * sh;
      let rgba;
      if (this.imageSmoothingEnabled && dw !== sw) {
        const x0 = Math.max(0, Math.min(sw - 1, Math.floor(u - 0.5))), y0 = Math.max(0, Math.min(sh - 1, Math.floor(v - 0.5)));
        const x1 = Math.min(sw - 1, x0 + 1), y1 = Math.min(sh - 1, y0 + 1);
        const tx = Math.max(0, Math.min(1, u - 0.5 - x0)), ty = Math.max(0, Math.min(1, v - 0.5 - y0));
        rgba = [0, 0, 0, 0];
        for (let channel = 0; channel < 4; channel++) {
          const top = source.data[(y0 * sw + x0) * 4 + channel] * (1 - tx) + source.data[(y0 * sw + x1) * 4 + channel] * tx;
          const bottom = source.data[(y1 * sw + x0) * 4 + channel] * (1 - tx) + source.data[(y1 * sw + x1) * 4 + channel] * tx;
          rgba[channel] = top * (1 - ty) + bottom * ty;
        }
      } else {
        const sx = Math.max(0, Math.min(sw - 1, Math.floor(u))), sy = Math.max(0, Math.min(sh - 1, Math.floor(v)));
        rgba = [...source.data.subarray((sy * sw + sx) * 4, (sy * sw + sx) * 4 + 4)];
      }
      const alpha = rgba[3] / 255;
      if (alpha <= 0) continue;
      const index = (py * this.canvas.width + px) * 4;
      const target = this.canvas.data;
      target[index] = Math.round(rgba[0] * alpha + target[index] * (1 - alpha));
      target[index + 1] = Math.round(rgba[1] * alpha + target[index + 1] * (1 - alpha));
      target[index + 2] = Math.round(rgba[2] * alpha + target[index + 2] * (1 - alpha));
      target[index + 3] = Math.round(255 * alpha + target[index + 3] * (1 - alpha));
    }
  }
  getImageData(x, y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray(this.canvas.data) }; }
  putImageData(image) { this.canvas.data.set(image.data); }
}

class Canvas {
  constructor(width = 300, height = 150) { this._context = new Context(this); this.width = width; this.height = height; }
  set width(value) { this._width = value; this.data = new Uint8ClampedArray(this._width * this._height * 4); }
  get width() { return this._width; }
  set height(value) { this._height = value; this.data = new Uint8ClampedArray(this._width * this._height * 4); }
  get height() { return this._height; }
  get naturalWidth() { return this._width; }
  get naturalHeight() { return this._height; }
  getContext() { return this._context; }
}

class HeadlessImage {
  constructor() { this.naturalWidth = 0; this.naturalHeight = 0; this.onload = null; this.onerror = null; }
  set src(url) {
    try {
      const decoded = decodePNG(fileURLToPath(url));
      Object.assign(this, decoded);
      this.width = decoded.width;
      this.height = decoded.height;
      queueMicrotask(() => this.onload?.());
    } catch (error) {
      this.error = error;
      queueMicrotask(() => this.onerror?.(error));
    }
  }
}

globalThis.Image = HeadlessImage;
globalThis.document = { createElement: tag => tag === 'canvas' ? new Canvas() : null };

const { drawScene, assetReport, onAssetsChanged } = await import(pathToFileURL(path.join(ROOT, 'src/ui/scene.js')).href);
const { createSession, noteWriting, beginBreak, activityView } = await import(pathToFileURL(path.join(ROOT, 'src/core/activity.js')).href);
const { createRestTimer } = await import(pathToFileURL(path.join(ROOT, 'src/core/restTimer.js')).href);
const { getLocation } = await import(pathToFileURL(path.join(ROOT, 'src/core/economy.js')).href);

await new Promise(resolve => {
  if (assetReport().pending === 0) return resolve();
  const stop = onAssetsChanged(report => { if (report.pending === 0) { stop(); resolve(); } });
});

const report = assetReport();
if (report.failed.length) {
  console.error('Asset failures:', report.failed);
  process.exit(1);
}
console.log(`Loaded ${report.loaded}/${report.total} scene assets.`);

const NOW = Date.parse('2026-11-27T15:00:00Z');
function baseState(preset, room, outfit = 'hoodie') {
  return {
    room, preset, outfit,
    furniture: getLocation(room).furniture,
    decorations: [],
    totalKeystrokes: 12500,
    restTimer: createRestTimer(),
    session: createSession(NOW, () => 0.5),
  };
}
function render(name, state) {
  const canvas = new Canvas(320, 180);
  const ctx = canvas.getContext();
  const illustrated = drawScene(ctx, { ...state, now: NOW }, NOW);
  if (!illustrated) throw new Error(`${name}: renderer unexpectedly fell back to procedural room`);
  const colors = new Set();
  for (let i = 0; i < canvas.data.length; i += 4) colors.add(`${canvas.data[i]},${canvas.data[i + 1]},${canvas.data[i + 2]},${canvas.data[i + 3]}`);
  if (colors.size < 20) throw new Error(`${name}: scene has only ${colors.size} colors`);
  const file = path.join(OUT, `${name}.png`);
  fs.writeFileSync(file, encodePNG(canvas));
  return { name, file, colors: colors.size, data: canvas.data };
}

const scenes = [];
scenes.push(render('scene-preview', { ...baseState('writer', 'cafe'), decorations: ['mug', 'plant2'] }));
const writing = baseState('writer', 'cafe');
writing.decorations = ['mug', 'plant2'];
writing.session = noteWriting(writing.session, { ...writing, restTimer: writing.restTimer }, NOW, 6, () => 0).session;
scenes.push(render('scene-writing', writing));
const resting = baseState('juniper', 'library');
const breakResult = beginBreak(resting.session, resting, NOW - 2200);
resting.session = breakResult.session;
resting.restTimer = breakResult.restTimer;
scenes.push(render('scene-rest', resting));
const walking = baseState('frog', 'garden');
walking.session = beginBreak(walking.session, walking, NOW - 400).session;
walking.restTimer = { ...walking.restTimer, phase: 'resting', phaseStartedAt: new Date(NOW - 400).toISOString() };
scenes.push(render('scene-walk', walking));

for (const room of ['nook', 'cafe', 'library', 'cabin', 'loft', 'garden']) {
  for (const preset of ['writer', 'juniper', 'frog', 'cat', 'robot', 'ghost']) {
    const state = baseState(preset, room, 'hoodie');
    state.session.behavior = { id: 'stretch', station: 'desk', kind: 'desk', durationMs: 3600, line: 'A little stretch, then back to it.', startedAt: NOW - 100 };
    scenes.push(render(`matrix-${room}-${preset}`, state));
  }
}
for (const [preset, room] of [['writer', 'nook'], ['juniper', 'cafe'], ['frog', 'library']]) {
  for (const outfit of ['hoodie', 'pajamas', 'scarf']) {
    scenes.push(render(`outfit-${preset}-${outfit}`, { ...baseState(preset, room, outfit) }));
  }
}

// Broad composition smoke sweep. This checks runtime robustness and obvious
// blank output across the full room/identity/outfit matrix; it is not visual
// approval of every combination.
let sweepCount = 0;
for (const room of ['nook', 'cafe', 'library', 'cabin', 'loft', 'garden']) {
  for (const preset of ['writer', 'juniper', 'frog', 'cat', 'robot', 'ghost']) {
    for (const outfit of ['hoodie', 'pajamas', 'scarf']) {
      for (const moment of ['idle', 'writing', 'travel']) {
        const state = baseState(preset, room, outfit);
        if (moment === 'writing') {
          state.session = noteWriting(state.session, state, NOW, 6, () => 0).session;
        } else if (moment === 'travel') {
          const result = beginBreak(state.session, state, NOW - 400);
          state.session = result.session;
          state.restTimer = result.restTimer;
        }
        const canvas = new Canvas(320, 180);
        drawScene(canvas.getContext(), { ...state, now: NOW }, NOW);
        const colors = new Set();
        for (let i = 0; i < canvas.data.length; i += 4) colors.add(`${canvas.data[i]},${canvas.data[i + 1]},${canvas.data[i + 2]},${canvas.data[i + 3]}`);
        const centerAlpha = canvas.data[(90 * 320 + 160) * 4 + 3];
        if (colors.size < 20 || centerAlpha === 0) throw new Error(`Composition sweep failed: ${room}/${preset}/${outfit}/${moment}`);
        sweepCount++;
      }
    }
  }
}
console.log(`Composition sweep: ${sweepCount} room/identity/outfit/moment renders passed.`);

// A compact review sheet: the four primary moments side by side in a grid.
const sheet = new Canvas(640, 360);
const sheetCtx = sheet.getContext();
for (let i = 0; i < 4; i++) {
  const scene = scenes[i];
  const temp = new Canvas(320, 180);
  temp.data.set(scene.data);
  sheetCtx.drawImage(temp, (i % 2) * 320, Math.floor(i / 2) * 180, 320, 180);
}
fs.writeFileSync(path.join(OUT, 'contact-sheet.png'), encodePNG(sheet));

// Keep the historical documentation filenames in sync with the current renderer.
for (const scene of scenes.slice(0, 4)) {
  fs.copyFileSync(scene.file, path.join(ROOT, 'docs', `${scene.name}.png`));
}
// Renderer timing is a diagnostic, not a claim about native Windows frame
// rate. The same production code runs with the same immutable assets; CI can
// track changes and catch accidental per-frame allocations.
const { performance } = await import('node:perf_hooks');
function benchmark(name, state, frames = 120) {
  const canvas = new Canvas(320, 180);
  const ctx = canvas.getContext();
  for (let i = 0; i < 10; i++) drawScene(ctx, state, NOW + i * 16);
  const start = performance.now();
  for (let i = 0; i < frames; i++) drawScene(ctx, state, NOW + i * 16);
  const elapsed = performance.now() - start;
  return { scene: name, frames, totalMs: +elapsed.toFixed(2), averageMs: +(elapsed / frames).toFixed(3) };
}
const performanceReport = {
  generatedAt: new Date().toISOString(),
  runtime: `Node ${process.version} headless Canvas harness (not native Windows)`,
  note: 'Production drawScene calls with loaded assets. Use for relative regressions, not a promise of Windows FPS.',
  results: [
    benchmark('illustrated idle', baseState('writer', 'cafe')),
    benchmark('illustrated writing', writing),
    benchmark('illustrated rest', resting),
    benchmark('illustrated walking', walking),
    benchmark('classic companion in illustrated room', baseState('cat', 'cafe')),
  ],
};
fs.writeFileSync(path.join(ROOT, 'docs', 'performance.json'), JSON.stringify(performanceReport, null, 2) + '\n');
console.log('Renderer timing:', performanceReport.results.map(r => `${r.scene} ${r.averageMs} ms`).join('; '));
console.log(`Rendered ${scenes.length} scenes plus docs/scenes/contact-sheet.png`);