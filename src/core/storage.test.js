import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaultSave, migrate, migrateWithReport, serialize, deserialize, recordWriteDay, todayKey, SCHEMA_VERSION } from './storage.js';
const fixture = name => JSON.parse(readFileSync(new URL(`./fixtures/saves/${name}.json`, import.meta.url), 'utf8'));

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

test('migrate v1 (skills) → current schema with ordered legacy migrations', () => {
  const v1 = { version: 1, coins: 50, skills: { focus: { level: 3, xp: 10 } }, stats: { totalWords: 100 } };
  const m = migrate(v1);
  assert.equal(m.coins, 50);
  assert.equal(m.stats.totalWords, 0);
  assert.equal(m.stats.totalEstimatedWords, 100);
  assert.deepEqual(m.upgrades, { typingSpeed: 1, writingQuality: 1, scopeHandling: 1 });
  assert.equal(m.version, SCHEMA_VERSION);
  assert.equal(m.settings.globalCounting, true);
});

test('historical v3 fixture migrates raw balances and repairs incomplete nested upgrade state', () => {
  const result = migrateWithReport(fixture('v3'));
  assert.equal(result.save.version, 6);
  assert.equal(result.save.coins, 42);
  assert.equal(result.save.upgrades.typingSpeed, 3);
  assert.equal(result.save.upgrades.writingQuality, 1);
  assert.equal(result.save.restTimer.restMinutes, 5);
  assert.deepEqual(result.save.stats.externalKeyBalance, { '2026-11-29': 19 });
  assert.equal('externalChars' in result.save.stats, false);
  assert.equal(result.save.settings.globalCounting, true);
  assert.deepEqual(result.migrationsApplied, ['v3 → v4', 'v4 → v5', 'v5 → v6']);
});

test('historical v4 fixture returns repair paths and preserves explicit opt-out', () => {
  const result = migrateWithReport(fixture('v4'));
  assert.equal(result.save.version, 6);
  assert.equal(result.save.settings.globalCounting, false);
  assert.equal(result.save.settings.highContrast, false);
  assert.equal(result.save.upgrades.writingQuality, 1);
  assert.equal(result.save.music.volume, 0.5);
  assert.equal(result.save.stats.totalWords, 0);
  assert.equal(result.save.stats.totalEstimatedWords, 50);
  assert.equal(result.save.projects[0].wordsWritten, 0);
  assert.equal(result.save.projects[0].estimatedWordsWritten, 750);
  assert.ok(result.repairedFields.includes('settings.highContrast'));
  assert.ok(result.repairedFields.includes('music.volume'));
  assert.ok(result.migrationsApplied.includes('v4 → v5'));
});

test('nested objects with wrong types are repaired instead of shallow-merged', () => {
  const result = migrateWithReport({ version: 5, upgrades: { typingSpeed: 3 }, settings: 'broken', music: [], stats: { dailyWords: 'broken' } });
  assert.deepEqual(result.save.upgrades, { typingSpeed: 3, writingQuality: 1, scopeHandling: 1 });
  assert.equal(result.save.settings.buddyName, 'Buddy');
  assert.equal(result.save.music.volume, 0.5);
  assert.deepEqual(result.save.stats.dailyWords, {});
  assert.ok(result.repairedFields.includes('settings'));
  assert.ok(result.repairedFields.includes('music'));
  assert.ok(result.repairedFields.includes('stats.dailyWords'));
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

test('fresh saves stay off until onboarding records the disclosed choice; v4 preferences survive migration', () => {
  assert.equal(defaultSave().settings.globalCounting, false);
  const saved = defaultSave();
  saved.settings.globalCounting = false;
  assert.equal(deserialize(serialize(saved)).settings.globalCounting, false);
  assert.equal(migrate({ version: 3, settings: { globalCounting: false } }).settings.globalCounting, true);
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

test('setup completion is distinct from the existence of a save', () => {
  const fresh = defaultSave();
  assert.equal(fresh.onboardingDone, false);
  assert.equal(fresh.setupPromptSeen, false);

  // An existing save keeps its progress, but an inherited default-on counting
  // preference must be confirmed once before the helper may start.
  const legacy = migrate({ version: 5, settings: { globalCounting: true, buddyName: 'Pip' }, coins: 77 });
  assert.equal(legacy.onboardingDone, true);
  assert.equal(legacy.setupPromptSeen, false);
  assert.equal(legacy.settings.globalCounting, true);
  assert.equal(legacy.coins, 77);
  assert.equal(legacy.settings.buddyName, 'Pip');

  const seen = migrate({ version: 6, setupPromptSeen: true, settings: { globalCounting: true } });
  assert.equal(seen.setupPromptSeen, true);
  assert.equal(seen.settings.globalCounting, true);
});

test('new saves support the Storyteller identity without disturbing classic presets', () => {
  const save = defaultSave();
  save.settings.buddyPreset = 'juniper';
  assert.equal(deserialize(serialize(save)).settings.buddyPreset, 'juniper');
  for (const preset of ['writer', 'cat', 'robot', 'ghost', 'frog']) {
    save.settings.buddyPreset = preset;
    assert.equal(deserialize(serialize(save)).settings.buddyPreset, preset);
  }
});
