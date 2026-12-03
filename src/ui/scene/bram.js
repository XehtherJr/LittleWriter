/**
 * Bram — the one LittleWriter mascot.
 *
 * An original hedgehog constructed in code: hard-edged scanline ellipses for
 * the spine dome and face, authored details for the scalloped spine crest,
 * eyes, paws and props. No generated imagery, so every frame shares the same
 * anatomy, scale and palette by construction. One identity; clothing and
 * accessories provide the customization line.
 */

export const INK = '#211c17';
export const SPINE_DARK = '#33291f';
export const SPINE = '#463a2e';
export const SPINE_LIGHT = '#5d5041';
export const FACE = '#e4bd8d';
export const FACE_SHADE = '#c39a6c';
export const PAW = '#e6c79c';
export const NOSE = '#241f1a';

const DEG = Math.PI / 180;
const box = (c, x, y, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/** Hard-edged pixel ellipse: one rect per scanline, no anti-aliasing. */
const ellipse = (c, cx, cy, rx, ry, color) => {
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)));
    box(c, cx - half, cy + dy, half * 2 + 1, 1, color);
  }
};
const FRAME_EYES = {
  idle: 'open', writing: 'down', greeting: 'open', think: 'up', stretch: 'open',
  drinking: 'open', reading: 'down', rest: 'closed', sleep: 'closed',
  celebrate: 'happy', walk: 'open', walk2: 'open', travel: 'open',
};

function drawEyes(c, cx, eyeY, mode) {
  const left = cx - 6, right = cx + 4;
  if (mode === 'open') { box(c, left, eyeY, 2, 2, INK); box(c, right, eyeY, 2, 2, INK); return; }
  if (mode === 'down') { box(c, left, eyeY + 1, 3, 2, INK); box(c, right, eyeY + 1, 3, 2, INK); return; }
  if (mode === 'up') { box(c, left, eyeY - 1, 2, 2, INK); box(c, right, eyeY - 1, 2, 2, INK); return; }
  if (mode === 'closed') { box(c, left - 1, eyeY + 1, 5, 1, INK); box(c, right - 1, eyeY + 1, 5, 1, INK); return; }
  if (mode === 'happy') { // ∧ arcs: corners + raised middle pixels
    box(c, left, eyeY, 1, 1, INK); box(c, left + 1, eyeY - 1, 1, 1, INK); box(c, left + 2, eyeY, 1, 1, INK);
    box(c, right, eyeY, 1, 1, INK); box(c, right + 1, eyeY - 1, 1, 1, INK); box(c, right + 2, eyeY, 1, 1, INK);
    return;
  }
}

/** The body is identical across frames — only arms, eyes and props change. */
function drawBody(c, cx, cy, rx, ry, squash = 0) {
  const bodyRy = ry - squash;
  // Spine dome with a scalloped crest: base ellipse + five authored bumps.
  ellipse(c, cx, cy, rx, bodyRy, SPINE_DARK);
  const bumpSpots = [-0.86, -0.48, 0, 0.48, 0.86];
  for (const spot of bumpSpots) {
    const bx = cx + Math.round(spot * (rx - 3));
    const edgeY = cy - Math.round(bodyRy * Math.sqrt(Math.max(0, 1 - ((bx - cx) / rx) ** 2)));
    ellipse(c, bx, edgeY + 1, 4, 4, SPINE);
    box(c, bx - 1, edgeY - 3, 3, 1, SPINE_LIGHT); // crest glint
  }
  // Face mask: large soft zone lower-front; shade line beneath it grounds the eyes.
  ellipse(c, cx, cy + 4, 10, 8 - Math.floor(squash / 2), FACE);
  for (let dx = -9; dx <= 9; dx += 6) box(c, cx + dx, cy + 11, 3, 1, FACE_SHADE);
  // Nose and a small, calm smile.
  box(c, cx - 1, cy + 7, 2, 1, NOSE);
  box(c, cx - 2, cy + 9, 1, 1, NOSE); box(c, cx - 1, cy + 10, 4, 1, NOSE); box(c, cx + 3, cy + 9, 1, 1, NOSE);
  // Stub feet.
  box(c, cx - 8, cy + bodyRy - 1, 5, 2, SPINE_DARK);
  box(c, cx + 3, cy + bodyRy - 1, 5, 2, SPINE_DARK);
}

