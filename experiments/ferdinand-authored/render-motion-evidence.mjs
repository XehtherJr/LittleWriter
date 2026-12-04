/* Rebuild motion evidence from the authored compose functions.
   Requires Pillow for GIF encoding; PNGs remain 320×180, one native pixel each. */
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
try {
  for (let i = 0; i < 16; i++) {
    const canvas = new Canvas(320, 180), c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    const phase = i % 4;
    const scroll = i * 26 / 16;
    C2.drawWallStrip(c, F, cc => C2.drawWalkFrame(cc, phase, { face:'open', displace:false }), { scroll });
    const file = path.join(temp, `walk-${String(i).padStart(2, '0')}.png`);
    fs.writeFileSync(file, encodePNG(canvas));
    frames.push(file);
  }
  const python = String.raw`
from PIL import Image
from pathlib import Path
import sys
out = Path(sys.argv[1])
frames = sys.argv[2:]
def gif(paths, target, duration, loop=True):
    images = [Image.open(p).convert('P', palette=Image.Palette.ADAPTIVE, colors=256) for p in paths]
    images[0].save(target, save_all=True, append_images=images[1:], duration=duration,
                   loop=0 if loop else 1, optimize=False, disposal=2)
write = [out / f'write-{i}.png' for i in range(8)]
rise = [out / f'rise-{i}.png' for i in range(4)]
walk = [out / f'walk-{i}.png' for i in range(4)]
gif(write, out / 'study-writing-authored.gif', 150)
gif(rise + list(reversed(rise[1:-1])), out / 'study-rise.gif', 230)
gif(walk, out / 'study-walk.gif', 170)
gif(frames, out / 'refinement-walk-loop.gif', 140)
`;
  const result = spawnSync('python3', ['-c', python, OUT, ...frames], { encoding:'utf8' });
  if (result.status !== 0) throw new Error(result.stderr || `Pillow exited ${result.status}`);
  console.log('Updated writing, rise, walk-strip and continuous-walk GIFs in out/.');
} finally {
  fs.rmSync(temp, { recursive:true, force:true });
}
