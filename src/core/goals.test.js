import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GOALS, goalProgress, newlyCompletedGoals } from './goals.js';

test('goals include streaks, words, projects', () => {
  assert.ok(GOALS.some((g) => g.stat === 'bestStreak'));
  assert.ok(GOALS.some((g) => g.stat === 'totalWords'));
  assert.ok(GOALS.some((g) => g.stat === 'projectsCompleted'));
});

test('goalProgress caps at target', () => {
  const g = GOALS.find((x) => x.id === 'words-1k');
  const p = goalProgress(g, { totalWords: 5000 });
  assert.equal(p.value, 1000);
  assert.equal(p.done, true);
});

test('newlyCompletedGoals respects claimed list', () => {
  const stats = { projectsCompleted: 1, totalWords: 0, bestStreak: 0, restsTaken: 0, roomsOwned: 1, outfitsOwned: 1, maxSkillLevel: 1 };
  const fresh = newlyCompletedGoals(stats, []);
  assert.ok(fresh.some((g) => g.id === 'first-project'));
  const none = newlyCompletedGoals(stats, ['first-project']);
  assert.ok(!none.some((g) => g.id === 'first-project'));
});
