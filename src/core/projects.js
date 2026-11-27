/**
 * projects.js — project templates for CASUAL writers (not just "become a renowned author").
 * Journal, hobby notes, school essays, work reports, emails, stories, blogs.
 * Pure data + progress math. No AI.
 */

export const PROJECT_TEMPLATES = [
  { id: 'journal', name: 'Daily Journal', icon: '📓', blurb: 'Write about your day. No pressure, just get it down.', goalWords: 150, baseCoins: 20, xp: 10, skill: 'focus' },
  { id: 'hobby', name: 'Hobby Note', icon: '🎸', blurb: 'Notes on a hobby, game, show, or obsession.', goalWords: 200, baseCoins: 25, xp: 12, skill: 'vocabulary' },
  { id: 'email', name: 'Email Draft', icon: '✉️', blurb: 'A work or personal email you keep putting off.', goalWords: 100, baseCoins: 15, xp: 8, skill: 'clarity' },
  { id: 'story', name: 'Story Snippet', icon: '✨', blurb: 'A scene, a character, a what-if. Fiction or memoir.', goalWords: 300, baseCoins: 35, xp: 16, skill: 'vocabulary' },
  { id: 'report', name: 'Work Report', icon: '📋', blurb: 'Status update, summary, or meeting notes.', goalWords: 400, baseCoins: 45, xp: 20, skill: 'clarity' },
  { id: 'essay', name: 'School Essay', icon: '🎓', blurb: 'An essay, reflection, or assignment draft.', goalWords: 500, baseCoins: 60, xp: 26, skill: 'focus' },
  { id: 'blog', name: 'Blog Post', icon: '🌐', blurb: 'A post for your blog, newsletter, or community.', goalWords: 600, baseCoins: 70, xp: 30, skill: 'vocabulary' },
  { id: 'custom', name: 'Custom Project', icon: '✏️', blurb: 'Anything else. Set your own word goal.', goalWords: 250, baseCoins: 30, xp: 14, skill: 'discipline' },
];

export function getTemplate(id) {
  return PROJECT_TEMPLATES.find((t) => t.id === id) || PROJECT_TEMPLATES[0];
}

export function createProject(templateId, customGoalWords) {
  const tpl = getTemplate(templateId);
  const goal = templateId === 'custom' && customGoalWords > 0 ? Math.round(customGoalWords) : tpl.goalWords;
  const scale = goal / tpl.goalWords;
  return {
    id: `proj-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
    templateId: tpl.id,
    name: tpl.name,
    icon: tpl.icon,
    goalWords: goal,
    baseCoins: Math.round(tpl.baseCoins * Math.max(0.5, scale)),
    xp: Math.round(tpl.xp * Math.max(0.5, scale)),
    skill: tpl.skill,
    status: 'active', // active | completed | abandoned
    createdAt: new Date().toISOString(),
    completedAt: null,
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

export function rewardFor(project, skillLevel = 1) {
  // Skill level (1..10) adds up to +50% coins. Deterministic.
  const bonus = 1 + (Math.min(10, Math.max(1, skillLevel)) - 1) * 0.05;
  return Math.round(project.baseCoins * bonus);
}
