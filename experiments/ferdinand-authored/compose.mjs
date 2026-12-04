/* Full-scene composers: desk scene + wall/floor strip set.
   Character assembles from independent layers around ONE origin. */
import * as S from './sprites.mjs';
import * as SC from './scene.mjs';

const HEAD_OY_SEATED = 58;
const TORSO_OY_SEATED = 82;
const HEAD_OY_STAND = 82;
const TORSO_OY_STAND = 106;
const LEGS_OY_STAND = 130;
const SHADOW_Y = 149;
const HEAD_OX = 111;
const TORSO_OX = 109;
const LEGS_OX = 111;
const moodNudge = face => face === 'fatigue' ? 1 : (face === 'happy' || face === 'satisfied' ? -1 : 0);

/* Seated writer at the desk (the compact-stage hero shot) */
export function drawDeskScene(c, F, { face = 'down', arm = 'rest', ticks = 0, accessories = ['bowtie'], breath = 0, headDy = 0, torsoDy = 0, torsoDx = 0, headDx = 0 } = {}) {
  F.drawRoom(c);
  // chair: independent layer, static regardless of pose
  c.save(); c.translate(94, 68); S.paintChair(c); c.restore();
  SC.drawDeskBack(c, F);
  SC.drawPaper(c, F, ticks);
  SC.drawInkwell(c, F);
  // Character support and head aim are separate: pen strokes do not bob the whole body.
  const mood = moodNudge(face);
  const bodyY = breath + torsoDy + mood, bodyX = torsoDx;
  const headY = breath + headDy + mood, headX = headDx;
  c.save(); c.translate(TORSO_OX + bodyX, TORSO_OY_SEATED + bodyY); S.paintTorso(c); c.restore();
  // Neck bridge follows the torso base, then softens the 1px head dip.
  const neckY = Math.round((bodyY + headY) / 2), neckX = Math.round(bodyX / 2);
  c.fillStyle = F.FUR; c.fillRect(122 + neckX, 76 + neckY, 8, 9);
  c.fillStyle = F.FUR_DARK; c.fillRect(122 + neckX, 82 + neckY, 8, 2);
  c.save(); c.translate(HEAD_OX + headX, HEAD_OY_SEATED + headY); S.paintHead(c); c.restore();
  SC.drawFaceAt(c, face, HEAD_OX + headX, HEAD_OY_SEATED + headY);
  for (const a of accessories) SC.drawAccessory(c, a, HEAD_OX + headX, HEAD_OY_SEATED + headY);
  // Arm keys are torso-local; the hand moves, while supporting torso motion is occasional.
  SC.drawArm(c, arm, TORSO_OX + bodyX, TORSO_OY_SEATED + bodyY);
  SC.drawDeskFront(c, F);
}

