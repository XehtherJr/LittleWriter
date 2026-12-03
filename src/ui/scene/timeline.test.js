import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {journey,restJourney,sceneJourney,roomAnchors,activityStations} from './timeline.js';

test('every supported room has its own desk and reachable activity endpoints',()=>{
  for(const room of ['nook','cafe','library','cabin','loft','garden']){
    const anchors=roomAnchors(room);
    assert.ok(anchors.desk>60&&anchors.desk<150);
    for(const station of activityStations(room,['desk','window','bookshelf','fridge','espresso','plant'])){
      assert.ok(Number.isFinite(anchors[station]));
    }
  }
  assert.notEqual(roomAnchors('nook').desk,roomAnchors('cafe').desk);
  assert.equal(activityStations('library',['fridge','window','desk']).includes('fridge'),false);
});

test('out-and-back movement stops at the destination, then returns to the desk',()=>{
  const a=roomAnchors('nook');
  assert.equal(journey('nook','fridge',0).x,a.desk);
  assert.equal(journey('nook','fridge',0).to,a.fridge);
  assert.equal(journey('nook','fridge',2).x,a.fridge);
  assert.equal(journey('nook','fridge',2).phase,'activity');
  assert.equal(journey('nook','fridge',4).phase,'travel');
  assert.deepEqual(journey('nook','fridge',5),{x:a.desk,phase:'idle',station:'desk'});
});

test('rest moves from one actual station directly to the next without teleporting',()=>{
  const startedAt='2026-01-02T12:00:00.000Z',start=Date.parse(startedAt),a=roomAnchors('nook');
  assert.equal(restJourney('nook',startedAt,start+3000,['window','bookshelf']).x,a.window);
  assert.equal(restJourney('nook',startedAt,start+20000,['window','bookshelf']).x,a.window);
  assert.equal(restJourney('nook',startedAt,start+23000,['window','bookshelf']).x,a.bookshelf);
});

test('interrupted rest returns from its last position, and stays at home afterward',()=>{
  const now=Date.now(),a=roomAnchors('cafe');
  assert.equal(sceneJourney({room:'cafe',returnFrom:a.window,returnStartedAt:now},now).x,a.window);
  assert.deepEqual(sceneJourney({room:'cafe',returnFrom:a.window,returnStartedAt:now},now+1400),{x:a.desk,phase:'idle',station:'desk'});
  assert.deepEqual(sceneJourney({room:'cafe',phase:'idle',behavior:'sip-coffee'},now),{x:a.desk,phase:'idle',station:'desk'});
});
