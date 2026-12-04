/* Ferdinand — hand-authored sprite assets (pixel grids).
   Authoring is in character-local coordinates; scene placement happens in the
   composer. Every pixel below is a deliberate choice, not a numeric fill. */
import { makeGrid } from './grid.mjs';
import { R, px, dither, mirrorX } from './author.mjs';

export const PALETTE = {
  '#': '#2b2118', // ink / outline
  f: '#8d6b4a',   // fur mid
  F: '#a8845e',   // fur light
  d: '#6f543a',   // fur dark
  D: '#54402e',   // fur deepest / trouser shade
  m: '#e3cba4',   // muzzle cream
  M: '#c9ae85',   // muzzle shade
  e: '#b57a63',   // ear inner
  E: '#a96a52',   // ear inner shade
  n: '#241b12',   // near-black (eyes/nose)
  g: '#3a2f26',   // glasses
  c: '#c8b890',   // glint
  r: '#7d5f42',   // tail
  w: '#6b4a2f',   // chair wood
  W2: '#8a5f3d',  // chair midtone
  l: '#a5744a',   // chair highlight
  W: '#5f7261',   // waistcoat
  v: '#46564b',   // waistcoat shade
  x: '#71836f',   // waistcoat light
  S: '#f2ead8',   // shirt / collar
  b: '#b3783a',   // brass
  T: '#b3783a',   // bowtie ochre
  k: '#8d5a28',   // bowtie dark
  B: '#8d5a28',   // bowtie deepest
  a: '#a6482f',   // scarf terracotta
  o: '#c46a4a',   // scarf light
  p: '#47606f',   // cap slate
  q: '#5d7484',   // cap light
  s: '#8a6238',   // contact shadow
  X: '#54341e',   // shoe deep
  u: '#54402e',   // trouser shade
};

/* ---------- HEAD v6 — front-facing, symmetric authored silhouette ----------
   Local box 30 × 24. Facing the viewer (desk-writer pose). Authored as the
   left half only; mirrored programmatically (symmetry is a tool, not shape
   generation). Eyes are drawn by face overlays, never here.
   Half-width 15 (x 0..14); mirror maps x -> 29 - x. */
export function paintHead(c) {
  /* Head v9 — solid dome. Ears are mirrored halves; the dome is full-width
     rows (no mirrors → no center seam → no speckles). Facing front. */
  const H = 15, W = 30;
  // ---- ears: mirrored halves (outline rows + fur + inner pink)
  const ear = [
    [0, 4, 4, '#'],
    [1, 2, 8, '#'],
    [2, 1, 10, '#'],
    [3, 1, 2, '#'], [3, 4, 6, '#'], [3, 10, 1, '#'],
    [4, 1, 2, '#'], [4, 4, 6, '#'], [4, 10, 1, '#'],
    [5, 1, 2, '#'], [5, 4, 6, '#'], [5, 10, 1, '#'],
    [6, 2, 2, '#'], [6, 5, 4, '#'], [6, 9, 2, '#'],
    [7, 3, 8, '#'],
    [8, 4, 6, '#'],
  ];
  const earFur = [
    [1, 3, 6, 'f'],
    [2, 2, 8, 'f'],
    [3, 2, 8, 'f'],
    [4, 2, 8, 'f'],
    [5, 2, 8, 'f'],
    [6, 3, 6, 'f'],
    [7, 4, 6, 'f'],
    [8, 5, 4, 'f'],
  ];
  const earIn = [
    [3, 4, 4, 'e'],
    [4, 4, 4, 'e'],
    [5, 4, 4, 'e'],
    [6, 6, 2, 'e'],
    [3, 7, 1, 'E'],
    [4, 7, 1, 'E'],
    [5, 7, 1, 'E'],
  ];
  const mirror = (list) => list.flatMap(([y, x, w, k]) => [
    [y, x, w, k],
    [y, W - x - w, w, k],
  ]);
  R(c, mirror(ear));
  R(c, mirror(earFur));
  R(c, mirror(earIn));
  // ---- solid dome: full-width rows from brow line to chin
  R(c, [
    [6, 4, 22, '#'],
    [7, 2, 26, '#'],
    [8, 1, 28, '#'],
    [9, 0, 30, '#'],
    [10, 0, 30, '#'],
    [11, 0, 30, '#'],
    [12, 0, 30, '#'],
    [13, 0, 30, '#'],
    [14, 0, 30, '#'],
    [15, 1, 28, '#'],
    [16, 2, 26, '#'],
    [17, 3, 24, '#'],
    [18, 4, 22, '#'],
    [19, 5, 20, '#'],
    [20, 7, 16, '#'],
    [21, 8, 14, '#'],
    [22, 10, 10, '#'],
  ]);
  R(c, [
    [7, 3, 24, 'f'],
    [8, 2, 26, 'f'],
    [9, 1, 28, 'f'],
    [10, 1, 28, 'f'],
    [11, 1, 28, 'f'],
    [12, 1, 28, 'f'],
    [13, 1, 28, 'f'],
    [14, 1, 28, 'f'],
    [15, 2, 26, 'f'],
    [16, 3, 24, 'f'],
    [17, 4, 22, 'f'],
    [18, 5, 20, 'f'],
    [19, 6, 18, 'f'],
    [20, 8, 14, 'f'],
    [21, 9, 12, 'f'],
  ]);
  // ---- muzzle: cream, centered, soft-stepped edges
  R(c, [
    [12, 12, 6, 'm'],
    [13, 9, 12, 'm'],
    [14, 8, 14, 'm'],
    [15, 7, 16, 'm'],
    [16, 9, 12, 'm'],
    [17, 11, 8, 'm'],
  ]);
  px(c, [[8, 16], [21, 16], [10, 17], [19, 17]], 'M');
  // ---- nose: small wedge with one glint pixel
  px(c, [[13, 12], [14, 12], [15, 12], [16, 12], [14, 13], [15, 13]], 'n');
  px(c, [[13, 12]], 'c');
  // ---- chin tick + upper-left catch-light pixel
  px(c, [[14, 19], [15, 19]], '#');
  px(c, [[5, 10]], 'F');
}

