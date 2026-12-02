'use strict';

const path = require('node:path');
const { fileURLToPath } = require('node:url');

const MAX_SAVE_BYTES = 8 * 1024 * 1024;
const MAX_TREE_DEPTH = 32;
const MAX_TREE_NODES = 100_000;
const MAX_ARRAY_LENGTH = 50_000;
const MAX_OBJECT_KEYS = 10_000;
const MAX_STRING_LENGTH = 1_000_000;
const MAX_MOVE_DELTA = 1_000;

function isExpectedLocalFile(url, expectedFile, platform = process.platform) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'file:' || parsed.search || parsed.hash) return false;
    const actual = path.resolve(fileURLToPath(parsed));
    const expected = path.resolve(expectedFile);
    return platform === 'win32'
      ? actual.toLocaleLowerCase('en-US') === expected.toLocaleLowerCase('en-US')
      : actual === expected;
  } catch {
    return false;
  }
}

function isTrustedSender(event, expectedContents, expectedFile) {
  if (!event || !expectedContents || event.sender !== expectedContents) return false;
  if (typeof expectedContents.isDestroyed === 'function' && expectedContents.isDestroyed()) return false;
  const frame = event.senderFrame;
  if (!frame || frame !== expectedContents.mainFrame || frame.parent) return false;
  return isExpectedLocalFile(frame.url, expectedFile);
}

function isJsonTree(value, depth = 0, budget = { nodes: 0 }) {
  if (++budget.nodes > MAX_TREE_NODES || depth > MAX_TREE_DEPTH) return false;
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'string') return value.length <= MAX_STRING_LENGTH;
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) {
    return value.length <= MAX_ARRAY_LENGTH && value.every(item => isJsonTree(item, depth + 1, budget));
  }
  if (typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;
  const keys = Object.keys(value);
  if (keys.length > MAX_OBJECT_KEYS) return false;
  return keys.every(key => key.length <= 1024 && isJsonTree(value[key], depth + 1, budget));
}

function validateJsonPayload(value, maxBytes = MAX_SAVE_BYTES) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false, reason: 'Payload must be a JSON object.' };
  if (!isJsonTree(value)) return { ok: false, reason: 'Payload contains unsupported or excessively nested data.' };
  try {
    const json = JSON.stringify(value);
    if (Buffer.byteLength(json, 'utf8') > maxBytes) return { ok: false, reason: 'Payload is too large.' };
    return { ok: true, json };
  } catch {
    return { ok: false, reason: 'Payload could not be serialized.' };
  }
}

