/**
 * Ferdinand — an original mouse writer, constructed in code.
 * Native size: 320×180 stage, character ~94 px tall seated.
 * 1 px warm ink on layered warm tones; scanline ellipses only (never arc()).
 * Facing right; drawn BEHIND the desk slab's front edge for real contact.
 */
export const INK = '#2b2118';
export const WALL = '#ece4d2';
export const WALL_SHADE = '#ded3bb';
export const NICHE_BACK = '#e4d9c2';
export const ARCH = '#c9b992';
export const FLOOR = '#b98a5a';
export const FLOOR_LINE = '#8a6238';
export const BASEBOARD = '#a99f85';
export const FUR = '#8d6b4a';
export const FUR_DARK = '#6f543a';
export const FUR_LIGHT = '#a8845e';
export const CREAM = '#efe3c8';
export const MUZZLE = '#e3cba4';
export const EAR_IN = '#c98d6f';
export const EYE = '#241b12';
export const WAIST = '#5f7261';
export const WAIST_DARK = '#46564b';
export const SHIRT = '#f2ead8';
export const BOWTIE = '#b3783a';
export const GLASSES = '#3a2f26';
export const DESK_TOP = '#a5744a';
export const DESK_SIDE = '#8a5c36';
export const DESK_DARK = '#6b4526';
export const PAGE = '#efe9d8';
export const PAGE_BACK = '#ded6bd';
export const LINE = '#8f8878';
export const BRASS = '#c9a24b';
export const LAMP_SHADE = '#b3783a';
export const LAMP_LIT = '#e8c96a';
export const POT = '#a76852';
export const LEAF = '#6f8579';
export const LEAF_DARK = '#54685c';
const BOOKS = ['#5d6f8a', '#a6482f', '#6f8579', '#b3743a', '#47606f', '#8a5a44'];

export const box = (c, x, y, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export const ellipse = (c, cx, cy, rx, ry, color) => {
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)));
    box(c, cx - half, cy + dy, half * 2 + 1, 1, color);
  }
};
export const FLOOR_Y = 168;
const HIP = 106;

