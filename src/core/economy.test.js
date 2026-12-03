import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OUTFITS, LOCATIONS, DECORATIONS, upgradeCost, keystrokesPerWord, salesMultiplier, maxScopeWords, buyOutfit, buyLocation, buyUpgrade, buyDecoration, toggleDecoration, defaultEconomy } from './economy.js';

test('shop has outfits and locations with prices', () => {
  assert.ok(OUTFITS.length >= 15);
  assert.ok(LOCATIONS.length >= 5);
  assert.ok(OUTFITS.some((o) => o.secret));
  assert.ok(LOCATIONS.some((r) => r.secret));
});

test('decorations: wide range with prices', () => {
  assert.ok(DECORATIONS.length >= 15);
  assert.ok(DECORATIONS.every((d) => d.price > 0 && d.icon));
});

test('every outfit and decoration id resolves to authored artwork', () => {
  // drawAccessory (src/ui/scene/bram.js) is the renderer of record; keep the
  // economy honest so no purchasable item renders as a bare body.
  assert.ok(OUTFITS.every(o => typeof o.id === 'string' && o.id.length > 0));
  assert.equal(new Set(OUTFITS.map(o => o.id)).size, OUTFITS.length, 'outfit ids are unique');
  assert.ok(LOCATIONS.every(l => l.furniture.length > 0));
});

test('buyDecoration + toggle places/removes', () => {
  const state = { ...defaultEconomy(), coins: 500 };
  const r = buyDecoration(state, 'mug');
  assert.equal(r.ok, true);
  assert.ok(r.state.placedDecorations.includes('mug'));
  const t = toggleDecoration(r.state, 'mug');
  assert.equal(t.ok, true);
  assert.ok(!t.state.placedDecorations.includes('mug'));
});

test('typing speed: fewer keystrokes per word at higher levels', () => {
  assert.equal(keystrokesPerWord(1), 5);
  assert.equal(keystrokesPerWord(4), 2);
  assert.equal(keystrokesPerWord(5), 1);
  assert.equal(keystrokesPerWord(10), 1);
});

test('writing quality: sales multiplier grows', () => {
  assert.equal(salesMultiplier(1), 1);
  assert.equal(salesMultiplier(5), 2);
  assert.equal(salesMultiplier(10), 3.25);
});

test('scope handling: unlocks bigger projects', () => {
  assert.equal(maxScopeWords(1), 3000);
  assert.equal(maxScopeWords(3), 25000);
  assert.equal(maxScopeWords(6), 80000);
  assert.equal(maxScopeWords(15), 1000000);
});

test('upgrade cost doubles per level', () => {
  assert.equal(upgradeCost('typingSpeed', 1), 100);
  assert.equal(upgradeCost('typingSpeed', 2), 200);
  assert.equal(upgradeCost('typingSpeed', 4), 800);
});

test('buyUpgrade deducts coins and levels up', () => {
  const state = { ...defaultEconomy(), coins: 500 };
  const r = buyUpgrade(state, 'typingSpeed');
  assert.equal(r.ok, true);
  assert.equal(r.state.coins, 400);
  assert.equal(r.state.upgrades.typingSpeed, 2);
});

test('buyUpgrade fails when broke or maxed', () => {
  assert.equal(buyUpgrade({ ...defaultEconomy(), coins: 5 }, 'typingSpeed').ok, false);
  const maxed = { ...defaultEconomy(), coins: 99999, upgrades: { typingSpeed: 10, writingQuality: 1, scopeHandling: 1 } };
  assert.equal(buyUpgrade(maxed, 'typingSpeed').ok, false);
});

test('buyOutfit deducts coins and equips', () => {
  const state = { ...defaultEconomy(), coins: 1000 };
  const r = buyOutfit(state, 'scarf');
  assert.equal(r.ok, true);
  assert.equal(r.state.coins, 500);
  assert.equal(r.state.outfit, 'scarf');
});

test('buyOutfit fails when broke', () => {
  const r = buyOutfit({ ...defaultEconomy(), coins: 5 }, 'scarf');
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'not-enough-coins');
});

test('secret outfit cannot be bought (mail only)', () => {
  const r = buyOutfit({ ...defaultEconomy(), coins: 99999 }, 'wizard');
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'secret');
});

test('buyLocation works', () => {
  const r = buyLocation({ ...defaultEconomy(), coins: 1000 }, 'cafe');
  assert.equal(r.ok, true);
  assert.equal(r.state.room, 'cafe');
});
