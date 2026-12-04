/* Render the Ferdinand experiment frames to PNG.
 * Usage: node experiments/ferdinand/render.mjs [--zoom N]
 * Everything here is deterministic. PNGs are composition evidence at native
 * scale times an integer zoom — not native pixel proof. */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const zoom = Number(process.argv[process.argv.indexOf('--zoom') + 1]) || 1;
const OUT = path.join(ROOT, 'experiments', 'ferdinand', zoom === 1 ? 'out' : `out-zoom${zoom}x`);
fs.mkdirSync(OUT, { recursive: true });
const { Canvas, encodePNG } = await import(pathToFileURL(path.join(ROOT, 'scripts', 'headless-canvas.mjs')).href);
const F = await import(pathToFileURL(path.join(ROOT, 'experiments', 'ferdinand', 'ferdinand.mjs')).href);

function shoot(name, width, height, painter, z = zoom) {
  const canvas = new Canvas(width * z, height * z);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.scale(z, z);
  painter(ctx);
  fs.writeFileSync(path.join(OUT, `${name}.png`), encodePNG(canvas));
  console.log('wrote', name);
}

// --- Written frames: AUTHORED keyframes (method 1) ---
const AUTHORED = [
  { tip: { x: 128, y: 129 }, paw: { x: 124, y: 124 }, headDy: 0, penDown: true },
  { tip: { x: 130, y: 130 }, paw: { x: 125, y: 124 }, headDy: 1, penDown: true },
  { tip: { x: 132, y: 129 }, paw: { x: 127, y: 123 }, headDy: 1, penDown: true },
  { tip: { x: 133, y: 130 }, paw: { x: 128, y: 124 }, headDy: 0, penDown: true },
  { tip: { x: 135, y: 129 }, paw: { x: 130, y: 123 }, headDy: 0, penDown: false }, // backstroke: nib lifts
  { tip: { x: 136, y: 130 }, paw: { x: 130, y: 124 }, headDy: 1, penDown: true },
  { tip: { x: 138, y: 129 }, paw: { x: 132, y: 123 }, headDy: 0, penDown: true },
  { tip: { x: 140, y: 130 }, paw: { x: 133, y: 124 }, headDy: 0, penDown: true },
];
// --- Written frames: ARTICULATED tween (method 2) — same construction, sine-solved ---
const articulated = [];
for (let i = 0; i < 8; i++) {
  const t = i / 8;
  const stroke = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);   // smooth ping-pong across the page
  const tipX = 128 + Math.round(stroke * 12);
  const tipY = 129 + (i % 2);                              // 1 px nib chatter on the baseline
  articulated.push({ tip: { x: tipX, y: tipY }, paw: { x: tipX - 4, y: tipY - 5 }, headDy: 0, penDown: true });
}

for (let i = 0; i < 8; i++) {
  shoot(`write-authored-${i}`, 320, 180, c => F.drawScene(c, { ...AUTHORED[i], face: 'down' }));
  shoot(`write-artic-${i}`, 320, 180, c => F.drawScene(c, { ...articulated[i], face: 'down' }));
}

// --- Standing & walk cycle (room-less strip on wall) ---
shoot('stand', 320, 180, c => { c.fillStyle = F.WALL; c.fillRect(0, 0, 320, 180); F.drawFerdinandStanding(c, { face: 'open' }); });
for (let i = 0; i < 4; i++) {
  shoot(`walk-${i}`, 320, 180, c => { c.fillStyle = F.WALL; c.fillRect(0, 0, 320, 180); F.drawFerdinandStanding(c, { face: 'open', phase: i, bob: i % 2 }); });
}
// --- Sit ↔ stand ---
for (let i = 0; i < 4; i++) shoot(`rise-${i}`, 320, 180, c => { c.fillStyle = F.WALL; c.fillRect(0, 0, 320, 180); F.drawRise(c, i); });

// --- Expressions ---
for (const [name, face] of [['open', 'open'], ['down', 'down'], ['happy', 'happy'], ['closed', 'closed'], ['think', 'think']]) {
  shoot(`face-${name}`, 320, 180, c => { c.fillStyle = F.WALL; c.fillRect(0, 0, 320, 180); F.drawFerdinandStanding(c, { face }); });
}

// --- Accessories (over default construction) ---
for (const [name, accessory] of [['bowtie', 'bowtie'], ['cap', 'cap'], ['scarf', 'scarf']]) {
  shoot(`acc-${name}`, 320, 180, c => { c.fillStyle = F.WALL; c.fillRect(0, 0, 320, 180); F.drawFerdinandStanding(c, { face: 'open', accessory }); });
}
shoot('acc-noglasses', 320, 180, c => { c.fillStyle = F.WALL; c.fillRect(0, 0, 320, 180); F.drawFerdinandStanding(c, { face: 'open', glasses: 'none' }); });

// --- Full scene states for the evaluation sheet ---
shoot('scene-idle', 320, 180, c => F.drawScene(c, { face: 'open', paw: { x: 126, y: 125 }, tip: { x: 135, y: 129 }, penDown: false }));
shoot('scene-rest', 320, 180, c => F.drawScene(c, { face: 'closed', paw: { x: 126, y: 125 }, tip: { x: 135, y: 129 }, penDown: false }));
shoot('scene-room-only', 320, 180, c => F.drawRoom(c));
shoot('scene-outfit-cap', 320, 180, c => F.drawScene(c, { face: 'down', accessory: 'cap' }));
shoot('scene-outfit-scarf', 320, 180, c => F.drawScene(c, { face: 'down', accessory: 'scarf' }));
