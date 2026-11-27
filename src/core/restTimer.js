/**
 * restTimer.js — Pomodoro-style rest timer state machine. Pure, clock-injected.
 * Phases: idle → working → resting → overdue → (back to working)
 * During rest, buddy walks the room and interacts with furniture.
 * If overdue and user hasn't returned, buddy taps impatiently.
 */

export const PHASES = { IDLE: 'idle', WORKING: 'working', RESTING: 'resting', OVERDUE: 'overdue' };

export function createRestTimer({ workMinutes = 25, restMinutes = 5 } = {}) {
  return {
    phase: PHASES.IDLE,
    workMinutes: Math.max(1, workMinutes),
    restMinutes: Math.max(1, restMinutes),
    phaseStartedAt: null, // ISO string
    phaseEndsAt: null, // ISO string
    restsTaken: 0,
    overdueSince: null,
  };
}

function toMs(iso) {
  return iso ? new Date(iso).getTime() : null;
}

export function startWork(timer, now = new Date()) {
  const ends = new Date(now.getTime() + timer.workMinutes * 60000).toISOString();
  return { ...timer, phase: PHASES.WORKING, phaseStartedAt: now.toISOString(), phaseEndsAt: ends, overdueSince: null };
}

export function startRest(timer, now = new Date()) {
  const ends = new Date(now.getTime() + timer.restMinutes * 60000).toISOString();
  return { ...timer, phase: PHASES.RESTING, phaseStartedAt: now.toISOString(), phaseEndsAt: ends, restsTaken: (timer.restsTaken || 0) + 1, overdueSince: null };
}

export function stopTimer(timer) {
  return { ...timer, phase: PHASES.IDLE, phaseStartedAt: null, phaseEndsAt: null, overdueSince: null };
}

/** Advance phase based on clock. Returns { timer, justChanged } */
export function tick(timer, now = new Date()) {
  if (timer.phase === PHASES.WORKING && timer.phaseEndsAt && now.getTime() >= toMs(timer.phaseEndsAt)) {
    return { timer: { ...timer, phase: PHASES.RESTING, phaseStartedAt: now.toISOString(), phaseEndsAt: new Date(now.getTime() + timer.restMinutes * 60000).toISOString(), restsTaken: (timer.restsTaken || 0) + 1, overdueSince: null }, justChanged: 'work-done' };
  }
  if (timer.phase === PHASES.RESTING && timer.phaseEndsAt && now.getTime() >= toMs(timer.phaseEndsAt)) {
    return { timer: { ...timer, phase: PHASES.OVERDUE, overdueSince: now.toISOString() }, justChanged: 'rest-done' };
  }
  return { timer, justChanged: null };
}

export function remainingMs(timer, now = new Date()) {
  if (!timer.phaseEndsAt) return 0;
  if (timer.phase === PHASES.OVERDUE) return 0;
  return Math.max(0, toMs(timer.phaseEndsAt) - now.getTime());
}

export function overdueMs(timer, now = new Date()) {
  if (timer.phase !== PHASES.OVERDUE || !timer.overdueSince) return 0;
  return Math.max(0, now.getTime() - toMs(timer.overdueSince));
}

export function formatCountdown(ms) {
  const totalSec = Math.ceil(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Buddy activity during rest: cycles through room interactions. */
export const REST_ACTIVITIES = [
  { id: 'fridge-cola', furniture: 'fridge', action: 'Opens the fridge, grabs a cola, and sighs happily.', icon: '🥤' },
  { id: 'couch-nap', furniture: 'couch', action: 'Flops onto the couch for a tiny nap.', icon: '🛋️' },
  { id: 'window-look', furniture: 'window', action: 'Stares out the window, thinking about nothing.', icon: '🪟' },
  { id: 'bookshelf-read', furniture: 'bookshelf', action: 'Pulls a book off the shelf and reads one page.', icon: '📖' },
  { id: 'plant-water', furniture: 'plant', action: 'Waters the plant. It looks grateful.', icon: '🪴' },
  { id: 'desk-stretch', furniture: 'desk', action: 'Stretches at the desk, cracks knuckles.', icon: '🙆' },
  { id: 'espresso', furniture: 'espresso', action: 'Makes an espresso. Steam. Bliss.', icon: '☕' },
  { id: 'cat-pet', furniture: 'cat', action: 'Pets the café cat. The cat allows it.', icon: '🐈' },
  { id: 'ladder-climb', furniture: 'ladder', action: 'Climbs the library ladder for no reason.', icon: '🪜' },
  { id: 'squirrel-watch', furniture: 'squirrel', action: 'Watches the squirrel. The squirrel watches back.', icon: '🐿️' },
  { id: 'fireplace-warm', furniture: 'fireplace', action: 'Warms toes by the fireplace.', icon: '🔥' },
];

export function restActivityFor(timer, roomFurniture = []) {
  const available = REST_ACTIVITIES.filter((a) => roomFurniture.includes(a.furniture));
  const pool = available.length ? available : REST_ACTIVITIES.slice(0, 6);
  const elapsed = timer.phaseStartedAt ? Date.now() - toMs(timer.phaseStartedAt) : 0;
  const idx = Math.floor(elapsed / 20000) % pool.length; // new activity every 20s
  return pool[idx];
}
