import { sceneJourney, HOME } from './timeline.js';

const P={frame:'#383e35',wall:'#aab79c',paper:'#f5efdf',sage:'#59675b',wood:'#82634d',light:'#e6c37e',terracotta:'#a76852',floor:'#b59571',rain:'#677f90',night:'#46566e'};
const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const framed=(c,x,y,w,h,border,fill)=>{box(c,x,y,w,h,border);box(c,x+3,y+3,w-6,h-6,fill);};
const windows={nook: '#a3bdb1',cafe:'#879eb0',loft:'#778b9d',cabin:'#a8b9c0',garden:'#b2c6a0',library:'#a1ad94'};
function architecture(c,state,time){
  const room=state.room||'nook',cafe=room==='cafe',cabin=room==='cabin',library=room==='library';
  const night=new Date(time).getHours()<7||new Date(time).getHours()>=19;
  const wall=cafe?'#a08d7a':cabin?'#92745f':library?'#8f9b81':P.wall;
  box(c,0,0,320,180,wall);
  // Restrained wallpaper and timber: aligned to the native 320 x 180 grid.
  for(let x=7;x<320;x+=24)box(c,x,0,1,116,'#849882');
  for(let y=12;y<115;y+=23)box(c,0,y,320,1,'#b7c3aa');
  if(cafe){
    for(let y=13;y<112;y+=12){box(c,0,y,320,2,'#8a7366');for(let x=(y%24?5:17);x<320;x+=24)box(c,x,y-11,2,11,'#8a7366');}
    framed(c,106,58,62,37,P.wood,'#383e35');
    box(c,116,66,39,2,P.paper);box(c,116,72,28,2,P.paper);box(c,116,78,35,2,P.paper);
  } else if(cabin){
    for(let x=7;x<320;x+=33)box(c,x,0,4,114,'#71573e');
    box(c,0,13,320,5,'#71573e');box(c,0,74,320,4,'#71573e');
    box(c,106,16,10,75,P.wood);box(c,204,16,10,75,P.wood);
  } else if(room==='loft'){
    box(c,0,5,320,5,P.frame);box(c,203,0,4,112,P.frame);
    framed(c,110,48,36,36,P.frame,P.rain);
    for(let i=0;i<5;i++)box(c,115+i*6,59+i%3*6,5,21,P.night);
  } else if(room==='garden'){
    for(let x=102;x<224;x+=13)box(c,x,6,2,85,P.wood);
    box(c,102,24,122,3,P.wood);box(c,102,56,122,3,P.wood);
    for(let i=0;i<7;i++){box(c,108+i*16,55-i%3*9,6,13,P.sage);box(c,113+i*16,55-i%3*9,3,4,P.light);}
  } else if(library){
    framed(c,105,9,109,96,P.frame,'#785e49');
    for(let y=18;y<97;y+=26){for(let x=111;x<205;x+=8)box(c,x,y+(x%3),6,18,[P.paper,P.sage,P.rain,P.terracotta][x%4]);box(c,108,y+20,104,4,P.frame);}
  }
  box(c,0,113,320,6,P.frame);box(c,0,119,320,61,P.floor);
  for(let y=129;y<180;y+=16){box(c,0,y,320,2,'#9a7757');for(let x=(y%32?0:23);x<320;x+=47)box(c,x,y+2,2,14,'#987557');}
  // Window and weather occupy the left third, never the character's face.
  framed(c,18,19,80,84,P.wood,night?P.night:windows[room]||windows.nook);
  const sky=night?'#536377':cafe?'#7d90a2':'#b7d1c7';
  box(c,23,24,70,71,sky);
  if(cafe||room==='loft'){
    for(let i=0;i<5;i++)box(c,25+i*15,71-i%3*9,14,23+i%3*9,'#5c7180');
    for(let i=0;i<11;i++)box(c,27+i*6,42+(i*19)%49,1,5,'#d8dfd8');
  }else{
    box(c,23,73,70,22,'#7c9578');
    for(let i=0;i<5;i++){box(c,26+i*15,63-i%2*8,11,32,'#6b826d');box(c,28+i*15,56-i%2*8,7,11,'#7b987c');}
  }
  box(c,57,22,4,76,P.wood);box(c,22,59,72,4,P.wood);box(c,14,98,88,5,P.wood);
  if(night){box(c,31,35,3,3,P.paper);box(c,78,43,2,2,P.paper);}
  // A functional shelf, with milestone books placed on shelves rather than floating UI.
  framed(c,231,22,69,106,P.frame,'#795f49');
  for(let row=0;row<3;row++){
    const sy=30+row*29;
    for(let i=0;i<Math.min(7,3+Math.floor((state.totalKeystrokes||0)/700)-row*7);i++){
      const colors=[P.sage,P.terracotta,P.rain,P.paper,P.light];
      box(c,238+i*8,sy+(i%3),6,19-i%3,colors[(i+row)%5]);
      box(c,240+i*8,sy+4,2,2,'#eadab7');
    }
    box(c,234,sy+21,63,5,P.frame);
  }
  // Reading lamp and a framed note anchor the center wall.
  if(!cafe&&!library){framed(c,119,30,22,25,P.wood,P.paper);box(c,124,38,12,2,P.sage);box(c,124,43,9,2,P.sage);}
  box(c,179,12,2,18,P.frame);box(c,166,30,29,7,P.frame);box(c,170,37,21,3,night?P.light:'#c7b495');
  // Room-specific accent props preserve spatial plausibility.
  if(cafe){framed(c,300,114,18,35,P.frame,'#aab6b0');box(c,305,118,7,3,P.light);box(c,305,127,6,5,P.terracotta);}
  else {framed(c,300,119,18,47,P.frame,'#bcc5b8');box(c,302,139,14,2,P.frame);box(c,304,127,2,7,P.frame);box(c,304,146,2,7,P.frame);}
  if(cabin){box(c,3,122,24,31,P.frame);box(c,7,127,16,18,P.terracotta);box(c,11,132,9,14,P.light);}
  else {box(c,15,137,17,15,P.terracotta);box(c,18,123,11,16,'#678c69');box(c,11,128,12,6,'#678c69');box(c,27,125,9,8,'#678c69');}
  const deco=state.decorations||[];
  if(deco.includes('fairylights'))for(let x=8;x<314;x+=17)box(c,x,8+(x%3)*2,3,3,P.light);
  if(deco.includes('poster'))framed(c,199,37,21,28,P.frame,P.paper);
  if(deco.includes('floorlamp')){box(c,211,81,3,49,P.wood);box(c,205,78,15,6,P.light);}
  if(deco.includes('plant2')){box(c,12,139,16,12,P.terracotta);box(c,15,129,12,10,P.sage);}
  // Bookish floor rug is not a progress overlay.
  box(c,101,163,112,12,'#8d6e65');box(c,105,166,104,6,'#bc9683');
  return night;
}
export function drawLegacyCompanion(c,state,x,foot,phase,time,home=HOME){
  const frog=state.preset==='frog',cat=state.preset==='cat',robot=state.preset==='robot',ghost=state.preset==='ghost';
  const face=frog?'#91b783':cat?'#d0ad88':robot?'#aabac0':ghost?'#e9e8da':'#ddaf88';
  const hair=frog?'#6b8d65':cat?'#88664c':robot?'#536477':ghost?'#d5d9d0':'#594738';
  const coats={pajamas:P.terracotta,tux:P.frame,suit:P.frame,sweater:'#c2a978',overalls:P.rain,apron:'#a88669',dress:'#a47985',wizard:'#73617b',astronaut:'#d0d6ca',labcoat:P.paper,onesie:'#688a70',scarf:'#799080',cap:P.rain,beanie:'#9e7665'};
  const coat=coats[state.outfit]||P.sage;
  const moving=phase==='travel';
  const seated=phase==='idle'&&Math.abs(x-home)<2;
  const bob=moving?Math.round(Math.abs(Math.sin(time/85))*2):0;
  const y=foot-bob;
  box(c,x-15,y-3,30,3,'#7d6d58');
  // Each species retains its own silhouette: amphibian eye bumps, feline ears, etc.
  if(seated){box(c,x-12,y-16,9,16,P.frame);box(c,x+4,y-16,9,16,P.frame);}
  else{const stride=moving?Math.round(Math.sin(time/85)*4):0;box(c,x-10+stride,y-17,7,17,P.frame);box(c,x+4-stride,y-17,7,17,P.frame);}
  box(c,x-17,y-44,34,29,P.frame);box(c,x-15,y-42,30,25,coat);
  box(c,x-18,y-37,5,14,coat);box(c,x+13,y-37,5,14,coat);
  box(c,x-8,y-42,16,13,'#c8b59a');box(c,x-6,y-40,12,10,P.paper);
  if(frog){box(c,x-15,y-77,12,14,hair);box(c,x+4,y-77,12,14,hair);}
  if(cat){box(c,x-15,y-76,10,13,hair);box(c,x+5,y-76,10,13,hair);}
  if(robot){box(c,x-2,y-79,4,8,P.frame);box(c,x-4,y-81,8,3,P.terracotta);}
  box(c,x-15,y-71,30,29,P.frame);
  if(ghost){box(c,x-18,y-65,36,25,face);box(c,x-14,y-45,7,6,face);box(c,x+7,y-45,7,6,face);}
  else box(c,x-13,y-69,26,25,face);
  if(!frog&&!ghost&&!robot){box(c,x-14,y-72,27,7,hair);box(c,x-15,y-66,5,12,hair);}
  if(frog){box(c,x-10,y-74,5,5,face);box(c,x+5,y-74,5,5,face);}
  const blink=(Math.floor(time/900)%7===0 && time%900<110)||state.mood==='sleepy';
  box(c,x-8,y-59,3,blink?1:4,P.frame);box(c,x+5,y-59,3,blink?1:4,P.frame);
  box(c,x-2,y-50,5,1,P.frame);
  if(state.outfit==='glasses'){box(c,x-11,y-62,10,9,P.frame);box(c,x+2,y-62,10,9,P.frame);box(c,x-1,y-59,3,2,P.frame);}
  if(state.outfit==='cap'){box(c,x-14,y-72,29,5,P.rain);box(c,x+9,y-68,12,3,P.rain);}
  if(state.outfit==='beanie'){box(c,x-16,y-75,32,8,P.terracotta);}
  if(state.outfit==='crown'){box(c,x-12,y-77,24,5,P.light);for(let i=0;i<3;i++)box(c,x-10+i*8,y-81,4,5,P.light);}
  if(state.outfit==='wizard'){box(c,x-14,y-74,28,4,'#73617b');box(c,x-5,y-87,11,13,'#73617b');}
  if(state.outfit==='scarf'){box(c,x-15,y-44,30,5,P.terracotta);box(c,x+9,y-41,5,13,P.terracotta);}
  if(state.outfit==='overalls'){box(c,x-12,y-42,5,17,P.rain);box(c,x+7,y-42,5,17,P.rain);}
  if(state.outfit==='apron'||state.outfit==='labcoat'){box(c,x-11,y-39,22,19,P.paper);box(c,x-7,y-27,14,2,P.wood);}
  if(state.outfit==='astronaut'){box(c,x-17,y-73,34,32,P.paper);box(c,x-14,y-68,28,24,'#7299a4');box(c,x-11,y-64,22,17,face);}
  if(state.outfit==='onesie'){box(c,x-14,y-73,28,7,coat);box(c,x-15,y-69,6,19,coat);}
  const writing=seated&&Date.now()-(state.typingPulse||0)<1100;
  if(seated){
    const arm=writing?Math.round(Math.sin(time/60)*3):0;
    box(c,x+13,y-34+arm,9,4,face);box(c,x+18,y-35+arm,2,11,P.wood);
    box(c,x-21,y-32-arm,9,4,face);
  }
  if(phase==='activity'){
    if(['fridge','espresso'].includes(state.station)){box(c,x+14,y-36,8,9,P.paper);box(c,x+21,y-34,3,4,P.paper);}
    if(state.station==='bookshelf'){box(c,x+15,y-36,10,13,P.terracotta);box(c,x+18,y-35,2,10,P.paper);}
    if(state.station==='window'){box(c,x+18,y-53,3,3,P.light);}
  }
  if(Date.now()<(state.helloUntil||0)){box(c,x+16,y-75,4,4,P.light);box(c,x+22,y-71,2,2,P.light);}
}
function foreground(c,state){
  // A low desk and open notebook; foreground covers the torso, never eyes or mouth.
  box(c,115,143,95,5,P.frame);box(c,117,140,91,4,P.wood);
  box(c,119,148,5,24,P.wood);box(c,202,148,5,24,P.wood);
  box(c,154,135,19,6,P.paper);box(c,156,137,7,1,P.rain);box(c,166,137,6,1,P.rain);
  box(c,180,136,9,7,P.terracotta);box(c,188,138,3,4,P.terracotta);
  const deco=state.decorations||[];
  if(deco.includes('books')){box(c,124,135,17,2,P.rain);box(c,126,132,15,3,P.terracotta);}
  if(deco.includes('candle')){box(c,194,137,4,5,P.paper);box(c,195,134,2,3,P.light);}
}

/** Native-resolution shared scene for both desktop windows. */
export function drawStudy(ctx,state={},time=performance.now()) {
  const now=Date.now();
  ctx.clearRect(0,0,320,180);ctx.imageSmoothingEnabled=false;
  architecture(ctx,state,now);
  const journey=sceneJourney(state,now);
  // Position the companion at its activity station; seated writing stays at desk.
  drawLegacyCompanion(ctx,{...state,station:journey.station},journey.x,154,journey.phase,time);
  foreground(ctx,state);
  box(ctx,0,0,320,3,P.frame);box(ctx,0,177,320,3,P.frame);
  box(ctx,0,0,3,180,P.frame);box(ctx,317,0,3,180,P.frame);
}
