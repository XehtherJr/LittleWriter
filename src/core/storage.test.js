import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave, migrate, serialize, deserialize, recordWriteDay } from './storage.js';

test('defaultSave has starter outfit and room', () => {
  const s = defaultSave();
  assert.equal(s.outfit, 'hoodie');
  assert.equal(s.room, 'nook');
  assert.equal(s.coins, 0);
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

test('migrate fills missing fields', () => {
  const m = migrate({ coins: 50 });
  assert.equal(m.coins, 50);
  assert.ok(m.stats);
  assert.ok(m.settings);
});
