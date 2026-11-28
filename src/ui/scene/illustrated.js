import { sceneJourney, roomAnchors } from './timeline.js';
import { drawLegacyCompanion } from './study.js';
import { drawRearProps, drawFrontProps } from './props.js';

const backgrounds={nook:'room-nook.png',cafe:'room-cafe.png',library:'room-library.png',cabin:'room-cabin.png',loft:'room-loft.png',garden:'room-garden.png'};
const portraits={
  writer:{idle:'buddy-sprite.png',walk:'buddy-walk.png',writing:'poses/writer-writing.png',greeting:'poses/writer-greeting.png',reading:'poses/writer-reading.png',drinking:'poses/writer-drinking.png'},
  frog:{idle:'buddy-frog.png',walk:'buddy-frog-walk.png',writing:'poses/frog-writing.png',greeting:'poses/frog-greeting.png',reading:'poses/frog-reading.png'},
  juniper:{idle:'buddy-juniper.png',walk:'buddy-juniper-walk.png',writing:'poses/juniper-writing.png',greeting:'poses/juniper-greeting.png',reading:'poses/juniper-reading.png'}
};
// Keep the art static/offline. Both renderers share one image cache per process.
const image=(name)=>{
  if(typeof Image==='undefined')return null;
  const img=new Image();img.src=new URL(`../../../assets/${name}`,import.meta.url).href;
  return img;
};
// Repaint the near desk panels after the character; the same source pixels
// form the background AND foreground, so seams cannot diverge. Coordinates
// were inspected against each composed 320x180 room at actual window size.
const occlusion={
  nook:[49,122,88,37],cafe:[80,123,87,35],library:[58,122,112,42],
  cabin:[50,122,104,37],loft:[43,123,108,43],garden:[90,121,76,39]
};
const roomImages=Object.fromEntries(Object.entries(backgrounds).map(([id,file])=>[id,image(file)]));
const sprites=Object.fromEntries(Object.entries(portraits).map(([id,poses])=>[id,Object.fromEntries(Object.entries(poses).map(([pose,file])=>[pose,image(file)]))]));
const ready=img=>img?.complete&&img.naturalWidth>0;
const palettes={pajamas:[167,104,82],scarf:[154,91,72],cap:[92,120,145],beanie:[145,95,91],sweater:[180,153,112],overalls:[88,119,151],apron:[182,162,128],tux:[52,57,61],suit:[78,76,84],dress:[150,112,139],onesie:[94,142,107],labcoat:[211,205,186],astronaut:[176,191,192],wizard:[107,91,137],crown:[164,142,82]};
const tinted=new Map();
function dressedArt(art,preset,outfit,pose){
  const target=palettes[outfit];
  if(!target||!ready(art)||typeof document==='undefined')return art;
  const key=`${preset}/${outfit}/${pose}`;
  if(tinted.has(key))return tinted.get(key);
  const c=document.createElement('canvas');c.width=art.naturalWidth;c.height=art.naturalHeight;
  const context=c.getContext('2d',{willReadFrequently:true});context.drawImage(art,0,0);
  const frame=context.getImageData(0,0,c.width,c.height),data=frame.data;
  for(let y=0;y<c.height;y++){
    if(y<c.height*.35||y>c.height*.89)continue;
    for(let x=0;x<c.width;x++){
      const k=(y*c.width+x)*4,[r,g,b,a]=data.slice(k,k+4);
      if(a<180)continue;
      const coat=preset==='frog'?r>112&&r<210&&g>75&&g<185&&b<170&&r>g*1.05:
        preset==='juniper'?b>65&&b<155&&b>=r*.95&&b>=g*.95&&r<150:
        r>54&&r<186&&g>64&&g<193&&b<159&&g>=r*.91&&g>=b*.95;
      if(!coat)continue;
      const shade=(r+g+b)/360;
      for(let i=0;i<3;i++)data[k+i]=Math.max(0,Math.min(255,Math.round(target[i]*shade)));
    }
  }
  context.putImageData(frame,0,0);tinted.set(key,c);return c;
}

const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};

/** Draws only when a matching original room and character are fully loaded. */
export function drawIllustrated(ctx,state={},time=performance.now()) {
  const room=roomImages[state.room],pair=sprites[state.preset];
  if(!ready(room))return false;
  const now=Date.now(),home=roomAnchors(state.room).desk,journey=sceneJourney(state,now);
  const station=journey.station;
  const x=Math.max(22,Math.min(298,journey.x));
  ctx.clearRect(0,0,320,180);
  ctx.imageSmoothingEnabled=true;ctx.drawImage(room,0,0,320,180);
  // Distinct light temperature, without recoloring one room into another.
  const hour=new Date(now).getHours();
  if(hour>=19||hour<6){box(ctx,0,0,320,180,'rgba(42,55,79,.12)');}
  drawRearProps(ctx,state);
  if(!pair||!ready(pair.idle)||!ready(pair.walk)){
    drawLegacyCompanion(ctx,{...state,station},x,154,journey.phase,time);
    const [mx,my,mw,mh]=occlusion[state.room];
    ctx.save();ctx.beginPath();ctx.rect(mx,my,mw,mh);ctx.clip();
    ctx.imageSmoothingEnabled=true;ctx.drawImage(room,0,0,320,180);ctx.restore();
    drawFrontProps(ctx,state);return true;
  }
  const greeting=now<(state.helloUntil||0);
  const atDesk=journey.phase==='idle'&&Math.abs(x-home)<2&&!greeting;
  const typing=atDesk&&now-(state.typingPulse||0)<1100;
  const reading=journey.phase==='activity'&&['bookshelf','ladder'].includes(station);
  const drinking=journey.phase==='activity'&&['fridge','espresso'].includes(station);
  const rest=journey.phase==='activity'&&station==='couch';
  const pose=greeting?'greeting':typing&&Math.floor(time/180)%2?'writing':reading?'reading':drinking&&pair.drinking?'drinking':atDesk||rest?'idle':'walk';
  const base=ready(pair[pose])?pair[pose]:pair.walk;
  const art=dressedArt(base,state.preset,state.outfit,pose);
  const seated=['idle','writing','reading','drinking'].includes(pose);
  const h=state.preset==='frog'?(seated?65:72):75;
  const w=Math.round(h*base.naturalWidth/base.naturalHeight);
  const foot=atDesk?145:156;
  ctx.imageSmoothingEnabled=false;
  if(journey.phase==='travel'&&Math.floor(time/160)%2){
    ctx.save();ctx.translate(Math.round(x),0);ctx.scale(-1,1);
    ctx.drawImage(art,-Math.round(w/2),Math.round(foot-h),w,h);
    ctx.restore();
  }else ctx.drawImage(art,Math.round(x-w/2),Math.round(foot-h),w,h);
  // Near furniture sits in front of legs, while the face and notebook remain clear.
  const [mx,my,mw,mh]=occlusion[state.room];
  ctx.save();ctx.beginPath();ctx.rect(mx,my,mw,mh);ctx.clip();
  ctx.imageSmoothingEnabled=true;ctx.drawImage(room,0,0,320,180);ctx.restore();
  ctx.imageSmoothingEnabled=false;
  drawFrontProps(ctx,state);
  if(state.outfit==='cap'||state.outfit==='beanie'){box(ctx,x-13,foot-h+4,26,4,state.outfit==='cap'?'#677f90':'#a76852');}
  if(state.outfit==='crown'){box(ctx,x-11,foot-h+4,22,3,'#e6c37e');}
  return true;
}
