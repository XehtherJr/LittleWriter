import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCapsule, isReady, openCapsule, pendingCount, lifetimeWords } from './timeCapsule.js';
import { defaultSave, migrate, serialize, deserialize } from './storage.js';

const now = new Date(2026, 10, 27, 12);
const dateNote = () => createCapsule({ title: 'Remember', note: '<a thought>', kind: 'date', unlockDate: '2026-12-02' }, {}, now, 'date-1');

test('date seal opens only on the selected local day', () => {
  const c = dateNote();
  assert.equal(isReady(c, {}, new Date(2026, 11, 1, 23)), false);
  assert.equal(openCapsule(c, {}, new Date(2026, 11, 1, 23)), null);
  assert.equal(isReady(c, {}, new Date(2026, 11, 2, 0)), true);
  assert.ok(openCapsule(c, {}, new Date(2026, 11, 2, 0)).openedAt);
});

test('word seal tracks words written after creation, not past work', () => {
  const c = createCapsule({ title: 'Future', note: 'Keep writing.', kind: 'words', wordTarget: 150 }, { '2026-11-27': 300 }, now, 'word-1');
  assert.equal(c.unlockWords, 450);
  assert.equal(isReady(c, { '2026-11-27': 449 }, now), false);
  assert.equal(isReady(c, { '2026-11-27': 450 }, now), true);
  assert.equal(lifetimeWords({ a: 1, b: -10, c: 4 }), 5);
});

test('pending count excludes read letters, opening is idempotent', () => {
  const c = dateNote();
  const day = new Date(2026, 11, 3);
  assert.equal(pendingCount([c], {}, day), 1);
  const opened = openCapsule(c, {}, day);
  assert.equal(openCapsule(opened, {}, day).openedAt, opened.openedAt);
  assert.equal(pendingCount([opened], {}, day), 0);
});

test('invalid notes, dates, and targets are rejected', () => {
  assert.throws(() => createCapsule({ title: 'A', note: '', kind: 'date', unlockDate: '2026-12-01' }, {}, now, 'a'));
  assert.throws(() => createCapsule({ title: 'A', note: 'Hi', kind: 'date', unlockDate: '2026-11-27' }, {}, now, 'a'));
  assert.throws(() => createCapsule({ title: 'A', note: 'Hi', kind: 'words', wordTarget: 0 }, {}, now, 'a'));
});

test('older saves migrate and capsules survive serialization', () => {
  assert.deepEqual(migrate({ version: 3 }).capsules, []);
  const save = defaultSave();
  save.capsules.push(dateNote());
  assert.deepEqual(deserialize(serialize(save)).capsules, save.capsules);
});
