/**
 * activity.js — the companion's single authoritative activity model.
 *
 * User writing, breaks, autonomous behavior, greetings, movement, poses and
 * captions all flow through this module. The renderer and the UI both consume
 * `activityView`, so the visible pose, the journey and the spoken line cannot
 * disagree. Nothing here is persisted; the save's restTimer remains the source
 * of truth for break timing.
 */

import { activityStations, roomAnchors, sceneJourney } from './rooms.js';
import { decideBuddyState } from './buddy.js';
import { startRest, startWork } from './restTimer.js';

export const TYPING_WINDOW_MS = 1100;
export const GREETING_MS = 3200;
const MIN_IDLE_BEFORE_ACTIVITY_MS = 20000;

export const DESK_ACTIVITIES = [
  { id: 'think', station: 'desk', kind: 'desk', durationMs: 5200, line: 'Hmm… what should happen next?' },
  { id: 'stretch', station: 'desk', kind: 'desk', durationMs: 3600, line: 'A little stretch, then back to it.' },
  { id: 'tea', station: 'desk', kind: 'desk', durationMs: 4800, line: 'A little something warm.' },
  { id: 'read', station: 'desk', kind: 'desk', durationMs: 6200, line: 'Just a page or two.' },
  { id: 'rest', station: 'desk', kind: 'desk', durationMs: 5200, line: 'The pages can wait a moment.' },
];

export const OUTING_ACTIVITIES = [
  { id: 'couch-rest', station: 'couch', kind: 'outing', durationMs: 14000, line: 'A moment off my feet.' },
  { id: 'shelf-read', station: 'bookshelf', kind: 'outing', durationMs: 14000, line: 'Looking for a good sentence.' },
];

const GREETINGS = [
  'Oh, hello! Good to see you.',
  'Hi there. I saved you the good chair.',
  'There you are. Shall we write a little?',
];

const WRITING_LINES = [
  'Let’s get a few more words down.',
  'I’m writing alongside you.',
  'One line at a time.',
  'The page is coming along.',
];

const REST_LINES = {
  desk: 'Stretching my shoulders.',
  couch: 'A moment off my feet.',
  bookshelf: 'Just one page.',
  window: 'Watching the world go by.',
  plant: 'A little water for a friend.',
  fridge: 'Something cold to drink.',
  espresso: 'A little something warm.',
  fireplace: 'Warm toes, quiet thoughts.',
  cat: 'Hello, you.',
  default: 'Taking a proper break.',
};

const STATION_POSE = {
  bookshelf: 'reading',
  ladder: 'reading',
  couch: 'rest',
  fireplace: 'rest',
  fridge: 'drinking',
  espresso: 'drinking',
  kettle: 'drinking',
  desk: 'idle',
};

const pick = (items, rng) => items[Math.floor(rng() * items.length) % items.length];
const delay = rng => 45000 + Math.floor(rng() * 75000); // long settled periods, not constant wandering

export function createSession(now = Date.now(), rng = Math.random) {
  return {
    behavior: null,
    lastWritingAt: 0,
    typingPulseAt: 0,
    helloUntil: 0,
    greetingLine: '',
    writingLine: WRITING_LINES[0],
    returnFrom: null,
    returnStartedAt: 0,
    returnLine: '',
    restFrom: null,
    nextBehaviorAt: now + 25000 + Math.floor(rng() * 30000),
  };
}

function currentJourney(session, save, now) {
  return sceneJourney({
    room: save.room,
    phase: save.restTimer.phase,
    timer: save.restTimer,
    furniture: save.furniture || [],
    behavior: session.behavior,
    behaviorStartedAt: session.behavior?.startedAt,
    behaviorDuration: (session.behavior?.durationMs || 5000) / 1000,
    returnFrom: session.returnFrom,
    returnStartedAt: session.returnStartedAt,
    restFrom: session.restFrom,
  }, now);
}

function beginReturn(session, save, now, line = 'Back to the desk.') {
  const journey = currentJourney(session, save, now);
  session.returnFrom = journey.x;
  session.returnStartedAt = now;
  session.returnLine = line;
  session.behavior = null;
}

function availableOutings(save) {
  const stations = activityStations(save.room, save.furniture || []);
  return OUTING_ACTIVITIES.filter(activity => stations.includes(activity.station));
}

function chooseActivity(save, rng) {
  const outings = availableOutings(save);
  // Most of the time the companion stays settled at the desk. An outing is an
  // occasional change of scene, not a recurring compulsion.
  if (outings.length && rng() < 0.22) return pick(outings, rng);
  return pick(DESK_ACTIVITIES, rng);
}

/** A real key press reached the companion. Returns any rest-timer change. */
export function noteWriting(session, save, now = Date.now(), presses = 1, rng = Math.random) {
  const wasWriting = now - session.lastWritingAt < TYPING_WINDOW_MS;
  session.lastWritingAt = now;
  session.typingPulseAt = now;
  if (!wasWriting) session.writingLine = pick(WRITING_LINES, rng);
  let restTimer = save.restTimer;
  let caption = session.writingLine;

  if (restTimer.phase === 'resting' || restTimer.phase === 'overdue') {
    const journey = currentJourney(session, { ...save, restTimer }, now);
    session.returnFrom = journey.x;
    session.returnStartedAt = now;
    session.returnLine = 'Back to our little pages.';
    session.restFrom = null;
    restTimer = startWork(restTimer, new Date(now));
    caption = 'Back to our little pages.';
  } else if (session.behavior) {
    beginReturn(session, save, now, session.writingLine);
    caption = session.writingLine;
  }
  session.nextBehaviorAt = now + delay(rng);
  return { session, restTimer, caption };
}