/* Strip set on plain wall + floor: rise and walk, with displacement */
export function drawWallStrip(c, F, painter, { scroll = 0 } = {}) {
  c.fillStyle = F.WALL; c.fillRect(0, 0, 320, 180);
  const offset = ((scroll % 26) + 26) % 26;
  for (let x = 14 - offset; x < 320; x += 26) { c.fillStyle = '#e6dcc8'; c.fillRect(x, 0, 1, 146); }
  c.fillStyle = F.BASEBOARD; c.fillRect(0, 146, 320, 4);
  c.fillStyle = F.FLOOR; c.fillRect(0, 150, 320, 30);
  c.fillStyle = F.FLOOR_LINE;
  for (let y = 158; y < 180; y += 7) c.fillRect(0, y, 320, 1);
  // Quiet plank joints share the camera offset, making continuous travel visible.
  for (let x = 26 - offset; x < 320; x += 52) c.fillRect(x, 151, 1, 29);
  painter(c);
}
export function drawStanding(c, { face = 'open', accessories = ['bowtie'], ox = 0, dy = 0 } = {}) {
  SC.drawGridShadow(c, LEGS_OX + ox, SHADOW_Y);
  c.save(); c.translate(LEGS_OX + ox, LEGS_OY_STAND + dy); S.paintLegs(c); c.restore();
  c.save(); c.translate(TORSO_OX + ox, TORSO_OY_STAND + dy); S.paintTorso(c, { long: false }); c.restore();
  SC.drawArm(c, 'hang', TORSO_OX + ox, TORSO_OY_STAND + dy);
  c.fillStyle = '#8d6b4a'; c.fillRect(122 + ox, 100 + dy, 8, 9);
  c.fillStyle = '#6f543a'; c.fillRect(122 + ox, 105 + dy, 8, 2);
  c.save(); c.translate(HEAD_OX + ox, HEAD_OY_STAND + dy); S.paintHead(c); c.restore();
  SC.drawFaceAt(c, face, HEAD_OX + ox, HEAD_OY_STAND + dy);
  for (const a of accessories) SC.drawAccessory(c, a, HEAD_OX + ox, HEAD_OY_STAND + dy);
}
export function drawRiseFrame(c, i, { face = 'open', accessories = ['bowtie'], ox = 0 } = {}) {
  // 4 authored rise keyframes: seated → unweight → diagonal stance → stand.
  const cx = 160 + ox;
  const bodyLift = [0, 4, 6, 0][i];    // rise arc; final frame = standing
  const headY = [76, 72, 74, 82][i];   // dips through the transition, settles to standing
  const torsoY = [104, 100, 102, 106][i];
  const legsY = [126, 126, 130, 130][i];
  // chair: static, independent — never part of a pose frame
  c.save(); c.translate(cx - 32, 92); S.paintChair(c); c.restore();
  // legs per keyframe
  c.save(); c.translate(cx - 17, legsY);
  if (i < 2) S.paintLegsSeated(c);
  else if (i === 2) S.paintLegsDiagonal(c);
  else S.paintLegs(c);
  c.restore();
  c.save(); c.translate(cx - 17, torsoY);
  S.paintTorso(c, { long: i < 2 });
  c.restore();
  SC.drawArm(c, 'hang', cx - 17, torsoY);
  c.fillStyle = '#8d6b4a'; c.fillRect(cx - 4, headY + 20, 8, 8);
  c.save(); c.translate(cx - 15, headY); S.paintHead(c); c.restore();
  SC.drawFaceAt(c, face, cx - 15, headY);
  for (const a of accessories) SC.drawAccessory(c, a, cx - 15, headY);
  if (i === 3) SC.drawGridShadow(c, cx - 17, SHADOW_Y);
  bodyLift;
}
export function drawWalkFrame(c, i, { face = 'open', accessories = ['bowtie'], displace = true, ox: originOffset = 0 } = {}) {
  // Four authored contact/pass phases. Static evidence displaces across a strip;
  // live use can keep the figure centered while the environment scrolls.
  const ox = displace ? i * 32 + originOffset : originOffset;
  const bob = [0, 2, 0, 2][i];
  // shadow follows the feet (drawn under the figure)
  SC.drawGridShadow(c, LEGS_OX + ox, SHADOW_Y);
  c.save(); c.translate(LEGS_OX + ox, LEGS_OY_STAND - bob);
  if (i === 0) S.paintLegsWalkA(c); else if (i === 2) S.paintLegsWalkB(c); else S.paintLegsPass(c);
  c.restore();
  c.save(); c.translate(TORSO_OX + ox, TORSO_OY_STAND - bob); S.paintTorso(c, { long: false }); c.restore();
  SC.drawArm(c, 'hang', TORSO_OX + ox, TORSO_OY_STAND - bob);
  c.fillStyle = '#8d6b4a'; c.fillRect(122 + ox, 100 - bob, 8, 8);
  c.fillStyle = '#6f543a'; c.fillRect(122 + ox, 105 - bob, 8, 2);
  c.save(); c.translate(HEAD_OX + ox, HEAD_OY_STAND - bob); S.paintHead(c); c.restore();
  SC.drawFaceAt(c, face, HEAD_OX + ox, HEAD_OY_STAND - bob);
  for (const a of accessories) SC.drawAccessory(c, a, HEAD_OX + ox, HEAD_OY_STAND - bob);
}

/* Continuous room journey: static fixtures in world coordinates, character
   rendered separately above them when it is in the foreground. */
