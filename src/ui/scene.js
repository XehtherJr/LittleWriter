/* A tiny hand-drawn room. One low-resolution canvas, shared by the main window and corner buddy. */
import { restActivityFor } from '../core/restTimer.js';

const C = { wall:'#ded6bd', wallpaper:'#e9dfc8', wood:'#926a4d', dark:'#332b28', line:'#57433a', floor:'#b19170', light:'#f8e7a7', paper:'#f7edce', green:'#77836a', blue:'#79949a', coral:'#b66c5c', shade:'#c2b79d' };
function rect(ctx,x,y,w,h,color) { ctx.fillStyle=color; ctx.fillRect(Math.round(x),Math.round(y),w,h); }
function stroke(ctx,x,y,w,h,color=C.dark) { rect(ctx,x,y,w,h,color); rect(ctx,x+2,y+2,w-4,h-4,C.wall); }
function ease(t) { t=Math.max(0,Math.min(1,t)); return t*t*(3-2*t); }

export function drawScene(ctx, state={}, now=performance.now()) {
  const W=320, H=180; ctx.clearRect(0,0,W,H);
  const t=now/1000, phase=state.phase||'idle', mood=state.mood||'idle';
  const furniture=state.furniture||['desk','window','plant','fridge'];
  const cafe=state.room==='cafe', cabin=state.room==='cabin', loft=state.room==='loft';
  rect(ctx,0,0,W,126,cafe?'#cfc1aa':cabin?'#cdb79a':loft?'#bfc7c7':C.wall);
  for(let y=11;y<126;y+=16) { rect(ctx,0,y,W,1,C.wallpaper); rect(ctx,(y%32)*2,y,1,5,C.wallpaper); }
  rect(ctx,0,123,W,5,C.dark); rect(ctx,0,128,W,52,C.floor);
  for(let x=0;x<W;x+=39) {rect(ctx,x,143,1,37,C.wood);rect(ctx,x+12,163,25,1,C.wood);}
  // framed window, glowing outside light, and slow-moving clouds
  rect(ctx,23,24,70,74,C.dark); rect(ctx,27,28,62,66,'#9cb7b0');
  rect(ctx,31,33,54,54,cafe?'#e7c595':loft?'#8997ad':'#b9c6b4');
  if(cafe){rect(ctx,40,65,34,21,'#897b72');rect(ctx,47,56,4,9,C.wood);rect(ctx,63,54,3,11,C.wood);}
  if(loft){for(let i=0;i<4;i++)rect(ctx,34+i*13,58+i%2*8,11,28,'#677483');}
  const cloud=Math.round(Math.sin(t*.12)*5);
  rect(ctx,35+cloud,44,18,3,'#dfdfd0'); rect(ctx,42+cloud,41,10,3,'#dfdfd0');
  rect(ctx,28,60,60,3,C.dark);rect(ctx,57,29,3,63,C.dark);
  rect(ctx,21,21,74,4,C.wood);rect(ctx,21,95,74,5,C.wood);
  // bookshelf with recognizable individual books
  rect(ctx,235,32,64,99,C.dark);rect(ctx,239,36,56,91,C.wood);
  for(let row=0;row<3;row++) {const y=39+row*27; for(let i=0;i<7;i++) rect(ctx,242+i*7,y+(i%3),5,17-(i%3),[C.green,C.coral,C.blue,C.paper,'#a58456'][ (i+row)%5]); rect(ctx,239,y+20,56,4,C.dark);}
  // plant, little paper notice, overhead light
  rect(ctx,103,43,24,21,C.paper);rect(ctx,105,45,20,17,C.shade);rect(ctx,109,51,11,1,C.wood);rect(ctx,109,55,8,1,C.wood);
  rect(ctx,169,8,2,15,C.dark); rect(ctx,155,22,30,9,C.dark);rect(ctx,158,31,24,2,C.light);
  rect(ctx,14,122,14,10,C.wood);rect(ctx,16,112,10,12,C.green);rect(ctx,20,101,2,15,C.dark);rect(ctx,13,108,9,5,C.green);rect(ctx,22,104,10,5,C.green);
  // fridge quietly becomes a place to visit, not an emoji
  rect(ctx,285,87,29,50,C.dark);rect(ctx,288,90,23,44,'#bdc5b9');rect(ctx,288,111,23,2,C.dark);rect(ctx,292,99,2,8,C.dark);rect(ctx,292,117,2,8,C.dark);
  // rug, desk and typewriter
  rect(ctx,79,162,159,9,'#755b55');rect(ctx,82,164,153,5,'#b68977');
  rect(ctx,113,132,100,5,C.dark);rect(ctx,118,137,4,27,C.dark);rect(ctx,204,137,4,27,C.dark);
  rect(ctx,125,126,25,6,C.dark);rect(ctx,128,123,20,3,C.paper);rect(ctx,129,125,18,1,C.blue);
  rect(ctx,196,115,2,17,C.dark);rect(ctx,187,109,19,6,C.dark);rect(ctx,190,111,14,3,C.light);
  rect(ctx,189,130,12,2,C.paper);
  // some decorations become part of the room
  const deco=state.decorations||[];
  if(deco.includes('fairylights')) for(let i=0;i<13;i++) rect(ctx,17+i*22,15+Math.sin(i*.8)*4,2,2,i%2?C.light:C.coral);
  if(deco.includes('poster')) {rect(ctx,210,49,18,23,C.dark);rect(ctx,212,51,14,19,C.paper);rect(ctx,215,55,8,2,C.coral);}
  if(deco.includes('candle')) {rect(ctx,175,125,4,6,C.paper);rect(ctx,176,123,2,2,C.light);}
  if(deco.includes('mug')) {rect(ctx,156,124,7,7,C.coral);rect(ctx,163,126,3,3,C.coral);}
  // movement uses elapsed time rather than frame count (smooth even when minimized)
  const behavior=state.behavior||'';
  const rest=phase==='resting', walking=rest || behavior==='fridge-trip' || behavior==='window-gaze' || behavior==='plant-check';
  let target=162;
  const places={fridge:275,window:77,plant:47,bookshelf:243,couch:70,espresso:262,cat:55,desk:160};
  if(rest) {
    const timer=state.timer||{phase:'resting',phaseStartedAt:new Date().toISOString()};
    const activity=restActivityFor(timer,furniture);
    target=places[activity.furniture]||75;
    const elapsed=Math.max(0,(Date.now()-Date.parse(timer.phaseStartedAt||new Date().toISOString()))/1000);
    if(elapsed>=20) {
      const prior=restActivityFor({...timer,phaseStartedAt:new Date(Date.parse(timer.phaseStartedAt)+20000).toISOString()},furniture);
      const start=places[prior.furniture]||75;
      target=Math.round(start+(target-start)*ease((elapsed%20)/1.2));
    }
  } else if(behavior==='fridge-trip') target=275;
  else if(behavior==='window-gaze') target=77;
  else if(behavior==='plant-check') target=47;
  const start=rest && state.timer?.phaseStartedAt ? Date.parse(state.timer.phaseStartedAt) : state.behaviorStartedAt;
  const elapsed=start ? Math.max(0,(Date.now()-start)/1000) : 0;
  const duration=rest ? (state.timer?.restMinutes||5)*60 : state.behaviorDuration||5;
  const travel=walking ? ease(Math.min(elapsed/1.1,1)) * (rest ? 1 : (1-ease((elapsed-duration+1.1)/1.1))) : 0;
  const x=Math.round(162+(target-162)*travel), step=walking? Math.round(Math.sin(t*10)*2):0;
  const atDesk=!walking || travel<0.08;
  const bob=walking?Math.abs(step):mood==='writing'?Math.round(Math.sin(t*5)*1):0;
  const stretch=behavior==='stretch'?Math.round(3+Math.sin(t*3)*2):0;
  const doze=behavior==='doze-jolt' && elapsed<duration-1;
  const y=(atDesk?103:104)-bob-stretch+(doze?4:0);
  const outfit={hoodie:C.green,scarf:C.coral,cap:C.blue,overalls:C.blue,tux:C.dark,onesie:C.green,pajamas:C.coral,dress:C.coral,labcoat:C.paper}[state.outfit]||C.green;
  const face={cat:'#d6ac7a',robot:C.blue,ghost:C.paper,frog:'#91a879'}[state.preset]||'#e7c5a0';
  // shadow, legs and body
  rect(ctx,x-12,153,29,3,'#795c48');
  if(atDesk){
    // A chair back and bent knees put Buddy *at* the desk, instead of standing on it.
    rect(ctx,x-14,y+16,31,30,C.wood);rect(ctx,x-12,y+18,27,24,'#a87861');
    rect(ctx,x-8,y+37,10,10,C.dark);rect(ctx,x+7,y+37,9,10,C.dark);
  } else {rect(ctx,x-8+step,y+34,7,17,C.dark);rect(ctx,x+6-step,y+34,7,17,C.dark);}
  rect(ctx,x-11,y+16,28,23,C.dark);rect(ctx,x-9,y+18,24,19,outfit);
  rect(ctx,x-14,y+20,5,15,outfit);rect(ctx,x+16,y+20,5,15,outfit);
  if(behavior==='sip-coffee') { rect(ctx,x+21,y+17,6,7,C.coral);rect(ctx,x+27,y+19,2,3,C.coral); }
  else if(behavior==='stretch') {rect(ctx,x-15,y+6,5,14,outfit);rect(ctx,x+17,y+6,5,14,outfit);}
  else if(atDesk){
    const active=Date.now()-(state.typingPulse||0)<950;
    const tap=active?Math.round(Math.sin(t*22)*3):Math.round(Math.sin(t*3)*1);
    rect(ctx,x-18,y+25+tap,9,4,face);rect(ctx,x+16,y+25-tap,9,4,face);
  }
  rect(ctx,x-10,y-1,27,21,C.dark);rect(ctx,x-8,y+1,23,17,face);
  if(state.preset==='cat') {rect(ctx,x-9,y-6,6,7,C.dark);rect(ctx,x+10,y-6,6,7,C.dark);}
  if(state.preset==='frog') {rect(ctx,x-8,y-4,7,7,face);rect(ctx,x+8,y-4,7,7,face);}
  if(state.preset==='robot') {rect(ctx,x+2,y-6,2,5,C.dark);rect(ctx,x+1,y-8,4,2,C.coral);}
  if(state.outfit==='cap') {rect(ctx,x-9,y-4,26,5,C.blue);rect(ctx,x+12,y,11,3,C.blue);}
  if(state.outfit==='wizard') {rect(ctx,x-11,y-3,29,4,'#7c6590');rect(ctx,x-2,y-17,11,15,'#7c6590');}
  if(state.outfit==='crown') {rect(ctx,x-8,y-5,24,5,C.light);rect(ctx,x-5,y-8,4,5,C.light);rect(ctx,x+7,y-8,4,5,C.light);}
  const blink=t%5.4<0.13;
  const closed=mood==='sleepy'||doze||blink;
  const lookingUp=behavior==='look-around'||behavior==='window-gaze'||behavior==='sip-coffee';
  rect(ctx,x-3,y+(lookingUp?6:8),4,closed?1:3,C.dark);rect(ctx,x+8,y+(lookingUp?6:8),4,closed?1:3,C.dark);
  rect(ctx,x+4,y+14,3,1,C.dark);
  if(mood==='sleepy'||doze) {ctx.fillStyle=C.dark;ctx.font='8px monospace';ctx.fillText('z',x+19,y-3);}
  if(mood==='celebrating') {rect(ctx,x-18,y+5,4,6,C.coral);rect(ctx,x+22,y-10,3,4,C.light);}
  if(atDesk){
    // Keyboard in front of Buddy; the pulsing cursor/keys respond to anonymous presses.
    const active=Date.now()-(state.typingPulse||0)<950;
    rect(ctx,137,132,55,13,C.dark);rect(ctx,140,134,49,8,'#baaa91');
    for(let row=0;row<2;row++)for(let col=0;col<8;col++)rect(ctx,142+col*6,135+row*4,4,2,active&&Math.floor(t*17)%8===col?C.light:C.line);
    rect(ctx,148,112,34,19,C.dark);rect(ctx,150,114,30,15,'#738e84');
    rect(ctx,153,117,17,2,C.paper);rect(ctx,153,121,active?23:11,2,C.paper);
    if(active)rect(ctx,177,121,2,4,C.light);
    if(behavior==='sip-coffee'){rect(ctx,x+19,y+16,9,9,C.coral);rect(ctx,x+27,y+18,3,4,C.coral);}
    rect(ctx,145,130,40,3,C.wood);
  }
  // vignette corners make it a contained little scene
  rect(ctx,0,0,W,2,C.dark);rect(ctx,0,H-2,W,2,C.dark);rect(ctx,0,0,2,H,C.dark);rect(ctx,W-2,0,2,H,C.dark);
}
