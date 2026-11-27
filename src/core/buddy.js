/**
 * buddy.js — little buddy behavior. Ambitious, low-discipline, deeply relatable.
 * States: writing, idle, sleepy, resting, impatient, celebrating.
 * Speech lines are curated templates + live stats (no AI).
 */

export const BUDDY_STATES = { WRITING: 'writing', IDLE: 'idle', SLEEPY: 'sleepy', RESTING: 'resting', IMPATIENT: 'impatient', CELEBRATING: 'celebrating' };

const LINES = {
  writing: [
    'Typing with you! Keep going!',
    'I’m writing too! Look, I wrote a word!',
    'This is going great. Don’t stop now.',
    'We’re a team. You type, I type.',
    'Ooh, a whole sentence! I’m proud.',
  ],
  idle: [
    'Hmm… what should I write next?',
    'I’m thinking. Or resting my eyes. Same thing.',
    'The blank page is staring at me.',
    'Just a quick stretch… okay, I’m back.',
    'I could write. Or I could look at the fridge. Again.',
  ],
  sleepy: [
    'Zzz… I’ll just rest my eyes for a sec…',
    'So… sleepy…',
    'Wake me when you write something good.',
    'Zzz… five more minutes…',
  ],
  resting: [
    'Ahh, rest time. I earned this.',
    'Cola break! You should get one too.',
    'Walking around the room. Very productive.',
    'Stretching. This counts as writing prep.',
    'The plant needed me. I’m a hero.',
  ],
  impatient: [
    'Tap. Tap. Tap. Are you coming back?',
    'I’m ready to write! …Are you?',
    'I waited. I tapped. I’m still waiting.',
    'Come on, friend. One more paragraph?',
    'I’m not mad. I’m just… tapping.',
  ],
  celebrating: [
    'We did it! Project complete!',
    'Look at all those words! Amazing!',
    'I’m a renowned author now! (In this room.)',
    'High five! Let’s check the mail!',
    'You’re incredible. Let’s celebrate!',
  ],
};

export function pickLine(state, rng = Math.random) {
  const pool = LINES[state] || LINES.idle;
  return pool[Math.floor(rng() * pool.length)];
}

/**
 * Decide buddy state from context.
 * @param {{ lastKeystrokeAt: number|null, now: number, restPhase: string, projectComplete: boolean, overdueMs: number }} ctx
 */
export function decideBuddyState(ctx) {
  if (ctx.projectComplete) return BUDDY_STATES.CELEBRATING;
  if (ctx.restPhase === 'resting') return BUDDY_STATES.RESTING;
  if (ctx.restPhase === 'overdue') return BUDDY_STATES.IMPATIENT;
  if (!ctx.lastKeystrokeAt) return BUDDY_STATES.IDLE;
  const idleMs = ctx.now - ctx.lastKeystrokeAt;
  if (idleMs > 45000) return BUDDY_STATES.SLEEPY;
  if (idleMs > 12000) return BUDDY_STATES.IDLE;
  return BUDDY_STATES.WRITING;
}

/** Stats-aware nudge (e.g. “42 words to go!”). */
export function statsNudge({ words, goal, pct }) {
  if (!goal) return null;
  const remaining = goal - words;
  if (remaining <= 0) return 'Goal reached! Time to celebrate!';
  if (remaining <= 10) return `So close — just ${remaining} word${remaining === 1 ? '' : 's'} to go!`;
  if (pct >= 75) return `Almost there — ${remaining} words left. You’ve got this!`;
  if (pct >= 50) return `Halfway there! ${remaining} words to go.`;
  if (pct >= 25) return `Good start — ${pct}% done, ${remaining} to go.`;
  return `Let’s write! ${remaining} words to go.`;
}

/** Impatient noises: foot taps + soft sounds (synthesized in UI, not AI). */
export function impatientLevel(overdueMs) {
  if (overdueMs < 15000) return 0; // gentle
  if (overdueMs < 60000) return 1; // tapping
  if (overdueMs < 180000) return 2; // tapping + noises
  return 3; // full tap-tap-tap
}

// ---------- Autonomous idle behaviors (restless buddy) ----------
// Buddy occasionally stretches, sips coffee, dozes on the typewriter and jolts
// awake, trips to the fridge, looks around, yawns, hums. Curated, not AI.

export const IDLE_BEHAVIORS = [
  { id: 'stretch', durationMs: 3000, line: 'Ahh… stretch! Writing is a sport.' },
  { id: 'sip-coffee', durationMs: 2500, line: 'Mmm… coffee. Fuel for the words.' },
  { id: 'doze-jolt', durationMs: 5000, line: 'Zzz… — JOLT! I’m awake! I was writing! …I was not writing.' },
  { id: 'fridge-trip', durationMs: 6000, line: 'Fridge trip! Cola acquired. Worth it.' },
  { id: 'look-around', durationMs: 2000, line: 'Hmm… the room looks… roomy today.' },
  { id: 'yawn', durationMs: 2000, line: '*yawn* …I’m not tired. You’re tired.' },
  { id: 'hum', durationMs: 3000, line: 'Hmm-hmm-hmm… (tuning the words)' },
  { id: 'tap-foot', durationMs: 2000, line: 'Tap tap tap. …Sorry. Restless.' },
  { id: 'window-gaze', durationMs: 3000, line: 'Staring out the window. It’s called research.' },
  { id: 'plant-check', durationMs: 2500, line: 'The plant looks fine. I checked. Hero.' },
];

export function pickIdleBehavior(rng = Math.random) {
  return IDLE_BEHAVIORS[Math.floor(rng() * IDLE_BEHAVIORS.length)];
}

/** How long to wait before the next idle behavior (8–20s, restless). */
export function nextBehaviorDelayMs(rng = Math.random) {
  return 8000 + Math.floor(rng() * 12000);
}