export function drawWorkroomBase(c, F, { cameraX = 0, ticks = 0, width = 640, drawDesk = true } = {}) {
  c.save(); c.translate(-cameraX, 0);
  F.drawRoom(c);
  // Continue the same wall, baseboard, and plank floor beyond the desk view.
  c.fillStyle = F.WALL; c.fillRect(320, 0, width - 320, 180);
  for (let x = 326; x < width; x += 26) { c.fillStyle = '#e6dcc8'; c.fillRect(x, 0, 1, 122); }
  c.fillStyle = '#2b2118'; c.fillRect(320, 122, width - 320, 2);
  c.fillStyle = F.BASEBOARD; c.fillRect(320, 124, width - 320, 4);
  c.fillStyle = F.FLOOR; c.fillRect(320, 128, width - 320, 52);
  c.fillStyle = F.FLOOR_LINE;
  for (let y = 139; y < 180; y += 11) c.fillRect(320, y, width - 320, 1);
  for (let x = 343; x < width; x += 47) c.fillRect(x, 143 + ((x * 7) % 17), 1, 9);
  // Desk and chair are room furniture; neither is painted into a character pose.
  c.save(); c.translate(94, 68); S.paintChair(c); c.restore();
  if (drawDesk) {
    SC.drawDeskBack(c, F); SC.drawPaper(c, F, ticks); SC.drawInkwell(c, F);
  }

  // Small, functional reading nook: an independent chair and side table.
  c.save(); c.translate(430, 69); S.paintChair(c); c.restore();
  c.fillStyle = '#6b4a2f'; c.fillRect(434, 109, 3, 24); c.fillRect(487, 109, 3, 24);
  c.fillStyle = '#5f3d25'; c.fillRect(426, 132, 70, 5);
  c.fillStyle = '#a5744a'; c.fillRect(428, 132, 66, 2);
  c.fillStyle = '#6b4526'; c.fillRect(431, 137, 5, 13); c.fillRect(486, 137, 5, 13);
  c.fillStyle = '#8a5f3d'; c.fillRect(432, 138, 2, 11); c.fillRect(487, 138, 2, 11);
  // Bare side table and one small cup mark this as a pause location.
  c.fillStyle = '#6b4526'; c.fillRect(510, 120, 40, 4); c.fillStyle = '#a5744a'; c.fillRect(510, 120, 40, 1);
  c.fillStyle = '#6b4526'; c.fillRect(514, 124, 4, 26); c.fillRect(542, 124, 4, 26);
  c.fillStyle = '#5f7261'; c.fillRect(536, 114, 7, 6); c.fillStyle = '#b3783a'; c.fillRect(537, 113, 5, 1);
  c.restore();
}

export function drawDeskFrontAt(c, F, cameraX = 0) {
  c.save(); c.translate(-cameraX, 0); SC.drawDeskFront(c, F); c.restore();
}

/* Shared local-layer character painter used by the authored transition drawings
   and the room route. `centerX` is a world coordinate; anatomy stays local. */
export function drawCharacterAt(c, F, centerX, {
  headY = HEAD_OY_STAND, torsoY = TORSO_OY_STAND, legY = LEGS_OY_STAND,
  legs = 'standing', face = 'open', arm = 'hang', accessories = ['bowtie'],
  longTorso = false, shadow = true, headDy = 0, torsoDy = 0, breath = 0,
} = {}) {
  const torsoX = centerX - 17, headX = centerX - 15, legX = centerX - 17;
  const mood = moodNudge(face);
  if (shadow) SC.drawGridShadow(c, legX, SHADOW_Y);
  if (legs === 'standing') { c.save(); c.translate(legX, legY); S.paintLegs(c); c.restore(); }
  else if (legs === 'diagonal') { c.save(); c.translate(legX, legY); S.paintLegsDiagonal(c); c.restore(); }
  else if (legs === 'seated') { c.save(); c.translate(legX, legY); S.paintLegsSeated(c); c.restore(); }
  else if (legs === 'walkA') { c.save(); c.translate(legX, legY); S.paintLegsWalkA(c); c.restore(); }
  else if (legs === 'walkB') { c.save(); c.translate(legX, legY); S.paintLegsWalkB(c); c.restore(); }
  else if (legs !== 'none') throw new Error('unknown character leg pose ' + legs);
  c.save(); c.translate(torsoX, torsoY + torsoDy + mood + breath); S.paintTorso(c, { long:longTorso }); c.restore();
  SC.drawArm(c, arm, torsoX, torsoY + torsoDy + mood + breath);
  const neckY = Math.round((torsoDy + headDy) / 2) + mood + breath;
  c.fillStyle = F.FUR; c.fillRect(centerX - 4, torsoY - 6 + neckY, 8, 9);
  c.fillStyle = F.FUR_DARK; c.fillRect(centerX - 4, torsoY - 1 + neckY, 8, 2);
  c.save(); c.translate(headX, headY + headDy + mood + breath); S.paintHead(c); c.restore();
  SC.drawFaceAt(c, face, headX, headY + headDy + mood + breath);
  for (const a of accessories) SC.drawAccessory(c, a, headX, headY + headDy + mood + breath);
}

