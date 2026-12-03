/**
 * storage.js — save/load. Local only. No account, no cloud, no training data.
 * Browser: localStorage. Electron: JSON file via IPC (see electron/main.js).
 * Schema-versioned with explicit migrations, normalization, and repair reports.
 */

export const SAVE_KEY = 'littlewriter-save-v1';
export const SCHEMA_VERSION = 6;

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
      totalWords: 0, // published manuscript words measured from locally supplied draft text
      totalEstimatedWords: 0, // lifetime approximate effort from anonymous key counts
      totalEarned: 0,
      projectsCompleted: 0,
      projectsPublished: 0,
      shortStories: 0,
      novels: 0,
      mailReceived: 0,
      bestStreak: 0,
      currentStreak: 0,
      lastWriteDate: null, // YYYY-MM-DD
      externalKeyBalance: {}, // anonymous virtual-key balance by day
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
    settings: { buddyName: 'Buddy', buddyPreset: 'writer', netWordCount: true, languageToolEnabled: false, datamuseEnabled: true, showCompanion: true, alwaysOnTop: true, highContrast: false, globalCounting: false },
    freeDraft: '', // out-of-story draft
    drafts: {}, // projectId -> text
    updatedAt: new Date().toISOString(),
  };
}

function isRecord(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function mergeRecord(defaults, source, path, repairs) {
  if (!isRecord(source)) {
    if (source != null) repairs.push(path);
    return { ...defaults };
  }
  const merged = { ...defaults, ...source };
  for (const [key, fallback] of Object.entries(defaults)) {
    if (!Object.hasOwn(source, key)) continue;
    const value = source[key], field = `${path}.${key}`;
    if (isRecord(fallback)) merged[key] = mergeRecord(fallback, value, field, repairs);
    else if (Array.isArray(fallback)) {
      if (!Array.isArray(value)) { merged[key] = [...fallback]; repairs.push(field); }
    } else if (fallback === null) {
      if (value !== null && typeof value !== 'string') { merged[key] = null; repairs.push(field); }
    } else if (typeof value !== typeof fallback || (typeof value === 'number' && !Number.isFinite(value))) {
      merged[key] = fallback; repairs.push(field);
    }
  }
  return merged;
}

function normalizeList(value, path, itemCheck, repairs) {
  if (!Array.isArray(value)) {
    if (value != null) repairs.push(path);
    return [];
  }
  const normalized = value.filter(itemCheck);
  if (normalized.length !== value.length) repairs.push(path);
  return normalized;
}

function normalizeNumberMap(value, path, repairs) {
  if (!isRecord(value)) {
    if (value != null) repairs.push(path);
    return {};
  }
  const result = {};
  for (const [key, amount] of Object.entries(value)) {
    if (Number.isSafeInteger(amount) && amount >= 0 && amount <= 1_000_000_000_000) {
      Object.defineProperty(result, key, { value: amount, enumerable: true, writable: true, configurable: true });
    } else repairs.push(`${path}.${key}`);
  }
  return result;
}

/** Migrate and normalize a save while retaining a field-level repair report. */
export function migrateWithReport(input) {
  if (!input) return { save: defaultSave(), fromVersion: SCHEMA_VERSION, migrated: false, repairedFields: [], migrationsApplied: [] };
  const repairs = [], migrationsApplied = [];
  const source = isRecord(input) ? { ...input } : {};
  if (!isRecord(input)) repairs.push('save');
  let fromVersion = Number.isSafeInteger(source.version) && source.version >= 0 ? source.version : 0;
  let version = fromVersion;
  const defaults = defaultSave();

  // v1 → v2: replace legacy skills with the three current upgrade tracks.
  if (version < 2) {
    source.upgrades = isRecord(source.upgrades) ? source.upgrades : { ...defaults.upgrades };
    version = 2; migrationsApplied.push('v1 → v2');
  }
  // v2 → v3: add decorations, personal goals, keepsakes, and monthly progress.
  if (version < 3) {
    source.ownedDecorations ??= [];
    source.placedDecorations ??= [];
    source.personalGoals ??= [];
    source.seenMoments ??= [];
    source.capsules ??= [];
    source.outOfStory ??= false;
    source.writingMonth ??= { ...defaults.writingMonth };
    version = 3; migrationsApplied.push('v2 → v3');
  }
  // v3 → v4: preserve the historic default-on setting for already-existing users.
  if (version < 4) {
    source.settings = isRecord(source.settings) ? source.settings : {};
    source.settings.globalCounting = true;
    version = 4; migrationsApplied.push('v3 → v4');
  }
  // v4 → v5: name the raw virtual-key balance accurately and normalize nested records.
  if (version < 5) {
    source.stats = isRecord(source.stats) ? source.stats : {};
    if (source.stats.externalKeyBalance == null && source.stats.externalChars != null) source.stats.externalKeyBalance = source.stats.externalChars;
    delete source.stats.externalChars;
    // Historical totalWords was populated from key-count estimates on publishing.
    // Preserve it as an estimate; exact manuscript totals cannot be reconstructed.
    if (!Number.isSafeInteger(source.stats.totalEstimatedWords)) {
      const dailyEstimate = isRecord(source.stats.dailyWords) ? Object.values(source.stats.dailyWords).reduce((sum, n) => sum + (Number.isSafeInteger(n) && n > 0 ? n : 0), 0) : 0;
      source.stats.totalEstimatedWords = Math.max(dailyEstimate, Number.isSafeInteger(source.stats.totalWords) ? source.stats.totalWords : 0);
      source.stats.totalWords = 0;
    }
    if (Array.isArray(source.projects)) source.projects = source.projects.map(project => {
      if (!isRecord(project) || project.estimatedWordsWritten != null || !Number.isSafeInteger(project.wordsWritten)) return project;
      return { ...project, estimatedWordsWritten: project.wordsWritten, wordsWritten: 0 };
    });
    version = 5; migrationsApplied.push('v4 → v5');
  }
  // v5 → v6: distinguish a completed setup from a save that merely exists.
  // Existing saves keep their counting preference, but a one-time confirmation
  // is required before an inherited default-on preference can activate the
  // system-wide helper. Nothing is deleted or reset.
  if (version < 6) {
    source.setupPromptSeen = source.setupPromptSeen === true;
    version = 6; migrationsApplied.push('v5 → v6');
  }

  const merged = { ...defaults, ...source };
  merged.version = SCHEMA_VERSION;
  merged.onboardingDone = source.onboardingDone == null ? true : source.onboardingDone;
  merged.setupPromptSeen = source.setupPromptSeen == null ? false : source.setupPromptSeen;
  merged.coins = Number.isSafeInteger(source.coins) && source.coins >= 0 && source.coins <= 1_000_000_000_000 ? source.coins : defaults.coins;
  if (source.coins != null && merged.coins !== source.coins) repairs.push('coins');
  merged.stats = mergeRecord(defaults.stats, source.stats, 'stats', repairs);
  merged.stats.dailyWords = normalizeNumberMap(merged.stats.dailyWords, 'stats.dailyWords', repairs);
  merged.stats.externalKeyBalance = normalizeNumberMap(merged.stats.externalKeyBalance, 'stats.externalKeyBalance', repairs);
  delete merged.stats.externalChars;
  merged.settings = mergeRecord(defaults.settings, source.settings, 'settings', repairs);
  merged.upgrades = mergeRecord(defaults.upgrades, source.upgrades, 'upgrades', repairs);
  merged.music = mergeRecord(defaults.music, source.music, 'music', repairs);
  merged.restTimer = mergeRecord(defaults.restTimer, source.restTimer, 'restTimer', repairs);
  merged.writingMonth = mergeRecord(defaults.writingMonth, source.writingMonth, 'writingMonth', repairs);

  const stringFields = ['ownedOutfits', 'ownedRooms', 'ownedDecorations', 'placedDecorations', 'claimedGoals', 'seenMoments'];
  for (const key of stringFields) merged[key] = normalizeList(source[key] ?? defaults[key], key, item => typeof item === 'string', repairs);
  for (const key of ['projects', 'mail', 'capsules', 'personalGoals']) merged[key] = normalizeList(source[key] ?? defaults[key], key, isRecord, repairs);
  if (source.activeProject == null || isRecord(source.activeProject)) merged.activeProject = source.activeProject ?? null;
  else { merged.activeProject = null; repairs.push('activeProject'); }
  if (typeof merged.freeDraft !== 'string') { merged.freeDraft = defaults.freeDraft; repairs.push('freeDraft'); }
  if (typeof merged.drafts !== 'object' || Array.isArray(merged.drafts) || !merged.drafts) { merged.drafts = {}; repairs.push('drafts'); }
  else {
    for (const [id, text] of Object.entries(merged.drafts)) if (typeof text !== 'string') { delete merged.drafts[id]; repairs.push(`drafts.${id}`); }
  }
  if (typeof merged.onboardingDone !== 'boolean') { merged.onboardingDone = defaults.onboardingDone; repairs.push('onboardingDone'); }
  if (typeof merged.setupPromptSeen !== 'boolean') { merged.setupPromptSeen = false; repairs.push('setupPromptSeen'); }
  if (typeof merged.outOfStory !== 'boolean') { merged.outOfStory = defaults.outOfStory; repairs.push('outOfStory'); }
  if (typeof merged.settings.buddyName !== 'string' || !merged.settings.buddyName.trim()) { merged.settings.buddyName = defaults.settings.buddyName; repairs.push('settings.buddyName'); }
  else if (merged.settings.buddyName.length > 20) { merged.settings.buddyName = merged.settings.buddyName.slice(0, 20); repairs.push('settings.buddyName'); }
  if (!['writer', 'juniper', 'cat', 'robot', 'ghost', 'frog'].includes(merged.settings.buddyPreset)) { merged.settings.buddyPreset = defaults.settings.buddyPreset; repairs.push('settings.buddyPreset'); }
  if (typeof merged.settings.globalCounting !== 'boolean') { merged.settings.globalCounting = defaults.settings.globalCounting; repairs.push('settings.globalCounting'); }
  if (!Number.isFinite(merged.music.volume) || merged.music.volume < 0 || merged.music.volume > 1) { merged.music.volume = defaults.music.volume; repairs.push('music.volume'); }
  if (!['idle', 'working', 'resting', 'overdue'].includes(merged.restTimer.phase)) { merged.restTimer.phase = defaults.restTimer.phase; repairs.push('restTimer.phase'); }
  for (const key of ['workMinutes', 'restMinutes']) if (!Number.isSafeInteger(merged.restTimer[key]) || merged.restTimer[key] < 1 || merged.restTimer[key] > 1440) { merged.restTimer[key] = defaults.restTimer[key]; repairs.push(`restTimer.${key}`); }
  for (const [key, range] of Object.entries({ typingSpeed: [1, 10], writingQuality: [1, 10], scopeHandling: [1, 15] })) {
    const level = merged.upgrades[key];
    if (!Number.isSafeInteger(level) || level < range[0] || level > range[1]) { merged.upgrades[key] = defaults.upgrades[key]; repairs.push(`upgrades.${key}`); }
  }
  for (const [key, fallback] of Object.entries(defaults.stats)) {
    if (typeof fallback === 'number' && (!Number.isSafeInteger(merged.stats[key]) || merged.stats[key] < 0 || merged.stats[key] > 1_000_000_000_000)) { merged.stats[key] = fallback; repairs.push(`stats.${key}`); }
  }
  if (merged.stats.lastWriteDate !== null && typeof merged.stats.lastWriteDate !== 'string') { merged.stats.lastWriteDate = null; repairs.push('stats.lastWriteDate'); }
  return { save: merged, fromVersion, migrated: fromVersion !== SCHEMA_VERSION, repairedFields: [...new Set(repairs)], migrationsApplied };
}

export function migrate(save) {
  return migrateWithReport(save).save;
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
export function loadFromBrowserWithReport() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return migrateWithReport(JSON.parse(raw));
  } catch {
    return { save: defaultSave(), fromVersion: null, migrated: false, repairedFields: ['save JSON'], migrationsApplied: [] };
  }
}

export function loadFromBrowser() {
  return loadFromBrowserWithReport()?.save || null;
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
