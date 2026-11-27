import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writingMonthProgress, monthKey } from './writingMonth.js';

test('monthKey formats YYYY-MM', () => {
  assert.equal(monthKey(new Date('2026-11-15T12:00:00Z')), '2026-11');
});

test('progress sums current month only', () => {
  const wm = { monthlyGoal: 30000 };
  const daily = { '2026-11-01': 1000, '2026-11-02': 2000, '2026-10-31': 9999 };
  const p = writingMonthProgress(wm, daily, new Date('2026-11-15T12:00:00Z'));
  assert.equal(p.written, 3000);
  assert.equal(p.goal, 30000);
  assert.equal(p.pct, 10);
});

test('daily target = goal / days in month', () => {
  const p = writingMonthProgress({ monthlyGoal: 31000 }, {}, new Date('2026-01-10T12:00:00Z'));
  assert.equal(p.dailyTarget, 1000); // 31000 / 31
});

test('streak counts consecutive days', () => {
  const daily = { '2026-11-13': 500, '2026-11-14': 600, '2026-11-15': 700 };
  const p = writingMonthProgress({ monthlyGoal: 30000 }, daily, new Date('2026-11-15T12:00:00Z'));
  assert.equal(p.streak, 3);
});

test('onPace when needed per day <= daily target', () => {
  const p = writingMonthProgress({ monthlyGoal: 30000 }, { '2026-11-01': 1000 }, new Date('2026-11-02T12:00:00Z'));
  assert.equal(p.onPace, true);
});
