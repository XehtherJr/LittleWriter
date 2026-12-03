/* Scene composer for the authored Ferdinand study.
   Every draw is in character-local or scene coordinates, but the CHARACTER is
   assembled from independent layers with integer offsets only. No skeletons,
   no interpolation engines — just authored layers placed by the composer. */
import { PALETTE } from './sprites.mjs';
import * as S from './sprites.mjs';
import { drawGrid } from './grid.mjs';

export const INK = PALETTE['#'];

/* ---------- Desk scene pieces (flat, chunky — authored row runs) ---------- */
export function drawDeskBack(c, F) {
  // Slab: light top face + front edge. Authored rows, not ellipses.
  c.fillStyle = F.DESK_TOP; c.fillRect(62, 122, 196, 5);
  c.fillStyle = '#c08c5c'; c.fillRect(62, 122, 196, 1);           // catch-light
  c.fillStyle = F.DESK_SIDE; c.fillRect(62, 127, 196, 5);
  c.fillStyle = F.DESK_DARK; c.fillRect(62, 131, 196, 1);
}
export function drawDeskFront(c, F) {
  // Modesty panel recessed between two legs, floor-length legs.
  c.fillStyle = F.DESK_SIDE; c.fillRect(70, 132, 180, 18);
  c.fillStyle = F.DESK_DARK; c.fillRect(74, 136, 172, 12);
  c.fillStyle = F.DESK_SIDE; c.fillRect(78, 139, 164, 9);
  // panel frame highlight
  c.fillStyle = '#b08155'; c.fillRect(70, 132, 180, 1);
  // legs
  c.fillStyle = F.DESK_DARK; c.fillRect(66, 132, 10, 36);
  c.fillStyle = '#59341d'; c.fillRect(66, 132, 2, 36);
  c.fillStyle = F.DESK_DARK; c.fillRect(244, 132, 10, 36);
  c.fillStyle = '#59341d'; c.fillRect(252, 132, 2, 36);
}
export function drawPaper(c, F, ticks = 0) {
  // Page seen at a low angle: rows widen toward the viewer.
  c.fillStyle = F.PAGE;      c.fillRect(152, 117, 30, 1);
  c.fillStyle = F.PAGE;      c.fillRect(149, 118, 36, 1);
  c.fillStyle = F.PAGE;      c.fillRect(147, 119, 41, 1);
  c.fillStyle = F.PAGE;      c.fillRect(145, 120, 46, 1);
  c.fillStyle = F.PAGE_BACK; c.fillRect(145, 121, 46, 1);   // near edge
  // Written ticks (letters) fill left→right as the loop advances.
  c.fillStyle = F.LINE;
  const cols = [151, 155, 159, 163, 167, 171, 175, 179, 183];
  for (let i = 0; i < Math.min(ticks, cols.length); i++) {
    c.fillRect(cols[i], 118, 2, 1);
    c.fillRect(cols[i] + 1, 120, 2, 1);
  }
}
export function drawInkwell(c, F) {
  c.fillStyle = F.DESK_DARK; c.fillRect(196, 113, 9, 9);
  c.fillStyle = '#59341d'; c.fillRect(196, 113, 2, 9);
  c.fillStyle = F.BRASS; c.fillRect(199, 112, 3, 1);
  c.fillStyle = '#241b12'; c.fillRect(198, 116, 5, 3);
}

/* ---------- Arm keyframes (authored, scene coords; no solver) ---------- */
export function drawArm(c, F, pose) {
  const fur = F.FUR, dark = F.FUR_DARK, light = F.FUR_LIGHT;
  const P = {
    strokeL: { elbow: [141, 104], paw: [147, 114], tip: [153, 120], down: true },
    strokeR: { elbow: [148, 104], paw: [160, 114], tip: [166, 120], down: true },
    lift:    { elbow: [150, 103], paw: [158, 108], tip: [165, 111], down: false },
    rest:    { elbow: [136, 106], paw: [150, 115], tip: null, down: false },
  }[pose];
  if (!P) throw new Error('unknown arm pose ' + pose);
  // shoulder cap (over torso edge)
  c.fillStyle = fur; c.fillRect(135, 93, 6, 5);
  c.fillStyle = dark; c.fillRect(135, 93, 1, 5);
  // upper arm: stepped diagonal shoulder → elbow
  const [ex, ey] = P.elbow;
  const shoulder = [138, 96];
  const steps = Math.max(Math.abs(ex - shoulder[0]), Math.abs(ey - shoulder[1]));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    c.fillRect(Math.round(shoulder[0] + (ex - shoulder[0]) * t), Math.round(shoulder[1] + (ey - shoulder[1]) * t), 4, 3);
  }
  // forearm: elbow → paw
  const [px0, py0] = P.paw;
  const steps2 = Math.max(Math.abs(px0 - ex), Math.abs(py0 - ey));
  for (let i = 1; i <= steps2; i++) {
    const t = i / steps2;
    c.fillRect(Math.round(ex + (px0 - ex) * t), Math.round(ey + (py0 - ey) * t), 3, 3);
  }
  // elbow shade pixel + paw
  c.fillStyle = dark; c.fillRect(ex, ey + 2, 3, 1);
  c.fillStyle = light; c.fillRect(px0, py0, 4, 3);
  c.fillStyle = fur; c.fillRect(px0, py0 + 3, 4, 1);
  // pen
  if (P.tip) {
    const [tx, ty] = P.tip;
    const n = Math.max(3, Math.round(Math.hypot(tx - px0, ty - py0)));
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = Math.round(px0 + 2 + (tx - px0 - 2) * t), y = Math.round(py0 + 1 + (ty - py0 - 1) * t);
      c.fillStyle = i === Math.floor(n / 2) ? F.BRASS : INK;
      c.fillRect(x, y, 1, 1);
    }
    if (P.down) { c.fillStyle = INK; c.fillRect(tx, ty, 1, 1); }
  }
}


/* Grid-painted contact shadow that travels with the character */
import * as S2 from './sprites.mjs';
export function drawGridShadow(c, x, y) {
  c.save(); c.translate(x, y); S2.paintShadow(c); c.restore();
}

/* ---------- Face over head (head painted at origin hx, hy) ---------- */
export function drawFaceAt(c, kind, hx, hy) {
  drawGrid(c, S.makeFace(kind), hx, hy);
}

/* ---------- Accessory layers, all optional & independent ---------- */
export function drawAccessory(c, kind, hx, hy) {
  c.save();
  switch (kind) {
    case 'bowtie': c.translate(hx + 9, hy + 25); S.paintBowtie(c); break;
    case 'scarf':  c.translate(hx + 5, hy + 23); S.paintScarf(c);  break;
    case 'cap':    c.translate(hx, hy + 2);      S.paintCap(c);    break;
    case 'glasses':c.translate(hx, hy);          S.paintGlasses(c);break;
  }
  c.restore();
}
