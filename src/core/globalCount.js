/** Approximate word progress from anonymous system-wide key press counts.
 * No text, keys, window names, or app names enter this module.
 */
export const ESTIMATE_CHARS_PER_WORD = 5;
export function countExternal(stats, project, presses, deletes, day, keystrokesPerWord = 5) {
  const plus = Math.max(0, Math.floor(Number(presses) || 0));
  const minus = Math.max(0, Math.floor(Number(deletes) || 0));
  const oldChars = stats.externalChars?.[day] || 0;
  // Deletion count is an estimate: selected text and undo cannot be inferred.
  const chars = Math.max(0, oldChars + plus - minus);
  // Daily words are a high-water mark of estimated effort. Rewriting after
  // deletion must not award the same five characters a second time.
  const wordsAdded = Math.max(0, Math.floor(chars / ESTIMATE_CHARS_PER_WORD) - (stats.dailyWords?.[day] || 0));
  const nextStats = {
    ...stats,
    totalKeystrokes: (stats.totalKeystrokes || 0) + plus,
    externalChars: { ...(stats.externalChars || {}), [day]: chars },
    dailyWords: { ...(stats.dailyWords || {}), [day]: (stats.dailyWords?.[day] || 0) + wordsAdded },
  };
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
export function externalProjectWords(project, kpw = 5) {
  return Math.floor(Math.max(0, project?.externalBalance || 0) / Math.max(1, kpw));
}
