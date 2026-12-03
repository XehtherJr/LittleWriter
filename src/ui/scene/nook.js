/**
 * The Lamplit Nook — Bram's first room, and the capacity baseline for all
 * locations. Single-color line art on warm paper with a restrained sage rug:
 * floor lamp, arched night window, a notebook on the desk, and a bookshelf
 * that fills with published works. Other locations are palette-and-prop
 * accents of the same authored layout until individually designed.
 */
export const PAPER = '#e9e4d3';
export const FLOOR = '#c9c0a8';
export const FLOOR_LINE = '#a99f85';
export const INK = '#2e2a25';
export const MUTED = '#7d8474';
export const TERRACOTTA = '#a76852';
export const GOLD = '#c9a24b';
export const NIGHT = '#26303e';
export const GLASS = '#31405a';
import { roomAnchors } from '../../core/rooms.js';

const box = (c, x, y, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const hash = n => { let h = (n * 2654435761) >>> 0; h ^= h >>> 13; h = (h * 1597334677) >>> 0; return (h >>> 8) / 16777216; };

const BOOK_COLORS = ['#8a5a44', '#5d6f8a', '#6f8579', '#a6482f', '#54546b', '#736448', '#7fa3ab'];

const WALLS = {
  nook: { wall: PAPER, floor: FLOOR, accent: MUTED, wallpaper: '#ded7c5' },
  cafe: { wall: '#e6d3b8', floor: '#b39a74', accent: '#8d6a4c', wallpaper: '#d9c5a6' },
  library: { wall: '#cdd3c0', floor: '#9a9272', accent: '#5d6650', wallpaper: '#bfc6b0' },
  garden: { wall: '#c9d6b8', floor: '#8fa574', accent: '#4f6b45', wallpaper: '#b8c7a6' },
  loft: { wall: '#c3cbd4', floor: '#8d9299', accent: '#4a5568', wallpaper: '#b2bac4' },
  cabin: { wall: '#6b5138', floor: '#4a3828', accent: '#3a2d20', wallpaper: '#5d4630' },
};

function drawWindow(c, night, room) {
  const x = 150, w = 64, spring = 34, sill = 54; // arch cap above spring; body below
  const day = room === 'garden';
  const skyTop = day ? '#a9cbdc' : '#31435c';
  const skyLow = day ? '#c8dde6' : '#232f42';
  const sil = day ? '#7d9c63' : '#1b2431'; // rooftop/hill silhouettes
  const lit = day ? null : GOLD;            // tiny lit windows at night
  const archCx = x + w / 2;
  // Stepped arch silhouette (frame), then inset glass of the same shape.
  for (let dy = 0; dy <= 26; dy += 1) {
    const half = Math.floor((w / 2 + 2) * Math.cos(Math.asin(Math.min(1, dy / 26))));
    box(c, archCx - half, spring - 26 + dy, half * 2, 1, INK);
  }
  box(c, x - 2, spring, w + 4, sill - spring, INK);
  // Glass: two-band sky, same silhouette inset 4px.
  for (let dy = 3; dy <= 26; dy += 1) {
    const outer = Math.floor((w / 2 + 2) * Math.cos(Math.asin(Math.min(1, dy / 26))));
    const inner = Math.max(1, outer - 4);
    box(c, archCx - inner, spring - 26 + dy, inner * 2, 1, dy < 14 ? skyTop : skyLow);
  }
  box(c, x + 3, spring, w - 6, 10, skyLow);
  if (day) {
    // Sun: stepped disc, upper right.
    for (let dy = -6; dy <= 6; dy += 1) { const half = Math.floor(7 * Math.sqrt(Math.max(0, 1 - (dy / 6.5) ** 2))); box(c, x + w - 17, spring - 14 + dy, half * 2 + 1, 1, GOLD); }
    // Rolling hills.
    box(c, x + 3, sill - 10, 26, 6, sil); box(c, x + 24, sill - 13, 24, 9, '#8fae72'); box(c, x + 44, sill - 9, 17, 5, sil);
    // Bird caret.
    box(c, x + 15, spring - 12, 2, 1, INK); box(c, x + 17, spring - 13, 1, 1, INK); box(c, x + 19, spring - 12, 2, 1, INK);
  } else {
    // Stars (deterministic), 2px where possible.
    for (let i = 0; i < 10; i++) box(c, x + 6 + Math.floor(hash(i * 7 + 1) * (w - 12)), spring - 20 + Math.floor(hash(i * 13 + 5) * 18), i % 3 === 0 ? 2 : 1, 1, '#e8dfc5');
    // Full moon, stepped disc.
    for (let dy = -5; dy <= 5; dy += 1) { const half = Math.floor(6 * Math.sqrt(Math.max(0, 1 - (dy / 5.5) ** 2))); box(c, x + w - 17, spring - 13 + dy, half * 2 + 1, 1, '#e8dfc5'); }
    // Far rooftops, darker than the sky, one lamp left on.
    box(c, x + 3, sill - 8, 20, 4, sil); box(c, x + 3, sill - 11, 6, 3, sil);
    box(c, x + 28, sill - 6, 12, 2, sil);
    box(c, x + 40, sill - 12, 21, 8, sil); box(c, x + 52, sill - 15, 5, 3, sil);
    if (lit) { box(c, x + 10, sill - 6, 1, 2, lit); box(c, x + 47, sill - 9, 1, 2, lit); box(c, x + 55, sill - 6, 1, 2, lit); }
    if (room === 'loft') for (let i = 0; i < 5; i++) box(c, x + 9 + i * 11, spring + 4 + (i % 2) * 4, 2, 3, '#54677d');
  }
  // Mullions + sill on top of the glass.
  box(c, archCx - 1, spring - 24, 2, sill - spring + 24, INK);
  box(c, archCx - 9, spring - 13, 18, 2, INK);
  box(c, archCx - 13, spring + 8, 26, 2, INK);
  box(c, x - 5, sill, w + 10, 3, INK);
}

function drawLamp(c) {
  // Curved-neck floor lamp: stepped neck, bell shade, warm pool dots.
  box(c, 24, 152, 18, 3, INK);
  box(c, 31, 84, 3, 68, INK);
  // Gentle stepped arc from the pole into the shade.
  const neck = [[34, 82, 4, 3], [38, 78, 4, 3], [42, 75, 4, 3], [46, 72, 4, 2]];
  for (const [nx, ny, nw, nh] of neck) box(c, nx, ny, nw, nh, INK);
  for (let y = 58; y <= 72; y++) { const t = (y - 58) / 14; const half = 4 + Math.round(t * 6); box(c, 56 - half, y, half * 2, 1, INK); }
  box(c, 52, 58, 8, 1, MUTED);
  box(c, 53, 72, 6, 2, GOLD); // lit bulb edge
  let seed = 1234567;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 26; i++) box(c, 20 + Math.floor(rand() * 64), 148 + Math.floor(rand() * 24), 1, 1, '#d8c28a');
}

