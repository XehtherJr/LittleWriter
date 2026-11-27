/**
 * companion.js — retro buddy window (pixel canvas, sage theme).
 * Transparent, always-on-top (Electron) or floating card (browser).
 */
import { restActivityFor, remainingMs, formatCountdown } from '../core/restTimer.js';

const $ = (id) => document.getElementById(id);
const canvas = $('buddy-canvas');
const ctx2d = canvas.getContext('2d');
const bubble = $('bubble');
const timerRing = $('timer-ring');

let state = {
  buddyState: 'idle',
  idleBehavior: null, buddyPreset: 'writer', placedDecorations: [],
  buddyLine: 'Hi! I’m ready to write with you.',
  buddyName: 'Bill',
  outfit: { icon: '🧥', name: 'Cozy Hoodie' },
  room: { name: 'Desk Nook', furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant'] },
  restTimer: { phase: 'idle' },
  project: null,
};
let animFrame = 0;

const INK = '#2e2a24', PAPER = '#e8e4d8', SAGE2 = '#aab8a8';
function px(x, y, w, h, color) { ctx2d.fillStyle = color; ctx2d.fillRect(x, y, w, h); }

function draw() {
  const W = canvas.width, H = canvas.height;
  ctx2d.clearRect(0, 0, W, H);
  ctx2d.fillStyle = SAGE2;
  ctx2d.fillRect(0, 0, W, H);
  px(0, H - 26, W, 3, INK);
  const t = animFrame;
  const typing = state.buddyState === 'writing';
  const sleepy = state.buddyState === 'sleepy';
  const tapping = state.buddyState === 'impatient';
  const walking = state.buddyState === 'resting' || state.idleBehavior === 'fridge-trip';
  const celebrating = state.buddyState === 'celebrating';
  let bx = W / 2 - 30;
  if (walking && state.restTimer) {
    const act = restActivityFor(state.restTimer, state.room.furniture || []);
    const spots = { fridge: W - 90, couch: 30, window: W / 2 - 30, bookshelf: W - 140, plant: W - 60, desk: W / 2 - 30, espresso: W - 110, cat: 60, ladder: W / 2, squirrel: W - 70, fireplace: 50 };
    bx = spots[act.furniture] ?? (W / 2 - 30);
  }
  if (state.idleBehavior === 'fridge-trip') bx = W - 90;
  if (state.idleBehavior === 'window-gaze') bx = 65;
  if (state.idleBehavior === 'plant-check') bx = W - 60;
  const bob = walking ? Math.abs(Math.sin(t * 0.3)) * 3 : 0;
  const jump = celebrating ? Math.abs(Math.sin(t * 0.4)) * 10 : 0;
  const stretch = state.idleBehavior === 'stretch' ? 8 : 0;
  const dozing = state.idleBehavior === 'doze-jolt';
  const by = H - 26 - 52 - bob - jump - stretch;
  const lx = bx - 52;
  px(lx, by + 8, 4, 44, INK);
  px(lx - 8, by + 52, 20, 6, INK);
  px(lx - 4, by, 14, 10, INK);
  px(lx - 1, by + 3, 8, 4, PAPER);
  px(bx - 18, by + 40, 56, 6, INK);
  px(bx - 12, by + 46, 6, 8, INK);
  px(bx + 26, by + 46, 6, 8, INK);
  px(bx - 6, by + 34, 20, 6, PAPER);
  px(bx - 6, by + 34, 20, 2, INK);
  const outfitId = state.outfit && state.outfit.id ? state.outfit.id : 'hoodie';
  const outfitColor = { hoodie: '#8a8f7a', scarf: '#b03a2e', cap: '#3a5a8a', glasses: '#2e2a24', overalls: '#5a6a8a', tux: '#2e2a24', crown: '#d4a017', wizard: '#5a3a8a', astronaut: '#e8e4d8' }[outfitId] || '#8a8f7a';
  px(bx, by + 18, 30, 24, outfitColor);
  px(bx, by + 18, 30, 3, INK);
  const face = { cat: '#d3a87b', robot: '#a7afb0', ghost: '#f2f1e9', frog: '#88a778' }[state.buddyPreset] || PAPER;
  px(bx + 2, by, 26, 20, face);
  px(bx + 2, by, 26, 3, INK);
  px(bx + 2, by + 17, 26, 3, INK);
  px(bx + 2, by, 3, 20, INK);
  px(bx + 25, by, 3, 20, INK);
  if (sleepy || dozing) { px(bx + 8, by + 10, 5, 2, INK); px(bx + 17, by + 10, 5, 2, INK); }
  else { px(bx + 8, by + 9, 4, 5, INK); px(bx + 17, by + 9, 4, 5, INK); }
  px(bx + 12, by + 15, 6, 2, INK);
  if (state.buddyPreset === 'cat') { px(bx + 3, by - 5, 7, 6, face); px(bx + 20, by - 5, 7, 6, face); }
  if (state.buddyPreset === 'robot') { px(bx + 12, by - 6, 5, 6, INK); px(bx + 13, by - 9, 3, 3, '#b03a2e'); }
  if (state.buddyPreset === 'frog') { px(bx + 3, by - 3, 8, 5, face); px(bx + 19, by - 3, 8, 5, face); }
  if (outfitId === 'cap') px(bx + 2, by - 4, 26, 5, '#3a5a8a');
  if (outfitId === 'crown') { px(bx + 6, by - 7, 18, 7, '#d4a017'); px(bx + 6, by - 10, 4, 4, '#d4a017'); px(bx + 13, by - 11, 4, 5, '#d4a017'); px(bx + 20, by - 10, 4, 4, '#d4a017'); }
  if (outfitId === 'wizard') { px(bx + 8, by - 12, 14, 12, '#5a3a8a'); px(bx + 13, by - 16, 4, 5, '#5a3a8a'); }
  if (outfitId === 'astronaut') { px(bx, by - 3, 30, 23, 'rgba(232,228,216,0.85)'); px(bx, by - 3, 30, 3, INK); }
  if (outfitId === 'scarf') px(bx, by + 18, 30, 5, '#b03a2e');
  if (outfitId === 'glasses') { ctx2d.strokeStyle = INK; ctx2d.lineWidth = 2; ctx2d.strokeRect(bx + 6, by + 8, 8, 6); ctx2d.strokeRect(bx + 16, by + 8, 8, 6); }
  const armY = typing ? by + 30 + (Math.sin(t * 0.9) > 0 ? 2 : 0) : by + 30;
  px(bx + 22, state.idleBehavior === 'stretch' ? by + 8 : armY, 12, 5, outfitColor);
  px(bx + 32, armY, 4, 5, INK);
  if (tapping) px(bx + 26, by + 52 + (Math.sin(t * 1.2) > 0 ? -3 : 0), 8, 4, INK);
  if (walking) {
    const step = Math.sin(t * 0.6) > 0 ? 2 : -2;
    px(bx + 6, by + 42, 6, 10, INK);
    px(bx + 18, by + 42, 6, 10, INK);
    px(bx + 6 + step, by + 52, 8, 3, INK);
    px(bx + 18 - step, by + 52, 8, 3, INK);
  } else {
    px(bx + 6, by + 42, 6, 10, INK);
    px(bx + 18, by + 42, 6, 10, INK);
  }
  if (state.idleBehavior === 'sip-coffee') { ctx2d.font = '22px serif'; ctx2d.fillText('☕', bx + 36, by + 34); }
  if (sleepy || dozing) {
    ctx2d.fillStyle = INK;
    const zo = Math.sin(t * 0.15) * 3;
    ctx2d.font = 'bold 14px Georgia';
    ctx2d.fillText('Z', bx + 34, by - 4 + zo);
    ctx2d.font = 'bold 18px Georgia';
    ctx2d.fillText('Z', bx + 42, by - 16 + zo);
    ctx2d.font = 'bold 22px Georgia';
    ctx2d.fillText('Z', bx + 52, by - 30 + zo);
  }
  if (walking && state.restTimer) {
    const act = restActivityFor(state.restTimer, state.room.furniture || []);
    if (act.furniture === 'fridge') {
      px(W - 70, 30, 34, 60, PAPER);
      px(W - 70, 30, 34, 3, INK);
      px(W - 70, 87, 34, 3, INK);
      px(W - 70, 30, 3, 60, INK);
      px(W - 39, 30, 3, 60, INK);
      px(W - 42, 45, 3, 12, INK);
      px(W - 42, 65, 3, 12, INK);
      ctx2d.font = '20px serif';
      ctx2d.fillText('🥤', W - 64, 70);
    }
  }
  if (state.placedDecorations?.length) {
    ctx2d.font = '18px serif';
    ctx2d.fillText(state.placedDecorations.slice(0, 6).map(() => '✦').join(' '), 16, H - 35);
  }
  bubble.textContent = `${state.buddyName}: ${state.buddyLine}`;
  const rt = state.restTimer;
  if (!rt || rt.phase === 'idle') timerRing.textContent = '☕ --:--';
  else if (rt.phase === 'working') timerRing.textContent = `✍️ ${formatCountdown(remainingMs(rt, new Date()))}`;
  else if (rt.phase === 'resting') timerRing.textContent = `☕ ${formatCountdown(remainingMs(rt, new Date()))}`;
  else if (rt.phase === 'overdue') timerRing.textContent = '⏰ Back to writing!';
  animFrame++;
  requestAnimationFrame(draw);
}

function apply(newState) {
  state = { ...state, ...newState };
}

if (window.littlewriter && window.littlewriter.onCompanion) {
  window.littlewriter.onCompanion(apply);
} else {
  setInterval(() => {
    try {
      const raw = localStorage.getItem('littlewriter-save-v1');
      if (!raw) return;
      const save = JSON.parse(raw);
      apply({
        buddyState: 'idle',
        buddyLine: 'Open the editor to write together!',
        buddyName: save.settings?.buddyName || 'Bill',
        outfit: { id: save.outfit || 'hoodie', icon: '🧥' },
        room: { name: save.room || 'nook', furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant'] },
        restTimer: save.restTimer,
        project: save.activeProject,
      });
    } catch { /* ignore */ }
  }, 2000);
}

let dragging = false, dragStart = null;
document.addEventListener('mousedown', (e) => {
  if (window.littlewriter && window.littlewriter.moveWindow) {
    dragging = true;
    dragStart = { x: e.screenX, y: e.screenY };
  }
});
document.addEventListener('mousemove', (e) => {
  if (dragging && dragStart && window.littlewriter.moveWindow) {
    window.littlewriter.moveWindow(e.screenX - dragStart.x, e.screenY - dragStart.y);
    dragStart = { x: e.screenX, y: e.screenY };
  }
});
document.addEventListener('mouseup', () => { dragging = false; });
document.addEventListener('dblclick', () => {
  if (window.littlewriter && window.littlewriter.hideCompanion) window.littlewriter.hideCompanion();
});

requestAnimationFrame(draw);
