import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countExternal, externalProjectWords } from './globalCount.js';

const base = { dailyWords: {}, externalChars: {}, totalKeystrokes: 0 };
test('counts anonymous presses without storing key content', () => {
  const result = countExternal(base, { keystrokes: 0 }, 12, 0, '2026-11-27');
  assert.equal(result.wordsAdded, 2);
  assert.equal(result.project.externalBalance, 12);
  assert.equal(externalProjectWords(result.project), 2);
  assert.equal(result.stats.dailyWords['2026-11-27'], 2);
  assert.ok(!JSON.stringify(result).includes('keyCode'));
});
test('counts continue without a project, without double counting batches', () => {
  const a = countExternal(base, null, 4, 0, '2026-11-27');
  const b = countExternal(a.stats, null, 2, 0, '2026-11-27');
  assert.equal(a.wordsAdded, 0);
  assert.equal(b.wordsAdded, 1);
  assert.equal(b.stats.dailyWords['2026-11-27'], 1);
});
test('backspace lowers estimated project words but cannot infer selected text', () => {
  const a = countExternal(base, { keystrokes: 0 }, 10, 0, '2026-11-27');
  const b = countExternal(a.stats, a.project, 0, 6, '2026-11-27');
  assert.equal(externalProjectWords(b.project), 0);
  assert.equal(b.stats.dailyWords['2026-11-27'], 2); // daily effort doesn't erase history
});
test('new day starts its own count', () => {
  const a = countExternal(base, null, 9, 0, '2026-11-27');
  const b = countExternal(a.stats, null, 5, 0, '2026-11-28');
  assert.equal(b.stats.dailyWords['2026-11-28'], 1);
  assert.equal(b.stats.dailyWords['2026-11-27'], 1);
});

test('deleting and retyping does not award the same words twice', () => {
  const first=countExternal(base,null,10,0,'2026-11-27');
  const deleted=countExternal(first.stats,null,0,10,'2026-11-27');
  const retyped=countExternal(deleted.stats,null,10,0,'2026-11-27');
  assert.equal(retyped.stats.dailyWords['2026-11-27'],2);
  assert.equal(retyped.wordsAdded,0);
  const more=countExternal(retyped.stats,null,5,0,'2026-11-27');
  assert.equal(more.stats.dailyWords['2026-11-27'],3);
  assert.equal(more.wordsAdded,1);
});
