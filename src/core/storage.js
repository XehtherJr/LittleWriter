/**
 * storage.js — save/load. Local only. No account, no cloud, no training data.
 * Browser: localStorage. Electron: JSON file via IPC (see electron/main.js).
 * Schema-versioned with migration.
 */

export const SAVE_KEY = 'littlewriter-save-v1';
export const SCHEMA_VERSION = 1;

export function defaultSave() {
  return {
    version: SCHEMA_VERSION,
    coins: 0,
    ownedOutfits: ['hoodie'],
    outfit: 'hoodie',
    ownedRooms: ['nook'],
    room: 'nook',
    skills: { focus: { level: 1, xp: 0 }, vocabulary: { level: 1, xp: 0 }, clarity: { level: 1, xp: 0 }, discipline: { level: 1, xp: 0 } },
    activeProject: null,
    projects: [], // completed history
    mail: [],
    claimedGoals: [],
    stats: {
      totalWords: 0,
      projectsCompleted: 0,
      bestStreak: 0,
      currentStreak: 0,
      lastWriteDate: null, // YYYY-MM-DD
      restsTaken: 0,
      roomsOwned: 1,
      outfitsOwned: 1,
      maxSkillLevel: 1,
      totalKeystrokes: 0,
      totalSessions: 0,
    },
    restTimer: { phase: 'idle', workMinutes: 25, restMinutes: 5, phaseStartedAt: null, phaseEndsAt: null, restsTaken: 0, overdueSince: null },
    music: { track: 'coffee-shop', volume: 0.5, muted: false },
    settings: { buddyName: 'Bill', languageToolEnabled: false, datamuseEnabled: true, showCompanion: true, alwaysOnTop: true },
    drafts: {}, // projectId -> text
    updatedAt: new Date().toISOString(),
  };
}

export function migrate(save) {
  if (!save) return defaultSave();
  const d = defaultSave();
  const merged = { ...d, ...save, stats: { ...d.stats, ...(save.stats || {}) }, settings: { ...d.settings, ...(save.settings || {}) }, music: { ...d.music, ...(save.music || {}) }, restTimer: { ...d.restTimer, ...(save.restTimer || {}) } };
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
  return date.toISOString().slice(0, 10);
}

/** Update streak stats for a write on `date`. Returns new stats. */
export function recordWriteDay(stats, date = new Date()) {
  const key = todayKey(date);
  const next = { ...stats };
  if (next.lastWriteDate === key) return next;
  const yesterday = new Date(date.getTime() - 86400000);
  const yKey = todayKey(yesterday);
  next.currentStreak = next.lastWriteDate === yKey ? (next.currentStreak || 0) + 1 : 1;
  next.bestStreak = Math.max(next.bestStreak || 0, next.currentStreak);
  next.lastWriteDate = key;
  return next;
}