function drawCouch(c, anchor) {
  // Low mid-century settee, wall against its backrest. Bram sits on it.
  const left = Math.round(anchor - 24);
  box(c, left, 118, 48, 17, '#5a4f42'); // backrest
  box(c, left, 118, 48, 2, '#6e6152'); // backrest top light
  for (let i = 0; i < 3; i++) box(c, left + 4 + i * 15, 122, 1, 10, '#453c32'); // channel tufting
  box(c, left - 2, 134, 52, 9, '#6e6152'); // seat cushions
  box(c, left - 2, 134, 52, 1, '#857766'); // cushion piping
  box(c, left - 2, 143, 6, 9, '#584c3f'); box(c, left + 46, 143, 6, 9, '#584c3f'); // rolled arms
  box(c, left + 2, 152, 4, 6, INK); box(c, left + 44, 152, 4, 6, INK); // legs
}

function drawDeskStool(c, anchor) {
  // Round stool tucked under the desk at the anchor; its seat is Bram's perch.
  const center = Math.round(anchor);
  box(c, center - 10, 150, 20, 3, '#6e6152');
  box(c, center - 12, 153, 24, 3, '#584c3f');
  box(c, center - 9, 156, 3, 4, INK); box(c, center + 6, 156, 3, 4, INK);
}

