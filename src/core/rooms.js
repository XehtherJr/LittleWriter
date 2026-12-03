/**
 * rooms.js — shared room geometry and travel choreography.
 *
 * Coordinates are native 320x180 scene pixels. Both the activity model and the
 * renderer use these helpers, so a caption, a pose and a position can never
 * come from three different ideas about where the companion is.
 */

export const ROOMS = Object.freeze({
  nook: { desk: 100, window: 48, bookshelf: 255, fridge: 296, plant: 24, couch: 70 },
  cafe: { desk: 119, window: 49, bookshelf: 257, fridge: 296, espresso: 280, plant: 219, cat: 47, couch: 70 },
  library: { desk: 110, window: 48, bookshelf: 265, ladder: 265, globe: 267, plant: 24, couch: 290 },
  cabin: { desk: 103, window: 46, bookshelf: 281, fireplace: 265, plant: 25, couch: 70 },
  loft: { desk: 109, window: 50, bookshelf: 260, fridge: 283, plant: 44, couch: 165 },
  garden: { desk: 118, window: 46, bookshelf: 280, plant: 245, squirrel: 48, birdbath: 230, couch: 70 },
});

export const HOME = ROOMS.nook.desk;

export const roomAnchors = room => ROOMS[room] || ROOMS.nook;

/** Furniture that has a real place in this room and is not the desk itself. */
export const activityStations = (room, furniture = []) =>
  furniture.filter(f => f !== 'desk' && f in roomAnchors(room));

const smooth = value => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

const isoMs = value => {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/** One actual trip from `from` to `to`; after arrival the phase is `activity`. */
export function travel(from, to, elapsed, seconds = 1.5) {
  const time = Math.max(0, elapsed);
  if (time >= seconds) return { x: to, phase: 'activity', from, to };
  return { x: Math.round(from + (to - from) * smooth(time / seconds)), phase: 'travel', from, to };
}

/** Out-and-back autonomous activity with a settled interaction between legs. */
export function journey(room, station, elapsed, duration = 5) {
  const anchors = roomAnchors(room);
  const home = anchors.desk;
  const target = anchors[station] ?? home;
  const leg = Math.min(1.2, Math.max(0.25, duration / 3));
  const time = Math.max(0, elapsed);
  if (time < leg) return { ...travel(home, target, time, leg), station };
  if (time < duration - leg) return { x: target, phase: 'activity', station };
  if (time < duration) return { ...travel(target, home, time - (duration - leg), leg), station: 'desk' };
  return { x: home, phase: 'idle', station: 'desk' };
}

/**
 * A rest's chapter starts where the previous chapter ended, never teleports.
 * `initialFrom` is the position the companion occupied when the break began.
 */
export function restJourney(room, startedAt, now, stations, initialFrom = null) {
  const anchors = roomAnchors(room);
  const available = stations?.length ? stations : ['window'];
  const elapsed = Math.max(0, (now - (isoMs(startedAt) ?? now)) / 1000);
  const chapter = Math.floor(elapsed / 20);
  const time = elapsed % 20;
  const station = available[chapter % available.length];
  const previous = chapter ? available[(chapter - 1) % available.length] : null;
  const from = previous ? (anchors[previous] ?? anchors.desk) : (initialFrom ?? anchors.desk);
  return { ...travel(from, anchors[station] ?? anchors.desk, time, 1.5), station, chapter };
}

/**
 * The one journey function used by both windows. `state` is a plain snapshot:
 * { room, phase, timer, furniture, behavior, behaviorStartedAt,
 *   behaviorDuration, returnFrom, returnStartedAt, restFrom }.
 */
export function sceneJourney(state = {}, now = Date.now()) {
  const room = state.room || 'nook';
  const anchors = roomAnchors(room);
  if (state.phase === 'resting') {
    return restJourney(room, state.timer?.phaseStartedAt, now, activityStations(room, state.furniture), state.restFrom);
  }
  if (state.returnStartedAt && now - state.returnStartedAt < 1400) {
    return { ...travel(state.returnFrom ?? anchors.desk, anchors.desk, (now - state.returnStartedAt) / 1000, 1.4), station: 'desk' };
  }
  const station = state.behavior?.station;
  if (station && station !== 'desk' && station in anchors) {
    return journey(room, station, (now - (state.behaviorStartedAt || now)) / 1000, state.behaviorDuration || 5);
  }
  return { x: anchors.desk, phase: 'idle', station: 'desk' };
}