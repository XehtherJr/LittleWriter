/**
 * companion.js — buddy sprite window. Transparent, always-on-top (Electron)
 * or floating card (browser). Animates buddy states + rest-room interactions.
 */
import { restActivityFor, remainingMs, formatCountdown } from '../core/restTimer.js';

const $ = (id) => document.getElementById(id);
const buddy = $('buddy');
const bubble = $('bubble');
const furnitureLayer = $('furniture-layer');
const timerRing = $('timer-ring');

let state = {
  buddyState: 'idle',
  buddyLine: 'Hi! I’m ready to write with you.',
  buddyName: 'Bill',
  outfit: { icon: '🧥', name: 'Cozy Hoodie' },
  room: { name: 'Desk Nook', furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant'] },
  restTimer: { phase: 'idle' },
  project: null,
};

const FURNITURE_POS = {
  desk: { x: '8%', y: '58%', icon: '🪑', label: 'desk' },
  fridge: { x: '78%', y: '30%', icon: '🧊', label: 'fridge' },
  couch: { x: '10%', y: '30%', icon: '🛋️', label: 'couch' },
  window: { x: '42%', y: '18%', icon: '🪟', label: 'window' },
  bookshelf: { x: '60%', y: '30%', icon: '📚', label: 'shelf' },
  plant: { x: '88%', y: '58%', icon: '🪴', label: 'plant' },
  espresso: { x: '70%', y: '58%', icon: '☕', label: 'espresso' },
  cat: { x: '30%', y: '58%', icon: '🐈', label: 'cat' },
  ladder: { x: '55%', y: '30%', icon: '🪜', label: 'ladder' },
  globe: { x: '48%', y: '58%', icon: '🌍', label: 'globe' },
  squirrel: { x: '85%', y: '18%', icon: '🐿️', label: 'squirrel' },
  birdbath: { x: '20%', y: '18%', icon: '🐦', label: 'birds' },
  rain: { x: '42%', y: '18%', icon: '🌧️', label: 'rain' },
  skyline: { x: '42%', y: '18%', icon: '🏙️', label: 'city' },
  fireplace: { x: '25%', y: '30%', icon: '🔥', label: 'fire' },
  snow: { x: '42%', y: '18%', icon: '❄️', label: 'snow' },
};

function renderRoom() {
  const furniture = state.room.furniture || ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant'];
  furnitureLayer.innerHTML = furniture.map((f) => {
    const pos = FURNITURE_POS[f] || { x: '50%', y: '50%', icon: '📦', label: f };
    return `<div class="furniture" style="left:${pos.x}; top:${pos.y};" data-f="${f}">${pos.icon}<div class="label">${pos.label}</div></div>`;
  }).join('');
  // Fridge door + cola positioned near fridge
  const door = $('fridge-door');
  const cola = $('cola');
  door.style.left = 'calc(78% + 10px)';
  door.style.top = 'calc(30% + 6px)';
  cola.style.left = 'calc(78% + 16px)';
  cola.style.top = 'calc(30% + 30px)';
}

function renderBuddy() {
  $('buddy-face').textContent = { writing: '✍️', idle: '🤔', sleepy: '😴', resting: '😌', impatient: '👆', celebrating: '🎉' }[state.buddyState] || '✍️';
  $('buddy-outfit').textContent = state.outfit.icon || '🧥';
  buddy.className = '';
  buddy.id = 'buddy';
  if (state.buddyState === 'writing') buddy.classList.add('typing');
  if (state.buddyState === 'resting') buddy.classList.add('walking');
  if (state.buddyState === 'sleepy') buddy.classList.add('sleepy');
  if (state.buddyState === 'impatient') buddy.classList.add('tapping');
  if (state.buddyState === 'celebrating') buddy.classList.add('celebrating');
  bubble.textContent = `${state.buddyName}: ${state.buddyLine}`;
  // Zs particles when sleepy
  document.querySelectorAll('.z').forEach((z) => z.remove());
  if (state.buddyState === 'sleepy') {
    for (let i = 0; i < 3; i++) {
      const z = document.createElement('div');
      z.className = 'z';
      z.textContent = 'Z';
      z.style.left = `${55 + i * 8}%`;
      z.style.top = '18%';
      z.style.animationDelay = `${i * 0.6}s`;
      z.style.fontSize = `${14 + i * 4}px`;
      $('room').appendChild(z);
    }
  }
}

function renderRest() {
  const t = state.restTimer;
  if (!t || t.phase === 'idle') {
    timerRing.textContent = '☕ --:--';
    buddy.style.left = '125px';
    buddy.style.bottom = '30px';
    $('fridge-door').style.display = 'none';
    $('cola').style.display = 'none';
    return;
  }
  if (t.phase === 'working') {
    timerRing.textContent = `✍️ ${formatCountdown(remainingMs(t, new Date()))}`;
    buddy.style.left = '125px';
    buddy.style.bottom = '30px';
    return;
  }
  if (t.phase === 'resting') {
    timerRing.textContent = `☕ ${formatCountdown(remainingMs(t, new Date()))}`;
    // Walk to current activity's furniture
    const act = restActivityFor(t, state.room.furniture || []);
    const pos = FURNITURE_POS[act.furniture] || { x: '50%', y: '50%' };
    // Convert % to px-ish left (stage 340px wide)
    const pctX = parseFloat(pos.x);
    const pctY = parseFloat(pos.y);
    buddy.style.left = `calc(${pctX}% - 45px)`;
    buddy.style.bottom = `${Math.max(20, 100 - pctY - 25)}px`;
    // Fridge → cola interaction
    if (act.furniture === 'fridge') {
      $('fridge-door').style.display = 'block';
      $('fridge-door').style.transform = 'rotateY(60deg)';
      $('cola').style.display = 'block';
      setTimeout(() => {
        $('fridge-door').style.transform = 'rotateY(0deg)';
      }, 2500);
    } else {
      $('fridge-door').style.display = 'none';
      $('cola').style.display = 'none';
    }
    return;
  }
  if (t.phase === 'overdue') {
    timerRing.textContent = '⏰ Back to writing!';
    buddy.style.left = '125px';
    buddy.style.bottom = '30px';
    $('fridge-door').style.display = 'none';
    $('cola').style.display = 'none';
  }
}

function apply(newState) {
  state = { ...state, ...newState };
  renderRoom();
  renderBuddy();
  renderRest();
}

// Listen to editor window (Electron IPC or same-window fallback)
if (window.littlewriter && window.littlewriter.onCompanion) {
  window.littlewriter.onCompanion(apply);
} else {
  // Browser fallback: read from localStorage save (editor writes it)
  setInterval(() => {
    try {
      const raw = localStorage.getItem('littlewriter-save-v1');
      if (!raw) return;
      const save = JSON.parse(raw);
      apply({
        buddyState: 'idle',
        buddyLine: 'Open the editor to write together!',
        buddyName: save.settings?.buddyName || 'Bill',
        outfit: { icon: '🧥' },
        room: { name: save.room || 'nook', furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant'] },
        restTimer: save.restTimer,
        project: save.activeProject,
      });
    } catch { /* ignore */ }
  }, 2000);
}

// Drag to move (Electron frameless window)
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

renderRoom();
renderBuddy();
renderRest();
setInterval(renderRest, 1000);
