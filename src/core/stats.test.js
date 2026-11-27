import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countWords, splitSentences, fleschReadingEase, lexicalDiversity, textStats, repeatedPhrases } from './stats.js';

test('countWords handles empty and punctuation', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('Hello, world!'), 2);
  assert.equal(countWords("don't stop"), 2);
});

test('splitSentences splits on . ! ?', () => {
  assert.deepEqual(splitSentences('Hi there. How are you? Great!'), ['Hi there.', 'How are you?', 'Great!']);
});

test('fleschReadingEase: simple text scores higher than dense text', () => {
  const simple = 'The cat sat. It was happy.';
  const dense = 'The utilization of antidisestablishmentarianism necessitates comprehensive conceptualization.';
  assert.ok(fleschReadingEase(simple) > fleschReadingEase(dense));
});

test('lexicalDiversity: repeated words score low', () => {
  assert.ok(lexicalDiversity('cat cat cat cat') < lexicalDiversity('cat dog bird fish tree rock sun moon star cloud'));
});

test('textStats returns full snapshot', () => {
  const s = textStats('Hello world. This is a test.');
  assert.equal(s.words, 6);
  assert.equal(s.sentences, 2);
  assert.ok('readingEase' in s);
});

test('repeatedPhrases finds repeats', () => {
  const reps = repeatedPhrases('the cat sat on the cat sat on the cat sat', 3, 3);
  assert.ok(reps.length >= 1);
  assert.equal(reps[0].phrase, 'the cat sat');
});
