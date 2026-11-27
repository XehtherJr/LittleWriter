import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECT_TEMPLATES, createProject, progressOf, rewardFor } from './projects.js';

test('templates cover casual writing types', () => {
  const ids = PROJECT_TEMPLATES.map((t) => t.id);
  for (const id of ['journal', 'hobby', 'email', 'story', 'report', 'essay', 'blog', 'custom']) {
    assert.ok(ids.includes(id), `missing ${id}`);
  }
});

test('createProject sets goal and reward', () => {
  const p = createProject('journal');
  assert.equal(p.goalWords, 150);
  assert.equal(p.status, 'active');
  assert.ok(p.baseCoins > 0);
});

test('custom goal overrides', () => {
  const p = createProject('custom', 999);
  assert.equal(p.goalWords, 999);
});

test('progressOf computes pct and completion', () => {
  const p = createProject('journal'); // 150
  assert.equal(progressOf(p, 75).pct, 50);
  assert.equal(progressOf(p, 150).isComplete, true);
  assert.equal(progressOf(p, 200).pct, 100);
});

test('rewardFor scales with skill level', () => {
  const p = createProject('essay');
  assert.ok(rewardFor(p, 10) > rewardFor(p, 1));
});
