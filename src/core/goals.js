/**
 * goals.js — long-term goals (direction + anticipation).
 * Pure progress tracking. No AI.
 */

export const GOALS = [
  { id: 'first-project', name: 'Finish your first project', icon: '🏁', target: 1, stat: 'projectsCompleted' },
  { id: 'five-projects', name: 'Finish 5 projects', icon: '📚', target: 5, stat: 'projectsCompleted' },
  { id: 'ten-projects', name: 'Finish 10 projects', icon: '🏆', target: 10, stat: 'projectsCompleted' },
  { id: 'words-1k', name: 'Write 1,000 words total', icon: '✍️', target: 1000, stat: 'totalWords' },
  { id: 'words-5k', name: 'Write 5,000 words total', icon: '📜', target: 5000, stat: 'totalWords' },
  { id: 'words-10k', name: 'Write 10,000 words total', icon: '👑', target: 10000, stat: 'totalWords' },
  { id: 'streak-3', name: 'Write 3 days in a row', icon: '🔥', target: 3, stat: 'bestStreak' },
  { id: 'streak-7', name: 'Write 7 days in a row', icon: '🌟', target: 7, stat: 'bestStreak' },
  { id: 'rest-3', name: 'Take 3 rest breaks (and come back!)', icon: '☕', target: 3, stat: 'restsTaken' },
  { id: 'room-2', name: 'Unlock a second room', icon: '🏠', target: 2, stat: 'roomsOwned' },
  { id: 'outfit-3', name: 'Own 3 outfits', icon: '👕', target: 3, stat: 'outfitsOwned' },
  { id: 'skill-3', name: 'Reach skill level 3 in any skill', icon: '📈', target: 3, stat: 'maxSkillLevel' },
];

export function goalProgress(goal, stats) {
  const value = Math.min(goal.target, Math.max(0, stats[goal.stat] || 0));
  return { value, target: goal.target, pct: Math.round((value / goal.target) * 100), done: value >= goal.target };
}

export function allGoalProgress(stats) {
  return GOALS.map((g) => ({ goal: g, ...goalProgress(g, stats) }));
}

export function newlyCompletedGoals(stats, alreadyClaimed = []) {
  return GOALS.filter((g) => goalProgress(g, stats).done && !alreadyClaimed.includes(g.id));
}
