import { todayKey } from './storage.js';
/**
 * goals.js — long-term goals grouped by category (like the original).
 * Pure progress tracking. No AI.
 */

export const GOAL_CATEGORIES = [
  { id: 'career', name: 'Career' },
  { id: 'financial', name: 'Financial' },
  { id: 'interpersonal', name: 'Interpersonal' },
  { id: 'lifestyle', name: 'Lifestyle' },
  { id: 'charity', name: 'Charity' },
  { id: 'locations', name: 'Work Locations' },
];

export const GOALS = [
  // Career
  { id: 'first-project', name: 'Finish your first project', category: 'career', target: 1, stat: 'projectsCompleted' },
  { id: 'five-projects', name: 'Finish 5 projects', category: 'career', target: 5, stat: 'projectsCompleted' },
  { id: 'ten-projects', name: 'Finish 10 projects', category: 'career', target: 10, stat: 'projectsCompleted' },
  { id: 'first-short-story', name: 'Complete my first short story', category: 'career', target: 1, stat: 'shortStories' },
  { id: 'first-novel', name: 'Complete my first novel', category: 'career', target: 1, stat: 'novels' },
  { id: 'publish-3', name: 'Publish 3 projects', category: 'career', target: 3, stat: 'projectsPublished' },
  { id: 'prolific', name: 'Become a prolific genre author', category: 'career', target: 5, stat: 'projectsPublished' },
  // Financial
  { id: 'earn-500', name: 'Earn $500 total', category: 'financial', target: 500, stat: 'totalEarned' },
  { id: 'earn-5k', name: 'Earn $5,000 total', category: 'financial', target: 5000, stat: 'totalEarned' },
  { id: 'earn-50k', name: 'Earn $50,000 total', category: 'financial', target: 50000, stat: 'totalEarned' },
  { id: 'quality-3', name: 'Reach Writing Quality 3', category: 'financial', target: 3, stat: 'maxQuality' },
  { id: 'quality-5', name: 'Reach Writing Quality 5', category: 'financial', target: 5, stat: 'maxQuality' },
  // Interpersonal
  { id: 'mail-1', name: 'Receive your first letter', category: 'interpersonal', target: 1, stat: 'mailReceived' },
  { id: 'mail-5', name: 'Receive 5 letters', category: 'interpersonal', target: 5, stat: 'mailReceived' },
  { id: 'mail-10', name: 'Receive 10 letters', category: 'interpersonal', target: 10, stat: 'mailReceived' },
  // Lifestyle
  { id: 'words-1k', name: 'Estimate 1,000 words of writing effort', category: 'lifestyle', target: 1000, stat: 'totalEstimatedWords' },
  { id: 'words-5k', name: 'Estimate 5,000 words of writing effort', category: 'lifestyle', target: 5000, stat: 'totalEstimatedWords' },
  { id: 'words-10k', name: 'Estimate 10,000 words of writing effort', category: 'lifestyle', target: 10000, stat: 'totalEstimatedWords' },
  { id: 'words-50k', name: 'Estimate 50,000 words of writing effort', category: 'lifestyle', target: 50000, stat: 'totalEstimatedWords' },
  { id: 'published-1k', name: 'Publish 1,000 manuscript words', category: 'lifestyle', target: 1000, stat: 'totalWords' },
  { id: 'published-5k', name: 'Publish 5,000 manuscript words', category: 'lifestyle', target: 5000, stat: 'totalWords' },
  { id: 'streak-3', name: 'Write 3 days in a row', category: 'lifestyle', target: 3, stat: 'bestStreak' },
  { id: 'streak-7', name: 'Write 7 days in a row', category: 'lifestyle', target: 7, stat: 'bestStreak' },
  { id: 'rest-3', name: 'Take 3 rest breaks (and come back!)', category: 'lifestyle', target: 3, stat: 'restsTaken' },
  { id: 'rest-10', name: 'Take 10 rest breaks', category: 'lifestyle', target: 10, stat: 'restsTaken' },
  // Charity
  { id: 'shelf-3', name: 'Fill your shelf with 3 published works', category: 'charity', target: 3, stat: 'projectsPublished' },
  { id: 'shelf-10', name: 'Fill your shelf with 10 published works', category: 'charity', target: 10, stat: 'projectsPublished' },
  // Work Locations
  { id: 'room-2', name: 'Unlock a second work location', category: 'locations', target: 2, stat: 'roomsOwned' },
  { id: 'room-4', name: 'Unlock 4 work locations', category: 'locations', target: 4, stat: 'roomsOwned' },
  { id: 'outfit-3', name: 'Own 3 outfits', category: 'locations', target: 3, stat: 'outfitsOwned' },
  { id: 'scope-3', name: 'Reach Scope Handling 3', category: 'locations', target: 3, stat: 'maxScope' },
  { id: 'scope-6', name: 'Reach Scope Handling 6', category: 'locations', target: 6, stat: 'maxScope' },
  { id: 'typing-3', name: 'Reach Typing Speed 3', category: 'locations', target: 3, stat: 'maxTyping' },
];

export function goalProgress(goal, stats) {
  // Estimated typing effort and published manuscript words have separate lifetimes.
  const value = Math.min(goal.target, Math.max(0, stats[goal.stat] || 0));
  return { value, target: goal.target, pct: Math.round((value / goal.target) * 100), done: value >= goal.target };
}

export function allGoalProgress(stats) {
  return GOALS.map((g) => ({ goal: g, ...goalProgress(g, stats) }));
}

export function goalsByCategory(stats) {
  const all = allGoalProgress(stats);
  return GOAL_CATEGORIES.map((c) => ({ category: c, items: all.filter((x) => x.goal.category === c.id) }));
}

export function completedCount(stats) {
  return allGoalProgress(stats).filter((x) => x.done).length;
}

export function newlyCompletedGoals(stats, alreadyClaimed = []) {
  return GOALS.filter((g) => goalProgress(g, stats).done && !alreadyClaimed.includes(g.id));
}

// ---------- Personal (out-of-story) goals ----------
// User-defined word goals that count toward larger objectives, separate from
// the story narrative. Progress comes from daily word tracking (stats.dailyWords).

export function createPersonalGoal(name, target, timeframe = 'daily') {
  const t = Math.max(1, Math.round(target || 100));
  return {
    id: `pg-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
    name: String(name || 'Personal goal').trim().slice(0, 60) || 'Personal goal',
    target: t,
    timeframe: ['daily', 'weekly', 'total'].includes(timeframe) ? timeframe : 'daily',
    createdAt: new Date().toISOString(),
  };
}

function sumDaily(dailyWords, dates) {
  return dates.reduce((n, d) => n + (dailyWords[d] || 0), 0);
}

export function lastNDates(n, endDate = new Date()) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() - i);
    out.push(todayKey(d));
  }
  return out;
}

/** Progress for a personal goal given dailyWords map. */
export function personalGoalProgress(goal, dailyWords = {}, today = new Date()) {
  const currentDay = todayKey(today);
  let value = 0;
  if (goal.timeframe === 'daily') value = dailyWords[currentDay] || 0;
  else if (goal.timeframe === 'weekly') value = sumDaily(dailyWords, lastNDates(7, today));
  else value = Object.values(dailyWords).reduce((a, b) => a + (b || 0), 0);
  return {
    value,
    target: goal.target,
    pct: Math.min(100, Math.round((value / goal.target) * 100)),
    done: value >= goal.target,
  };
}
