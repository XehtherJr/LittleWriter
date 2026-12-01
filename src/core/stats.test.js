import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countWords, countCharacters, countCharactersNoSpaces, splitSentences, fleschReadingEase, lexicalDiversity, textStats, repeatedPhrases } from './stats.js';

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

test('word and sentence statistics segment CJK, Korean, Arabic, and Cyrillic text', () => {
  assert.equal(countWords('你好世界'), 2);
  assert.equal(countWords('안녕하세요 세계'), 2);
  assert.equal(countWords('مرحبا بالعالم'), 2);
  assert.equal(countWords('Привет, мир!'), 2);
  assert.equal(splitSentences('日本語の文章です。今日は晴れです。').length, 2);
});

test('Unicode text receives word counts but no misleading English readability score', () => {
  const chinese = textStats('你好世界。');
  assert.equal(chinese.words, 2);
  assert.equal(chinese.readingEase, null);
  assert.equal(chinese.gradeLevel, null);
  assert.equal(fleschReadingEase('café, déjà vu.'), null);
  assert.equal(fleschReadingEase('The cat sat. It was happy.') > 0, true);
});

test('character counts use grapheme clusters and Unicode whitespace', () => {
  assert.equal(countCharacters('👩‍💻é'), 2);
  assert.equal(countCharactersNoSpaces('👩‍💻 é'), 2);
});

test('repeated phrase detection supports non-Latin scripts', () => {
  assert.deepEqual(repeatedPhrases('猫 が 好き 猫 が 好き 猫 が 好き', 3, 3)[0], { phrase: '猫 が 好き', count: 3 });
});