/* ---------- FACES — full-box 30×24 transparent overlays, front-facing ----------
   Eyes sit at y 10-12 over the muzzle line; nose lives in paintHead.
   Left eye anchor x 7..11, right eye anchor x 18..22. */
const blankRows = () => Array.from({ length: 24 }, () => '.'.repeat(30));
const set = (rows, x, y, ch) => { rows[y] = rows[y].slice(0, x) + ch + rows[y].slice(x + 1); };
const eyeL = (rows, y, ch) => { [8, 9, 10].forEach(x => set(rows, x, y, ch)); };
const eyeR = (rows, y, ch) => { [19, 20, 21].forEach(x => set(rows, x, y, ch)); };
const bothEyes = (rows, y, ch) => { eyeL(rows, y, ch); eyeR(rows, y, ch); };
const mouth = (rows, y, x0, x1, ch) => { for (let x = x0; x <= x1; x++) set(rows, x, y, ch); };

export function makeFace(kind) {
  const rows = blankRows();
  if (kind === 'open') {
    bothEyes(rows, 10, 'n'); bothEyes(rows, 11, 'n');
    set(rows, 8, 10, 'c'); set(rows, 19, 10, 'c');
    mouth(rows, 17, 13, 16, 'M');
  } else if (kind === 'down') {
    // lids lowered: dark lash lines only
    eyeL(rows, 11, 'n'); eyeR(rows, 11, 'n');
    set(rows, 8, 10, '#'); set(rows, 10, 10, '#'); set(rows, 19, 10, '#'); set(rows, 21, 10, '#');
    mouth(rows, 17, 13, 16, 'M');
  } else if (kind === 'happy' || kind === 'satisfied') {
    // Quiet smile: softened lid arcs, cheek warmth, and a small lifted mouth.
    [8, 10, 19, 21].forEach(x => set(rows, x, 11, 'n'));
    [9, 20].forEach(x => set(rows, x, 10, 'n'));
    set(rows, 7, 15, 'M'); set(rows, 22, 15, 'M');
    set(rows, 12, 16, 'n'); set(rows, 17, 16, 'n');
    mouth(rows, 17, 13, 16, 'n');
    if (kind === 'satisfied') {
      // A softer, asymmetrical, post-task expression rather than a big grin.
      set(rows, 8, 10, 'M'); set(rows, 21, 11, 'M');
      set(rows, 12, 17, 'M'); set(rows, 17, 17, 'M');
    }
  } else if (kind === 'curious') {
    // One lifted brow, one level brow, and a sideways glance make the asymmetry read at 1×.
    mouth(rows, 8, 7, 11, '#');
    mouth(rows, 7, 19, 22, '#');
    eyeL(rows, 10, 'n');
    [19, 20, 21].forEach(x => set(rows, x, 9, 'n'));
    [20, 21].forEach(x => set(rows, x, 10, 'n'));
    set(rows, 8, 10, 'c'); set(rows, 19, 9, 'c');
    set(rows, 13, 16, 'M'); set(rows, 14, 17, '#'); set(rows, 15, 17, '#');
  } else if (kind === 'fatigue') {
    // Soft, uneven lids and lowered gaze; the ears darken slightly at the edges.
    [8, 9, 10].forEach(x => set(rows, x, 9, 'd'));
    [19, 20, 21].forEach(x => set(rows, x, 10, 'd'));
    eyeL(rows, 11, 'n'); eyeR(rows, 12, 'n');
    set(rows, 4, 4, 'E'); set(rows, 5, 4, 'E');
    set(rows, 24, 4, 'E'); set(rows, 25, 4, 'E');
    set(rows, 12, 16, 'M'); set(rows, 17, 16, 'M');
    mouth(rows, 17, 13, 16, 'M');
    set(rows, 14, 18, 'd'); set(rows, 15, 18, 'd');
  } else if (kind === 'closed') {
    eyeL(rows, 11, 'n'); eyeR(rows, 11, 'n');
  } else if (kind === 'think') {
    // one brow raised; pupils up
    set(rows, 8, 8, '#'); set(rows, 9, 8, '#'); set(rows, 10, 8, '#');
    eyeL(rows, 10, 'n'); eyeR(rows, 10, 'n');
    set(rows, 8, 9, 'c'); set(rows, 19, 9, 'c');
    mouth(rows, 17, 13, 15, 'M');
  } else if (kind === 'surprised' || kind === 'surprise') {
    // Raised brows, tall eyes, and a compact round mouth: distinct from open/idle.
    mouth(rows, 8, 7, 11, '#'); mouth(rows, 7, 19, 22, '#');
    bothEyes(rows, 9, 'n'); bothEyes(rows, 10, 'n'); bothEyes(rows, 11, 'n');
    set(rows, 8, 9, 'c'); set(rows, 19, 9, 'c');
    mouth(rows, 16, 13, 16, 'n'); mouth(rows, 17, 13, 16, 'n'); mouth(rows, 18, 14, 15, 'n');
  } else if (kind === 'focused' || kind === 'concentration') {
    // writing face: eyes low, brow V, mouth flat
    eyeL(rows, 11, 'n'); eyeR(rows, 11, 'n');
    set(rows, 8, 9, '#'); set(rows, 9, 10, '#'); set(rows, 10, 9, '#');
    set(rows, 19, 9, '#'); set(rows, 20, 10, '#'); set(rows, 21, 9, '#');
    mouth(rows, 17, 13, 16, '#');
  } else if (kind === 'smile') {
    // brows neutral, mouth a quiet smile
    bothEyes(rows, 10, 'n'); bothEyes(rows, 11, 'n');
    set(rows, 8, 10, 'c'); set(rows, 19, 10, 'c');
    mouth(rows, 16, 12, 17, 'n');
    set(rows, 13, 17, '#'); set(rows, 14, 18, '#'); set(rows, 15, 18, '#'); set(rows, 16, 17, '#');
  } else if (kind === 'sleepy') {
    // heavy lids, small frown
    eyeL(rows, 11, 'n'); eyeR(rows, 11, 'n');
    set(rows, 8, 10, '#'); set(rows, 9, 10, '#'); set(rows, 10, 10, '#');
    set(rows, 19, 10, '#'); set(rows, 20, 10, '#'); set(rows, 21, 10, '#');
    set(rows, 13, 17, 'M'); set(rows, 16, 17, 'M'); set(rows, 14, 17, '#'); set(rows, 15, 17, '#');
  }
  return makeGrid(rows, PALETTE);
}

