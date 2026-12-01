/**
 * Unicode-aware text statistics. Word and sentence boundaries use ICU's
 * locale-aware segmenter; English-only readability formulas opt out for text
 * containing non-ASCII letters rather than returning misleading scores.
 */
const wordSegmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined, { granularity: 'word' }) : null;
const sentenceSegmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined, { granularity: 'sentence' }) : null;
const graphemeSegmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const FALLBACK_WORDS = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;

export function tokenizeWords(text) {
  const input = String(text || '');
  if (wordSegmenter) return [...wordSegmenter.segment(input)].filter(part => part.isWordLike).map(part => part.segment);
  return input.match(FALLBACK_WORDS) || [];
}

function isEnglishSyllableText(text) {
  const letters = String(text || '').match(/\p{L}/gu) || [];
  return letters.length > 0 && letters.every(letter => /^[A-Za-z]$/.test(letter));
}

export function countWords(text) {
  return tokenizeWords(text).length;
}

export function countCharacters(text) {
  const input = String(text || '');
  if (graphemeSegmenter) return [...graphemeSegmenter.segment(input)].length;
  return [...input].length;
}

export function countCharactersNoSpaces(text) {
  const input = String(text || '');
  if (graphemeSegmenter) return [...graphemeSegmenter.segment(input)].filter(part => !/^\s+$/u.test(part.segment)).length;
  return [...input].filter(char => !/\s/u.test(char)).length;
}

export function splitSentences(text) {
  if (!text) return [];
  const input = String(text).trim();
  if (!input) return [];
  if (sentenceSegmenter) return [...sentenceSegmenter.segment(input)].map(part => part.segment.trim()).filter(Boolean);
  const parts = input.match(/[^.!?؟。！？]+[.!?؟。！？]+["'’”」』]?|\S[^.!?؟。！？]*$/gu);
  return (parts || []).map(sentence => sentence.trim()).filter(Boolean);
}

export function countSentences(text) {
  return splitSentences(text).length;
}

export function countParagraphs(text) {
  if (!text) return 0;
  return String(text).split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).length;
}

/** Rough English syllable counter (vowel-group heuristic). */
export function countSyllables(word) {
  const w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  let count = 0;
  let prevVowel = false;
  for (const ch of w) {
    const isVowel = 'aeiouy'.includes(ch);
    if (isVowel && !prevVowel) count++;
    prevVowel = isVowel;
  }
  if (w.endsWith('e') && count > 1) count--;
  if (w.endsWith('le') && w.length > 2 && !'aeiouy'.includes(w[w.length - 3])) count++;
  return Math.max(1, count);
}

export function avgSentenceLength(text) {
  const sentences = countSentences(text);
  if (!sentences) return 0;
  return countWords(text) / sentences;
}

/** Flesch Reading Ease is an English formula. Non-English text returns null. */
export function fleschReadingEase(text) {
  const words = countWords(text);
  const sentences = countSentences(text);
  if (!words || !sentences) return 0;
  if (!isEnglishSyllableText(text)) return null;
  const syllables = tokenizeWords(text).reduce((sum, word) => sum + countSyllables(word), 0);
  const score = 206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words);
  return Math.round(Math.max(0, Math.min(100, score)) * 10) / 10;
}

/** Flesch-Kincaid Grade Level is an English formula. Non-English returns null. */
export function fleschKincaidGrade(text) {
  const words = countWords(text);
  const sentences = countSentences(text);
  if (!words || !sentences) return 0;
  if (!isEnglishSyllableText(text)) return null;
  const syllables = tokenizeWords(text).reduce((sum, word) => sum + countSyllables(word), 0);
  const grade = 0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59;
  return Math.round(Math.max(0, grade) * 10) / 10;
}

/** Type-token ratio (lexical diversity, 0-1), based on language-aware words. */
export function lexicalDiversity(text) {
  const words = tokenizeWords(text).map(word => word.toLocaleLowerCase());
  if (!words.length) return 0;
  return new Set(words).size / words.length;
}

/** Reading time at ~200 words/minute. Returns seconds. */
export function readingTimeSeconds(text, wpm = 200) {
  const rate = Number.isFinite(wpm) && wpm > 0 ? wpm : 200;
  return Math.round((countWords(text) / rate) * 60);
}

export function formatReadingTime(seconds) {
  if (!seconds) return '0 sec';
  if (seconds < 60) return `${seconds} sec`;
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return remaining ? `${minutes} min ${remaining} sec` : `${minutes} min`;
}

/** Words-per-minute between two snapshots. */
export function wpmBetween(wordsBefore, wordsAfter, secondsElapsed) {
  if (!secondsElapsed || secondsElapsed <= 0) return 0;
  return Math.max(0, Math.round(((wordsAfter - wordsBefore) / secondsElapsed) * 60));
}

/** Full statistics snapshot for a writing-analysis UI. */
export function textStats(text) {
  const input = String(text || '');
  return {
    words: countWords(input),
    characters: countCharacters(input),
    charactersNoSpaces: countCharactersNoSpaces(input),
    sentences: countSentences(input),
    paragraphs: countParagraphs(input),
    avgSentenceLength: Math.round(avgSentenceLength(input) * 10) / 10,
    readingEase: fleschReadingEase(input),
    gradeLevel: fleschKincaidGrade(input),
    lexicalDiversity: Math.round(lexicalDiversity(input) * 100) / 100,
    readingTime: formatReadingTime(readingTimeSeconds(input)),
  };
}

/** Find repeated n-grams in any script. */
export function repeatedPhrases(text, n = 3, minCount = 3) {
  const width = Number.isInteger(n) && n > 0 ? Math.min(n, 100) : 3;
  const threshold = Number.isInteger(minCount) && minCount > 0 ? minCount : 3;
  const words = tokenizeWords(text).map(word => word.toLocaleLowerCase());
  const counts = new Map();
  for (let i = 0; i <= words.length - width; i++) {
    const phrase = words.slice(i, i + width).join(' ');
    counts.set(phrase, (counts.get(phrase) || 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= threshold)
    .map(([phrase, count]) => ({ phrase, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}
