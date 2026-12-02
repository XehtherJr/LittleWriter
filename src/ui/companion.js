import { drawScene } from './scene.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
let state = {
  mood: 'idle', phase: 'idle', buddyName: 'Buddy', outfit: 'hoodie', preset: 'writer',
  decorations: [], furniture: ['desk', 'fridge', 'window', 'plant'], session: null,
};
const disposeCompanion = window.littlewriter?.onCompanion?.(next => {
  state = { ...state, ...next };
  document.body.classList.toggle('high-contrast', !!state.highContrast);
  document.getElementById('title').textContent = `${state.buddyName || 'Buddy'}’s room`;
  document.getElementById('line').textContent = state.line || 'The desk is yours.';
  document.getElementById('mini-count').textContent = `≈ ${Number(state.todayWords || 0).toLocaleString()} words today`;
  document.getElementById('rest').textContent = state.phase === 'resting' || state.phase === 'overdue' ? 'Back to work' : 'Take a break';
  document.getElementById('music').textContent = state.musicPlaying ? 'Mute' : 'Music';
  document.getElementById('count').textContent = state.counting ? 'Pause' : 'Resume';
  const warning = document.getElementById('asset-warning');
  warning.hidden = !(state.assetFallback || state.assetFailures > 0);
  warning.title = state.assetFallback ? 'Illustrated assets are unavailable; the built-in pixel scene is being used.' : `${state.assetFailures} scene asset(s) failed to load.`;
});
window.addEventListener('pagehide', () => disposeCompanion?.());

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let lastFrame = -Infinity;
function frame() {
  const now = Date.now();
  const active = state.session && (state.phase === 'resting' || now - (state.session.typingPulseAt || 0) < 1200 || now < (state.session.helloUntil || 0));
  const interval = reducedMotion.matches ? 1000 : active ? 50 : 250;
  if (!document.hidden && now - lastFrame >= interval) {
    drawScene(ctx, state, reducedMotion.matches ? 0 : now);
    lastFrame = now;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

document.getElementById('open').onclick = () => window.littlewriter?.openEditor?.();
document.getElementById('hide').onclick = () => window.littlewriter?.hideCompanion?.();
document.getElementById('quit').onclick = () => window.littlewriter?.quit?.();
for (const action of ['hello', 'rest', 'music', 'count']) {
  document.getElementById(action).onclick = () => window.littlewriter?.buddyAction?.(action);
}
