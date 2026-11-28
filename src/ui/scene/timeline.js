/* Deterministic room activity choreography. No per-window mutable animation state. */
export const HOME = 154;
export const STATIONS = Object.freeze({
  desk: 154, fridge: 284, couch: 62, window: 67, bookshelf: 258,
  plant: 31, espresso: 281, cat: 51, ladder: 258, squirrel: 67,
  fireplace: 62, globe: 258, birdbath: 31
});
const BEHAVIORS = Object.freeze({'fridge-trip':'fridge','window-gaze':'window','plant-check':'plant'});
const ease = value => { const t=Math.max(0,Math.min(1,value)); return t*t*(3-2*t); };
const safeTime = value => { const ms=Date.parse(value); return Number.isFinite(ms)?ms:0; };

/** A complete out-and-back journey for a single autonomous behavior. */
export function journey(station, elapsed, duration=5, home=HOME) {
  const destination=STATIONS[station]??home;
  const travel=Math.min(1.2,Math.max(0,duration/3));
  const time=Math.max(0,elapsed);
  let x=home, phase='idle';
  if(time<travel){ x=home+(destination-home)*ease(time/travel); phase='travel'; }
  else if(time<duration-travel){ x=destination; phase='activity'; }
  else if(time<duration){ x=destination+(home-destination)*ease((time-duration+travel)/travel); phase='travel'; }
  return { x:Math.round(x), phase, station:phase==='idle'?'desk':station };
}

/** During a timed rest, spend each twenty-second chapter at a real station. */
export function restJourney(startedAt, now, stations, home=HOME) {
  const available=stations?.length?stations:['window'];
  const elapsed=Math.max(0,(now-(safeTime(startedAt)||now))/1000);
  const chapter=Math.floor(elapsed/20), time=elapsed%20;
  const station=available[chapter%available.length];
  const previous=chapter?STATIONS[available[(chapter-1)%available.length]]??home:home;
  const destination=STATIONS[station]??home;
  if(time<1.5) return {x:Math.round(previous+(destination-previous)*ease(time/1.5)),phase:'travel',station};
  return {x:destination,phase:'activity',station};
}

export function sceneJourney(state, now=Date.now()) {
  if(state.phase==='resting') {
    const stations=(state.furniture||[]).filter(item=>item!=='desk' && item in STATIONS);
    return restJourney(state.timer?.phaseStartedAt,now,stations);
  }
  const station=BEHAVIORS[state.behavior];
  if(station) return journey(station,(now-(state.behaviorStartedAt||now))/1000,state.behaviorDuration||5);
  return {x:HOME,phase:'idle',station:'desk'};
}
