import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {drawRearProps,drawFrontProps,propAnchors} from './props.js';

function canvas(){const calls=[];return {calls,fillRect(...rect){calls.push(rect);},set fillStyle(value){this.color=value;}};}
test('every room has a desk, shelf, floor and wall for modular rewards',()=>{
  for(const room of ['nook','cafe','library','cabin','loft','garden']){
    for(const part of ['desk','shelf','floor','wall'])assert.equal(propAnchors[room][part].length,2);
  }
});
test('earned books and owned decorations grow without changing the base room artwork',()=>{
  const base=canvas(),earned=canvas(),placed=canvas();
  drawFrontProps(base,{room:'cafe',totalKeystrokes:0,decorations:[]});
  drawFrontProps(earned,{room:'cafe',totalKeystrokes:12500,decorations:[]});
  drawFrontProps(placed,{room:'cafe',totalKeystrokes:12500,decorations:['mug','books','candle']});
  assert.equal(base.calls.length,0);
  assert.ok(earned.calls.length>=5);
  assert.ok(placed.calls.length>earned.calls.length);
  const rear=canvas();drawRearProps(rear,{room:'cafe',decorations:['frame','floorlamp','plant2']});
  assert.ok(rear.calls.length>10);
});
