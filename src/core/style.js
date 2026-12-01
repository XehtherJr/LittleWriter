/**
 * style.js — vibe profiler + clarity suggestions. NO AI, NO training data.
 * Pure lexicon + statistics. "Vibe" = measurable style: sentence length,
 * formality, person, passive voice, filler, readability.
 */

import { countWords, tokenizeWords, splitSentences, fleschReadingEase, lexicalDiversity, repeatedPhrases } from './stats.js';
import { localSynonyms } from './thesaurus.js';

const FORMAL_WORDS = new Set(['furthermore', 'moreover', 'consequently', 'therefore', 'nevertheless', 'nonetheless', 'hence', 'thus', 'accordingly', 'specifically', 'particularly', 'regarding', 'concerning', 'pursuant', 'hereby', 'whereas', 'whereby', 'henceforth', 'undoubtedly', 'presumably', 'allegedly', 'respectively', 'approximately', 'utilize', 'utilise', 'facilitate', 'implement', 'demonstrate', 'indicate', 'suggest', 'obtain', 'require', 'sufficient', 'numerous', 'substantial', 'significant', 'considerable', 'prior', 'subsequent', 'initial', 'final', 'overall', 'furthermore', 'however', 'therefore', 'thus', 'hence', 'moreover', 'nevertheless', 'nonetheless', 'consequently', 'accordingly', 'specifically', 'particularly', 'regarding', 'concerning', 'pursuant', 'hereby', 'whereas', 'whereby', 'henceforth', 'undoubtedly', 'presumably', 'allegedly', 'respectively', 'approximately', 'utilize', 'facilitate', 'implement', 'demonstrate', 'indicate', 'obtain', 'require', 'sufficient', 'numerous', 'substantial', 'significant', 'considerable', 'prior', 'subsequent', 'initial', 'final', 'overall', 'furthermore', 'however', 'therefore', 'thus', 'hence', 'moreover', 'nevertheless', 'nonetheless', 'consequently', 'accordingly', 'specifically', 'particularly', 'regarding', 'concerning', 'pursuant', 'hereby', 'whereas', 'whereby', 'henceforth', 'undoubtedly', 'presumably', 'allegedly', 'respectively', 'approximately', 'utilize', 'facilitate', 'implement', 'demonstrate', 'indicate', 'obtain', 'require', 'sufficient', 'numerous', 'substantial', 'significant', 'considerable', 'prior', 'subsequent', 'initial', 'final', 'overall']);
const CASUAL_WORDS = new Set(['yeah', 'yep', 'nope', 'gonna', 'wanna', 'gotta', 'kinda', 'sorta', 'dunno', 'huh', 'wow', 'cool', 'awesome', 'stuff', 'things', 'like', 'just', 'really', 'very', 'super', 'totally', 'literally', 'basically', 'actually', 'pretty', 'quite', 'rather', 'kinda', 'sorta', 'gonna', 'wanna', 'gotta', 'yeah', 'yep', 'nope', 'huh', 'wow', 'cool', 'awesome', 'stuff', 'things', 'like', 'just', 'really', 'very', 'super', 'totally', 'literally', 'basically', 'actually', 'pretty', 'quite', 'rather', 'kinda', 'sorta', 'gonna', 'wanna', 'gotta', 'yeah', 'yep', 'nope', 'huh', 'wow', 'cool', 'awesome', 'stuff', 'things', 'like', 'just', 'really', 'very', 'super', 'totally', 'literally', 'basically', 'actually', 'pretty', 'quite', 'rather']);
const FILLER = ['very', 'really', 'just', 'actually', 'basically', 'literally', 'quite', 'rather', 'pretty', 'sort of', 'kind of', 'a lot', 'stuff', 'things', 'whatever', 'anyway', 'anyways', 'in order to', 'due to the fact that', 'at the end of the day', 'in my opinion', 'I think that', 'I believe that', 'it is important to note that', 'it should be noted that', 'as a matter of fact', 'needless to say'];
const PASSIVE_HINTS = [/\b(is|are|was|were|be|been|being)\s+\w+ed\b/gi, /\bby\s+(the|a|an|my|your|his|her|their|our)\b/gi];

