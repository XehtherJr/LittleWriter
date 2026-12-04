/* Rebuild native-size motion evidence from the authored compose functions.
   Requires Pillow for GIF encoding; PNG frames are temporary, 320×180. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const OUT = path.join(HERE, 'out');
const { Canvas, encodePNG } = await import(pathToFileURL(path.join(ROOT, 'scripts', 'headless-canvas.mjs')).href);
const F = await import(pathToFileURL(path.join(ROOT, 'experiments', 'ferdinand', 'ferdinand.mjs')).href);
const C2 = await import(pathToFileURL(path.join(HERE, 'compose.mjs')).href);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ferdinand-motion-'));
const frames = [];
function frame(painter) {
  const canvas = new Canvas(320, 180), c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false; painter(c); return encodePNG(canvas);
}
function save(buf, prefix, index) {
  const file = path.join(temp, `${prefix}-${String(index).padStart(2, '0')}.png`);
  fs.writeFileSync(file, buf); return file;
}
function roomWalk(actorX, phase) {
  const cameraX = Math.max(0, Math.min(320, actorX - 160));
  return frame(c => {
    C2.drawWorkroomBase(c, F, { cameraX, ticks:4 }); C2.drawDeskFrontAt(c, F, cameraX);
    c.save(); c.translate(-cameraX, 0);
    C2.drawWalkFrame(c, phase % 4, { face:'open', accessories:['bowtie'], displace:false, ox:actorX - 126 });
    c.restore();
  });
}
try {
  // Previous isolated walk loop is retained as the camera-follow continuity probe.
  const treadmill = [];
  for (let i = 0; i < 16; i++) {
    const phase = i % 4, scroll = i * 26 / 16;
    treadmill.push(save(frame(c => C2.drawWallStrip(c, F, cc => C2.drawWalkFrame(cc, phase, { face:'open', displace:false }), { scroll })), 'walk-loop', i));
  }

  // Full physical path in one continuous room: desk → reading chair → desk.
  const trip = [];
  for (let i = 0; i < 6; i++) trip.push(save(frame(c => C2.drawDeskExitFrame(c, F, i, { ticks:4 })), 'trip', trip.length));
  for (let i = 0; i < 10; i++) {
    const actor = 148 + (462 - 148) * (i / 9);
    trip.push(save(roomWalk(actor, i), 'trip', trip.length));
  }
  for (const i of [3,2,1,0]) trip.push(save(frame(c => C2.drawNookSettleFrame(c, F, i, { cameraX:302, face:'fatigue' })), 'trip', trip.length));
  for (let i = 0; i < 8; i++) {
    const breath = (i % 5 === 0 || i % 5 === 1) ? 1 : 0;
    const face = i < 3 ? 'fatigue' : i < 6 ? 'satisfied' : 'open';
    trip.push(save(frame(c => {
      C2.drawWorkroomBase(c, F, { cameraX:302, ticks:4 }); C2.drawDeskFrontAt(c, F, 302);
      c.save(); c.translate(-302, 0); C2.drawNookSeat(c, F, 462, { face, breath }); c.restore();
    }), 'trip', trip.length));
  }
  for (const i of [3,2,1,0]) trip.push(save(frame(c => C2.drawNookSettleFrame(c, F, i, { cameraX:302, returning:true, face:'satisfied' })), 'trip', trip.length));
  for (let i = 0; i < 10; i++) {
    const actor = 462 - (462 - 148) * (i / 9);
    trip.push(save(roomWalk(actor, i + 1), 'trip', trip.length));
  }
  for (const i of [5,4,3,2,1,0]) trip.push(save(frame(c => C2.drawDeskExitFrame(c, F, i, { ticks:4 })), 'trip', trip.length));

  const python = String.raw`
from PIL import Image
from pathlib import Path
import sys
out = Path(sys.argv[1]); loop_frames = sys.argv[2:18]; trip_frames = sys.argv[18:]
def gif(paths, target, duration):
    images = [Image.open(p).convert('P', palette=Image.Palette.ADAPTIVE, colors=256) for p in paths]
    images[0].save(target, save_all=True, append_images=images[1:], duration=duration,
                   loop=0, optimize=False, disposal=2)
write = [out / f'write-{i}.png' for i in range(8)]
rise = [out / f'rise-{i}.png' for i in range(4)]
walk = [out / f'walk-{i}.png' for i in range(4)]
gif(write, out / 'study-writing-authored.gif', 160)
gif(rise + list(reversed(rise[1:-1])), out / 'study-rise.gif', 230)
gif(walk, out / 'study-walk.gif', 170)
gif(loop_frames, out / 'refinement-walk-loop.gif', 140)
gif(trip_frames, out / 'refinement-roundtrip.gif', 160)
`;
  const result = spawnSync('python3', ['-c', python, OUT, ...treadmill, ...trip], { encoding:'utf8' });
  if (result.status !== 0) throw new Error(result.stderr || `Pillow exited ${result.status}`);
  console.log('Updated writing, rise, displaced-strip, continuous-walk-loop and full-room-roundtrip GIFs.');
} finally {
  fs.rmSync(temp, { recursive:true, force:true });
}
