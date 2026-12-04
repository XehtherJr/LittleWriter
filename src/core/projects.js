/**
 * projects.js — casual + book-scale project templates.
 * Casual (journal, essay, report…) always available; book projects
 * (Novella→Series) gated by Scope Handling. Pure data + math. No AI.
 */

export const GENRES = ['Fantasy', 'Science Fiction', 'Mystery', 'Thriller', 'Historical Fiction', 'Adventure', 'Drama', 'Memoir', 'Other'];
export const DEMOGRAPHICS = ['Adults', 'Young Adults', 'Middle Grade', 'All Ages'];

export const PROJECT_TEMPLATES = [
  // Casual (scope 1 — always available)
  { id: 'journal', name: 'Daily Journal', icon: '📓', blurb: 'Write about your day. No pressure, just get it down.', goalWords: 150, baseCoins: 20, scopeReq: 1 },
  { id: 'hobby', name: 'Hobby Note', icon: '🎸', blurb: 'Notes on a hobby, game, show, or obsession.', goalWords: 200, baseCoins: 25, scopeReq: 1 },
  { id: 'email', name: 'Email Draft', icon: '✉️', blurb: 'A work or personal email you keep putting off.', goalWords: 100, baseCoins: 15, scopeReq: 1 },
  { id: 'story', name: 'Story Snippet', icon: '✨', blurb: 'A scene, a character, a what-if. Fiction or memoir.', goalWords: 300, baseCoins: 35, scopeReq: 1 },
  { id: 'report', name: 'Work Report', icon: '📋', blurb: 'Status update, summary, or meeting notes.', goalWords: 400, baseCoins: 45, scopeReq: 1 },
  { id: 'essay', name: 'School Essay', icon: '🎓', blurb: 'An essay, reflection, or assignment draft.', goalWords: 500, baseCoins: 60, scopeReq: 1 },
  { id: 'blog', name: 'Blog Post', icon: '🌐', blurb: 'A post for your blog, newsletter, or community.', goalWords: 600, baseCoins: 70, scopeReq: 1 },
  { id: 'custom', name: 'Custom Project', icon: '✏️', blurb: 'Anything else. Set your own word goal.', goalWords: 250, baseCoins: 30, scopeReq: 1 },
  // Book-scale (scope-gated, like the original)
  { id: 'short-story', name: 'Short Story', icon: '📖', blurb: 'A complete short story. The classic starting point.', goalWords: 3000, baseCoins: 250, scopeReq: 1 },
  { id: 'novella', name: 'Novella', icon: '📕', blurb: 'A longer tale. Requires Scope Handling 3.', goalWords: 25000, baseCoins: 2000, scopeReq: 3 },
  { id: 'novel', name: 'Novel', icon: '📘', blurb: 'A full novel. Requires Scope Handling 6.', goalWords: 80000, baseCoins: 6400, scopeReq: 6 },
  { id: 'duology', name: 'Duology', icon: '📚', blurb: 'Two books, one arc. Requires Scope Handling 9.', goalWords: 200000, baseCoins: 16000, scopeReq: 9 },
  { id: 'trilogy', name: 'Trilogy', icon: '📚', blurb: 'Three books. Requires Scope Handling 12.', goalWords: 300000, baseCoins: 24000, scopeReq: 12 },
  { id: 'series', name: 'Series (4+ Books)', icon: '👑', blurb: 'The big one. Requires Scope Handling 15.', goalWords: 1000000, baseCoins: 80000, scopeReq: 15 },
];

export function getTemplate(id) {
  return PROJECT_TEMPLATES.find((t) => t.id === id) || PROJECT_TEMPLATES[0];
}

export function createProject(templateId, opts = {}) {
  const tpl = getTemplate(templateId);
  const customGoal = opts.customGoalWords > 0 ? Math.round(opts.customGoalWords) : null;
  const goal = templateId === 'custom' && customGoal ? customGoal : tpl.goalWords;
  const scale = goal / tpl.goalWords;
  return {
    id: `proj-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
    templateId: tpl.id,
    name: opts.name && String(opts.name).trim() ? String(opts.name).trim().slice(0, 60) : tpl.name,
    icon: tpl.icon,
    genre: opts.genre || 'Other',
    demographic: opts.demographic || 'All Ages',
    goalWords: goal,
    baseCoins: Math.round(tpl.baseCoins * Math.max(0.5, scale)),
    scopeReq: tpl.scopeReq,
    status: 'active', // active | manuscript | published | abandoned
    createdAt: new Date().toISOString(),
    completedAt: null,
    publishedAt: null,
    wordsWritten: 0,
    keystrokes: 0,
  };
}

export function progressOf(project, currentWords) {
  const goal = Math.max(1, project.goalWords);
  const words = Math.max(0, currentWords);
  return {
    words,
    goal,
    remaining: Math.max(0, goal - words),
    pct: Math.min(100, Math.round((words / goal) * 100)),
    isComplete: words >= goal,
  };
}

/**
 * Effective project words.
 * - Net mode (true): editor words only — deletions reduce the count.
 * - Raw mode (false): max(editor words, keystroke words) — progress never decreases.
 */
export function effectiveWords(editorWords, keystrokeWords, netMode) {
  const e = Math.max(0, editorWords || 0);
  const k = Math.max(0, keystrokeWords || 0);
  return netMode ? e : Math.max(e, k);
}

/**
 * Mark a completed manuscript published. Returns null unless the project is
 * awaiting publication (status 'manuscript'), so repeated calls, restarts,
 * or double-clicks can never grant the reward twice.
 */
export function publishProject(project, qualityLevel = 1, { now = new Date().toISOString(), words = null } = {}) {
  if (!project || project.status !== 'manuscript') return null;
  const written = Number.isFinite(words) && words >= 0 ? Math.floor(words) : 0;
  return {
    ...project,
    status: 'published',
    publishedAt: now,
    estimatedWordsWritten: written,
    earned: rewardFor(project, qualityLevel),
  };
}

/** Publish earnings: base × Writing Quality multiplier. Deterministic. */
export function rewardFor(project, qualityLevel = 1) {
  const mult = 1 + (Math.min(10, Math.max(1, qualityLevel)) - 1) * 0.25;
  return Math.round(project.baseCoins * mult);
}
