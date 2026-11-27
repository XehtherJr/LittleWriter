import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decideBuddyState, statsNudge, impatientLevel } from './buddy.js';

test('buddy writes when typing recently', () => {
  const now = Date.now();
  assert.equal(decideBuddyState({ lastKeystrokeAt: now - 1000, now, restPhase: 'working', projectComplete: false, overdueMs: 0 }), 'writing');
});

test('buddy sleeps after long idle', () => {
  const now = Date.now();
  assert.equal(decideBuddyState({ lastKeystrokeAt: now - 60000, now, restPhase: 'working', projectComplete: false, overdueMs: 0 }), 'sleepy');
});

test('buddy rests during rest phase', () => {
  assert.equal(decideBuddyState({ lastKeystrokeAt: Date.now(), now: Date.now(), restPhase: 'resting', projectComplete: false, overdueMs: 0 }), 'resting');
});

test('buddy impatient when overdue', () => {
  assert.equal(decideBuddyState({ lastKeystrokeAt: Date.now(), now: Date.now(), restPhase: 'overdue', projectComplete: false, overdueMs: 99999 }), 'impatient');
});

test('buddy celebrates on completion', () => {
  assert.equal(decideBuddyState({ lastKeystrokeAt: Date.now(), now: Date.now(), restPhase: 'working', projectComplete: true, overdueMs: 0 }), 'celebrating');
});

test('statsNudge gives remaining words', () => {
  assert.ok(statsNudge({ words: 100, goal: 150, pct: 66 }).includes('50'));
});

test('impatientLevel escalates', () => {
  assert.equal(impatientLevel(5000), 0);
  assert.equal(impatientLevel(30000), 1);
  assert.equal(impatientLevel(120000), 2);
  assert.equal(impatientLevel(300000), 3);
});

test('idle behaviors are deterministic with injected rng', async () => {
  const { pickIdleBehavior, nextBehaviorDelayMs, IDLE_BEHAVIORS } = await import('./buddy.js');
  assert.equal(pickIdleBehavior(() => 0).id, IDLE_BEHAVIORS[0].id);
  assert.equal(nextBehaviorDelayMs(() => 0), 8000);
  assert.equal(nextBehaviorDelayMs(() => 0.999), 19988);
});
