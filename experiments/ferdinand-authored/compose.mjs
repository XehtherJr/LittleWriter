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

/* Seated writer at the desk (the compact-stage hero shot) */
export function drawDeskScene(c, F, { face = 'down', arm = 'rest', ticks = 0, accessories = ['bowtie'], breath = 0 } = {}) {
  F.drawRoom(c);
  // chair: independent layer, static regardless of pose
  c.save(); c.translate(94, 68); S.paintChair(c); c.restore();
  SC.drawDeskBack(c, F);
  SC.drawPaper(c, F, ticks);
  SC.drawInkwell(c, F);
  // character: torso → neck → head → face → accessories → arm
  const dy = breath;
  c.save(); c.translate(TORSO_OX, TORSO_OY_SEATED + dy); S.paintTorso(c); c.restore();
  // neck bridge
  c.fillStyle = F.FUR; c.fillRect(122, 76 + dy, 8, 9);
  c.fillStyle = F.FUR_DARK; c.fillRect(122, 82 + dy, 8, 2);
  c.save(); c.translate(HEAD_OX, HEAD_OY_SEATED + dy); S.paintHead(c); c.restore();
  SC.drawFaceAt(c, face, HEAD_OX, HEAD_OY_SEATED + dy);
  for (const a of accessories) SC.drawAccessory(c, a, HEAD_OX, HEAD_OY_SEATED + dy);
  // Arm keys are authored in torso-local coordinates; moving the character origin moves the whole pose.
  SC.drawArm(c, arm, TORSO_OX, TORSO_OY_SEATED + dy);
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