/** Start a break from wherever the companion happens to be. */
export function beginBreak(session, save, now = Date.now()) {
  const journey = currentJourney(session, save, now);
  session.behavior = null;
  session.restFrom = journey.x;
  session.returnFrom = null;
  session.returnStartedAt = 0;
  session.returnLine = '';
  const restTimer = startRest(save.restTimer, new Date(now));
  return { session, restTimer, caption: 'Taking a proper break.' };
}

/** End a break, travelling home from the current rest station. */
export function endBreak(session, save, now = Date.now()) {
  const journey = currentJourney(session, save, now);
  session.behavior = null;
  session.restFrom = null;
  session.returnFrom = journey.x;
  session.returnStartedAt = now;
  session.returnLine = 'Back to our little pages.';
  const restTimer = startWork(save.restTimer, new Date(now));
  return { session, restTimer, caption: 'Back to our little pages.' };
}

/** Say hi: an unmistakable visual and textual response, even from across the room. */
export function greet(session, save, now = Date.now(), rng = Math.random) {
  if (session.behavior) beginReturn(session, save, now, session.greetingLine);
  session.helloUntil = now + GREETING_MS;
  session.greetingLine = pick(GREETINGS, rng);
  session.nextBehaviorAt = now + delay(rng);
  return { session, caption: session.greetingLine };
}

/**
 * Advance autonomous behavior. The app calls this once per second. It never
 * starts an activity while the user is writing, while a break is active, or
 * while a greeting is still being acknowledged.
 */
export function tickActivity(session, save, now = Date.now(), rng = Math.random) {
  const phase = save.restTimer.phase;
  let caption = null;
  let changed = false;

  if (phase === 'resting' || phase === 'overdue') {
    if (session.behavior) { session.behavior = null; changed = true; }
    return { session, caption, changed };
  }

  if (session.behavior && now - session.behavior.startedAt >= session.behavior.durationMs) {
    session.behavior = null;
    session.nextBehaviorAt = now + delay(rng);
    changed = true;
  }

  const recentlyWriting = now - session.lastWritingAt < MIN_IDLE_BEFORE_ACTIVITY_MS;
  if (!session.behavior && now >= session.nextBehaviorAt && !recentlyWriting && now >= session.helloUntil) {
    session.behavior = { ...chooseActivity(save, rng), startedAt: now };
    session.nextBehaviorAt = now + session.behavior.durationMs + delay(rng);
    caption = session.behavior.line;
    changed = true;
  }
  return { session, caption, changed };
}

export function restCaption(station) {
  return REST_LINES[station] || REST_LINES.default;
}

/**
 * The single view consumed by the renderer, the corner window and Buddy's Room.
 * Returns journey, pose, caption and mood for the same instant.
 */
export function activityView(session, save, now = Date.now()) {
  const state = session || createSession(now, () => 0.5);
  const timer = save.restTimer || { phase: 'idle' };
  const journey = currentJourney(state, save, now);
  const anchors = roomAnchors(save.room);
  const atDesk = journey.phase === 'idle' && journey.station === 'desk' && Math.abs(journey.x - anchors.desk) < 2;
  const onBreak = timer.phase === 'resting';
  const overdue = timer.phase === 'overdue';
  const greeting = now < state.helloUntil;
  const typing = atDesk && !onBreak && !overdue && now - state.typingPulseAt < TYPING_WINDOW_MS;

  let pose;
  if (greeting) pose = 'greeting';
  else if (journey.phase === 'travel') pose = Math.floor(now / 160) % 2 ? 'walk2' : 'walk';
  else if (typing) pose = 'writing';
  else if (atDesk) {
    if (onBreak) pose = 'rest'; // Zzz over a quiet desk
    else {
      const id = state.behavior?.id;
      pose = id === 'stretch' ? 'stretch' : id === 'tea' ? 'drinking' : id === 'read' ? 'reading' : id === 'rest' ? 'rest' : 'idle';
    }
  } else pose = onBreak ? 'rest' : (STATION_POSE[journey.station] || 'idle');

  const returning = !!state.returnStartedAt && now - state.returnStartedAt < 1400;
  let caption;
  if (greeting) caption = state.greetingLine;
  else if (onBreak) caption = restCaption(journey.station);
  else if (overdue) caption = 'Break is over. Ready when you are.';
  else if (returning && state.returnLine) caption = state.returnLine;
  else if (typing) caption = state.writingLine;
  else if (state.behavior) caption = state.behavior.line;
  else caption = 'The desk is yours. I’ll be right here.';

  const mood = decideBuddyState({
    lastKeystrokeAt: state.lastWritingAt || null,
    now,
    restPhase: timer.phase,
    projectComplete: false,
    overdueMs: 0,
  });

  return { journey, pose, caption, mood, atDesk, typing, greeting, onBreak, overdue, station: journey.station };
}

/** Test/diagnostic helper: the station a rest chapter is using right now. */
export function restStationAt(save, now = Date.now()) {
  const stations = activityStations(save.room, save.furniture || []);
  const started = Date.parse(save.restTimer.phaseStartedAt);
  if (!Number.isFinite(started)) return 'desk';
  const chapter = Math.floor(Math.max(0, now - started) / 20000);
  return stations.length ? stations[chapter % stations.length] : 'desk';
}