/* ================= Room: The Alcove Study ================= */
export function drawRoom(c) {
  box(c, 0, 0, 320, 180, WALL);
  for (let x = 14; x < 320; x += 26) box(c, x, 0, 1, 124, '#e6dcc8'); // paper strie
  // Niche interior panel.
  const nx0 = 78, nx1 = 212, spring = 52;
  box(c, nx0, spring, nx1 - nx0, 124 - spring, NICHE_BACK);
  // Stepped arch ring, two courses with a catch-light.
  const cxA = (nx0 + nx1) / 2, halfW = (nx1 - nx0) / 2 + 5, apex = 8;
  for (let y = apex; y <= spring; y++) {
    const t = (y - apex) / (spring - apex);
    const half = Math.floor(halfW * Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)));
    box(c, cxA - half, y, half * 2, 1, ARCH);
  }
  for (let y = apex + 4; y <= spring; y++) {
    const t = (y - apex - 4) / (spring - apex - 4);
    const half = Math.floor((halfW - 4) * Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)));
    box(c, cxA - half, y, half * 2, 1, NICHE_BACK);
  }
  box(c, nx0 - 5, spring, nx1 - nx0 + 10, 3, ARCH);          // spring band
  box(c, nx0 - 5, spring, nx1 - nx0 + 10, 1, '#ddd0ae');     // catch-light
  // Inner drop shadow at the niche edges (depth, one pixel).
  box(c, nx0, spring + 3, 1, 122 - spring, '#cfc2a4');
  box(c, nx1 - 1, spring + 3, 1, 122 - spring, '#cfc2a4');
  // Shelf — solid timber, varied book heights, one leaning book.
  const shY = 40;
  box(c, nx0 + 10, shY, nx1 - nx0 - 20, 4, DESK_SIDE);
  box(c, nx0 + 10, shY, nx1 - nx0 - 20, 1, '#c09a68');
  box(c, nx0 + 10, shY + 4, nx1 - nx0 - 20, 1, DESK_DARK);
  box(c, nx0 + 13, shY + 5, 2, 5, DESK_DARK);
  box(c, nx1 - 15, shY + 5, 2, 5, DESK_DARK);
  let bx = nx0 + 13;
  const heights = [12, 16, 11, 14, 17, 12, 15];
  for (let i = 0; i < heights.length; i++) {
    const h = heights[i], w = i === 4 ? 6 : 5;
    if (i === 5) { box(c, bx, shY - h + 2, w, h - 2, BOOKS[i]); box(c, bx + 1, shY - 1, w + 3, 1, BOOKS[i]); bx += w + 3; continue; }
    box(c, bx, shY - h, w, h, BOOKS[i]);
    box(c, bx + 1, shY - h + 2, w - 2, 1, '#c9bfa5');
    bx += w + 1;
  }
  // Tiny framed print (an abstracted landscape, no face).
  box(c, nx1 - 24, shY - 11, 9, 10, DESK_DARK);
  box(c, nx1 - 23, shY - 10, 7, 8, PAGE);
  box(c, nx1 - 22, shY - 7, 5, 3, '#9aa3a8');
  box(c, nx1 - 21, shY - 4, 3, 2, LEAF);
  // Potted trailing plant.
  const px = nx1 - 40;
  box(c, px, shY - 5, 6, 5, POT);
  box(c, px + 1, shY - 7, 4, 2, '#8d5340');
  box(c, px + 2, shY - 11, 1, 4, LEAF); box(c, px + 4, shY - 13, 1, 6, LEAF_DARK); box(c, px, shY - 9, 1, 2, LEAF);
  box(c, px + 1, shY + 4, 1, 4, LEAF); box(c, px + 3, shY + 4, 1, 6, LEAF); box(c, px + 5, shY + 4, 1, 5, LEAF_DARK);
  // Swing-arm lamp on the left inner niche wall.
  box(c, nx0 + 1, 62, 4, 9, DESK_DARK);                      // wall plate
  box(c, nx0 + 3, 63, 7, 2, DESK_SIDE);                      // arm 1
  box(c, nx0 + 9, 58, 3, 6, DESK_DARK);                      // knuckle
  box(c, nx0 + 11, 60, 11, 2, DESK_SIDE);                    // arm 2, angled down
  box(c, nx0 + 20, 61, 2, 4, DESK_DARK);                     // shade neck
  for (let y = 64; y <= 72; y++) { const half = 2 + (y - 64); box(c, nx0 + 21 - half, y, half * 2 + 1, 1, LAMP_SHADE); }
  box(c, nx0 + 15, 72, 13, 2, LAMP_LIT);                     // lit rim
  box(c, nx0 + 18, 74, 7, 1, LAMP_LIT);
  // Warm pool on the desk slab.
  box(c, 124, 131, 22, 1, '#d8b96a');
  box(c, 129, 130, 12, 1, '#e3cd8a');
  // Baseboard + floor + boards.
  box(c, 0, 122, 320, 2, INK);
  box(c, 0, 124, 320, 4, BASEBOARD);
  box(c, 0, 128, 320, 52, FLOOR);
  for (let y = 139; y < 180; y += 11) box(c, 0, y, 320, 1, FLOOR_LINE);
  for (let x = 24; x < 320; x += 47) box(c, x, 139 + ((x * 7) % 20), 1, 9, FLOOR_LINE);
  // Rug grounds desk and chair.
  box(c, 84, 158, 134, 17, '#9c5b3c');
  box(c, 86, 160, 130, 13, '#b3743a');
  box(c, 86, 160, 130, 1, '#e3cba4'); box(c, 86, 172, 130, 1, '#e3cba4');
  for (let x = 93; x < 214; x += 11) box(c, x, 165, 2, 2, '#e3cba4');
}