/** Profile the vibe of a piece of writing. */
export function profileVibe(text) {
  const t = String(text || '');
  const words = tokenizeWords(t).map(word => word.toLocaleLowerCase());
  const total = Math.max(1, words.length);
  const formal = words.filter((w) => FORMAL_WORDS.has(w)).length;
  const casual = words.filter((w) => CASUAL_WORDS.has(w)).length;
  const firstPerson = words.filter((w) => ['i', 'me', 'my', 'mine', 'we', 'us', 'our', 'ours'].includes(w)).length;
  const secondPerson = words.filter((w) => ['you', 'your', 'yours'].includes(w)).length;
  const sentences = splitSentences(t);
  const avgLen = sentences.length ? words.length / sentences.length : 0;
  const questions = (t.match(/\?/g) || []).length;
  const exclamations = (t.match(/!/g) || []).length;
  const avgWordLen = words.length ? words.reduce((a, w) => a + w.length, 0) / words.length : 0;

  // Passive heuristic: "be + past participle" count
  let passive = 0;
  const passiveRe = /\b(is|are|was|were|be|been|being|am)\s+(\w+ed|written|taken|given|seen|done|made|built|shown|known|found|thought|brought|begun|chosen|driven|fallen|forgotten|frozen|hidden|ridden|spoken|stolen|sworn|torn|woken|worn)\b/gi;
  let pm;
  while ((pm = passiveRe.exec(t))) passive++;

  const formality = Math.round(((formal - casual) / total) * 100) / 100; // -1..1
  const vibeLabel = formality > 0.04 ? 'Formal' : formality < -0.04 ? 'Casual' : 'Balanced';
  const pace = avgLen > 22 ? 'Slow, winding' : avgLen > 14 ? 'Steady' : avgLen > 8 ? 'Brisk' : 'Punchy';
  return {
    words: words.length,
    sentences: sentences.length,
    avgSentenceLength: Math.round(avgLen * 10) / 10,
    avgWordLength: Math.round(avgWordLen * 10) / 10,
    formality, // -1 casual .. +1 formal
    vibeLabel,
    pace,
    firstPersonRatio: Math.round((firstPerson / total) * 100) / 100,
    secondPersonRatio: Math.round((secondPerson / total) * 100) / 100,
    passiveCount: passive,
    passiveRatio: Math.round((passive / Math.max(1, sentences.length)) * 100) / 100,
    fillerCount: FILLER.reduce((n, f) => n + (t.toLowerCase().split(f).length - 1), 0),
    questionCount: questions,
    exclamationCount: exclamations,
    readingEase: fleschReadingEase(t),
    lexicalDiversity: Math.round(lexicalDiversity(t) * 100) / 100,
  };
}

/**
 * Serendipitous clarity suggestions — picks a few actionable items.
 * Deterministic given the same text (no randomness needed for tests;
 * UI can rotate which suggestion is highlighted).
 */
