/* Shared headless rasterizer for the code-drawn scene. fillRect only —
 * no text, arcs or gradients — so images from it are composition/geometry
 * evidence, never native pixel proof. Used by render-scenes.mjs and by the
 * interface-evidence capture (it substitutes the live canvas with a render
 * of the same state when serializing the DOM for the browser). */
import zlib from 'node:zlib';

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
export class Canvas {
  constructor(width = 320, height = 180) { this._context = new Context(this); this.width = width; this.height = height; }
  set width(value) { this._width = value; this.data = new Uint8ClampedArray(this._width * this._height * 4); }
  get width() { return this._width; }
  set height(value) { this._height = value; this.data = new Uint8ClampedArray(this._width * this._height * 4); }
  get height() { return this._height; }
  getContext() { return this._context; }
}