/* Six purposeful desk-exit drawings. The first three remain behind the desk
   front; the last three move into the foreground as feet find the floor. */
const DESK_EXIT = [
  { x:126, headY:58, torsoY:82, legs:'none', face:'focused', arm:'writeA', longTorso:true, depth:'behind' },
  { x:127, headY:59, torsoY:83, legs:'seated', legY:117, face:'focused', arm:'rest', longTorso:true, depth:'behind' },
  { x:130, headY:57, torsoY:80, legs:'diagonal', legY:121, face:'curious', arm:'rest', longTorso:true, depth:'behind' },
  { x:136, headY:65, torsoY:88, legs:'walkA', legY:128, face:'open', arm:'hang', longTorso:true, depth:'front' },
  { x:143, headY:74, torsoY:97, legs:'walkB', legY:129, face:'open', arm:'hang', longTorso:false, depth:'front' },
  { x:148, headY:82, torsoY:106, legs:'standing', legY:130, face:'open', arm:'hang', longTorso:false, depth:'front' },
];
export function drawDeskExitFrame(c, F, index, { accessories = ['bowtie'], ticks = 0 } = {}) {
  const pose = DESK_EXIT[index];
  if (!pose) throw new Error('unknown desk-exit frame ' + index);
  const keepBackGeometryInFront = pose.depth === 'behind' && index > 0;
  drawWorkroomBase(c, F, { ticks, cameraX:0, drawDesk:!keepBackGeometryInFront });
  if (pose.depth === 'front') drawDeskFrontAt(c, F);
  drawCharacterAt(c, F, pose.x, { ...pose, accessories, shadow:pose.depth === 'front' });
  if (keepBackGeometryInFront) {
    SC.drawDeskBack(c, F); SC.drawPaper(c, F, ticks); SC.drawInkwell(c, F);
  }
  if (pose.depth === 'behind') drawDeskFrontAt(c, F);
}

export function drawNookSeat(c, F, centerX, { face = 'fatigue', accessories = ['bowtie'], breath = 0 } = {}) {
  drawCharacterAt(c, F, centerX, {
    headY:75, torsoY:99, legY:118, legs:'seated', face, arm:'hang',
    accessories, longTorso:true, breath, shadow:false,
  });
  // Seat front is an independent furniture layer, visually in front of the thighs.
  c.fillStyle = '#5f3d25'; c.fillRect(centerX - 35, 132, 70, 4);
  c.fillStyle = '#a5744a'; c.fillRect(centerX - 33, 132, 66, 1);
}

export function drawNookSettleFrame(c, F, index, { cameraX = 0, centerX = 462, accessories = ['bowtie'], returning = false, face = 'fatigue' } = {}) {
  const sequence = returning ? [
    { headY:82, torsoY:106, legY:130, legs:'standing', longTorso:false, arm:'hang' },
    { headY:80, torsoY:104, legY:126, legs:'diagonal', longTorso:false, arm:'hang' },
    { headY:77, torsoY:101, legY:120, legs:'seated', longTorso:true, arm:'hang' },
    { headY:75, torsoY:99, legY:118, legs:'seated', longTorso:true, arm:'hang' },
  ] : [
    { headY:75, torsoY:99, legY:118, legs:'seated', longTorso:true, arm:'hang' },
    { headY:77, torsoY:101, legY:120, legs:'seated', longTorso:true, arm:'hang' },
    { headY:80, torsoY:104, legY:126, legs:'diagonal', longTorso:false, arm:'hang' },
    { headY:82, torsoY:106, legY:130, legs:'standing', longTorso:false, arm:'hang' },
  ];
  const pose = sequence[index];
  if (!pose) throw new Error('unknown nook transition frame ' + index);
  drawWorkroomBase(c, F, { cameraX });
  drawDeskFrontAt(c, F, cameraX);
  c.save(); c.translate(-cameraX, 0);
  if (pose.legs === 'seated') drawNookSeat(c, F, centerX, { face, accessories });
  else drawCharacterAt(c, F, centerX, { ...pose, face:pose.legs === 'diagonal' ? 'curious' : 'open', accessories });
  c.restore();
}
