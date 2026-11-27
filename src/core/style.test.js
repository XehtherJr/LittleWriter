import { test } from 'node:test';
import assert from 'node:assert/strict';
import { profileVibe, suggestClarity, rewordForVibe } from './style.js';

test('profileVibe detects formal vs casual', () => {
  const formal = profileVibe('Furthermore, therefore we conclude. Nevertheless, the data indicate success.');
  const casual = profileVibe('Yeah, gonna be cool. Wanna go? Kinda awesome stuff.');
  assert.ok(formal.formality > casual.formality);
  assert.equal(formal.vibeLabel, 'Formal');
});

test('profileVibe counts passive voice', () => {
  const v = profileVibe('The cake was baked by Mary. The door was closed by John.');
  assert.ok(v.passiveCount >= 2);
});

test('suggestClarity flags long sentences', () => {
  const long = 'This is a very long sentence that keeps going and going with many clauses and commas and more words to make it exceed twenty eight words easily for testing purposes here.';
  const s = suggestClarity(long);
  assert.ok(s.some((x) => x.kind === 'split'));
});

test('suggestClarity flags filler', () => {
  const s = suggestClarity('This is very really just actually basically literally quite rather pretty very really just actually basically literally quite rather pretty.');
  assert.ok(s.some((x) => x.kind === 'filler'));
});

test('rewordForVibe shorter removes filler', () => {
  const r = rewordForVibe('This is very really just good.', 'shorter');
  assert.ok(!/\bvery\b/i.test(r.text));
  assert.ok(r.swaps.length >= 1);
});

test('rewordForVibe formal swaps synonyms', () => {
  const r = rewordForVibe('The big cat is good.', 'formal');
  assert.ok(r.text.length > 0);
  // At least one swap expected for common words
  assert.ok(r.swaps.length >= 1);
});

test('empty text is safe', () => {
  assert.deepEqual(suggestClarity(''), []);
  assert.equal(rewordForVibe('', 'formal').text, '');
});
