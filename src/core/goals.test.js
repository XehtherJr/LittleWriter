import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GOALS, GOAL_CATEGORIES, goalProgress, goalsByCategory, completedCount, newlyCompletedGoals, createPersonalGoal, personalGoalProgress, lastNDates } from './goals.js';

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

test('personal goals: daily/weekly/total progress', () => {
  const daily = { '2026-11-15': 300, '2026-11-14': 200, '2026-11-13': 100 };
  const today = new Date('2026-11-15T12:00:00Z');
  assert.equal(personalGoalProgress(createPersonalGoal('A', 500, 'daily'), daily, today).value, 300);
  assert.equal(personalGoalProgress(createPersonalGoal('A', 500, 'weekly'), daily, today).value, 600);
  assert.equal(personalGoalProgress(createPersonalGoal('A', 500, 'total'), daily, today).value, 600);
  assert.equal(personalGoalProgress(createPersonalGoal('A', 500, 'daily'), daily, today).done, false);
  assert.equal(personalGoalProgress(createPersonalGoal('A', 200, 'daily'), daily, today).done, true);
});


test('lifetime word milestone includes free writing, not just published manuscripts', () => {
  const g = GOALS.find(g => g.id === 'words-1k');
  assert.equal(goalProgress(g, { totalWords: 0, dailyWords: { '2026-11-27': 1200 } }).done, true);
  assert.equal(goalProgress(g, { totalWords: 1200, dailyWords: { '2026-11-27': 1200 } }).value, 1000);
});


test('rolling weekly dates stay consecutive across spring daylight-saving shift', () => {
  const days = lastNDates(3, new Date(2026, 2, 9));
  assert.deepEqual(days, ['2026-03-07', '2026-03-08', '2026-03-09']);
});
