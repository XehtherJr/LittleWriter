import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave, migrate } from './storage.js';
import { nextMoment, availableMoments, unseenMoments } from './interactions.js';

test('first moment is available, then remembered', () => {
  const save = defaultSave();
  assert.equal(nextMoment(save).id, 'hello');
  save.seenMoments.push('hello');
  assert.equal(nextMoment(save), null);
});
test('milestones and room items unlock distinct moments', () => {
  const save = defaultSave();
  save.stats.projectsPublished = 1;
  save.placedDecorations.push('mug');
  assert.deepEqual(unseenMoments(save).map(m => m.id), ['hello', 'first-project', 'coffee']);
  assert.ok(availableMoments(save).every(m => m.line));
});
test('old saves get remembered-moment list', () => {
  assert.deepEqual(migrate({ version: 3, coins: 10 }).seenMoments, []);
});
