import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const zoom = Number(process.argv[process.argv.indexOf('--zoom') + 1]) || 1;
const OUT = path.join(ROOT, 'experiments', 'ferdinand-authored', zoom === 1 ? 'out' : `out-zoom${zoom}x`);
fs.mkdirSync(OUT, { recursive: true });
const { Canvas, encodePNG } = await import(pathToFileURL(path.join(ROOT, 'scripts', 'headless-canvas.mjs')).href);
const F = await import(pathToFileURL(path.join(ROOT, 'experiments', 'ferdinand', 'ferdinand.mjs')).href);
const C2 = await import(pathToFileURL(path.join(ROOT, 'experiments', 'ferdinand-authored', 'compose.mjs')).href);

function shoot(name, width, height, painter, z = zoom) {
  const canvas = new Canvas(width * z, height * z);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.scale(z, z);
  painter(ctx);
  fs.writeFileSync(path.join(OUT, `${name}.png`), encodePNG(canvas));
  console.log('wrote', name);
}

// --- Desk scene: idle / writing keyframes / rest
shoot('scene-idle', 320, 180, c => C2.drawDeskScene(c, F, { face: 'open', arm: 'rest', ticks: 0 }));
shoot('scene-rest', 320, 180, c => C2.drawDeskScene(c, F, { face: 'closed', arm: 'rest', ticks: 9 }));
const WRITING = [
  { arm: 'writeA', ticks: 0, headDy: 1 }, { arm: 'writeB', ticks: 0, headDy: 1 },
  { arm: 'writeC', ticks: 1, headDy: 1 }, { arm: 'writeD', ticks: 2, headDy: 1 },
  { arm: 'lift', ticks: 2, headDy: 0 }, { arm: 'return', ticks: 2, headDy: 0 },
  { arm: 'writeA2', ticks: 3, headDy: 1 }, { arm: 'writeB2', ticks: 3, headDy: 1 },
];
for (let i = 0; i < WRITING.length; i++) {
  shoot(`write-${i}`, 320, 180, c => C2.drawDeskScene(c, F, { face: 'focused', ...WRITING[i] }));
}
// --- Rise (no desk; chair independent) + walk with displacement
for (let i = 0; i < 4; i++) {
  shoot(`rise-${i}`, 320, 180, c => C2.drawWallStrip(c, F, cc => C2.drawRiseFrame(cc, i, { face: i === 0 ? 'down' : 'open' })));
  shoot(`walk-${i}`, 320, 180, c => C2.drawWallStrip(c, F, cc => C2.drawWalkFrame(cc, i, { face: 'open' })));
}
shoot('stand', 320, 180, c => C2.drawWallStrip(c, F, cc => C2.drawStanding(cc, { face: 'open' })));
// --- Accessories persist on the writing scene
shoot('scene-bowtie', 320, 180, c => C2.drawDeskScene(c, F, { face: 'focused', arm: 'writeC', ticks: 5, accessories: ['bowtie'] }));
shoot('scene-scarf', 320, 180, c => C2.drawDeskScene(c, F, { face: 'focused', arm: 'writeC', ticks: 5, accessories: ['scarf'] }));
shoot('scene-cap', 320, 180, c => C2.drawDeskScene(c, F, { face: 'focused', arm: 'writeC', ticks: 5, accessories: ['bowtie', 'cap'] }));
shoot('scene-glasses', 320, 180, c => C2.drawDeskScene(c, F, { face: 'focused', arm: 'writeC', ticks: 5, accessories: ['bowtie', 'glasses'] }));
// --- Native-size expression checks in the real 320×180 desk scene
for (const face of ['focused', 'happy', 'satisfied', 'curious', 'fatigue', 'surprise']) {
  shoot(`refine-face-${face}`, 320, 180, c => C2.drawDeskScene(c, F, { face, arm: 'rest', ticks: 4, accessories: ['bowtie'] }));
}
for (let i = 0; i < 6; i++) {
  shoot(`exit-${i}`, 320, 180, c => C2.drawDeskExitFrame(c, F, i, { accessories: ['bowtie'], ticks: 4 }));
}
shoot('nook-seat', 320, 180, c => {
  C2.drawWorkroomBase(c, F, { cameraX: 302 }); C2.drawDeskFrontAt(c, F, 302);
  c.save(); c.translate(-302, 0); C2.drawNookSeat(c, F, 462, { face: 'fatigue', accessories: ['scarf', 'glasses'] }); c.restore();
});
for (const [i, actor] of [210, 330, 462].entries()) {
  const cameraX = Math.max(0, actor - 160);
  shoot(`journey-${i}`, 320, 180, c => {
    C2.drawWorkroomBase(c, F, { cameraX }); C2.drawDeskFrontAt(c, F, cameraX);
    c.save(); c.translate(-cameraX, 0);
    C2.drawWalkFrame(c, i % 4, { face: 'open', accessories: ['bowtie', 'cap'], displace:false, ox:actor - 126 });
    c.restore();
  });
}
// --- Face sheet (head only, native size ×8 for inspection) handled by preview.mjs
