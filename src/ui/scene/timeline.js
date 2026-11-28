/* Shared, elapsed-time choreography. Coordinates are native 320x180 room pixels. */
export const ROOMS=Object.freeze({
  nook: {desk:100,window:48,bookshelf:255,fridge:296,plant:24,couch:48},
  cafe: {desk:119,window:49,bookshelf:257,fridge:279,espresso:280,plant:219,cat:47,couch:55},
  library: {desk:110,window:48,bookshelf:265,ladder:265,globe:267,plant:24,couch:290},
  cabin: {desk:103,window:46,bookshelf:281,fireplace:265,fridge:294,plant:25,couch:55},
  loft: {desk:109,window:50,bookshelf:260,fridge:283,plant:44,couch:165},
  garden: {desk:118,window:46,bookshelf:280,plant:245,squirrel:48,birdbath:230,couch:50}
});
export const HOME=ROOMS.nook.desk;
const BEHAVIORS={'fridge-trip':'fridge','window-gaze':'window','plant-check':'plant'};
const smooth=v=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
const isoMs=value=>{const n=Date.parse(value);return Number.isFinite(n)?n:null;};
export const roomAnchors=room=>ROOMS[room]||ROOMS.nook;
export const activityStations=(room,furniture=[])=>furniture.filter(f=>f!=='desk'&&f in roomAnchors(room));

/** Explicit journey from one interaction point to another; arrival holds its pose. */
export function travel(from,to,elapsed,seconds=1.5){
  const time=Math.max(0,elapsed);
  if(time>=seconds)return {x:to,phase:'activity'};
  return {x:Math.round(from+(to-from)*smooth(time/seconds)),phase:'travel'};
}

/** Out-and-back autonomous activity with a settled interaction between legs. */
export function journey(room,station,elapsed,duration=5){
  const anchors=roomAnchors(room),home=anchors.desk,target=anchors[station]??home;
  const leg=Math.min(1.2,Math.max(.25,duration/3)),time=Math.max(0,elapsed);
  if(time<leg)return {...travel(home,target,time,leg),station};
  if(time<duration-leg)return {x:target,phase:'activity',station};
  if(time<duration)return {...travel(target,home,time-(duration-leg),leg),station:'desk'};
  return {x:home,phase:'idle',station:'desk'};
}

/** A rest's chapter starts where the last chapter ended, never teleports home. */
export function restJourney(room,startedAt,now,stations){
  const anchors=roomAnchors(room),available=stations?.length?stations:['window'];
  const elapsed=Math.max(0,(now-(isoMs(startedAt)??now))/1000);
  const chapter=Math.floor(elapsed/20),time=elapsed%20;
  const station=available[chapter%available.length];
  const previous=chapter?available[(chapter-1)%available.length]:'desk';
  return {...travel(anchors[previous]??anchors.desk,anchors[station]??anchors.desk,time,1.5),station};
}

/** The same room-specific coordinates drive procedural and illustrated scenes. */
export function sceneJourney(state,now=Date.now()){
  const room=state.room||'nook',anchors=roomAnchors(room);
  if(state.phase==='resting')return restJourney(room,state.timer?.phaseStartedAt,now,activityStations(room,state.furniture));
  if(state.returnStartedAt&&now-state.returnStartedAt<1400){
    return {...travel(state.returnFrom??anchors.desk,anchors.desk,(now-state.returnStartedAt)/1000,1.4),station:'desk'};
  }
  const station=BEHAVIORS[state.behavior];
  if(station&&station in anchors)return journey(room,station,(now-(state.behaviorStartedAt||now))/1000,state.behaviorDuration||5);
  return {x:anchors.desk,phase:'idle',station:'desk'};
}