/* Desk back — legs, slab, goods; Ferdinand is drawn over it. */
export function drawDeskBack(c) {
  box(c, 96, 138, 8, 30, DESK_SIDE);                 // left trestle
  box(c, 176, 138, 8, 30, DESK_SIDE);                // right trestle
  box(c, 94, 164, 12, 3, DESK_DARK); box(c, 174, 164, 12, 3, DESK_DARK); // feet
  box(c, 104, 156, 72, 2, DESK_SIDE);                // low stretcher
  box(c, 92, 132, 96, 6, DESK_TOP);                  // slab
  box(c, 92, 132, 96, 1, '#c09a68');
  box(c, 92, 137, 96, 1, DESK_DARK);
  // Notebook (open toward the chair) at the writing anchor.
  box(c, 124, 128, 11, 4, PAGE_BACK);
  box(c, 134, 127, 11, 5, PAGE);
  box(c, 133, 127, 1, 6, LINE);
  box(c, 127, 129, 6, 1, LINE); box(c, 127, 131, 4, 1, LINE);
  box(c, 136, 128, 6, 1, LINE); box(c, 136, 130, 4, 1, LINE);
  // Ink pot, brass rim.
  box(c, 149, 127, 4, 5, INK);
  box(c, 148, 126, 6, 1, BRASS);
  // Manuscript stack, tonight's work.
  box(c, 160, 129, 12, 3, '#5d6f8a');
  box(c, 161, 126, 10, 3, PAGE);
  box(c, 162, 123, 8, 3, PAGE_BACK);
  box(c, 161, 128, 10, 1, LINE);
}

export function drawDeskFront(c) {
  box(c, 92, 138, 96, 6, DESK_SIDE);
  box(c, 92, 138, 96, 1, '#c09a68');
  box(c, 124, 140, 34, 3, '#96683d');                // shallow drawer
  box(c, 139, 141, 3, 1, BRASS);                     // knob
}

/* ================= Ferdinand — construction =================
   Facing-right profile. HIP = 106. Seated: hip y 138, skull y 96.
   Standing: skull y ~93, hips y 144. */

const CHAIR = '#6b4526';
const CHAIR_TOP = '#8a5c36';
function drawChair(c) {
  box(c, 88, 96, 5, 48, CHAIR);                       // back post
  box(c, 88, 96, 5, 2, CHAIR_TOP);                    // post cap catch-light
  box(c, 92, 106, 17, 3, CHAIR_TOP);                  // slat 1
  box(c, 92, 120, 17, 3, CHAIR_TOP);                  // slat 2
  box(c, 92, 107, 17, 1, '#a5744a');                  // slat 1 top light
  box(c, 92, 121, 17, 1, '#a5744a');                  // slat 2 top light
  box(c, 88, 142, 28, 5, CHAIR_TOP);                  // seat slab
  box(c, 88, 142, 28, 1, '#a5744a');
  box(c, 88, 147, 5, FLOOR_Y - 147, CHAIR);           // back leg
  box(c, 110, 147, 5, FLOOR_Y - 147, CHAIR);          // front leg
  box(c, 86, FLOOR_Y - 2, 9, 2, DESK_DARK);           // back foot
  box(c, 108, FLOOR_Y - 2, 9, 2, DESK_DARK);          // front foot
}

function drawTail(c, sway = 0) {
  const s = Math.round(sway);
  const pts = [[96, 145], [91, 148], [88, 153], [87, 158], [89, 163], [93, 166], [99, 167]];
  const TAIL = '#7d5f42';
  for (const [x, y] of pts) box(c, x + (y > 156 ? s : 0), y, 1, 1, TAIL);
  box(c, 99 + s, 166, 3, 2, TAIL);
}

function drawFarLeg(c, dy = 0) {
  box(c, HIP - 6, 138 + dy, 5, 4, FUR_DARK);
  box(c, HIP - 3, 141 + dy, 9, 4, FUR_DARK);          // thigh
  box(c, HIP + 4, 145 + dy, 4, 21 - Math.max(0, dy), FUR_DARK); // shin
  box(c, HIP + 2, FLOOR_Y - 2 + Math.min(0, dy), 7, 2, DESK_DARK);
}

function drawNearLeg(c, dy = 0) {
  box(c, HIP - 2, 138 + dy, 6, 4, FUR);
  box(c, HIP + 1, 142 + dy, 10, 4, FUR);
  box(c, HIP + 9, 146 + dy, 4, 20, FUR);
  box(c, HIP + 7, FLOOR_Y - 2, 8, 2, DESK_DARK);
  box(c, HIP + 14, FLOOR_Y - 3, 1, 1, DESK_DARK);
}

function drawNeck(c, dy = 0, lean = 0) {
  // Short fur neck bridge skull → torso; kills the floating-head read.
  box(c, 107 + lean, 100 + dy, 7, 8, FUR);
  box(c, 107 + lean, 106 + dy, 7, 2, FUR_DARK);
}