/* ---------- Torso — full-width authored rows, wrap-coat ----------
   Local box 34 × 39; origin = top of shoulders. Every row is explicit. */
export function paintTorso(c, { long = true } = {}) {
  const W = 34;
  const ink = [
    [0, 10, 14], [1, 7, 20], [2, 5, 24], [3, 4, 26], [4, 3, 28],
    [5, 2, 30], [6, 2, 30], [7, 2, 30], [8, 2, 30],
    [9, 3, 28], [10, 3, 28], [11, 3, 28], [12, 3, 28],
    [13, 3, 28], [14, 3, 28], [15, 4, 26], [16, 4, 26],
    [17, 4, 26], [18, 4, 26], [19, 4, 26], [20, 4, 26], [21, 5, 24], [22, 5, 24], [23, 6, 22],
  ];
  const fill = [
    [1, 8, 18], [2, 6, 22], [3, 5, 24], [4, 4, 26],
    [5, 3, 28], [6, 3, 28], [7, 3, 28], [8, 3, 28],
    [9, 4, 26], [10, 4, 26], [11, 4, 26], [12, 4, 26],
    [13, 4, 26], [14, 4, 26], [15, 5, 24], [16, 5, 24],
    [17, 5, 24], [18, 5, 24], [19, 5, 24], [20, 5, 24], [21, 6, 22], [22, 6, 22], [23, 7, 20],
  ];
  const lowerInk = [[24, 6, 22], [25, 6, 22], [26, 6, 22], [27, 6, 22], [28, 6, 22], [29, 6, 22], [30, 7, 20], [31, 7, 20], [32, 7, 20], [33, 7, 20], [34, 8, 18], [35, 8, 18], [36, 8, 18], [37, 8, 18], [38, 9, 16]];
  const lowerFill = [[24, 7, 20], [25, 7, 20], [26, 7, 20], [27, 7, 20], [28, 7, 20], [29, 7, 20], [30, 8, 18], [31, 8, 18], [32, 8, 18], [33, 8, 18], [34, 9, 16], [35, 9, 16], [36, 9, 16], [37, 9, 16], [38, 10, 14]];
  R(c, [...ink, ...(long ? lowerInk : [])].map(([y, x, w]) => [y, x, w, '#']));
  R(c, [...fill, ...(long ? lowerFill : [])].map(([y, x, w]) => [y, x, w, 'W']));
  // wrap edge: soft vertical line, collar to hem
  const hem = long ? 38 : 23;
  for (let y = 4; y <= hem; y++) { c.fillStyle = PALETTE['v']; c.fillRect(16, y, 2, 1); }
  // brass buttons on the wrap line
  px(c, [[16, 10], [16, 16]], 'b');
  // waistcoat pocket ticks
  px(c, [[7, 17], [26, 17]], 'v');
  // armhole inner shading (separates arm from torso)
  px(c, [[4, 8], [3, 9], [3, 10], [4, 11], [29, 8], [30, 9], [30, 10], [29, 11]], 'v');
  // collar: small cream V at the neckline, above the wrap line
  px(c, [[16, 0], [15, 1], [18, 1], [14, 2], [19, 2]], 'S');
  // upper-left catch-light on the shoulder
  px(c, [[4, 3], [3, 4], [3, 5], [2, 6], [2, 7]], 'x');
  // lower-right inner shade
  px(c, [[29, 5], [30, 6], [30, 7], [29, 8], [29, 9], [28, 10], [28, 11], [27, 12], [27, 13]], 'v');
}

