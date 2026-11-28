/* Small, anchored, hand-built pixel props shared by all six illustrated rooms.
 * The original background stays immutable; progress adds separate material objects. */
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const positions={
  nook:{desk:[100,110],shelf:[245,91],floor:[215,151],wall:[183,45]},
  cafe:{desk:[124,108],shelf:[245,73],floor:[214,150],wall:[175,44]},
  library:{desk:[126,110],shelf:[244,72],floor:[208,149],wall:[187,42]},
  cabin:{desk:[110,107],shelf:[271,76],floor:[205,150],wall:[183,43]},
  loft:{desk:[99,113],shelf:[245,78],floor:[205,151],wall:[194,44]},
  garden:{desk:[112,107],shelf:[260,105],floor:[213,149],wall:[195,47]}
};
function book(c,x,y,color){
  rect(c,x,y,12,3,'#383e35');rect(c,x+1,y,10,2,color);rect(c,x+2,y+1,7,1,'#f5efdf');
}
function cup(c,x,y){
  rect(c,x+1,y+1,9,8,'#383e35');rect(c,x+2,y+1,7,6,'#f5efdf');
  rect(c,x+3,y+2,5,1,'#82634d');rect(c,x+10,y+2,3,4,'#f5efdf');
}
function plant(c,x,y){
  rect(c,x+2,y+19,17,2,'rgba(45,39,31,.35)');
  rect(c,x+3,y+10,14,10,'#82634d');rect(c,x+5,y+13,10,6,'#a76852');
  rect(c,x+9,y+2,2,11,'#59675b');
  for(const [a,b,w] of [[4,6,6],[11,3,7],[1,10,7],[12,8,7]])rect(c,x+a,y+b,w,4,'#7e9b76');
}
function frame(c,x,y){
  rect(c,x,y,20,16,'#383e35');rect(c,x+2,y+2,16,12,'#82634d');
  rect(c,x+4,y+4,12,8,'#aab79c');rect(c,x+6,y+8,9,3,'#59675b');
}

export function drawRearProps(c,state){
  const room=positions[state.room];if(!room)return;
  const d=state.decorations||[];
  if(d.includes('poster')||d.includes('frame'))frame(c,...room.wall);
  if(d.includes('fairylights'))for(let x=83;x<240;x+=14)rect(c,x,18+(x%3),2,2,'#e6c37e');
  if(d.includes('floorlamp')){const [x,y]=room.floor;rect(c,x+5,y-40,3,38,'#82634d');rect(c,x,y-45,13,8,'#e6c37e');}
  if(d.includes('plant2'))plant(c,room.floor[0]-11,room.floor[1]-19);
  if(d.includes('rug')){const [x,y]=room.floor;rect(c,x-35,y+8,57,3,'#a76852');}
}
export function drawFrontProps(c,state){
  const room=positions[state.room];if(!room)return;
  const [x,y]=room.desk,[sx,sy]=room.shelf,d=state.decorations||[];
  // Milestone books grow one at a time; never overwrite the room's original art.
  const books=Math.min(5,Math.floor((state.totalKeystrokes||0)/2500));
  for(let i=0;i<books;i++){rect(c,sx+i*6,sy-13,5,13,['#59675b','#a76852','#677f90','#aab79c','#82634d'][i]);rect(c,sx+1+i*6,sy-9,2,2,'#f5efdf');}
  if(d.includes('books')){book(c,x+24,y-5,'#a76852');book(c,x+25,y-8,'#677f90');}
  if(d.includes('mug'))cup(c,x+18,y-7);
  if(d.includes('candle')){rect(c,x-10,y-8,4,8,'#f5efdf');rect(c,x-9,y-11,2,3,'#e6c37e');}
  if(d.includes('kettle')){rect(c,x-19,y-10,11,8,'#677f90');rect(c,x-16,y-13,5,3,'#f5efdf');}
  if(d.includes('typewriter')){rect(c,x+1,y-7,17,6,'#383e35');rect(c,x+3,y-10,12,3,'#f5efdf');}
}
export const propAnchors=positions;
