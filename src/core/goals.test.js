import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GOALS, GOAL_CATEGORIES, goalProgress, goalsByCategory, completedCount, newlyCompletedGoals } from './goals.js';

test('goals are grouped into categories', () => {
  assert.ok(GOAL_CATEGORIES.length >= 6);
  for (const g of GOALS) {
    assert.ok(GOAL_CATEGORIES.some((c) => c.id === g.category), `goal ${g.id} has no category`);
  }
});

test('goals include career, financial, streaks, words', () => {
  assert.ok(GOALS.some((g) => g.category === 'career'));
  assert.ok(GOALS.some((g) => g.category === 'financial'));
  assert.ok(GOALS.some((g) => g.stat === 'bestStreak'));
  assert.ok(GOALS.some((g) => g.stat === 'totalWords'));
});

test('goalProgress caps at target', () => {
  const g = GOALS.find((x) => x.id === 'words-1k');
  const p = goalProgress(g, { totalWords: 5000 });
  assert.equal(p.value, 1000);
  assert.equal(p.done, true);
});

test('goalsByCategory groups correctly', () => {
  const groups = goalsByCategory({ projectsCompleted: 1, totalWords: 0, bestStreak: 0, restsTaken: 0, roomsOwned: 1, outfitsOwned: 1, maxQuality: 1, maxScope: 1, maxTyping: 1, totalEarned: 0, shortStories: 0, novels: 0, projectsPublished: 0, mailReceived: 0 });
  assert.equal(groups.length, GOAL_CATEGORIES.length);
  assert.ok(groups.find((g) => g.category.id === 'career').items.length > 0);
});

test('completedCount counts done goals', () => {
  const n = completedCount({ projectsCompleted: 1, totalWords: 0, bestStreak: 0, restsTaken: 0, roomsOwned: 1, outfitsOwned: 1, maxQuality: 1, maxScope: 1, maxTyping: 1, totalEarned: 0, shortStories: 0, novels: 0, projectsPublished: 0, mailReceived: 0 });
  assert.ok(n >= 1);
});

test('newlyCompletedGoals respects claimed list', () => {
  const stats = { projectsCompleted: 1, totalWords: 0, bestStreak: 0, restsTaken: 0, roomsOwned: 1, outfitsOwned: 1, maxQuality: 1, maxScope: 1, maxTyping: 1, totalEarned: 0, shortStories: 0, novels: 0, projectsPublished: 0, mailReceived: 0 };
  const fresh = newlyCompletedGoals(stats, []);
  assert.ok(fresh.some((g) => g.id === 'first-project'));
  const none = newlyCompletedGoals(stats, ['first-project']);
  assert.ok(!none.some((g) => g.id === 'first-project'));
});