function drawArm(c, cx, cy, side, reach, lift, color) {
  // side: 1 right / -1 left; reach: px extension toward the desk; lift: px raise
  const sx = cx + side * 11;
  const sy = cy + 3 - lift;
  const len = 4 + reach;
  const x = side === 1 ? sx : sx - len + 1;
  box(c, x, sy, len, 3, color);
  box(c, side === 1 ? sx + len - 1 : sx - len, sy - 1, 3, 3, PAW);
}

const PEN = '#2b2620';
const PEN_GLINT = '#d8cfbd';
function drawPen(c, tipX, tipY, tilt) {
  // A single authored pen. The top of the pen tucks into the writing paw.
  for (let i = 0; i < 5; i++) box(c, tipX - i * tilt, tipY - i, 1, 1, PEN);
  box(c, tipX + 1, tipY - 3, 1, 1, PEN_GLINT);
}

function drawAccessory(c, cx, cy, rx, ry, outfit) {
  if (!outfit || outfit === 'hoodie') {
    if (outfit === 'hoodie') { // terracotta body with a front pocket
      ellipse(c, cx, cy + 4, 10, 8, '#a76852');
      box(c, cx - 3, cy + 8, 7, 3, '#8d5340');
    }
    return;
  }
  switch (outfit) {
    case 'pajamas': // dusk-blue with soft vertical stripes
      ellipse(c, cx, cy + 4, 10, 8, '#5d6f8a');
      for (let dx = -7; dx <= 7; dx += 5) box(c, cx + dx, cy + 1, 1, 12, '#7488a8');
      break;
    case 'overalls': // denim with straps and a bib
      ellipse(c, cx, cy + 4, 10, 8, '#54677d');
      box(c, cx - 6, cy + 1, 2, 7, '#3e4c5d'); box(c, cx + 4, cy + 1, 2, 7, '#3e4c5d');
      box(c, cx - 3, cy + 5, 6, 5, '#3e4c5d');
      break;
    case 'sweater': // oat cable-knit
      ellipse(c, cx, cy + 4, 10, 8, '#b39a6c');
      for (let dx = -6; dx <= 6; dx += 6) for (let dy = 2; dy <= 9; dy += 4) box(c, cx + dx, cy + dy, 2, 1, '#8f7a52');
      break;
    case 'tux': // tiny black tuxedo with shirt and bow
      ellipse(c, cx, cy + 4, 10, 8, '#2c2c30');
      box(c, cx - 3, cy + 1, 6, 8, '#e8e3d2');
      box(c, cx - 1, cy + 2, 2, 2, '#a76852');
      break;
    case 'suit': // charcoal three-piece with tie
      ellipse(c, cx, cy + 4, 10, 8, '#3c3a40');
      box(c, cx - 2, cy + 1, 4, 8, '#ded8c8');
      box(c, cx, cy + 2, 1, 6, '#6e4a3a');
      break;
    case 'apron': // baker apron, warm rust over cream
      ellipse(c, cx, cy + 4, 10, 8, '#c9b189');
      box(c, cx - 5, cy + 4, 10, 8, '#9c5b3c');
      break;
    case 'labcoat': // clean white coat with collar V
      ellipse(c, cx, cy + 4, 10, 8, '#ece8dc');
      box(c, cx - 3, cy + 1, 6, 3, '#d0cabb');
      break;
    case 'wizard': // plum robe, star-freckled, with wizard hat below
      ellipse(c, cx, cy + 4, 10, 8, '#54446b');
      box(c, cx - 6, cy + 3, 1, 1, '#c9a24b'); box(c, cx + 5, cy + 7, 1, 1, '#c9a24b'); box(c, cx + 1, cy + 9, 1, 1, '#c9a24b');
      break;
    case 'astronaut': // chalk-white suit, cyan visor band
      ellipse(c, cx, cy + 4, 10, 8, '#d9dcd2');
      box(c, cx - 8, cy + 4, 16, 3, '#7fa3ab');
      break;
    case 'onesie': // moss dino onesie
      ellipse(c, cx, cy + 4, 10, 8, '#5f7d54');
      box(c, cx - 1, cy - 5, 3, 2, '#5f7d54');
      break;
    case 'dress': // ochre storytelling dress with a cream collar
      ellipse(c, cx, cy + 4, 10, 8, '#b3743a');
      box(c, cx - 4, cy + 1, 8, 2, '#efe3c8'); // collar
      box(c, cx - 1, cy + 5, 2, 6, '#8d5a28'); // placket
      break;
    case 'scarf': // moss scarf around the throat with a hanging tail
      box(c, cx - 10, cy + 6, 20, 3, '#6f8579');
      box(c, cx + 5, cy + 8, 4, 7, '#5c6e64');
      break;
    case 'beanie': // rust chunky knit over the spine crest
      ellipse(c, cx, cy - ry + 4, rx - 2, 5, '#a6482f');
      box(c, cx - rx + 3, cy - ry + 6, (rx - 3) * 2, 2, '#8d3a26');
      box(c, cx - 1, cy - ry - 3, 2, 2, '#c7c0ae');
      break;
    case 'cap': // slate backwards cap with a forward brim
      ellipse(c, cx, cy - ry + 4, rx - 3, 5, '#47606f');
      box(c, cx - rx, cy - ry + 7, (rx - 2) * 2, 2, '#374a56');
      box(c, cx + rx - 5, cy - ry + 8, 6, 1, '#374a56');
      break;
    case 'crown': // homemade gold paper crown
      box(c, cx - 6, cy - ry + 5, 12, 2, '#c9a24b');
      for (const dx of [-5, -1, 3]) box(c, cx + dx, cy - ry + 2, 2, 3, '#c9a24b');
      break;
    case 'glasses': // round reading glasses over the face
      for (const ex of [-6, 4]) {
        box(c, cx + ex - 2, cy + 1, 5, 1, '#3a2f26');
        box(c, cx + ex - 2, cy + 1, 1, 4, '#3a2f26'); box(c, cx + ex + 2, cy + 1, 1, 4, '#3a2f26');
        box(c, cx + ex - 2, cy + 4, 5, 1, '#3a2f26');
      }
      box(c, cx - 1, cy + 2, 2, 1, '#3a2f26');
      break;
    default:
      break;
  }
}

