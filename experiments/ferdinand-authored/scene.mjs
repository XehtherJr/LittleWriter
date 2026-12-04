/* Scene composer for the authored Ferdinand study.
   Every draw is in character-local or scene coordinates, but the CHARACTER is
   assembled from independent layers with integer offsets only. No skeletons,
   no interpolation engines — just authored layers placed by the composer. */
import { PALETTE } from './sprites.mjs';
import * as S from './sprites.mjs';
import { drawGrid } from './grid.mjs';
import { R } from './author.mjs';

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

/* ---------- Character-local arm keyframes (authored pixel poses) ----------
   Coordinates are relative to the torso origin, never the room. The 1px pen
   nib lands on the paper row at y=38 (scene y=120); lift clears it by 7px.
   Explicit run clusters keep the forearm, wrist, hand and pen readable at 1×. */
const UPPER_ARM = {
  outline: [[12,26,6,'#'],[13,25,8,'#'],[14,26,7,'#'],[15,27,7,'#'],[16,28,7,'#'],[17,29,7,'#'],[18,30,7,'#'],[19,31,7,'#'],[20,32,8,'#'],[21,33,8,'#'],[22,33,7,'#'],[23,33,6,'#']],
  fill: [[13,26,6,'f'],[14,27,5,'f'],[15,28,5,'f'],[16,29,5,'f'],[17,30,5,'f'],[18,31,5,'f'],[19,32,5,'f'],[20,33,6,'f'],[21,34,6,'f'],[22,34,5,'f']],
  shade: [[20,33,1,'d'],[21,34,1,'d'],[22,34,1,'d']],
};
const FOREARM = {
  writeA: [[21,35,7,'#'],[22,35,7,'#'],[23,36,7,'#'],[24,37,7,'#'],[25,38,7,'#'],[26,39,7,'#'],[27,40,7,'#'],[28,41,7,'#'],[22,36,5,'f'],[23,37,5,'f'],[24,38,5,'f'],[25,39,5,'f'],[26,40,5,'f'],[27,41,5,'F']],
  writeB: [[21,35,7,'#'],[22,35,7,'#'],[23,36,8,'#'],[24,38,8,'#'],[25,40,8,'#'],[26,42,8,'#'],[27,44,7,'#'],[22,36,5,'f'],[23,37,6,'f'],[24,39,6,'f'],[25,41,6,'f'],[26,43,6,'F']],
  writeC: [[21,35,7,'#'],[22,35,8,'#'],[23,37,8,'#'],[24,39,9,'#'],[25,42,9,'#'],[26,45,8,'#'],[22,36,6,'f'],[23,38,6,'f'],[24,40,7,'f'],[25,43,7,'F']],
  writeD: [[21,35,7,'#'],[22,35,9,'#'],[23,38,9,'#'],[24,41,10,'#'],[25,45,9,'#'],[26,48,8,'#'],[22,36,7,'f'],[23,39,7,'f'],[24,42,8,'f'],[25,46,7,'F']],
  lift: [[18,35,7,'#'],[19,35,8,'#'],[20,37,8,'#'],[21,39,8,'#'],[22,41,8,'#'],[23,43,8,'#'],[19,36,6,'f'],[20,38,6,'f'],[21,40,6,'f'],[22,42,6,'F']],
  return: [[21,35,7,'#'],[22,35,7,'#'],[23,36,7,'#'],[24,37,7,'#'],[25,38,7,'#'],[26,39,7,'#'],[22,36,5,'f'],[23,37,5,'f'],[24,38,5,'f'],[25,39,5,'F']],
};
const HAND = {
  outline: [[0,1,5,'#'],[1,0,7,'#'],[2,0,8,'#'],[3,1,7,'#'],[4,2,5,'#']],
  fill: [[1,1,5,'F'],[2,1,6,'f'],[3,2,5,'f'],[4,3,3,'d']],
  grip: [[1,2,1,'d'],[1,4,1,'d'],[2,3,1,'#'],[2,5,1,'F'],[3,4,1,'d'],[3,5,1,'F']],
};
const WRITE_POSES = {
  writeA: { hand:[39,27], forearm:'writeA', pen:[[42,29],[43,30],[43,31],[44,32],[44,33],[45,34],[45,35],[46,36],[46,37],[46,38]], nib:[46,38], band:[44,33], contact:true },
  writeB: { hand:[43,26], forearm:'writeB', pen:[[46,28],[47,29],[47,30],[48,31],[48,32],[49,33],[49,34],[50,35],[50,36],[50,37],[50,38]], nib:[50,38], band:[48,32], contact:true },
  writeC: { hand:[47,25], forearm:'writeC', pen:[[50,27],[51,28],[51,29],[52,30],[52,31],[53,32],[53,33],[54,34],[54,35],[54,36],[54,37],[54,38]], nib:[54,38], band:[52,31], contact:true },
  writeD: { hand:[50,24], forearm:'writeD', pen:[[53,26],[54,27],[54,28],[55,29],[55,30],[56,31],[56,32],[57,33],[57,34],[58,35],[58,36],[58,37],[58,38]], nib:[58,38], band:[55,30], contact:true },
  writeA2: { hand:[39,27], forearm:'writeA', pen:[[42,29],[43,30],[43,31],[44,32],[44,33],[45,34],[45,35],[46,36],[46,37]], nib:[46,37], band:[44,33], contact:true },
  writeB2: { hand:[43,26], forearm:'writeB', pen:[[46,28],[47,29],[47,30],[48,31],[48,32],[49,33],[49,34],[50,35],[50,36],[50,37]], nib:[50,37], band:[48,32], contact:true },
  writeC2: { hand:[47,25], forearm:'writeC', pen:[[50,27],[51,28],[51,29],[52,30],[52,31],[53,32],[53,33],[54,34],[54,35],[54,36],[54,37]], nib:[54,37], band:[52,31], contact:true },
  lift: { hand:[50,18], forearm:'lift', pen:[[53,20],[54,21],[54,22],[55,23],[55,24],[56,25],[56,26],[57,27],[57,28],[58,29],[58,30],[58,31]], nib:[58,31], band:[55,24], contact:false },
  return: { hand:[39,25], forearm:'return', pen:[[42,27],[43,28],[43,29],[44,30],[44,31],[45,32],[45,33]], nib:[45,33], band:[44,30], contact:false },
};
const HANG = [[6,26,8,'#'],[7,26,9,'#'],[8,27,9,'#'],[9,28,8,'#'],[10,28,7,'#'],[11,28,6,'#'],[12,28,6,'#'],[13,28,6,'#'],[14,28,6,'#'],[15,28,6,'#'],[16,28,6,'#'],[17,28,6,'#'],[18,28,6,'#'],[19,28,6,'#'],[20,28,6,'#'],[21,28,6,'#'],[22,28,6,'#'],[23,28,6,'#'],[24,28,6,'#'],[25,28,6,'#'],[26,28,6,'#'],[27,28,6,'#'],[7,27,7,'f'],[8,28,7,'f'],[9,29,6,'f'],[10,29,5,'f'],[11,29,4,'f'],[12,29,4,'f'],[13,29,4,'f'],[14,29,4,'f'],[15,29,4,'f'],[16,29,4,'f'],[17,29,4,'f'],[18,29,4,'f'],[19,29,4,'f'],[20,29,4,'f'],[21,29,4,'f'],[22,29,4,'f'],[23,29,4,'f'],[24,29,4,'f'],[25,29,4,'f'],[26,29,4,'F']];
const HAND_DOWN = [[26,28,6,'#'],[27,27,8,'#'],[28,28,8,'#'],[29,29,6,'#'],[27,28,6,'F'],[28,29,6,'F'],[29,30,4,'f']];
const REST = { arm:[[14,25,8,'#'],[15,25,9,'#'],[16,26,9,'#'],[17,27,9,'#'],[18,28,9,'#'],[19,29,9,'#'],[20,30,9,'#'],[21,31,9,'#'],[22,32,9,'#'],[23,33,9,'#'],[24,34,9,'#'],[25,35,9,'#'],[26,36,9,'#'],[27,37,9,'#'],[15,26,7,'f'],[16,27,7,'f'],[17,28,7,'f'],[18,29,7,'f'],[19,30,7,'f'],[20,31,7,'f'],[21,32,7,'f'],[22,33,7,'f'],[23,34,7,'f'],[24,35,7,'f'],[25,36,7,'f'],[26,37,7,'F']], hand:[[25,36,6,'#'],[26,35,8,'#'],[27,36,8,'#'],[28,38,6,'#'],[26,36,6,'F'],[27,37,6,'F'],[28,39,4,'f']] };
const liftRuns = (runs, dx=0, dy=0) => runs.map(([y,x,w,key]) => [y+dy,x+dx,w,key]);
const drawHand = (c, x, y) => {
  R(c, liftRuns(HAND.outline,x,y).map(([yy,xx,w])=>[yy,xx,w,'#']));
  R(c, liftRuns(HAND.fill,x,y));
  R(c, liftRuns(HAND.grip,x,y));
};

export function drawArm(c, pose, originX, originY) {
  c.save(); c.translate(originX, originY);
  const writing = WRITE_POSES[pose];
  if (writing) {
    R(c, UPPER_ARM.outline); R(c, UPPER_ARM.fill); R(c, UPPER_ARM.shade);
    R(c, FOREARM[writing.forearm]);
    for (const [x,y] of writing.pen) {
      c.fillStyle = PALETTE['#']; c.fillRect(x,y,1,1);
    }
    c.fillStyle = PALETTE.b; c.fillRect(writing.band[0], writing.band[1], 1, 1);
    drawHand(c, writing.hand[0], writing.hand[1]);
    c.fillStyle = PALETTE['#']; c.fillRect(writing.nib[0], writing.nib[1], 1, 1);
  } else if (pose === 'hang') {
    R(c, HANG); R(c, HAND_DOWN);
  } else if (pose === 'rest') {
    R(c, REST.arm); R(c, REST.hand);
  } else {
    throw new Error('unknown arm pose ' + pose);
  }
  c.restore();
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
