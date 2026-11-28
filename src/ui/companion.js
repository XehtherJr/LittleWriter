import { drawScene } from './scene.js';
const canvas=document.getElementById('scene');
const ctx=canvas.getContext('2d');
let state={mood:'idle',phase:'idle',buddyName:'Bill',outfit:'hoodie',preset:'writer',decorations:[],furniture:['desk','fridge','window','plant']};
window.littlewriter?.onCompanion?.(next=>{
  state={...state,...next};
  document.body.classList.toggle('high-contrast',!!state.highContrast);
  document.getElementById('title').textContent=`${state.buddyName}’s room`;
  document.getElementById('line').textContent=state.line||'The desk is yours.';
  document.getElementById('mini-count').textContent=`~${Number(state.todayWords||0).toLocaleString()} words today`;
  document.getElementById('rest').textContent=state.phase==='resting'?'Back to work':'Rest';
  document.getElementById('music').textContent=state.musicPlaying?'Mute':'Music';
  document.getElementById('count').textContent=state.counting?'Pause':'Resume';
});
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let lastFrame=-Infinity;
function frame(time){if(!document.hidden && time-lastFrame >= (reducedMotion.matches?1000:33)){drawScene(ctx,state,reducedMotion.matches?0:time);lastFrame=time;}if(document.hidden)setTimeout(()=>requestAnimationFrame(frame),1000);else setTimeout(()=>requestAnimationFrame(frame),reducedMotion.matches?900:33);}
requestAnimationFrame(frame);
document.getElementById('open').onclick=()=>window.littlewriter?.openEditor?.();
document.getElementById('hide').onclick=()=>window.littlewriter?.hideCompanion?.();
document.getElementById('quit').onclick=()=>window.littlewriter?.quit?.();
for(const action of ['hello','rest','music','count'])document.getElementById(action).onclick=()=>window.littlewriter?.buddyAction?.(action);
