/* Render authored assets to PNGs for visual iteration.
   Usage: node preview.mjs [zoom] [name ...] */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'experiments', 'ferdinand-authored', 'out');
fs.mkdirSync(OUT, { recursive: true });
const { Canvas, encodePNG } = await import(pathToFileURL(path.join(ROOT, 'scripts', 'headless-canvas.mjs')).href);
const S = await import(pathToFileURL(path.join(ROOT, 'experiments', 'ferdinand-authored', 'sprites.mjs')).href);
const { drawGrid } = await import(pathToFileURL(path.join(ROOT, 'experiments', 'ferdinand-authored', 'grid.mjs')).href);
const zoom = Number(process.argv[2]) || 8;
const names = process.argv.slice(3);
const assets = names.length ? names : Object.keys(S);
// Composite sheet: head + each face
{
  const faces = ['open', 'focused', 'happy', 'satisfied', 'curious', 'fatigue', 'surprise', 'down', 'closed', 'think', 'surprised', 'smile', 'sleepy'];
  const z = Math.max(1, Math.round(zoom));
  const cw = 34, chh = 28, cols = 3, rowsN = Math.ceil(faces.length / cols);
  const canvas = new Canvas(cw * z * cols, chh * z * rowsN);
  const ctx = canvas.getContext('2d');
  ctx.scale(z, z);
  ctx.fillStyle = '#ece4d2'; ctx.fillRect(0, 0, cw * cols, chh * rowsN);
  faces.forEach((f, i) => {
    const cx = (i % cols) * cw + 2, cy = Math.floor(i / cols) * chh + 2;
    ctx.save(); ctx.translate(cx, cy);
    S.paintHead(ctx);
    drawGrid(ctx, S.makeFace(f));
    ctx.restore();
  });
  fs.writeFileSync(path.join(OUT, 'faces-sheet.png'), encodePNG(canvas));
  console.log('painted faces-sheet');
}

for (const name of assets) {
  const item = S[name];
  const z = Math.max(1, Math.round(zoom));
  if (typeof item === 'function') {
    const canvas = new Canvas(40 * z, 30 * z);
    const ctx = canvas.getContext('2d');
    ctx.scale(z, z);
    ctx.fillStyle = '#ece4d2'; ctx.fillRect(0, 0, 40, 30);
    item(ctx);
    fs.writeFileSync(path.join(OUT, `${name}.png`), encodePNG(canvas));
    console.log('painted', name);
    continue;
  }
  if (!item || !item.rows) continue;
  const canvas = new Canvas(item.w * z, item.h * z);
  const ctx = canvas.getContext('2d');
  ctx.scale(z, z);
  ctx.fillStyle = '#ece4d2'; ctx.fillRect(0, 0, item.w, item.h);
  drawGrid(ctx, item);
  fs.writeFileSync(path.join(OUT, `${name}.png`), encodePNG(canvas));
  console.log('wrote', name, `${item.w}x${item.h}`);
}