function drawDesk(c, night) {
  // A hedgehog-scaled desk at lap level. The slab face is drawn in
  // drawDeskFront (after Bram) so he sits behind the desk; everything else is
  // background. Legs frame him; the notebook and goods sit on the slab line.
  box(c, 70, 148, 5, 18, INK); box(c, 181, 148, 5, 18, INK);
  // Notebook: two page trapezoids at paw height, centered on the desk anchor.
  box(c, 106, 145, 12, 4, '#efe9d8'); box(c, 120, 145, 12, 4, '#e2dcc9');
  box(c, 118, 144, 1, 5, '#b9b29c');
  box(c, 109, 146, 6, 1, '#8f8878'); box(c, 123, 146, 6, 1, '#8f8878'); box(c, 109, 148, 5, 1, '#8f8878'); box(c, 123, 148, 5, 1, '#8f8878');
  // A small succulent, deliberately thriving, at the far right of the slab.
  box(c, 168, 141, 6, 7, TERRACOTTA); box(c, 169, 136, 1, 5, MUTED); box(c, 171, 134, 1, 7, MUTED); box(c, 173, 137, 1, 4, MUTED);
  // Stack of two well-loved manuscripts on the left.
  box(c, 72, 144, 13, 2, '#5d6f8a'); box(c, 74, 141, 10, 3, '#8a5a44');
}

function drawBookshelf(c, publishedCount) {
  const x = 236, y = 34, w = 66, h = 100;
  box(c, x, y, w, h, INK);
  box(c, x + 2, y + 2, w - 4, h - 4, '#584c3f');
  const shelfRows = [y + 10, y + 40, y + 70];
  for (const sy of shelfRows) box(c, x + 4, sy + 18, w - 8, 3, INK);
  // Earned spines fill left-to-right, bottom row first; slots hint at what's to come.
  let placed = 0;
  const capacity = 24;
  for (let row = shelfRows.length - 1; row >= 0; row--) {
    const sy = shelfRows[row];
    for (let slot = 0; slot < 8 && placed < publishedCount && placed < capacity; slot++, placed++) {
      const bx = x + 6 + slot * 7;
      const tall = 10 + Math.floor(hash(placed * 31 + 7) * 5);
      box(c, bx, sy + 18 - tall, 5, tall, BOOK_COLORS[placed % BOOK_COLORS.length]);
      box(c, bx + 1, sy + 18 - tall + 3, 3, 1, '#c9bfa5'); // author band
    }
    if (placed >= publishedCount) break;
  }
  // Empty slots: faint dotted outlines where future books will live.
  for (let row = shelfRows.length - 1; row >= 0; row--) {
    const sy = shelfRows[row];
    for (let slot = 0; slot < 8; slot++) {
      if (hash(row * 17 + slot * 3 + 11) < 0.5) continue;
      const bx = x + 6 + slot * 7;
      for (let dy = 0; dy < 11; dy += 3) { box(c, bx, sy + 6 + dy, 1, 1, '#857766'); box(c, bx + 4, sy + 6 + dy, 1, 1, '#857766'); }
    }
  }
}

function drawRug(c, room) {
  const accent = (WALLS[room] || WALLS.nook).accent;
  box(c, 108, 162, 120, 10, accent);
  box(c, 112, 165, 112, 1, PAPER); box(c, 112, 168, 112, 1, PAPER);
  for (let x = 120; x <= 216; x += 12) box(c, x, 166, 2, 2, PAPER);
}

