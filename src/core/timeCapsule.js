/** Private notes for a future writing day. A seal is a UI promise, not encryption. */
export function lifetimeWords(dailyWords = {}) {
  return Object.values(dailyWords).reduce((total, n) => total + (Number.isFinite(n) && n > 0 ? n : 0), 0);
}

/** Date-only local calendar comparison avoids UTC shifting a user's chosen day. */
export function localDay(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createCapsule({ title, note, kind, unlockDate, wordTarget }, dailyWords = {}, now = new Date(), id = globalThis.crypto?.randomUUID?.()) {
  const text = String(note || '').trim();
  const heading = String(title || '').trim();
  if (!heading || !text) throw new Error('Add a title and a note first.');
  if (heading.length > 80 || text.length > 5000) throw new Error('Title or note is too long.');
  if (!id) throw new Error('Could not create an ID. Please try again.');
  if (kind === 'date') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(unlockDate) || !Number.isFinite(Date.parse(`${unlockDate}T00:00:00Z`)) || new Date(`${unlockDate}T00:00:00Z`).toISOString().slice(0, 10) !== unlockDate || unlockDate <= localDay(now)) {
      throw new Error('Choose a future calendar day.');
    }
  } else if (kind === 'words') {
    if (!Number.isSafeInteger(wordTarget) || wordTarget < 1 || wordTarget > 1000000) throw new Error('Choose 1–1,000,000 more words.');
  } else throw new Error('Choose a date or a word milestone.');
  return {
    id, title: heading, note: text, kind,
    createdAt: now.toISOString(),
    unlockDate: kind === 'date' ? unlockDate : null,
    unlockWords: kind === 'words' ? lifetimeWords(dailyWords) + wordTarget : null,
    openedAt: null,
  };
}

export function isReady(capsule, dailyWords = {}, now = new Date()) {
  if (capsule.openedAt) return true;
  return capsule.kind === 'date'
    ? localDay(now) >= capsule.unlockDate
    : capsule.kind === 'words' && lifetimeWords(dailyWords) >= capsule.unlockWords;
}

export function pendingCount(capsules = [], dailyWords = {}, now = new Date()) {
  return capsules.filter(c => !c.openedAt && isReady(c, dailyWords, now)).length;
}

export function openCapsule(capsule, dailyWords = {}, now = new Date()) {
  if (!isReady(capsule, dailyWords, now)) return null;
  return capsule.openedAt ? capsule : { ...capsule, openedAt: now.toISOString() };
}
