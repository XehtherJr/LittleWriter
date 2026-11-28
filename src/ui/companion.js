import { drawScene } from './scene.js';
const canvas=document.getElementById('scene');
const ctx=canvas.getContext('2d');
let state={mood:'idle',phase:'idle',buddyName:'Buddy',outfit:'hoodie',preset:'writer',decorations:[],furniture:['desk','fridge','window','plant']};
window.littlewriter?.onCompanion?.(next=>{
  state={...state,...next};
  document.getElementById('title').textContent=`${state.buddyName}’S ROOM`;
  document.getElementById('line').textContent=state.line||'The desk is yours.';
});
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let lastFrame=-Infinity;
function frame(time){if(!document.hidden && time-lastFrame >= (reducedMotion.matches?1000:50)){drawScene(ctx,state,reducedMotion.matches?0:time);lastFrame=time;}requestAnimationFrame(frame);}
requestAnimationFrame(frame);
document.getElementById('open').onclick=()=>window.littlewriter?.openEditor?.();
document.getElementById('hide').onclick=()=>window.littlewriter?.hideCompanion?.();
