/* Sprite timing and placement rules, shared by both windows. */
const ACTION_FACE={window:'left',bookshelf:'right',fridge:'right',espresso:'right',fireplace:'right',plant:'left',couch:'left',cat:'left'};
// Per-room contact plane at the desk and on the floor (native 320×180 pixels).
const CONTACT={
  nook:{desk:145,floor:155,fridge:153},cafe:{desk:145,floor:155,espresso:152},
  library:{desk:145,floor:156,bookshelf:154},cabin:{desk:145,floor:157,fireplace:154},
  loft:{desk:145,floor:155},garden:{desk:145,floor:154,plant:151}
};
export function contactY(room,station,phase){
  const row=CONTACT[room]||CONTACT.nook;
  if(phase==='idle'&&station==='desk')return row.desk;
  return row[station]??row.floor;
}
export function faceFor(journey,home,previous='right'){
  if(journey.phase==='travel'&&Math.abs(journey.x-(journey.from??journey.x))>0)
    return journey.x>journey.from?'right':'left';
  if(journey.phase==='travel'&&journey.to!==undefined&&journey.to!==journey.x)
    return journey.to>journey.x?'right':'left';
  return ACTION_FACE[journey.station]||previous;
}
export function selectPose({journey,greeting,typing,hasDrink,hasStretch,time,activityPose}){
  if(greeting)return 'greeting';
  if(journey.phase==='travel')return Math.floor(time/160)%2?'walk2':'walk';
  // An explicitly chosen activity pose always wins over generic station rules.
  if(activityPose)return activityPose;
  if(journey.phase==='idle')return typing?'writing':'idle';
  if(['bookshelf','ladder'].includes(journey.station))return 'reading';
  if(['fridge','espresso'].includes(journey.station))return hasDrink?'drinking':'idle';
  if(journey.station==='desk'&&hasStretch)return 'stretch';
  if(['couch','fireplace'].includes(journey.station))return 'rest';
  // Standing stations use the still pose; never leave a walking frame running
  // in place. The activity model only routes here when a standing pose exists.
  if(['window','plant','cat','birdbath','squirrel','globe'].includes(journey.station))return 'idle';
  return 'idle';
}
export const CONTACT_PLANES=CONTACT;