/* Legs for the standing silhouette (independent layer; seated omits it)
   Local box 34 × 46; origin = top of hips. The 2px center gap from y8 down
   is never painted (true transparency) — the room shows through. */
export function paintLegs(c) {
  const W = 34;
  const half = [
    [0, 8, 8, '#'],
    [1, 6, 10, '#'],
    [2, 6, 10, '#'],
    [3, 6, 10, '#'],
    [4, 6, 10, '#'],
    [5, 7, 9, '#'],
    [6, 7, 9, '#'],
    [7, 7, 9, '#'],
    [8, 7, 9, '#'],
    [9, 8, 8, '#'],
    [10, 8, 8, '#'],
    [11, 8, 8, '#'],
    [12, 8, 8, '#'],
    [13, 8, 8, '#'],
    [14, 8, 8, '#'],
    [15, 8, 8, '#'],
    [16, 7, 9, '#'],
    [17, 7, 9, '#'],
  ];
  const fill = [
    [1, 7, 8, 'D'], [2, 7, 8, 'D'], [3, 7, 8, 'D'], [4, 7, 8, 'D'],
    [5, 8, 7, 'D'], [6, 8, 7, 'D'], [7, 8, 7, 'D'], [8, 8, 7, 'D'],
    [9, 9, 6, 'D'], [10, 9, 6, 'D'], [11, 9, 6, 'D'], [12, 9, 6, 'D'],
    [13, 9, 6, 'D'], [14, 9, 6, 'D'], [15, 9, 6, 'D'],
    [16, 8, 7, 'd'], [17, 8, 7, 'd'],
  ];
  R(c, mirrorX(half, W));
  R(c, mirrorX(fill, W));
  // hip block solid (rows 0-7): center runs
  R(c, [[0, 13, 8, '#'], [0, 14, 6, 'D'], [1, 15, 4, 'D'], [2, 15, 4, 'D'], [3, 15, 4, 'D'], [4, 15, 4, 'D'], [5, 15, 4, 'D'], [6, 15, 4, 'D'], [7, 15, 4, 'D']]);
  // shoes: dark wedges with a 1px glint
  R(c, [
    [18, 7, 9, '#'], [19, 6, 10, '#'], [20, 6, 10, '#'],
    [18, 18, 9, '#'], [19, 18, 10, '#'], [20, 18, 10, '#'],
  ]);
  px(c, [[19, 7], [19, 19]], 'c');
}

