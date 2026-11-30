import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave, migrate, serialize, deserialize, recordWriteDay, todayKey } from './storage.js';

test('defaultSave has starter outfit, location, upgrades', () => {
  const s = defaultSave();
  assert.equal(s.outfit, 'hoodie');
  assert.equal(s.room, 'nook');
  assert.equal(s.coins, 0);
  assert.deepEqual(s.upgrades, { typingSpeed: 1, writingQuality: 1, scopeHandling: 1 });
});

test('serialize/deserialize round-trips', () => {
  const s = defaultSave();
  s.coins = 123;
  const back = deserialize(serialize(s));
  assert.equal(back.coins, 123);
});

test('deserialize bad JSON returns defaults', () => {
  const s = deserialize('not json{{{');
  assert.equal(s.outfit, 'hoodie');
});

test('migrate v1 (skills) → v4 (upgrades without activating counting)', () => {
  const v1 = { version: 1, coins: 50, skills: { focus: { level: 3, xp: 10 } }, stats: { totalWords: 100 } };
  const m = migrate(v1);
  assert.equal(m.coins, 50);
  assert.equal(m.stats.totalWords, 100);
  assert.deepEqual(m.upgrades, { typingSpeed: 1, writingQuality: 1, scopeHandling: 1 });
  assert.equal(m.version, 4);
  assert.equal(m.settings.globalCounting, false);
  assert.equal(m.setupPromptSeen, false);
});

test('recordWriteDay builds streaks', () => {
  let stats = defaultSave().stats;
  stats = recordWriteDay(stats, new Date('2026-01-01T12:00:00Z'));
  assert.equal(stats.currentStreak, 1);
  stats = recordWriteDay(stats, new Date('2026-01-02T12:00:00Z'));
  assert.equal(stats.currentStreak, 2);
  assert.equal(stats.bestStreak, 2);
  // Gap resets streak
  stats = recordWriteDay(stats, new Date('2026-01-05T12:00:00Z'));
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.bestStreak, 2);
});

test('new saves count automatically; v4 opt-out survives migration', () => {
  assert.equal(defaultSave().settings.globalCounting, true);
  const saved = defaultSave();
  saved.settings.globalCounting = false;
  assert.equal(deserialize(serialize(saved)).settings.globalCounting, false);
  assert.equal(migrate({ version: 3, settings: { globalCounting: false } }).settings.globalCounting, false);
  assert.equal(migrate({ version: 3, settings: { globalCounting: true }, setupPromptSeen: true }).setupPromptSeen, false);
});

test('writing day uses local calendar, including DST-adjacent midnights', () => {
  assert.equal(todayKey(new Date(2026, 2, 8, 0, 30)), '2026-03-08');
  const after = new Date(2026, 2, 9, 0, 30);
  const before = new Date(2026, 2, 8, 23, 30);
  const first = recordWriteDay(defaultSave().stats, before);
  assert.equal(recordWriteDay(first, after).currentStreak, 2);
});

test('fresh saves offer buddy setup, migrated saves never reset the chosen buddy', () => {
  assert.equal(defaultSave().onboardingDone, false);
  const previous = migrate({ version: 4, settings: { buddyName: 'Pip' }, outfit: 'scarf' });
  assert.equal(previous.onboardingDone, true);
  assert.equal(previous.settings.buddyName, 'Pip');
  assert.equal(previous.outfit, 'scarf');
  const finished = defaultSave();
  finished.onboardingDone = true;
  assert.equal(migrate(finished).onboardingDone, true);
});

test('upgraded saves see setup once without silently overriding an intentional pause', () => {
  const upgraded = migrate({ version: 4, onboardingDone: true, settings: { buddyName: 'Pip', globalCounting: false }, room: 'cafe' });
  assert.equal(upgraded.setupPromptSeen, false);
  assert.equal(upgraded.settings.buddyName, 'Pip');
  assert.equal(upgraded.settings.globalCounting, false);
  assert.equal(upgraded.room, 'cafe');
  upgraded.setupPromptSeen = true;
  assert.equal(migrate(upgraded).setupPromptSeen, true);
});
