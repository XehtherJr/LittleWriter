import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {contactY,faceFor,selectPose} from './motion.js';

test('walk sequence uses two authored frames, not alternating mirror transforms',()=>{
  const route={phase:'travel',station:'window'};
  assert.equal(selectPose({journey:route,time:0}),'walk');
  assert.equal(selectPose({journey:route,time:180}),'walk2');
  assert.equal(faceFor({...route,x:60,from:100,to:48},100),'left');
  assert.equal(faceFor({...route,x:74,from:48,to:100},100),'right');
});
test('rest, reading, drinking, greeting and typing select distinct actions',()=>{
  const activity=station=>({phase:'activity',station});
  assert.equal(selectPose({journey:activity('bookshelf')}),'reading');
  assert.equal(selectPose({journey:activity('espresso'),hasDrink:true}),'drinking');
  assert.equal(selectPose({journey:activity('couch')}),'rest');
  assert.equal(selectPose({journey:activity('window')}),'walk2');
  assert.equal(selectPose({journey:activity('window'),greeting:true}),'greeting');
  assert.equal(selectPose({journey:{phase:'idle',station:'desk'},typing:true,time:200}),'writing');
});
test('desk and floor have different per-room contact planes',()=>{
  assert.equal(contactY('nook','desk','idle'),145);
  assert.equal(contactY('garden','plant','activity'),151);
  assert.equal(contactY('cabin','fireplace','activity'),154);
});