function isRecord(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function validateSavePayload(value) {
  const base = validateJsonPayload(value);
  if (!base.ok) return base;
  const objects = ['stats', 'settings', 'music', 'restTimer', 'upgrades', 'writingMonth', 'drafts'];
  const arrays = ['ownedOutfits', 'ownedRooms', 'ownedDecorations', 'placedDecorations', 'projects', 'mail', 'claimedGoals', 'seenMoments', 'capsules', 'personalGoals'];
  if (objects.some(key => value[key] != null && !isRecord(value[key]))) return { ok: false, reason: 'Save contains an invalid object field.' };
  if (arrays.some(key => value[key] != null && !Array.isArray(value[key]))) return { ok: false, reason: 'Save contains an invalid list field.' };
  if (value.coins != null && (!Number.isSafeInteger(value.coins) || value.coins < 0 || value.coins > 1_000_000_000_000)) return { ok: false, reason: 'Coin balance must be a valid non-negative integer.' };
  if (value.version != null && (!Number.isSafeInteger(value.version) || value.version < 0)) return { ok: false, reason: 'Save version is invalid.' };
  for (const key of ['ownedOutfits', 'ownedRooms', 'ownedDecorations', 'placedDecorations', 'claimedGoals', 'seenMoments']) {
    if (value[key] && !value[key].every(item => typeof item === 'string')) return { ok: false, reason: `Save field ${key} must contain strings.` };
  }
  for (const key of ['projects', 'mail', 'capsules', 'personalGoals']) {
    if (value[key] && !value[key].every(isRecord)) return { ok: false, reason: `Save field ${key} must contain records.` };
  }
  if (value.activeProject != null && !isRecord(value.activeProject)) return { ok: false, reason: 'Active project must be an object or null.' };
  if (value.freeDraft != null && typeof value.freeDraft !== 'string') return { ok: false, reason: 'Free draft must be text.' };
  for (const key of ['outfit', 'room']) if (value[key] != null && typeof value[key] !== 'string') return { ok: false, reason: `Save field ${key} must be text.` };
  if (value.settings?.globalCounting != null && typeof value.settings.globalCounting !== 'boolean') return { ok: false, reason: 'Counting preference must be true or false.' };
  if (value.settings?.buddyName != null && (typeof value.settings.buddyName !== 'string' || value.settings.buddyName.length > 100)) return { ok: false, reason: 'Buddy name must be short text.' };
  if (value.settings?.buddyPreset != null && typeof value.settings.buddyPreset !== 'string') return { ok: false, reason: 'Buddy character must be text.' };
  if (value.onboardingDone != null && typeof value.onboardingDone !== 'boolean') return { ok: false, reason: 'Setup status must be true or false.' };
  if (value.setupPromptSeen != null && typeof value.setupPromptSeen !== 'boolean') return { ok: false, reason: 'Privacy prompt status must be true or false.' };
  if (value.music) {
    if (value.music.track != null && typeof value.music.track !== 'string') return { ok: false, reason: 'Music track must be text.' };
    if (value.music.volume != null && (!Number.isFinite(value.music.volume) || value.music.volume < 0 || value.music.volume > 1)) return { ok: false, reason: 'Music volume is out of range.' };
    if (value.music.muted != null && typeof value.music.muted !== 'boolean') return { ok: false, reason: 'Music mute setting must be true or false.' };
  }
  if (value.restTimer) {
    if (value.restTimer.phase != null && !['idle', 'working', 'resting', 'overdue'].includes(value.restTimer.phase)) return { ok: false, reason: 'Rest timer phase is invalid.' };
    for (const key of ['workMinutes', 'restMinutes']) if (value.restTimer[key] != null && (!Number.isSafeInteger(value.restTimer[key]) || value.restTimer[key] < 1 || value.restTimer[key] > 1440)) return { ok: false, reason: `Rest timer field ${key} is out of range.` };
    if (value.restTimer.restsTaken != null && (!Number.isSafeInteger(value.restTimer.restsTaken) || value.restTimer.restsTaken < 0 || value.restTimer.restsTaken > 1_000_000_000_000)) return { ok: false, reason: 'Rest count is out of range.' };
    for (const key of ['phaseStartedAt', 'phaseEndsAt', 'overdueSince']) if (value.restTimer[key] != null && typeof value.restTimer[key] !== 'string') return { ok: false, reason: `Rest timer field ${key} must be a date string or null.` };
  }
  if (value.upgrades) for (const item of Object.values(value.upgrades)) if (typeof item !== 'number' || !Number.isSafeInteger(item) || item < 0 || item > 100) return { ok: false, reason: 'Upgrade levels are invalid.' };
  if (value.drafts && Object.values(value.drafts).some(draft => typeof draft !== 'string')) return { ok: false, reason: 'Drafts must contain text.' };
  if (value.stats) {
    for (const [key, item] of Object.entries(value.stats)) {
      if (['dailyWords', 'externalChars', 'externalKeyBalance'].includes(key)) {
        if (!isRecord(item) || Object.values(item).some(number => !Number.isSafeInteger(number) || number < 0 || number > 1_000_000_000_000)) return { ok: false, reason: `Statistics field ${key} is invalid.` };
      } else if (key === 'lastWriteDate') {
        if (item !== null && typeof item !== 'string') return { ok: false, reason: 'Last writing date is invalid.' };
      } else if (typeof item === 'number' && (!Number.isSafeInteger(item) || item < 0 || item > 1_000_000_000_000)) return { ok: false, reason: `Statistics field ${key} is invalid.` };
    }
  }
  const projectRecords = [...(value.projects || []), ...(value.activeProject ? [value.activeProject] : [])];
  for (const project of projectRecords) {
    for (const key of ['goalWords', 'baseCoins', 'scopeReq', 'wordsWritten', 'estimatedWordsWritten', 'keystrokes', 'externalKeystrokes', 'externalBalance', 'earned']) {
      if (project[key] != null && (!Number.isSafeInteger(project[key]) || project[key] < 0 || project[key] > 1_000_000_000_000)) return { ok: false, reason: `Project field ${key} is out of range.` };
    }
    for (const key of ['id', 'templateId', 'name', 'status']) if (project[key] != null && typeof project[key] !== 'string') return { ok: false, reason: `Project field ${key} must be text.` };
    if (project.name?.length > 60) return { ok: false, reason: 'Project names must be 60 characters or fewer.' };
  }
  for (const mail of value.mail || []) {
    for (const [key, limit] of Object.entries({ subject: 500, senderName: 100, body: 20_000, hint: 20_000 })) {
      if (mail[key] != null && (typeof mail[key] !== 'string' || mail[key].length > limit)) return { ok: false, reason: `Mail field ${key} is invalid.` };
    }
  }
  for (const capsule of value.capsules || []) {
    if (capsule.title != null && (typeof capsule.title !== 'string' || capsule.title.length > 80)) return { ok: false, reason: 'Keepsake title is invalid.' };
    if (capsule.note != null && (typeof capsule.note !== 'string' || capsule.note.length > 5000)) return { ok: false, reason: 'Keepsake note is invalid.' };
  }
  for (const goal of value.personalGoals || []) if (goal.name != null && (typeof goal.name !== 'string' || goal.name.length > 60)) return { ok: false, reason: 'Personal goal name is invalid.' };
  return base;
}

function clampMoveDelta(dx, dy, limit = MAX_MOVE_DELTA) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || Math.abs(dx) > limit || Math.abs(dy) > limit) return null;
  return [Math.round(dx), Math.round(dy)];
}

function clampWindowPosition(x, y, width, height, workArea) {
  const minX = workArea.x;
  const minY = workArea.y;
  const maxX = minX + Math.max(0, workArea.width - width);
  const maxY = minY + Math.max(0, workArea.height - height);
  return [Math.min(maxX, Math.max(minX, Math.round(x))), Math.min(maxY, Math.max(minY, Math.round(y)))];
}

module.exports = {
  MAX_SAVE_BYTES,
  isExpectedLocalFile,
  isTrustedSender,
  validateJsonPayload,
  validateSavePayload,
  clampMoveDelta,
  clampWindowPosition,
};
