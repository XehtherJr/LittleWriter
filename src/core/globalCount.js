/**
 * Convert anonymous virtual-key effort into separate daily/project estimates.
 * Raw key balances remain stored independently; neither metric is document text.
 */
export const ESTIMATE_KEYPRESSES_PER_WORD = 5;

function normalizedRate(value) {
  return Number.isFinite(value) && value > 0 ? Math.max(1, Math.floor(value)) : ESTIMATE_KEYPRESSES_PER_WORD;
}

// The estimate rate for the player's real-world effort. The Typing Speed
// upgrade must never be passed here — it only affects the fictional
// companion's manuscript via externalProjectWords(). Passing an override is
// supported for tests and migrations, never for gameplay bonuses.
export function countExternal(stats, project, presses, deletes, day, estimateRate = ESTIMATE_KEYPRESSES_PER_WORD) {
  const rate = normalizedRate(estimateRate);
  const plus = Math.max(0, Math.floor(Number(presses) || 0));
  const minus = Math.max(0, Math.floor(Number(deletes) || 0));
  const prior = stats.externalKeyBalance || stats.externalChars || {};
  const oldBalance = prior[day] || 0;
  const balance = Math.max(0, oldBalance + plus - minus);
  const wordsAdded = Math.max(0, Math.floor(balance / rate) - Math.floor(oldBalance / rate));
  const nextStats = {
    ...stats,
    totalKeystrokes: (stats.totalKeystrokes || 0) + plus,
    totalEstimatedWords: (stats.totalEstimatedWords || 0) + wordsAdded,
    externalKeyBalance: { ...prior, [day]: balance },
    dailyWords: { ...(stats.dailyWords || {}), [day]: (stats.dailyWords?.[day] || 0) + wordsAdded },
  };
  delete nextStats.externalChars; // read-only migration alias for saves made before v5
  if (!project) return { stats: nextStats, project: null, wordsAdded };
  return {
    stats: nextStats,
    project: {
      ...project,
      keystrokes: (project.keystrokes || 0) + plus,
      externalKeystrokes: (project.externalKeystrokes || 0) + plus,
      externalBalance: Math.max(0, (project.externalBalance || 0) + plus - minus),
    },
    wordsAdded,
  };
}

export function externalProjectWords(project, kpw = ESTIMATE_KEYPRESSES_PER_WORD) {
  return Math.floor(Math.max(0, project?.externalBalance || 0) / normalizedRate(kpw));
}