/* ---------- Chair — independent furniture layer, ladderback ---------- */
export function paintChair(c) {
  // Local box 64 × 48; origin = top of rail. Wood tones; symmetric.
  const W = 64;
  const half = [
    // post with finial
    [0, 3, 5, '#'],
    [1, 2, 7, '#'],
    [2, 3, 5, '#'],
    [3, 4, 3, '#'],
    [4, 3, 5, 'w'],
    [5, 3, 5, 'w'],
    [6, 4, 3, 'w'],
    [7, 4, 3, 'w'],
    // (post continues below the slats, hidden behind torso)
    [8, 4, 3, 'w'], [9, 4, 3, 'w'], [10, 4, 3, 'w'], [11, 4, 3, 'w'],
    [12, 4, 3, 'w'], [13, 4, 3, 'w'], [14, 4, 3, 'w'], [15, 4, 3, 'w'],
    [16, 4, 3, 'w'], [17, 4, 3, 'w'], [18, 4, 3, 'w'], [19, 4, 3, 'w'],
    [20, 4, 3, 'w'], [21, 4, 3, 'w'], [22, 4, 3, 'w'], [23, 4, 3, 'w'],
    [24, 4, 3, 'w'], [25, 4, 3, 'w'], [26, 4, 3, 'w'], [27, 4, 3, 'w'],
    [28, 4, 3, 'w'], [29, 4, 3, 'w'], [30, 4, 3, 'w'], [31, 4, 3, 'w'],
    [32, 4, 3, 'w'], [33, 4, 3, 'w'], [34, 4, 3, 'w'], [35, 4, 3, 'w'],
    [36, 4, 3, 'w'], [37, 4, 3, 'w'], [38, 4, 3, 'w'], [39, 4, 3, 'w'],
    [40, 4, 3, 'w'], [41, 4, 3, '#'],   // foot
  ];
  R(c, mirrorX(half, W));
  // finial glints
  px(c, [[1, 3], [1, 60]], 'l');
  // top rail: stepped shallow arch between the posts
  R(c, [
    [5, 6, 52, '#'],
    [6, 5, 54, '#'],
    [7, 4, 56, '#'],
    [8, 4, 56, 'w'],
    [9, 5, 54, 'w'],
    [10, 6, 52, '#'],
  ]);
  R(c, [[7, 5, 54, 'l'], [8, 5, 54, 'W2']]);
  // slats
  R(c, [[15, 5, 54, '#'], [16, 5, 54, 'w'], [17, 5, 54, 'w'], [18, 5, 54, '#']]);
  R(c, [[16, 6, 52, 'l']]);
  R(c, [[26, 5, 54, '#'], [27, 5, 54, 'w'], [28, 5, 54, 'w'], [29, 5, 54, '#']]);
  R(c, [[27, 6, 52, 'l']]);
  // post shading: inner edge darker
  R(c, [[4, 7, 1, '#'], [10, 7, 1, '#'], [20, 7, 1, '#'], [30, 7, 1, '#'], [4, 56, 1, '#'], [10, 56, 1, '#'], [20, 56, 1, '#'], [30, 56, 1, '#']]);
}

/* ---------- Accessories — independent overlay layers ---------- */
export function paintBowtie(c) {
  // Local box 12 × 6; origin = collar center-top.
  R(c, [
    [0, 0, 4, 'T'], [0, 8, 4, 'T'],
    [1, 0, 4, 'T'], [1, 8, 4, 'T'],
    [2, 1, 2, 'T'], [2, 9, 2, 'T'],
  ]);
  px(c, [[0, 1], [0, 9]], 'k');
  R(c, [[1, 4, 4, 'k'], [2, 4, 4, 'k']]);
  px(c, [[1, 5], [2, 6]], '#');
}

