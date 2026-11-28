/**
 * writingMonth.js — NaNoWriMo-style monthly writing event tracker.
 * Monthly goal (default 50,000), daily target, progress, streak, pace.
 * Pure functions, date-injected. No AI.
 */

import { todayKey } from './storage.js';

export function monthKey(date = new Date()) {
  return todayKey(date).slice(0, 7);
}

export function daysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function defaultWritingMonth() {
  return { enabled: false, monthlyGoal: 50000, monthKey: monthKey() };
}

/**
 * Progress for the current month.
 * @param {object} wm - { monthlyGoal }
 * @param {object} dailyWords - { 'YYYY-MM-DD': words }
 * @param {Date} today
 */
export function writingMonthProgress(wm, dailyWords = {}, today = new Date()) {
  const goal = Math.max(1, wm.monthlyGoal || 50000);
  const mk = monthKey(today);
  const year = today.getFullYear();
  const monthIndex = today.getMonth();
  const totalDays = daysInMonth(year, monthIndex);
  const dayOfMonth = today.getDate();
  const daysLeft = totalDays - dayOfMonth + 1;
  const dailyTarget = Math.ceil(goal / totalDays);

  let written = 0;
  for (const [dateKey, words] of Object.entries(dailyWords)) {
    if (dateKey.startsWith(mk)) written += words || 0;
  }
  const todayWords = dailyWords[todayKey(today)] || 0;
  // Streak: consecutive days (up to today) with >0 words
  let streak = 0;
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = todayKey(d);
    if ((dailyWords[key] || 0) > 0) streak++;
    else break;
  }
  // Pace: words needed per remaining day to hit goal
  const remaining = Math.max(0, goal - written);
  const neededPerDay = daysLeft > 0 ? Math.ceil(remaining / daysLeft) : remaining;
  const onPace = neededPerDay <= dailyTarget;
  return {
    goal,
    written,
    remaining,
    pct: Math.min(100, Math.round((written / goal) * 100)),
    dailyTarget,
    todayWords,
    streak,
    daysLeft,
    totalDays,
    neededPerDay,
    onPace,
    done: written >= goal,
  };
}
