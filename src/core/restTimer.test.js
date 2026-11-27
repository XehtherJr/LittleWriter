import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRestTimer, startWork, startRest, tick, remainingMs, formatCountdown, restActivityFor } from './restTimer.js';

test('work → resting → overdue transitions', () => {
  const t0 = new Date('2026-01-01T10:00:00Z');
  let timer = createRestTimer({ workMinutes: 25, restMinutes: 5 });
  timer = startWork(timer, t0);
  assert.equal(timer.phase, 'working');
  assert.ok(remainingMs(timer, t0) > 0);

  // 26 min later → resting
  const r1 = tick(timer, new Date(t0.getTime() + 26 * 60000));
  assert.equal(r1.justChanged, 'work-done');
  assert.equal(r1.timer.phase, 'resting');

  // 6 min later → overdue
  const r2 = tick(r1.timer, new Date(t0.getTime() + 32 * 60000));
  assert.equal(r2.justChanged, 'rest-done');
  assert.equal(r2.timer.phase, 'overdue');
});

test('startRest increments restsTaken', () => {
  const timer = startRest(createRestTimer({ workMinutes: 25, restMinutes: 5 }), new Date());
  assert.equal(timer.restsTaken, 1);
  assert.equal(timer.phase, 'resting');
});

test('formatCountdown pads', () => {
  assert.equal(formatCountdown(65000), '01:05');
  assert.equal(formatCountdown(0), '00:00');
});

test('restActivityFor picks room furniture', () => {
  const timer = startRest(createRestTimer({}), new Date());
  const a = restActivityFor(timer, ['fridge', 'couch']);
  assert.ok(['fridge', 'couch'].includes(a.furniture));
});