export function paintScarf(c) {
  // Local box 20 × 14; wraps the collar; ends hang over the chest.
  R(c, [
    [0, 2, 16, '#'],
    [1, 1, 18, '#'],
    [2, 0, 20, '#'],
    [3, 0, 20, 'a'],
    [4, 1, 18, 'a'],
    [5, 2, 16, 'a'],
    [6, 3, 14, '#'],
  ]);
  // hanging end
  R(c, [
    [6, 8, 5, '#'],
    [7, 8, 5, 'a'],
    [8, 8, 5, 'a'],
    [9, 8, 5, 'a'],
    [10, 8, 5, 'a'],
    [11, 8, 5, '#'],
  ]);
  px(c, [[2, 4], [3, 3], [8, 9], [9, 9], [10, 9]], 'o');
  // fringe
  px(c, [[12, 8], [12, 10], [12, 12]], '#');
}

export function paintCap(c) {
  // Local box 30 × 8; soft cap sits on the dome between the ears.
  R(c, [
    [0, 9, 12, '#'],
    [1, 7, 16, '#'],
    [2, 5, 20, '#'],
    [3, 4, 22, 'p'],
    [4, 3, 24, 'p'],
    [5, 2, 26, 'p'],
    [6, 2, 26, '#'],
    [7, 1, 28, '#'],
  ]);
  R(c, [[4, 4, 22, 'q'], [5, 3, 24, 'q']]);
  // button on top
  px(c, [[0, 14], [0, 15], [1, 14]], 'k');
  // brim catch-light
  px(c, [[6, 4], [6, 5], [6, 6]], 'o');
}

export function paintGlasses(c) {
  // Local box 30 × 24 (same box as the head face overlay). Frames only;
  // the eyes stay fully visible inside the rings.
  R(c, [
    [9, 7, 5, 'g'], [9, 18, 5, 'g'],
    [10, 6, 1, 'g'], [10, 12, 1, 'g'], [10, 17, 1, 'g'], [10, 23, 1, 'g'],
    [11, 6, 1, 'g'], [11, 12, 1, 'g'], [11, 17, 1, 'g'], [11, 23, 1, 'g'],
    [12, 7, 5, 'g'], [12, 18, 5, 'g'],
  ]);
  // bridge
  px(c, [[10, 13], [10, 14], [10, 15], [10, 16]], 'g');
  // glints
  px(c, [[9, 8], [9, 19]], 'c');
}

/* ---------- Seated & transitional legs (strip set) ---------- */
export function paintLegsSeated(c) {
  // Local box 34 × 34; origin = hip line. Thigh bumps + shin drops. Symmetric.
  const W = 34;
  const half = [
    // thigh bump
    [0, 1, 9, '#'],
    [1, 0, 11, '#'],
    [2, 0, 12, '#'],
    [3, 0, 12, '#'],
    [4, 1, 11, '#'],
    [5, 2, 10, '#'],
    [6, 3, 8, '#'],
    // shin
    [7, 3, 6, '#'],
    [8, 2, 7, '#'],
    [9, 2, 7, '#'],
    [10, 2, 7, '#'],
    [11, 2, 7, '#'],
    [12, 2, 7, '#'],
    [13, 2, 7, '#'],
    [14, 2, 7, '#'],
    [15, 2, 7, '#'],
    [16, 2, 7, '#'],
    [17, 2, 7, '#'],
    [18, 2, 7, '#'],
    [19, 2, 7, '#'],
    [20, 1, 8, '#'],
    [21, 1, 8, '#'],
    [22, 1, 8, '#'],
    // shoe
    [23, 0, 10, '#'],
    [24, 0, 10, '#'],
    [25, 1, 9, '#'],
  ];
  const fill = [
    [1, 1, 9, 'D'], [2, 1, 10, 'D'], [3, 1, 10, 'D'], [4, 2, 9, 'D'], [5, 3, 8, 'D'], [6, 4, 6, 'D'],
    [7, 3, 6, 'D'], [8, 3, 5, 'D'], [9, 3, 5, 'D'], [10, 3, 5, 'D'], [11, 3, 5, 'D'], [12, 3, 5, 'D'],
    [13, 3, 5, 'D'], [14, 3, 5, 'D'], [15, 3, 5, 'D'], [16, 3, 5, 'D'], [17, 3, 5, 'D'], [18, 3, 5, 'D'],
    [19, 3, 5, 'D'], [20, 2, 6, 'd'], [21, 2, 6, 'd'], [22, 2, 6, 'd'],
  ];
  R(c, mirrorX(half, W));
  R(c, mirrorX(fill, W));
  // knee catch-lights
  px(c, [[2, 3], [2, 30]], 'F');
  // shoe glints
  px(c, [[24, 2], [24, 31]], 'c');
}

