import { sceneJourney, HOME, STATIONS } from './timeline.js';

const backgrounds={nook:'room-nook.png',cafe:'room-cafe.png',library:'room-library.png',cabin:'room-cabin.png',loft:'room-loft.png',garden:'room-garden.png'};
const portraits={
  writer:['buddy-sprite.png','buddy-walk.png'],
  frog:['buddy-frog.png','buddy-frog-walk.png'],
  juniper:['buddy-juniper.png','buddy-juniper-walk.png']
};
// Keep the art static/offline. Both renderers share one image cache per process.
const image=(name)=>{
  if(typeof Image==='undefined')return null;
  const img=new Image();img.src=new URL(`../../../assets/${name}`,import.meta.url).href;
  return img;
};
const roomImages=Object.fromEntries(Object.entries(backgrounds).map(([id,file])=>[id,image(file)]));
const sprites=Object.fromEntries(Object.entries(portraits).map(([id,files])=>[id,files.map(image)]));
const ready=img=>img?.complete&&img.naturalWidth>0;
const anchors={nook:100,cafe:119,library:110,cabin:103,loft:109,garden:118};
const targets={fridge:298,bookshelf:270,window:43,plant:34,couch:58,desk:100,espresso:281,cat:42,fireplace:267,ladder:270,squirrel:43,birdbath:35};
const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};

/** Draws only when a matching original room and character are fully loaded. */
export function drawIllustrated(ctx,state={},time=performance.now()) {
  const room=roomImages[state.room],pair=sprites[state.preset];
  if(!ready(room)||!pair?.every(ready))return false;
  const now=Date.now(),home=anchors[state.room],journey=sceneJourney(state,now);
  const station=journey.station;
  const start=STATIONS[station]??HOME,end=targets[station]??home;
  const fraction=start===HOME?0:(journey.x-HOME)/(start-HOME);
  const x=Math.max(22,Math.min(298,home+(end-home)*fraction));
  ctx.clearRect(0,0,320,180);
  ctx.imageSmoothingEnabled=true;ctx.drawImage(room,0,0,320,180);
  // Distinct light temperature, without recoloring one room into another.
  const hour=new Date(now).getHours();
  if(hour>=19||hour<6){box(ctx,0,0,320,180,'rgba(42,55,79,.12)');}
  const greeting=now<(state.helloUntil||0);
  const atDesk=journey.phase==='idle'&&Math.abs(x-home)<2&&!greeting;
  const walking=journey.phase==='travel';
  const art=atDesk?pair[0]:pair[1];
  const h=state.preset==='frog'?(atDesk?65:72):75;
  const w=Math.round(h*art.naturalWidth/art.naturalHeight);
  const foot=atDesk?145:156;
  const bob=walking?Math.round(Math.abs(Math.sin(time/80))*2):0;
  box(ctx,x-w/2+5,foot-2,w-10,3,'rgba(29,27,25,.3)');
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(art,Math.round(x-w/2),Math.round(foot-h-bob),w,h);
  const typing=atDesk&&now-(state.typingPulse||0)<1100;
  if(typing){
    const tap=Math.floor(time/75)%3;
    const hand=state.preset==='frog'?'#97b97d':state.preset==='juniper'?'#a76d55':'#e9b487';
    // Hand and pencil move across the notebook, rather than a decorative cursor.
    box(ctx,x-7+tap*2,foot-28,5,3,hand);
    box(ctx,x-4+tap*2,foot-30,2,9,'#403c34');
    box(ctx,x-3+tap*2,foot-22,2,2,'#f5efdf');
  }
  if(state.outfit==='pajamas'){box(ctx,x-12,foot-h+34,24,3,'#a76852');}
  if(state.outfit==='scarf'){box(ctx,x-12,foot-h+34,24,4,'#a76852');box(ctx,x+7,foot-h+36,4,10,'#a76852');}
  if(state.outfit==='cap'||state.outfit==='beanie'){box(ctx,x-13,foot-h+4,26,4,state.outfit==='cap'?'#677f90':'#a76852');}
  if(state.outfit==='crown'){box(ctx,x-11,foot-h+4,22,3,'#e6c37e');}
  if(greeting){
    const wave=Math.round(Math.sin(time/120)*3);
    const hand=state.preset==='frog'?'#97b97d':state.preset==='juniper'?'#a76d55':'#e9b487';
    box(ctx,x+18,foot-h+27+wave,4,8,hand);
    box(ctx,x+19,foot-h+23+wave,4,5,hand);
    box(ctx,x+25,foot-h-8,3,3,'#e6c37e');
  }
  if(journey.phase==='activity'&&['bookshelf','library'].includes(station)){box(ctx,x+12,foot-36,12,10,'#a76852');box(ctx,x+17,foot-35,2,8,'#f5efdf');}
  if(journey.phase==='activity'&&['fridge','espresso'].includes(station)){box(ctx,x+14,foot-32,7,8,'#f5efdf');box(ctx,x+20,foot-30,3,4,'#f5efdf');}
  // Milestones are small material keepsakes, not a stats widget.
  const progress=state.totalKeystrokes||0;
  if(progress>=1000) {box(ctx,207,144,16,3,'#59675b');box(ctx,209,141,12,3,'#f5efdf');}
  if((state.decorations||[]).includes('candle')){box(ctx,201,121,3,7,'#f5efdf');box(ctx,202,119,2,2,'#e6c37e');}
  return true;
}
