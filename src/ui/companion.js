import { drawScene } from './scene.js';
const canvas=document.getElementById('scene');
const ctx=canvas.getContext('2d');
let state={mood:'idle',phase:'idle',buddyName:'Bill',outfit:'hoodie',preset:'writer',decorations:[],furniture:['desk','fridge','window','plant']};
const disposeCompanion=window.littlewriter?.onCompanion?.(next=>{
  state={...state,...next};
  document.getElementById('coins').textContent=(state.coins||0).toLocaleString();
  document.getElementById('line').textContent=state.line||'The desk is yours.';
  document.getElementById('rest').textContent=state.phase==='resting'?'Back to work':'Rest';
  document.getElementById('music').textContent=state.musicPlaying?'Mute':'Music';
  document.getElementById('count').textContent=state.counting?'Pause':'Resume';
});
window.addEventListener('pagehide',()=>disposeCompanion?.());
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let lastFrame=-Infinity;
function frame(time){if(!document.hidden && time-lastFrame >= (reducedMotion.matches?1000:33)){drawScene(ctx,state,reducedMotion.matches?0:time);lastFrame=time;}requestAnimationFrame(frame);}
requestAnimationFrame(frame);
document.getElementById('open').onclick=()=>window.littlewriter?.openEditor?.();
const buddyMenu=document.getElementById('buddy-menu');
document.getElementById('menu-toggle').onclick=e=>{const isOpen=buddyMenu.hidden;buddyMenu.hidden=!isOpen;e.currentTarget.setAttribute('aria-expanded',String(isOpen));};
document.getElementById('hide').onclick=()=>{buddyMenu.hidden=true;window.littlewriter?.hideCompanion?.();};
document.getElementById('quit').onclick=()=>window.littlewriter?.quit?.();
for(const action of ['hello','rest','music','count'])document.getElementById(action).onclick=()=>window.littlewriter?.buddyAction?.(action);