export function paintLegsDiagonal(c) {
  // Rise keyframe: legs at ~40°, wide stable stance. Symmetric halves.
  const W = 34;
  const half = [
    [0, 8, 7, '#'],   // hip
    [1, 9, 6, '#'],
    [2, 9, 6, '#'],
    [3, 10, 5, '#'],
    [4, 10, 5, '#'],
    [5, 9, 5, '#'],
    [6, 8, 5, '#'],
    [7, 7, 5, '#'],
    [8, 7, 5, '#'],
    [9, 6, 5, '#'],
    [10, 5, 5, '#'],
    [11, 5, 5, '#'],
    [12, 4, 5, '#'],
    [13, 3, 5, '#'],
    [14, 3, 5, '#'],
    [15, 2, 5, '#'],
    [16, 2, 5, '#'],
    [17, 1, 6, '#'],
    [18, 0, 8, '#'],  // shoe wedge
    [19, 0, 8, '#'],
    [20, 1, 7, '#'],
  ];
  const fill = [
    [0, 9, 5, 'D'], [1, 10, 4, 'D'], [2, 10, 4, 'D'], [3, 11, 3, 'D'], [4, 11, 3, 'D'],
    [5, 10, 3, 'D'], [6, 9, 3, 'D'], [7, 8, 3, 'D'], [8, 8, 3, 'D'], [9, 7, 3, 'D'],
    [10, 6, 3, 'D'], [11, 6, 3, 'D'], [12, 5, 3, 'D'], [13, 4, 3, 'D'], [14, 4, 3, 'D'],
    [15, 3, 3, 'D'], [16, 3, 3, 'D'], [17, 2, 4, 'd'],
  ];
  R(c, mirrorX(half, W));
  R(c, mirrorX(fill, W));
  px(c, [[19, 1], [19, 32]], 'c');
}

/* Walk phases — two contacts and a passing pose */
export function paintLegsWalkA(c) {
  // Left leg forward (planted), right leg trailing (toe). Symmetric base, asymmetric legs.
  const W = 34;
  // hip block
  R(c, [[0, 9, 16, '#'], [0, 10, 14, 'D'], [1, 9, 16, '#'], [1, 10, 14, 'D'], [2, 8, 18, '#'], [2, 9, 16, 'D'], [3, 8, 18, '#'], [3, 9, 16, 'D']]);
  // left leg planted: vertical, slightly ahead
  R(c, [[4, 8, 6, '#'], [4, 9, 4, 'D'], [5, 7, 6, '#'], [5, 8, 4, 'D'], [6, 7, 6, '#'], [6, 8, 4, 'D'], [7, 7, 6, '#'], [7, 8, 4, 'D'], [8, 7, 6, '#'], [8, 8, 4, 'D'], [9, 7, 6, '#'], [9, 8, 4, 'D'], [10, 7, 6, '#'], [10, 8, 4, 'D'], [11, 7, 6, '#'], [11, 8, 4, 'D'], [12, 7, 6, '#'], [12, 8, 4, 'D'], [13, 7, 6, '#'], [13, 8, 4, 'd']]);
  // planted left shoe: defined sole reaches the floor contact row y=20
  R(c, [[14, 4, 9, '#'], [15, 4, 9, '#'], [16, 5, 8, '#'], [17, 5, 8, '#'], [18, 4, 10, '#'], [19, 3, 11, '#'], [20, 3, 11, '#']]);
  R(c, [[15, 5, 7, 'X'], [16, 6, 6, 'X'], [17, 6, 6, 'X'], [18, 5, 8, 'X'], [19, 4, 9, 'X']]);
  px(c, [[15, 5]], 'c');
  // right leg trailing: diagonal back, toe-down
  R(c, [[4, 19, 6, '#'], [4, 20, 4, 'D'], [5, 20, 6, '#'], [5, 21, 4, 'D'], [6, 21, 6, '#'], [6, 22, 4, 'D'], [7, 22, 5, '#'], [7, 23, 3, 'D'], [8, 22, 5, '#'], [8, 23, 3, 'D'], [9, 23, 5, '#'], [9, 24, 3, 'D'], [10, 24, 4, '#'], [10, 25, 2, 'D'], [11, 25, 4, '#']]);
  // right shoe: toe only
  R(c, [[12, 26, 5, '#'], [13, 27, 4, '#'], [14, 28, 3, '#']]);
}