export function suggestClarity(text) {
  const t = String(text || '');
  const out = [];
  if (!t.trim()) return out;
  const sentences = splitSentences(t);

  // Long sentences → suggest splitting
  const long = sentences.filter((s) => countWords(s) > 28).slice(0, 2);
  for (const s of long) {
    out.push({
      kind: 'split',
      message: `Long sentence (${countWords(s)} words). Try splitting it in two for clarity.`,
      excerpt: s.slice(0, 120) + (s.length > 120 ? '…' : ''),
      suggestion: s.replace(/,\s+(and|but|which|that)\s+/i, '. '),
    });
  }

  // Filler removal
  const lower = t.toLowerCase();
  for (const f of FILLER) {
    const count = lower.split(f).length - 1;
    if (count >= 2) {
      out.push({
        kind: 'filler',
        message: `“${f}” appears ${count}×. Cutting filler usually tightens the sentence.`,
        excerpt: f,
        suggestion: `Try removing “${f}” where it doesn’t change meaning.`,
      });
      break; // one filler suggestion per pass (serendipity, not nagging)
    }
  }

  // Passive voice
  const vibe = profileVibe(t);
  if (vibe.passiveCount >= 2) {
    out.push({
      kind: 'passive',
      message: `${vibe.passiveCount} passive constructions detected. Active voice (“The cat chased the mouse”) is usually clearer.`,
      excerpt: `${vibe.passiveCount} passive sentences`,
      suggestion: 'Look for “was/were + -ed” and name who did it.',
    });
  }

  // Repeated phrases
  const reps = repeatedPhrases(t, 3, 3);
  if (reps.length) {
    out.push({
      kind: 'repeat',
      message: `Phrase “${reps[0].phrase}” repeats ${reps[0].count}×. Vary it or cut it.`,
      excerpt: reps[0].phrase,
      suggestion: 'Swap one instance for a synonym or restructure.',
    });
  }

  // Low diversity
  if (vibe.words > 80 && vibe.lexicalDiversity < 0.35) {
    out.push({
      kind: 'vocab',
      message: 'Vocabulary is quite repetitive (low type-token ratio). A few fresh words could help.',
      excerpt: `Diversity ${vibe.lexicalDiversity}`,
      suggestion: 'Try the Reword tool on a repeated word.',
    });
  }

  // Readability nudge
  if (vibe.readingEase > 0 && vibe.readingEase < 40 && vibe.words > 60) {
    out.push({
      kind: 'readability',
      message: `Reading ease is ${vibe.readingEase} (dense). Shorter sentences + simpler words raise it.`,
      excerpt: `Ease ${vibe.readingEase}`,
      suggestion: 'Aim for ease 60+ for casual readers.',
    });
  }

  return out.slice(0, 4);
}

/**
 * Reword a sentence toward a target vibe using local synonyms.
 * target: 'formal' | 'casual' | 'shorter' | 'vivid'
 * Returns { text, swaps: [{from,to}] }
 */
export function rewordForVibe(sentence, target = 'formal') {
  const s = String(sentence || '');
  if (!s.trim()) return { text: s, swaps: [] };
  const swaps = [];
  let out = s;

  if (target === 'shorter') {
    // Remove filler words
    for (const f of ['very ', 'really ', 'just ', 'actually ', 'basically ', 'literally ', 'quite ', 'rather ', 'pretty ']) {
      const re = new RegExp(`\\b${f.trim()}\\b\\s*`, 'gi');
      if (re.test(out)) {
        swaps.push({ from: f.trim(), to: '(removed)' });
        out = out.replace(re, '');
      }
    }
    out = out.replace(/\s+/g, ' ').replace(/\s+([,.!?])/g, '$1').trim();
    return { text: out, swaps };
  }

  // Synonym swaps: pick up to 3 swappable words
  const words = out.match(/[A-Za-z']+/g) || [];
  const seen = new Set();
  for (const w of words) {
    if (seen.has(w.toLowerCase())) continue;
    seen.add(w.toLowerCase());
    const syns = localSynonyms(w);
    if (!syns.length) continue;
    let pick = null;
    if (target === 'formal') {
      pick = syns.find((x) => FORMAL_WORDS.has(x.toLowerCase())) || syns[0];
    } else if (target === 'casual') {
      pick = syns.find((x) => CASUAL_WORDS.has(x.toLowerCase())) || syns[syns.length - 1];
    } else if (target === 'vivid') {
      pick = syns[0];
    }
    if (!pick) continue;
    const preserveCase = w[0] === w[0].toUpperCase() ? pick[0].toUpperCase() + pick.slice(1) : pick;
    const re = new RegExp(`\\b${w}\\b`, 'i');
    if (re.test(out)) {
      out = out.replace(re, preserveCase);
      swaps.push({ from: w, to: preserveCase });
      if (swaps.length >= 3) break;
    }
  }
  return { text: out, swaps };
}

/** Suggest a synonym swap for a single word (for the Reword tool). */
export function suggestSwap(word, target = 'formal') {
  const syns = localSynonyms(word);
  if (!syns.length) return [];
  if (target === 'formal') return syns.filter((s) => FORMAL_WORDS.has(s.toLowerCase())).concat(syns).filter((v, i, a) => a.indexOf(v) === i).slice(0, 5);
  if (target === 'casual') return syns.filter((s) => CASUAL_WORDS.has(s.toLowerCase())).concat(syns).filter((v, i, a) => a.indexOf(v) === i).slice(0, 5);
  return syns.slice(0, 5);
}
