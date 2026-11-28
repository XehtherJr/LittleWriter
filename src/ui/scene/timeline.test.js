import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { journey, restJourney, sceneJourney, HOME, STATIONS } from './timeline.js';

test('walking stops at each destination, activity holds a pose and returns home', () => {
  assert.deepEqual(journey('fridge',0), {x:HOME,phase:'travel',station:'fridge'});
  assert.deepEqual(journey('fridge',2), {x:STATIONS.fridge,phase:'activity',station:'fridge'});
  assert.deepEqual(journey('fridge',3.8), {x:STATIONS.fridge,phase:'travel',station:'fridge'});
  assert.deepEqual(journey('fridge',5), {x:HOME,phase:'idle',station:'desk'});
});

test('rest activities settle between journeys, even after the second activity', () => {
  const startedAt='2026-01-02T12:00:00.000Z', start=Date.parse(startedAt);
  assert.equal(restJourney(startedAt,start+3000,['window','bookshelf']).phase,'activity');
  assert.equal(restJourney(startedAt,start+3000,['window','bookshelf']).x,STATIONS.window);
  assert.equal(restJourney(startedAt,start+20500,['window','bookshelf']).phase,'travel');
  assert.deepEqual(restJourney(startedAt,start+23000,['window','bookshelf']),{x:STATIONS.bookshelf,phase:'activity',station:'bookshelf'});
});

test('writing or greeting without a journey stays seated at the desk', () => {
  assert.deepEqual(sceneJourney({behavior:'sip-coffee',phase:'idle'},1000),{x:HOME,phase:'idle',station:'desk'});
  assert.deepEqual(sceneJourney({phase:'overdue'},1000),{x:HOME,phase:'idle',station:'desk'});
});
