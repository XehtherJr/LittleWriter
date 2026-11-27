import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECT_TEMPLATES, createProject, progressOf, rewardFor, effectiveWords } from './projects.js';

test('templates cover casual + book-scale projects', () => {
  const ids = PROJECT_TEMPLATES.map((t) => t.id);
  for (const id of ['journal', 'essay', 'report', 'short-story', 'novella', 'novel', 'duology', 'trilogy', 'series', 'custom']) {
    assert.ok(ids.includes(id), `missing ${id}`);
  }
});

test('book projects are scope-gated', () => {
  assert.equal(PROJECT_TEMPLATES.find((t) => t.id === 'novella').scopeReq, 3);
  assert.equal(PROJECT_TEMPLATES.find((t) => t.id === 'novel').scopeReq, 6);
  assert.equal(PROJECT_TEMPLATES.find((t) => t.id === 'journal').scopeReq, 1);
});

test('createProject sets goal, genre, demographic, name', () => {
  const p = createProject('journal', { name: 'My Day', genre: 'Memoir', demographic: 'Adults' });
  assert.equal(p.goalWords, 150);
  assert.equal(p.name, 'My Day');
  assert.equal(p.genre, 'Memoir');
  assert.equal(p.demographic, 'Adults');
  assert.equal(p.status, 'active');
});

test('custom goal overrides', () => {
  const p = createProject('custom', { customGoalWords: 999 });
  assert.equal(p.goalWords, 999);
});

test('progressOf computes pct and completion', () => {
  const p = createProject('journal'); // 150
  assert.equal(progressOf(p, 75).pct, 50);
  assert.equal(progressOf(p, 150).isComplete, true);
  assert.equal(progressOf(p, 200).pct, 100);
});

test('rewardFor scales with writing quality', () => {
  const p = createProject('short-story'); // 3000w, $250 base
  assert.equal(rewardFor(p, 1), 250);
  assert.ok(rewardFor(p, 5) > rewardFor(p, 1));
});

test('effectiveWords: net mode uses editor words (deletions count)', () => {
  assert.equal(effectiveWords(100, 500, true), 100);
  assert.equal(effectiveWords(50, 500, true), 50); // deleted down
});

test('effectiveWords: raw mode uses max (progress never decreases)', () => {
  assert.equal(effectiveWords(100, 500, false), 500);
  assert.equal(effectiveWords(600, 500, false), 600);
});