function drawTorso(c, dy = 0, lean = 0) {
  const x = HIP - 2 + lean;
  ellipse(c, x, 121 + dy, 11, 13, WAIST);
  box(c, x - 10, 129 + dy, 21, 3, WAIST_DARK);
  box(c, x - 9, 132 + dy, 18, 1, WAIST_DARK);
  box(c, x + 5, 115 + dy, 3, 13, SHIRT);              // shirt strip
  box(c, x + 4, 116 + dy, 1, 12, WAIST_DARK);         // coat edge
  box(c, x + 4, 124 + dy, 1, 1, BRASS);               // button
  box(c, x + 4, 129 + dy, 1, 1, BRASS);               // button
  box(c, x + 2, 110 + dy, 6, 3, CREAM);               // collar, overlapping neck
}

const EAR_FAR = { x: 114, y: 78 };
const EAR_NEAR = { x: 101, y: 82 };
function drawEars(c, dy = 0) {
  ellipse(c, EAR_FAR.x, EAR_FAR.y + dy, 4.5, 5.5, INK);
  ellipse(c, EAR_FAR.x, EAR_FAR.y + dy, 3.5, 4.5, FUR_DARK);
  ellipse(c, EAR_FAR.x, EAR_FAR.y + dy, 2, 3, EAR_IN);
  ellipse(c, EAR_NEAR.x, EAR_NEAR.y + dy, 6, 7, INK);
  ellipse(c, EAR_NEAR.x, EAR_NEAR.y + dy, 5, 6, FUR);
  ellipse(c, EAR_NEAR.x, EAR_NEAR.y + dy, 2.8, 3.6, EAR_IN);
  box(c, EAR_NEAR.x - 2, EAR_NEAR.y - 5 + dy, 1, 1, FUR_LIGHT); // near ear glint
}

const FACE_Y = 92;
function drawHead(c, { face = 'open', dy = 0, lean = 0 } = {}) {
  const x = lean;
  ellipse(c, 111 + x, 96 + dy, 10.5, 9, INK);         // outline
  ellipse(c, 111 + x, 96 + dy, 9.5, 8, FUR);          // skull
  // Snout wedge rows to the nose.
  const rows = [[95, 6], [96, 9], [97, 12], [98, 14], [99, 15], [100, 15], [101, 14], [102, 12], [103, 9], [104, 6]];
  for (const [yy, ext] of rows) box(c, 114 + x, yy + dy, ext, 1, INK);
  for (const [yy, ext] of [[95, 4], [96, 7], [97, 10], [98, 12], [99, 13], [100, 13], [101, 12], [102, 10], [103, 7], [104, 4]]) box(c, 114 + x, yy + dy, ext, 1, FUR);
  // Cheek muzzle.
  ellipse(c, 118 + x, 98 + dy, 4, 3, MUZZLE);
  // Nose + smile.
  box(c, 128 + x, 98 + dy, 2, 1, EYE);
  box(c, 129 + x, 99 + dy, 1, 1, EYE);
  box(c, 124 + x, 101 + dy, 4, 1, FUR_DARK);          // mouth shadow
  box(c, 126 + x, 102 + dy, 1, 1, EYE);
  // Cheek fur ticks.
  box(c, 107 + x, 100 + dy, 1, 1, FUR_DARK); box(c, 104 + x, 98 + dy, 1, 1, FUR_DARK);
}

function drawFace(c, face, dy = 0, lean = 0) {
  const y = FACE_Y + dy, x = lean;
  switch (face) {
    case 'down':
      box(c, 110 + x, y, 4, 1, FUR_DARK);
      box(c, 111 + x, y + 1, 3, 1, EYE);
      break;
    case 'happy':
      box(c, 110 + x, y + 1, 1, 1, EYE); box(c, 111.5 + x, y, 1, 1, EYE); box(c, 113 + x, y + 1, 1, 1, EYE);
      box(c, 111 + x, y + 3, 4, 1, FUR_DARK);
      break;
    case 'closed':
      box(c, 110 + x, y + 1, 4, 1, EYE);
      break;
    case 'think':
      box(c, 110 + x, y - 1, 4, 1, FUR_DARK);
      box(c, 111 + x, y + 1, 2, 2, EYE);
      break;
    case 'open':
    default:
      box(c, 110 + x, y - 1, 4, 1, FUR_DARK);
      box(c, 111 + x, y + 1, 2, 2, EYE);
      box(c, 111 + x, y + 1, 1, 1, '#c8b890');
      break;
  }
}

