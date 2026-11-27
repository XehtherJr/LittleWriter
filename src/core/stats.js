/**
 * stats.js — pure text statistics. No DOM, no network, no AI.
 * Browser-executable and Node-executable (see FretHub-style modular design).
 * All functions are deterministic and unit-tested.
 */

export function countWords(text) {
  if (!text) return 0;
  const m = String(text).match(/[A-Za-z0-9']+/g);
  return m ? m.length : 0;
}

export function countCharacters(text) {
  return text ? String(text).length : 0;
}

export function countCharactersNoSpaces(text) {
  return text ? String(text).replace(/\s/g, '').length : 0;
}

export function splitSentences(text) {
  if (!text) return [];
  const parts = String(text).match(/[^.!?]+[.!?]+["']?|\S[^.!?]*$/g);
  return (parts || []).map((s) => s.trim()).filter(Boolean);
}

export function countSentences(text) {
  return splitSentences(text).length;
}

export function countParagraphs(text) {
  if (!text) return 0;
  return String(text).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).length;
}

/** Rough syllable counter (vowel-group heuristic). */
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
  const s = countSentences(text);
  if (!s) return 0;
  return countWords(text) / s;
}

/** Flesch Reading Ease (0-100, higher = easier). */
export function fleschReadingEase(text) {
  const words = countWords(text);
  const sentences = countSentences(text);
  if (!words || !sentences) return 0;
  const syllables = (String(text).match(/[A-Za-z0-9']+/g) || []).reduce((a, w) => a + countSyllables(w), 0);
  const asl = words / sentences;
  const asw = syllables / words;
  const score = 206.835 - 1.015 * asl - 84.6 * asw;
  return Math.round(Math.max(0, Math.min(100, score)) * 10) / 10;
}

/** Flesch-Kincaid Grade Level. */
export function fleschKincaidGrade(text) {
  const words = countWords(text);
  const sentences = countSentences(text);
  if (!words || !sentences) return 0;
  const syllables = (String(text).match(/[A-Za-z0-9']+/g) || []).reduce((a, w) => a + countSyllables(w), 0);
  const asl = words / sentences;
  const asw = syllables / words;
  const grade = 0.39 * asl + 11.8 * asw - 15.59;
  return Math.round(Math.max(0, grade) * 10) / 10;
}

/** Type-token ratio (lexical diversity, 0-1). */
export function lexicalDiversity(text) {
  const words = (String(text || '').toLowerCase().match(/[a-z']+/g) || []);
  if (!words.length) return 0;
  return new Set(words).size / words.length;
}

/** Reading time at ~200 wpm. Returns seconds. */
export function readingTimeSeconds(text, wpm = 200) {
  return Math.round((countWords(text) / wpm) * 60);
}

export function formatReadingTime(seconds) {
  if (!seconds) return '0 sec';
  if (seconds < 60) return `${seconds} sec`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m} min ${s} sec` : `${m} min`;
}

/** Words-per-minute between two snapshots. */
export function wpmBetween(wordsBefore, wordsAfter, secondsElapsed) {
  if (!secondsElapsed || secondsElapsed <= 0) return 0;
  return Math.max(0, Math.round(((wordsAfter - wordsBefore) / secondsElapsed) * 60));
}

/**
 * Full stats snapshot for the editor HUD.
 */
export function textStats(text) {
  const t = String(text || '');
  return {
    words: countWords(t),
    characters: countCharacters(t),
    charactersNoSpaces: countCharactersNoSpaces(t),
    sentences: countSentences(t),
    paragraphs: countParagraphs(t),
    avgSentenceLength: Math.round(avgSentenceLength(t) * 10) / 10,
    readingEase: fleschReadingEase(t),
    gradeLevel: fleschKincaidGrade(t),
    lexicalDiversity: Math.round(lexicalDiversity(t) * 100) / 100,
    readingTime: formatReadingTime(readingTimeSeconds(t)),
  };
}

/** Find repeated n-grams (e.g. same 3-word phrase 3+ times) — clarity helper. */
export function repeatedPhrases(text, n = 3, minCount = 3) {
  const words = (String(text || '').toLowerCase().match(/[a-z']+/g) || []);
  const counts = new Map();
  for (let i = 0; i <= words.length - n; i++) {
    const phrase = words.slice(i, i + n).join(' ');
    counts.set(phrase, (counts.get(phrase) || 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, c]) => c >= minCount)
    .map(([phrase, count]) => ({ phrase, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}