function drawDecorations(c, decorations) {
  const has = id => decorations.includes(id);
  if (has('fairylights')) for (let x = 10; x < 312; x += 13) { const drop = (x % 39) === 10 ? 3 : 1; box(c, x, 2 + drop, 2, 2, GOLD); if (drop > 1) box(c, x, 2, 1, drop, INK); }
  if (has('poster')) { box(c, 12, 26, 22, 26, INK); box(c, 14, 28, 18, 22, '#efe9d8'); box(c, 17, 33, 12, 2, INK); box(c, 17, 38, 9, 1, INK); box(c, 17, 42, 11, 1, INK); }
  if (has('books')) { box(c, 152, 142, 14, 2, '#5d6f8a'); box(c, 154, 139, 10, 3, '#736448'); box(c, 156, 136, 7, 3, '#8a5a44'); }
  if (has('candle')) { box(c, 198, 143, 3, 5, '#efe9d8'); box(c, 199, 140, 1, 3, GOLD); }
  if (has('mug')) { box(c, 146, 142, 5, 6, '#efe9d8'); box(c, 151, 144, 2, 3, '#efe9d8'); }
  if (has('plant2')) { box(c, 84, 150, 8, 6, TERRACOTTA); box(c, 85, 143, 2, 7, MUTED); box(c, 88, 140, 2, 10, MUTED); box(c, 91, 145, 2, 6, MUTED); }
  if (has('floorlamp')) { for (let i = 0; i < 14; i++) box(c, 18 + Math.floor(hash(900 + i) * 70), 152 + Math.floor(hash(950 + i) * 20), 1, 1, '#e2cf9a'); }
  if (has('rug')) { box(c, 108, 160, 120, 3, TERRACOTTA); box(c, 108, 173, 120, 2, TERRACOTTA); }
  if (has('clock')) { box(c, 36, 12, 12, 12, INK); box(c, 38, 14, 8, 8, '#efe9d8'); box(c, 41, 16, 1, 4, INK); box(c, 41, 19, 3, 1, INK); }
  if (has('frame')) { box(c, 208, 40, 12, 15, INK); box(c, 210, 42, 8, 11, '#b7d3e0'); box(c, 212, 47, 4, 4, '#e9e4d3'); }
  if (has('globe2')) { box(c, 64, 136, 8, 6, '#47606f'); box(c, 66, 142, 4, 2, INK); box(c, 67, 134, 2, 2, '#7fa3ab'); }
  if (has('telescope')) { box(c, 8, 132, 26, 2, INK); box(c, 6, 128, 12, 6, '#54446b'); box(c, 30, 150, 3, 10, INK); box(c, 10, 150, 3, 10, INK); }
  if (has('guitar')) { box(c, 84, 52, 6, 14, '#8a5a44'); box(c, 86, 38, 2, 16, '#5d4a34'); box(c, 82, 44, 10, 4, '#5d4a34'); box(c, 86, 66, 2, 4, '#211c17'); }
  if (has('kettle')) { box(c, 198, 142, 6, 6, '#9aa3a8'); box(c, 204, 144, 2, 2, '#6b7280'); box(c, 199, 139, 4, 3, '#9aa3a8'); }
  if (has('cushion')) { box(c, 60, 152, 12, 6, '#a6482f'); box(c, 62, 149, 8, 3, '#c9664a'); }
  if (has('typewriter')) { box(c, 150, 136, 14, 8, '#2c2c30'); box(c, 148, 134, 18, 3, '#2c2c30'); for (let x = 152; x <= 160; x += 3) box(c, x, 131, 1, 3, '#2c2c30'); }
  if (has('record')) { box(c, 52, 34, 14, 14, INK); box(c, 55, 37, 8, 8, '#14100d'); box(c, 58, 40, 2, 2, TERRACOTTA); }
  if (has('catbed')) { box(c, 30, 150, 16, 7, '#736448'); box(c, 33, 147, 10, 4, '#8f7a52'); }
}

/** The desk slab's front face — drawn after Bram so he sits behind the desk. */
export function drawDeskFront(c) {
  box(c, 64, 148, 128, 4, INK);
  box(c, 64, 148, 128, 1, '#453e34'); // worn top edge catching the lamp
}

export function drawNook(c, { room = 'nook', decorations = [], publishedCount = 0, night = false } = {}) {
  const palette = WALLS[room] || WALLS.nook;
  box(c, 0, 0, 320, 180, palette.wall);
  // Faint wallpaper strips — restraint, not noise.
  for (let x = 8; x < 320; x += 26) box(c, x, 0, 1, 126, palette.wallpaper || '#ded7c5');
  // Floor line and boards first so furniture sits on top of them.
  box(c, 0, 126, 320, 2, INK);
  box(c, 0, 128, 320, 52, palette.floor);
  for (let x = 14; x < 320; x += 34) box(c, x, 142, 1, 38, FLOOR_LINE);
  box(c, 0, 128, 320, 1, FLOOR_LINE);
  drawWindow(c, night, room);
  drawRug(c, room);
  drawCouch(c, roomAnchors(room).couch ?? 70);
  drawLamp(c);
  drawBookshelf(c, Math.max(0, Math.floor(publishedCount)));
  drawDeskStool(c, roomAnchors(room).desk ?? 100);
  drawDesk(c, night);
  drawDecorations(c, decorations);
}