/** Wizard hat sits on the spine crest, like the other headwear. */
function drawWizardHat(c, cx, cy, rx, ry) {
  box(c, cx - 2, cy - ry - 12, 4, 5, '#54446b');
  box(c, cx - 4, cy - ry - 7, 8, 5, '#54446b');
  box(c, cx - 6, cy - ry - 2, 12, 3, '#54446b');
  box(c, cx - 8, cy - ry + 1, 16, 2, '#453755');
  box(c, cx - 1, cy - ry - 6, 1, 1, '#c9a24b');
}

/** Astronaut helmet rim for the astronaut outfit. */
const BODY = { dx: 0, dy: 0 };
export const BRAM_FOOT_OFFSET = 13; // feet sit at cy + ry

/**
 * Draw Bram. `x` is the horizontal center, `feetY` the floor contact line.
 * Frames: idle writing greeting think stretch drinking reading rest sleep
 * celebrate walk walk2 travel. One body; eyes/arms/props vary by frame.
 */
const SEATED = new Set(['idle', 'writing', 'reading', 'drinking', 'think', 'stretch', 'rest', 'sleep']);
export function drawBram(c, {
  x = 160, feetY = 154, frame = 'idle', outfit = 'hoodie', facing = 1, time = 0,
} = {}) {
  const rx = 15, ry = 13;
  const sleeping = frame === 'sleep' || frame === 'rest';
  const cy = feetY - ry + (sleeping ? 2 : 0) - (SEATED.has(frame) ? 6 : 0);
  const bodyColor = outfit === 'astronaut' ? '#d9dcd2' : null;
  if (facing !== 1 && facing !== -1) facing = 1;

  // Body (astronaut gets its own pale dome under the suit overlay).
  drawBody(c, x, cy, rx, ry, sleeping ? 2 : 0);

  // Frame-specific arms and props.
  const wt = Math.floor(time / 140) % 2; // writing toggle
  const coat = ['tux', 'suit'].includes(outfit) ? '#2c2c30' : outfit === 'hoodie' ? '#a76852' : outfit === 'pajamas' ? '#5d6f8a' : SPINE;
  switch (frame) {
    case 'writing': {
      const lift = 1 + wt; // nib stays planted; the paw does the writing
      drawArm(c, x, cy, 1, 6, lift, coat);
      drawArm(c, x, cy, -1, 1, 0, coat);
      drawPen(c, x + 24, cy + 5, 1);
      break;
    }
    case 'greeting':
      drawArm(c, x, cy, 1, 2, 7, coat);
      drawArm(c, x, cy, -1, 0, 0, coat);
      break;
    case 'think':
      drawArm(c, x, cy, -1, 3, 5, coat); // paw to chin
      drawArm(c, x, cy, 1, 1, 0, coat);
      break;
    case 'stretch':
      drawArm(c, x, cy, 1, 1, 7, coat);
      drawArm(c, x, cy, -1, 1, 7, coat);
      break;
    case 'drinking':
      drawArm(c, x, cy, 1, 4, 4, coat);
      box(c, x + 13, cy - 2, 3, 4, '#e8e3d2'); // tiny mug at the paw
      break;
    case 'reading': {
      box(c, x - 7, cy + 4, 6, 5, '#efe9d8'); box(c, x + 1, cy + 4, 6, 5, '#e2dcc9');
      box(c, x, cy + 3, 1, 7, '#b9b29c'); // spine crease
      break;
    }
    case 'celebrate':
      drawArm(c, x, cy, 1, 1, 8, coat);
      drawArm(c, x, cy, -1, 1, 8, coat);
      box(c, x - 9, cy - ry - 6, 3, 4, '#efe9d8'); box(c, x + 6, cy - ry - 8, 3, 4, '#e2dcc9'); box(c, x - 1, cy - ry - 10, 3, 4, '#efe9d8');
      break;
    case 'walk': case 'walk2': case 'travel': {
      const stride = frame === 'walk2' ? 2 : 0;
      drawArm(c, x, cy, 1, stride, 0, coat);
      drawArm(c, x, cy, -1, 1 - stride, 0, coat);
      break;
    }
    default: // idle, rest, sleep
      drawArm(c, x, cy, 1, 1, 0, coat);
      drawArm(c, x, cy, -1, 1, 0, coat);
  }

  drawEyes(c, x, cy + 2, FRAME_EYES[frame] || 'open');

  // Outfits and accessories layer over the body, never under it.
  drawAccessory(c, x, cy, rx, ry, outfit);
  if (outfit === 'wizard') drawWizardHat(c, x, cy, rx, ry);

  // Zzz for genuine rest, drifting up-right with the clock.
  if (frame === 'sleep' || frame === 'rest') {
    const drift = Math.floor(time / 600) % 3;
    const zs = [[x + 12, cy - 8], [x + 17, cy - 15 - drift], [x + 22, cy - 22 - drift * 2]];
    for (const [zx, zy] of zs) {
      box(c, zx, zy, 3, 1, SPINE_LIGHT); box(c, zx + 2, zy + 1, 1, 1, SPINE_LIGHT); box(c, zx + 1, zy + 2, 1, 1, SPINE_LIGHT); box(c, zx, zy + 3, 3, 1, SPINE_LIGHT);
    }
  }
}
