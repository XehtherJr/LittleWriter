/**
 * storage.js — save/load. Local only. No account, no cloud, no training data.
 * Browser: localStorage. Electron: JSON file via IPC (see electron/main.js).
 * Schema-versioned with migration (v1 skills → v2 upgrades).
 */

export const SAVE_KEY = 'littlewriter-save-v1';
export const SCHEMA_VERSION = 4;

export function defaultSave() {
  return {
    version: SCHEMA_VERSION,
    coins: 0,
    ownedOutfits: ['hoodie'],
    outfit: 'hoodie',
    onboardingDone: false,
    setupPromptSeen: false,
    ownedRooms: ['nook'],
    room: 'nook',
    upgrades: { typingSpeed: 1, writingQuality: 1, scopeHandling: 1 },
    ownedDecorations: [],
    placedDecorations: [],
    activeProject: null,
    projects: [], // history: manuscript | published | abandoned
    mail: [],
    claimedGoals: [],
    seenMoments: [], // buddy interactions already discovered
    capsules: [], // private notes sealed until a future date or word milestone
    personalGoals: [], // out-of-story custom goals
    outOfStory: false, // free-write mode (no project required)
    stats: {
      totalWords: 0,
      totalEarned: 0,
      projectsCompleted: 0,
      projectsPublished: 0,
      shortStories: 0,
      novels: 0,
      mailReceived: 0,
      bestStreak: 0,
      currentStreak: 0,
      lastWriteDate: null, // YYYY-MM-DD
      externalChars: {}, // anonymous external key balance by day
      dailyWords: {}, // 'YYYY-MM-DD' -> words (max reached that day)
      restsTaken: 0,
      roomsOwned: 1,
      outfitsOwned: 1,
      maxQuality: 1,
      maxScope: 1,
      maxTyping: 1,
      totalKeystrokes: 0,
      totalSessions: 0,
    },
    restTimer: { phase: 'idle', workMinutes: 25, restMinutes: 5, phaseStartedAt: null, phaseEndsAt: null, restsTaken: 0, overdueSince: null },
    music: { track: 'coffee-shop', volume: 0.5, muted: false },
    writingMonth: { enabled: false, monthlyGoal: 50000, monthKey: null },
    settings: { buddyName: 'Bill', buddyPreset: 'writer', netWordCount: true, languageToolEnabled: false, datamuseEnabled: true, showCompanion: true, alwaysOnTop: true, highContrast: false, globalCounting: true },
    freeDraft: '', // out-of-story draft
    drafts: {}, // projectId -> text
    updatedAt: new Date().toISOString(),
  };
}

export function migrate(save) {
  if (!save) return defaultSave();
  const d = defaultSave();
  const merged = { ...d, ...save, onboardingDone: save.onboardingDone ?? true, setupPromptSeen: save.setupPromptSeen ?? false, stats: { ...d.stats, ...(save.stats || {}) }, settings: { ...d.settings, ...(save.settings || {}) }, music: { ...d.music, ...(save.music || {}) }, restTimer: { ...d.restTimer, ...(save.restTimer || {}) } };
  // v1 → v2: skills removed, upgrades added (default 1). Keep coins/outfits/rooms.
  if (!merged.upgrades) merged.upgrades = { ...d.upgrades };
  // v2 → v3: decorations, personal goals, daily words, writing month, presets.
  if (!merged.ownedDecorations) merged.ownedDecorations = [];
  if (!merged.placedDecorations) merged.placedDecorations = [];
  if (!merged.personalGoals) merged.personalGoals = [];
  if (!Array.isArray(merged.seenMoments)) merged.seenMoments = [];
  if (!Array.isArray(merged.capsules)) merged.capsules = [];
  if (typeof merged.outOfStory !== 'boolean') merged.outOfStory = false;
  if (!merged.stats.dailyWords) merged.stats.dailyWords = {};
  if (!merged.stats.externalChars) merged.stats.externalChars = {};
  if (!merged.writingMonth) merged.writingMonth = { ...d.writingMonth };
  // Pre-v4 saves never recorded informed consent for system-wide counting.
  // Whether their old false was a default or an opt-out cannot be inferred.
  // Require the one-time setup choice before activating the helper.
  if ((save.version || 0) < 4) {
    merged.settings.globalCounting = false;
    merged.setupPromptSeen = false;
  }
  merged.version = SCHEMA_VERSION;
  return merged;
}

export function serialize(save) {
  return JSON.stringify({ ...save, updatedAt: new Date().toISOString() });
}

export function deserialize(json) {
  try {
    const parsed = typeof json === 'string' ? JSON.parse(json) : json;
    return migrate(parsed);
  } catch {
    return defaultSave();
  }
}

/** Browser storage helpers (no-op in Node). */
export function loadFromBrowser() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? deserialize(raw) : null;
  } catch {
    return null;
  }
}

export function saveToBrowser(save) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(SAVE_KEY, serialize(save));
    return true;
  } catch {
    return false;
  }
}

export function todayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}

/** Update streak stats for a write on `date`. Returns new stats. */
export function recordWriteDay(stats, date = new Date()) {
  const key = todayKey(date);
  const next = { ...stats };
  if (next.lastWriteDate === key) return next;
  const yesterday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  const yKey = todayKey(yesterday);
  next.currentStreak = next.lastWriteDate === yKey ? (next.currentStreak || 0) + 1 : 1;
  next.bestStreak = Math.max(next.bestStreak || 0, next.currentStreak);
  next.lastWriteDate = key;
  return next;
}