function drawGlassesRound(c, dy = 0, lean = 0) {
  const cx = 112 + lean, y = FACE_Y + dy;
  // Stepped round ring.
  box(c, cx - 4, y - 1, 9, 1, GLASSES);
  box(c, cx - 4, y + 4, 9, 1, GLASSES);
  box(c, cx - 5, y, 1, 4, GLASSES);
  box(c, cx + 5, y, 1, 4, GLASSES);
  box(c, cx - 3, y - 2, 7, 1, GLASSES);
  box(c, cx - 3, y + 5, 7, 1, GLASSES);
  box(c, cx - 8, y + 1, 3, 1, GLASSES);               // temple arm
  box(c, cx - 6, y, 1, 1, GLASSES);                   // temple elbow
  box(c, cx + 6, y + 1, 3, 1, GLASSES);               // bridge stub
}

function drawBowtie(c, dy = 0, lean = 0) {
  const y = 111 + dy, x = lean;
  box(c, HIP + 1 + x, y - 1, 3, 4, BOWTIE);           // left wing
  box(c, HIP + 6 + x, y - 1, 3, 4, BOWTIE);           // right wing
  box(c, HIP + 4 + x, y, 2, 2, '#8d5a28');            // knot
}

function drawFarArm(c, lean = 0) {
  box(c, HIP + 2 + lean, 117, 3, 3, FUR_DARK);
  box(c, HIP + 5 + lean, 120, 3, 3, FUR_DARK);
  box(c, HIP + 8 + lean, 123, 4, 3, FUR_DARK);
  box(c, HIP + 12 + lean, 125, 4, 3, FUR_LIGHT);      // paw on page edge
}

function drawNearArm(c, { paw, tip, lean = 0, penDown = true }) {
  const sx = HIP + 2 + lean, sy = 117;
  const ex = Math.round((sx + paw.x) / 2) + 2, ey = Math.max(sy + 2, Math.round((sy + paw.y) / 2)) + 1;
  box(c, sx, sy, 5, 4, FUR);
  box(c, sx + 4, sy + 2, 3, 3, FUR);
  box(c, ex - 1, ey, 3, 3, FUR);
  const steps = Math.max(2, Math.abs(paw.x - ex));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    box(c, Math.round(ex + (paw.x - ex) * t), Math.round(ey + (paw.y - ey) * t), 2, 2, FUR);
  }
  box(c, paw.x, paw.y, 3, 3, FUR_LIGHT);              // paw
  // Pen: stepped line paw → tip; brass glint at mid.
  const n = Math.max(3, Math.round(Math.hypot(tip.x - paw.x, tip.y - paw.y)));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    box(c, Math.round(paw.x + 2 + (tip.x - paw.x - 2) * t), Math.round(paw.y + 1 + (tip.y - paw.y - 1) * t), 1, 1, i === Math.floor(n / 2) ? BRASS : INK);
  }
  if (penDown) box(c, tip.x, tip.y, 1, 1, INK);
}

function drawCap(c, dy = 0, lean = 0) {
  ellipse(c, 110 + lean, 88 + dy, 8, 3, INK);
  ellipse(c, 110 + lean, 88 + dy, 7, 2, '#47606f');
  box(c, 109 + lean, 84 + dy, 2, 1, '#374a56');
  box(c, 116 + lean, 87 + dy, 9, 1, '#374a56');
  box(c, 116 + lean, 88 + dy, 9, 1, '#2e3d47');
}

function drawScarf(c, dy = 0, lean = 0) {
  box(c, HIP - 5 + lean, 109 + dy, 16, 4, POT);
  box(c, HIP - 5 + lean, 109 + dy, 16, 1, '#c9764f');
  box(c, HIP - 1 + lean, 113 + dy, 5, 8, POT);
  box(c, HIP - 1 + lean, 121 + dy, 5, 1, '#8d5340');
  box(c, HIP + lean, 113 + dy, 1, 7, '#8d5340');
}

