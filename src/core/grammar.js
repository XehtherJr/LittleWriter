/**
 * grammar.js — rule-based grammar checker. NO AI, NO training data.
 *
 * Every rule is a deterministic pattern with a plain-English explanation.
 * Safe fixes (double spaces, repeated words, a/an) can be auto-applied.
 * Confusable pairs (its/it's, their/there/they're...) are hints, not rewrites.
 *
 * Optional: `checkWithLanguageTool()` calls the FREE LanguageTool public API
 * (https://languagetool.org/api/v2/check — no API key, no payment, no account).
 * It degrades gracefully offline; local rules always run first.
 */

const CONFUSABLES = [
  { pattern: /\bits\b(?=\s+(a|an|the|this|that|it|itself)\b)/gi, wrong: 'its', right: "it's", why: '“its” shows possession (“its tail”). Use “it’s” (= it is) before a noun phrase like this.' },
  { pattern: /\bit's\b(?=\s+(tail|color|colour|name|owner|cover|edge|side|top|bottom|surface)\b)/gi, wrong: "it's", right: 'its', why: '“It’s” means “it is”. For possession, use “its”.' },
  { pattern: /\byour\b(?=\s+(welcome|welcome!|right|correct|ok|okay|fine|done|ready)\b)/gi, wrong: 'your', right: "you're", why: '“Your” shows possession. “You’re” means “you are”.' },
  { pattern: /\byou're\b(?=\s+(book|car|house|phone|dog|cat|idea|turn|fault|choice)\b)/gi, wrong: "you're", right: 'your', why: '“You’re” means “you are”. For possession, use “your”.' },
  { pattern: /\btheir\b(?=\s+(going|coming|here|there|over|under|with)\b)/gi, wrong: 'their', right: "they're", why: '“Their” shows possession. “They’re” means “they are”.' },
  { pattern: /\bthere\b(?=\s+(book|car|house|dog|cat|idea|fault|choice|turn)\b)/gi, wrong: 'there', right: 'their', why: '“There” is a place. “Their” shows possession.' },
  { pattern: /\bto\b(?=\s+(much|many|late|early|far|long|short|big|small|old|young)\b)/gi, wrong: 'to', right: 'too', why: '“To” shows direction. “Too” means “also” or “excessively” (too much).' },
  { pattern: /\btoo\b(?=\s+(school|work|home|town|store|bed|class|the\s+store)\b)/gi, wrong: 'too', right: 'to', why: '“Too” means “also”. For movement, use “to”.' },
];

const A_AN_VOWEL = /^[aeiou]/i;
const A_AN_SILENT_H = /^(honest|honour|honor|hour|heir)/i;

function pushIssue(list, id, message, start, end, suggestion, severity = 'warning') {
  list.push({ id, message, start, end, suggestion: suggestion || null, severity });
}

/**
 * Check text with local rules only. Returns array of issues:
 * { id, message, start, end, suggestion, severity }
 */
export function checkGrammar(text) {
  const t = String(text || '');
  const issues = [];
  if (!t.trim()) return issues;

  // Repeated word: "the the"
  const rep = /\b(\w+)\s+\1\b/gi;
  let m;
  while ((m = rep.exec(t))) {
    pushIssue(issues, 'repeated-word', `Repeated word “${m[1]}”.`, m.index, m.index + m[0].length, m[1], 'warning');
  }

  // a/an agreement
  const aan = /\b(a|an)\s+([A-Za-z]+)/g;
  while ((m = aan.exec(t))) {
    const article = m[1].toLowerCase();
    const next = m[2];
    const needsAn = A_AN_VOWEL.test(next) || A_AN_SILENT_H.test(next);
    const hasAn = article === 'an';
    if (needsAn && !hasAn) {
      pushIssue(issues, 'a-an', `Use “an ${next}”, not “a ${next}”.`, m.index, m.index + m[0].length, `an ${next}`, 'warning');
    } else if (!needsAn && hasAn) {
      pushIssue(issues, 'a-an', `Use “a ${next}”, not “an ${next}”.`, m.index, m.index + m[0].length, `a ${next}`, 'warning');
    }
  }

  // Double spaces
  const ds = /  +/g;
  while ((m = ds.exec(t))) {
    pushIssue(issues, 'double-space', 'Double space. Use a single space.', m.index, m.index + m[0].length, ' ', 'info');
  }

  // Space before punctuation: "word ."
  const sbp = /\s+([,.!?;:])/g;
  while ((m = sbp.exec(t))) {
    pushIssue(issues, 'space-before-punct', `No space before “${m[1]}”.`, m.index, m.index + m[0].length, m[1], 'info');
  }

  // Lowercase sentence start
  const sentStarts = /(^|[.!?]\s+)([a-z])/g;
  while ((m = sentStarts.exec(t))) {
    const idx = m.index + m[1].length;
    pushIssue(issues, 'capital-start', `Sentence starts with lowercase “${m[2]}”. Capitalize it.`, idx, idx + 1, m[2].toUpperCase(), 'info');
  }

  // Confusable pairs (hints)
  for (const c of CONFUSABLES) {
    c.pattern.lastIndex = 0;
    while ((m = c.pattern.exec(t))) {
      pushIssue(issues, 'confusable', c.why, m.index, m.index + m[0].length, m[0].replace(new RegExp(c.wrong, 'i'), c.right), 'warning');
    }
  }

  // Basic subject-verb: he/she/it + base verb (small verb list)
  const baseVerbs = { go: 'goes', do: 'does', have: 'has', say: 'says', make: 'makes', take: 'takes', come: 'comes', see: 'sees', know: 'knows', get: 'gets', give: 'gives', find: 'finds', think: 'thinks', tell: 'tells', work: 'works', call: 'calls', try: 'tries', ask: 'asks', need: 'needs', feel: 'feels', become: 'becomes', leave: 'leaves', put: 'puts', mean: 'means', keep: 'keeps', let: 'lets', begin: 'begins', show: 'shows', hear: 'hears', play: 'plays', run: 'runs', move: 'moves', live: 'lives', believe: 'believes', bring: 'brings', happen: 'happens', write: 'writes', sit: 'sits', stand: 'stands', lose: 'loses', pay: 'pays', meet: 'meets', include: 'includes', continue: 'continues', set: 'sets', learn: 'learns', change: 'changes', lead: 'leads', understand: 'understands', watch: 'watches', follow: 'follows', stop: 'stops', create: 'creates', speak: 'speaks', read: 'reads', allow: 'allows', add: 'adds', spend: 'spends', grow: 'grows', open: 'opens', walk: 'walks', win: 'wins', offer: 'offers', remember: 'remembers', love: 'loves', consider: 'considers', appear: 'appears', buy: 'buys', wait: 'waits', serve: 'serves', die: 'dies', send: 'sends', expect: 'expects', build: 'builds', stay: 'stays', fall: 'falls', cut: 'cuts', reach: 'reaches', kill: 'kills', remain: 'remains', suggest: 'suggests', raise: 'raises', pass: 'passes', sell: 'sells', require: 'requires', report: 'reports', decide: 'decides', pull: 'pulls' };
  const sv = /\b(he|she|it)\s+(go|do|have|say|make|take|come|see|know|get|give|find|think|tell|work|call|try|ask|need|feel|become|leave|put|mean|keep|let|begin|show|hear|play|run|move|live|believe|bring|happen|write|sit|stand|lose|pay|meet|include|continue|set|learn|change|lead|understand|watch|follow|stop|create|speak|read|allow|add|spend|grow|open|walk|win|offer|remember|love|consider|appear|buy|wait|serve|die|send|expect|build|stay|fall|cut|reach|kill|remain|suggest|raise|pass|sell|require|report|decide|pull)\b/gi;
  while ((m = sv.exec(t))) {
    const base = m[2].toLowerCase();
    const fixed = baseVerbs[base];
    if (fixed) {
      const replacement = `${m[1]} ${fixed}`;
      pushIssue(issues, 'subject-verb', `“${m[1]} ${base}” → “${replacement}”. With he/she/it, add -s/-es.`, m.index, m.index + m[0].length, replacement, 'warning');
    }
  }

  // Missing terminal punctuation (info only, last sentence)
  const trimmed = t.trim();
  if (trimmed && !/[.!?]["']?$/.test(trimmed) && trimmed.length > 20) {
    pushIssue(issues, 'terminal-punct', 'Consider ending the last sentence with . ! or ?', t.length, t.length, '.', 'info');
  }

  // Sort by position
  return issues.sort((a, b) => a.start - b.start);
}

/** Apply a single safe fix. Returns new text. */
export function applyFix(text, issue) {
  const t = String(text || '');
  if (!issue || issue.suggestion == null) return t;
  return t.slice(0, issue.start) + issue.suggestion + t.slice(issue.end);
}

/** Apply all safe fixes (double-space, repeated-word, a-an, space-before-punct, capital-start). */
export function applyAllSafeFixes(text) {
  let t = String(text || '');
  // Order matters: fix from end to start so offsets stay valid.
  const issues = checkGrammar(t)
    .filter((i) => ['double-space', 'repeated-word', 'a-an', 'space-before-punct', 'capital-start'].includes(i.id))
    .sort((a, b) => b.start - a.start);
  for (const issue of issues) t = applyFix(t, issue);
  return t;
}

/**
 * Optional free-API check via LanguageTool (no key, no payment).
 * Returns [] on any failure (offline, rate limit, etc.).
 * @param {string} text
 * @param {{language?: string, fetchImpl?: typeof fetch}} opts
 */
export async function checkWithLanguageTool(text, opts = {}) {
  const fetchImpl = opts.fetchImpl || (typeof fetch !== 'undefined' ? fetch : null);
  if (!fetchImpl || !String(text || '').trim()) return [];
  try {
    const body = new URLSearchParams({ text: String(text).slice(0, 20000), language: opts.language || 'en-US' });
    const res = await fetchImpl('https://languagetool.org/api/v2/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: body.toString(),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const matches = (data && data.matches) || [];
    return matches.slice(0, 40).map((mm) => ({
      id: 'languagetool',
      message: mm.message || 'LanguageTool suggestion',
      start: mm.offset ?? 0,
      end: (mm.offset ?? 0) + (mm.length ?? 0),
      suggestion: (mm.replacements && mm.replacements[0] && mm.replacements[0].value) || null,
      severity: mm.rule && mm.rule.category && mm.rule.category.id === 'TYPOS' ? 'warning' : 'info',
      source: 'LanguageTool (free API)',
    }));
  } catch {
    return [];
  }
}
