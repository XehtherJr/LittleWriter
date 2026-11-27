/**
 * storage.js — save/load. Local only. No account, no cloud, no training data.
 * Browser: localStorage. Electron: JSON file via IPC (see electron/main.js).
 * Schema-versioned with migration (v1 skills → v2 upgrades).
 */

export const SAVE_KEY = 'littlewriter-save-v1';
export const SCHEMA_VERSION = 2;

export function defaultSave() {
  return {
    version: SCHEMA_VERSION,
    coins: 0,
    ownedOutfits: ['hoodie'],
    outfit: 'hoodie',
    ownedRooms: ['nook'],
    room: 'nook',
    upgrades: { typingSpeed: 1, writingQuality: 1, scopeHandling: 1 },
    activeProject: null,
    projects: [], // history: manuscript | published | abandoned
    mail: [],
    claimedGoals: [],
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
    settings: { buddyName: 'Bill', languageToolEnabled: false, datamuseEnabled: true, showCompanion: true, alwaysOnTop: true },
    drafts: {}, // projectId -> text
    updatedAt: new Date().toISOString(),
  };
}

export function migrate(save) {
  if (!save) return defaultSave();
  const d = defaultSave();
  const merged = { ...d, ...save, stats: { ...d.stats, ...(save.stats || {}) }, settings: { ...d.settings, ...(save.settings || {}) }, music: { ...d.music, ...(save.music || {}) }, restTimer: { ...d.restTimer, ...(save.restTimer || {}) } };
  // v1 → v2: skills removed, upgrades added (default 1). Keep coins/outfits/rooms.
  if (!merged.upgrades) merged.upgrades = { ...d.upgrades };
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