export function drawFerdinandSeated(c, {
  face = 'open', headDy = 0, lean = 0,
  glasses = 'round', accessory = 'bowtie',
  paw = { x: 128, y: 126 }, tip = { x: 136, y: 130 },
  penDown = true, tailSway = 0,
} = {}) {
  drawChair(c);
  drawTail(c, tailSway);
  drawFarLeg(c);
  drawTorso(c, 0, lean);
  drawNearLeg(c);
  drawNeck(c, headDy, lean);
  drawFarArm(c, lean);
  drawEars(c, headDy);
  drawHead(c, { face, dy: headDy, lean });
  drawFace(c, face, headDy, lean);
  if (glasses === 'round') drawGlassesRound(c, headDy, lean);
  if (accessory === 'bowtie') drawBowtie(c, headDy, lean);
  drawNearArm(c, { paw, tip, lean, penDown });
  if (accessory === 'cap') drawCap(c, headDy, lean);
  if (accessory === 'scarf') drawScarf(c, headDy, lean);
}

/* ================= Standing / walking frames =================
   Standing shares the seated construction exactly — same skull,
   torso, collar, bowtie, neck — only the legs straighten and
   the upper body bobs ±1 px on contact frames. */

export function drawFerdinandStanding(c, {
  face = 'open', bob = 0, phase = 0, glasses = 'round', accessory = 'bowtie',
} = {}) {
  const lift = bob ? 1 : 0;
  const hipY = 131 - lift;
  // Legs by phase (0/2 passage, 1/3 contact). Thigh+shin columns with bent knees only when airborne.
  const farLeg = { hip: [HIP - 4, hipY], knee: [HIP - 5, 152], foot: [HIP - 5, FLOOR_Y] };
  const nearLeg = { hip: [HIP + 2, hipY], knee: [HIP + 3, 152], foot: [HIP + 3, FLOOR_Y] };
  if (phase === 1) { // far leg planted forward, near leg trailing on toe
    farLeg.foot = [HIP + 9, FLOOR_Y]; farLeg.knee = [HIP + 4, 152];
    nearLeg.foot = [HIP - 10, FLOOR_Y - 3]; nearLeg.knee = [HIP - 2, 150];
  } else if (phase === 3) { // near leg planted forward, far leg trailing on toe
    nearLeg.foot = [HIP + 15, FLOOR_Y]; nearLeg.knee = [HIP + 9, 152];
    farLeg.foot = [HIP - 12, FLOOR_Y - 3]; farLeg.knee = [HIP - 6, 150];
  }
  for (const [i, leg] of [[0, farLeg], [1, nearLeg]]) {
    const col = i === 0 ? FUR_DARK : FUR;
    box(c, leg.hip[0] - 1, leg.hip[1], 6, 4, col);
    box(c, leg.hip[0] - 1, leg.hip[1] + 3, 6, 6, col);   // thigh
    // Shin from knee to foot.
    const sx0 = Math.round((leg.knee[0] + leg.foot[0]) / 2);
    box(c, leg.knee[0] - 1, leg.knee[1], 4, Math.max(2, FLOOR_Y - leg.knee[1] - 1), col);
    box(c, sx0 - 1, leg.knee[1] + 2, 4, Math.max(2, FLOOR_Y - leg.knee[1] - 3), col);
    box(c, leg.foot[0] - 1, leg.foot[1] - 2, 7, 2, DESK_DARK);
    if (leg.foot[1] < FLOOR_Y) box(c, leg.foot[0] - 1, leg.foot[1], 7, 1, DESK_DARK); // toe cap on the trail foot
  }
  // Tail counter-sways the stride.
  const swing = phase === 1 ? 2 : phase === 3 ? -2 : 0;
  const tailC = '#7d5f42';
  const pts = [[97, 146 - lift], [92, 150], [89, 156], [89, 162], [93, 166], [99, 167]];
  for (const [x, y] of pts) box(c, x + (y > 155 ? swing : 0), y, 1, 1, tailC);
  box(c, 99 + swing, 166, 3, 2, tailC);
  // Arms hang with a gentle counter-swing.
  const armSwing = phase === 1 ? 2 : phase === 3 ? -2 : 0;
  box(c, HIP - 8 - armSwing, 118 - lift, 4, 10, FUR_DARK);
  box(c, HIP + 7 + armSwing, 118 - lift, 4, 10, FUR);
  box(c, HIP - 9 - armSwing, 126 - lift, 3, 3, FUR_DARK);
  box(c, HIP + 7 + armSwing, 126 - lift, 3, 3, FUR_LIGHT);
  // Upper body shares the seated construction (1 px dip on contact).
  drawTorso(c, lift, 0);
  drawNeck(c, lift, 0);
  drawEars(c, lift);
  drawHead(c, { face, dy: lift, lean: 0 });
  drawFace(c, face, lift, 0);
  if (glasses === 'round') drawGlassesRound(c, lift, 0);
  if (accessory === 'bowtie') drawBowtie(c, lift, 0);
  if (accessory === 'cap') drawCap(c, lift, 0);
  if (accessory === 'scarf') drawScarf(c, lift, 0);
}

