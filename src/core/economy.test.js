import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OUTFITS, ROOMS, addXp, buyOutfit, buyRoom, defaultEconomy } from './economy.js';

test('shop has outfits and rooms with prices', () => {
  assert.ok(OUTFITS.length >= 6);
  assert.ok(ROOMS.length >= 5);
  assert.ok(OUTFITS.some((o) => o.secret));
  assert.ok(ROOMS.some((r) => r.secret));
});

test('addXp levels up', () => {
  let skills = defaultEconomy().skills;
  skills = addXp(skills, 'focus', 40); // level 1→2 needs 40
  assert.equal(skills.focus.level, 2);
});

test('buyOutfit deducts coins and equips', () => {
  const state = { ...defaultEconomy(), coins: 100 };
  const r = buyOutfit(state, 'scarf'); // 40
  assert.equal(r.ok, true);
  assert.equal(r.state.coins, 60);
  assert.equal(r.state.outfit, 'scarf');
});

test('buyOutfit fails when broke', () => {
  const state = { ...defaultEconomy(), coins: 5 };
  const r = buyOutfit(state, 'scarf');
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'not-enough-coins');
});

test('buyRoom works', () => {
  const state = { ...defaultEconomy(), coins: 200 };
  const r = buyRoom(state, 'cafe'); // 120
  assert.equal(r.ok, true);
  assert.equal(r.state.room, 'cafe');
});