export function paintLegsWalkB(c) {
  const W = 34;
  // mirror of A, hand-swapped: right leg planted forward, left trailing toe
  R(c, [[0, 9, 16, '#'], [0, 10, 14, 'D'], [1, 9, 16, '#'], [1, 10, 14, 'D'], [2, 8, 18, '#'], [2, 9, 16, 'D'], [3, 8, 18, '#'], [3, 9, 16, 'D']]);
  R(c, [[4, 20, 6, '#'], [4, 21, 4, 'D'], [5, 21, 6, '#'], [5, 22, 4, 'D'], [6, 21, 6, '#'], [6, 22, 4, 'D'], [7, 21, 6, '#'], [7, 22, 4, 'D'], [8, 21, 6, '#'], [8, 22, 4, 'D'], [9, 21, 6, '#'], [9, 22, 4, 'D'], [10, 21, 6, '#'], [10, 22, 4, 'D'], [11, 21, 6, '#'], [11, 22, 4, 'D'], [12, 21, 6, '#'], [12, 22, 4, 'D'], [13, 21, 6, '#'], [13, 22, 4, 'd']]);
  R(c, [[14, 21, 9, '#'], [15, 21, 9, '#'], [16, 21, 8, '#'], [17, 21, 8, '#'], [18, 20, 10, '#'], [19, 20, 11, '#'], [20, 20, 11, '#']]);
  R(c, [[15, 22, 7, 'X'], [16, 22, 6, 'X'], [17, 22, 6, 'X'], [18, 21, 8, 'X'], [19, 21, 9, 'X']]);
  px(c, [[15, 28]], 'c');
  R(c, [[4, 9, 6, '#'], [4, 10, 4, 'D'], [5, 8, 6, '#'], [5, 9, 4, 'D'], [6, 7, 6, '#'], [6, 8, 4, 'D'], [7, 6, 5, '#'], [7, 7, 3, 'D'], [8, 6, 5, '#'], [8, 7, 3, 'D'], [9, 5, 5, '#'], [9, 6, 3, 'D'], [10, 5, 4, '#'], [10, 6, 2, 'D'], [11, 4, 4, '#']]);
  R(c, [[12, 3, 5, '#'], [13, 3, 4, '#'], [14, 3, 3, '#']]);
}

export function paintLegsPass(c) {
  // Passing pose: legs together, feet under hips, body at full height.
  const W = 34;
  R(c, [[0, 9, 16, '#'], [0, 10, 14, 'D'], [1, 9, 16, '#'], [1, 10, 14, 'D'], [2, 8, 18, '#'], [2, 9, 16, 'D'], [3, 8, 18, '#'], [3, 9, 16, 'D']]);
  R(c, [[4, 10, 5, '#'], [4, 11, 3, 'D'], [5, 10, 5, '#'], [5, 11, 3, 'D'], [6, 10, 5, '#'], [6, 11, 3, 'D'], [7, 10, 5, '#'], [7, 11, 3, 'D'], [8, 10, 5, '#'], [8, 11, 3, 'D'], [9, 10, 5, '#'], [9, 11, 3, 'D'], [10, 10, 5, '#'], [10, 11, 3, 'D'], [11, 10, 5, '#'], [11, 11, 3, 'D'], [12, 10, 5, '#'], [12, 11, 3, 'd']]);
  R(c, [[4, 19, 5, '#'], [4, 20, 3, 'D'], [5, 19, 5, '#'], [5, 20, 3, 'D'], [6, 19, 5, '#'], [6, 20, 3, 'D'], [7, 19, 5, '#'], [7, 20, 3, 'D'], [8, 19, 5, '#'], [8, 20, 3, 'D'], [9, 19, 5, '#'], [9, 20, 3, 'D'], [10, 19, 5, '#'], [10, 20, 3, 'D'], [11, 19, 5, '#'], [11, 20, 3, 'D'], [12, 19, 5, '#'], [12, 20, 3, 'd']]);
  R(c, [[13, 9, 7, '#'], [14, 8, 8, '#'], [15, 8, 8, '#']]);
  R(c, [[13, 18, 7, '#'], [14, 18, 8, '#'], [15, 18, 8, '#']]);
  px(c, [[14, 9], [14, 24]], 'c');
}

export function paintShadow(c) {
  // Flat contact shadow, 2 rows; moves with the character (it is part of the
  // character layer, not the room).
  R(c, [[0, 6, 22, 's'], [1, 3, 28, 's']]);
}