/* Sit ↔ stand (4 frames). 0 seated → 3 standing. */
export function drawRise(c, step, opts = {}) {
  const glasses = opts.glasses ?? 'round';
  const accessory = opts.accessory ?? 'bowtie';
  if (step === 0) return drawFerdinandSeated(c, { face: 'open', ...opts });
  if (step === 3) return drawFerdinandStanding(c, { face: 'open', ...opts });
  drawChair(c);
  drawTail(c);
  if (step === 1) {
    // Dip: butt stays on the seat, torso hinges forward, hands to knees.
    drawFarLeg(c, 0);
    drawTorso(c, 1, 3);
    drawNearLeg(c, 0);
    drawNeck(c, 1, 3);
    drawEars(c, 1);
    drawHead(c, { face: 'open', dy: 1, lean: 3 });
    drawFace(c, 'open', 1, 3);
    if (glasses === 'round') drawGlassesRound(c, 1, 3);
    if (accessory === 'bowtie') drawBowtie(c, 1, 3);
    box(c, HIP + 4, 118, 4, 3, FUR);
    box(c, HIP + 8, 122, 3, 4, FUR);
    box(c, HIP + 9, 126, 4, 3, FUR_LIGHT);   // fingers on knee
    return;
  }
  // Half-rise: thighs loaded, knees bent ~90°, butt clear of the seat back.
  const hipY = 132;
  // Far thigh + shin (slightly behind).
  box(c, HIP - 7, hipY, 10, 5, FUR_DARK);
  box(c, HIP - 5, hipY + 4, 12, 6, FUR_DARK);        // thigh to knee
  box(c, HIP + 5, hipY + 8, 4, FLOOR_Y - hipY - 12, FUR_DARK); // shin
  box(c, HIP + 3, FLOOR_Y - 2, 7, 2, DESK_DARK);
  // Near thigh + shin (forward).
  box(c, HIP - 3, hipY - 2, 10, 5, FUR);
  box(c, HIP + 1, hipY + 3, 12, 6, FUR);
  box(c, HIP + 11, hipY + 7, 4, FLOOR_Y - hipY - 11, FUR);
  box(c, HIP + 10, FLOOR_Y - 2, 8, 2, DESK_DARK);
  box(c, HIP + 17, FLOOR_Y - 3, 1, 1, DESK_DARK);
  const lift = 6, lean = 1;
  drawTorso(c, -lift, lean);
  drawNeck(c, -lift, lean);
  drawEars(c, -lift);
  drawHead(c, { face: 'open', dy: -lift, lean });
  drawFace(c, 'open', -lift, lean);
  if (glasses === 'round') drawGlassesRound(c, -lift, lean);
  if (accessory === 'bowtie') drawBowtie(c, -lift, lean);
  box(c, HIP + 4 + lean, 112, 4, 3, FUR);
  box(c, HIP + 8 + lean, 116, 3, 4, FUR);
  box(c, HIP + 9 + lean, 120, 4, 3, FUR_LIGHT);      // pushes off the knee
}

/* ================= Composed scene helpers ================= */

export function drawScene(c, opts = {}) {
  drawRoom(c);
  drawDeskBack(c);
  drawFerdinandSeated(c, opts);
  drawDeskFront(c);
}
