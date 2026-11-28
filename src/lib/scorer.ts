// Transparent rule-based scorer (constitution Principle IV). Every value, list and sentence
// comes from config.ts; this file holds only the logic that applies them.
import {
  CHECK_POINTS,
  CHECKS,
  CLARITY,
  COMPONENT_LABELS,
  COMPONENT_ORDER,
  CURIOSITY,
  EVIDENCE,
  KEYWORD,
  LENGTH,
  POWER_CURVE,
  POWER_WORD_EXAMPLE,
  POWER_WORDS,
  RULE_TEXT,
  WEIGHTS,
} from './config';
import { countGraphemes } from './normalize';
import type { Check, ComponentId, ComponentScore, ScoreBreakdown, TitleRequest } from './types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Fill `{name}` placeholders in a config wording template. */
function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole));
}

const WORD_CHAR = /[\p{L}\p{N}\p{M}]/u;

function isWordChar(ch: string | undefined): boolean {
  return ch !== undefined && ch !== '' && WORD_CHAR.test(ch);
}

/** Case-insensitive text prepared for matching. Positions map 1:1 to `original` when `aligned`. */
interface Prepared {
  original: string;
  lower: string;
  aligned: boolean;
}

function prepare(text: string): Prepared {
  const original = text.normalize('NFC');
  const lower = original.toLowerCase();
  return { original, lower, aligned: lower.length === original.length };
}

/** Index of `term` in `hay` on word boundaries, or -1. `term` must already be lowercase. */
function findTerm(hay: string, term: string, from = 0): number {
  if (term === '') return -1;
  let i = hay.indexOf(term, from);
  while (i !== -1) {
    if (!isWordChar(hay[i - 1]) && !isWordChar(hay[i + term.length])) return i;
    i = hay.indexOf(term, i + 1);
  }
  return -1;
}

function containsTerm(hay: string, term: string): boolean {
  return findTerm(hay, term.toLowerCase()) !== -1;
}

/** Terms from `list` that appear in the title, in list order. */
function found(p: Prepared, list: readonly string[]): string[] {
  return list.filter((t) => containsTerm(p.lower, t));
}

function words(text: string): string[] {
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
}

function stripEdges(word: string): string {
  return word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

function isAllCapsWord(word: string): boolean {
  const letters = word.replace(/[^\p{L}]/gu, '');
  return letters.length >= 2 && letters === letters.toUpperCase() && letters !== letters.toLowerCase();
}

const list = (xs: readonly string[]) => xs.join(', ');

function makeCheck(def: { id: string; label: string }, passed: boolean, detail: string): Check {
  return { id: def.id, label: def.label, passed, points: passed ? CHECK_POINTS : 0, detail };
}

function checkComponent(id: 'curiosity' | 'clarity', checks: Check[]): ComponentScore {
  const value = checks.reduce((sum, c) => sum + c.points, 0);
  const passed = checks.filter((c) => c.passed);
  const failed = checks.filter((c) => !c.passed);
  const evidence = [fill(EVIDENCE.checksSummary, { passed: passed.length, points: value })];
  if (passed.length) evidence.push(fill(EVIDENCE.checksPassedList, { list: list(passed.map((c) => c.label)) }));
  if (failed.length) evidence.push(fill(EVIDENCE.checksFailedList, { list: list(failed.map((c) => c.label)) }));
  return { id, label: COMPONENT_LABELS[id], value, rule: RULE_TEXT[id], evidence, checks };
}

// ---------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------

export function scoreCuriosity(text: string): ComponentScore {
  const p = prepare(text);
  const C = CHECKS.curiosity;

  const hooks = found(p, CURIOSITY.hookWords);
  if (p.original.includes('?')) hooks.unshift('?');
  const numbers = p.original.match(/\p{Nd}+/gu) ?? [];
  const contrasts = found(p, CURIOSITY.contrastWords);
  const outcomes = found(p, CURIOSITY.outcomeWords);
  const gaps = found(p, CURIOSITY.gapPhrases);

  const mk = (def: { id: string; label: string; found: string; missing: string }, hits: string[]) =>
    makeCheck(def, hits.length > 0, hits.length > 0 ? fill(def.found, { list: list(hits) }) : def.missing);

  return checkComponent('curiosity', [
    mk(C.hook, hooks),
    mk(C.number, numbers),
    mk(C.contrast, contrasts),
    mk(C.outcome, outcomes),
    mk(C.gap, gaps),
  ]);
}

export function scoreClarity(text: string, mainTerms: string[]): ComponentScore {
  const p = prepare(text);
  const C = CHECKS.clarity;
  const tokens = words(p.original);

  const fillers = found(p, CLARITY.fillerWords);
  const known = new Set<string>(CLARITY.knownAcronyms);
  const acronyms = tokens.map(stripEdges).filter((w) => isAllCapsWord(w) && !known.has(w));
  const jargon = [...found(p, CLARITY.jargon), ...acronyms];

  const matched = mainTerms.filter((t) => containsTerm(p.lower, t));
  const missing = mainTerms.filter((t) => !matched.includes(t));
  const needed = mainTerms.length > CLARITY.allTermsUpTo ? CLARITY.minTermsWhenMany : mainTerms.length;
  const termsOk = matched.length >= needed;

  const caps = tokens.map(stripEdges).filter(isAllCapsWord);
  const shoutPunct = CLARITY.shoutingPunctuation.filter((s) => p.original.includes(s));
  const capsOk = caps.length <= CLARITY.maxCapsWords;

  const checks = [
    makeCheck(C.noFiller, fillers.length === 0, fillers.length === 0 ? C.noFiller.passed : fill(C.noFiller.failed, { list: list(fillers) })),
    makeCheck(C.noJargon, jargon.length === 0, jargon.length === 0 ? C.noJargon.passed : fill(C.noJargon.failed, { list: list(jargon) })),
    makeCheck(
      C.wordCount,
      tokens.length <= CLARITY.maxWords,
      fill(tokens.length <= CLARITY.maxWords ? C.wordCount.passed : C.wordCount.failed, { count: tokens.length, max: CLARITY.maxWords }),
    ),
    makeCheck(
      C.topicTerms,
      termsOk,
      fill(termsOk ? C.topicTerms.passed : C.topicTerms.failed, {
        matched: matched.length,
        total: mainTerms.length,
        needed,
        list: list(matched) || '—',
        missing: list(missing),
      }),
    ),
    makeCheck(
      C.noShouting,
      capsOk && shoutPunct.length === 0,
      !capsOk
        ? fill(C.noShouting.capsFailed, { count: caps.length, list: list(caps) })
        : shoutPunct.length > 0
          ? fill(C.noShouting.punctuationFailed, { list: list(shoutPunct.map((s) => `"${s}"`)) })
          : C.noShouting.passed,
    ),
  ];
  return checkComponent('clarity', checks);
}

export function scoreLength(characters: number): ComponentScore {
  const L = LENGTH;
  const n = characters;
  let raw: number;
  let sentence: string;
  if (n >= L.idealMin && n <= L.idealMax) {
    raw = 100;
    sentence = fill(EVIDENCE.lengthIdeal, { n, min: L.idealMin, max: L.idealMax });
  } else if (n < L.idealMin) {
    const d = L.idealMin - n;
    raw = 100 - L.shortPenaltyPerChar * d;
    sentence = fill(EVIDENCE.lengthShort, { n, d, min: L.idealMin, max: L.idealMax, p: L.shortPenaltyPerChar, raw });
  } else {
    const d = n - L.overLimit;
    raw = L.overStart - L.overPenaltyPerChar * d;
    sentence = fill(EVIDENCE.lengthOver, { n, d, limit: L.overLimit, start: L.overStart, p: L.overPenaltyPerChar, raw });
  }
  const value = Math.max(0, raw);
  const evidence = [sentence];
  if (raw < 0) evidence.push(EVIDENCE.floored);
  return { id: 'length', label: COMPONENT_LABELS.length, value, rule: RULE_TEXT.length, evidence };
}

/** Longest phrases first; each matched span is consumed so overlapping entries count once. */
const POWER_BY_LENGTH = [...POWER_WORDS].sort((a, b) => b.length - a.length);

export function scorePowerWords(text: string): ComponentScore {
  const p = prepare(text);
  const taken: Array<[number, number]> = [];
  const hits: Array<{ pos: number; word: string; key: string }> = [];
  for (const term of POWER_BY_LENGTH) {
    let from = 0;
    for (let i = findTerm(p.lower, term, from); i !== -1; i = findTerm(p.lower, term, from)) {
      from = i + 1;
      const end = i + term.length;
      if (taken.some(([s, e]) => i < e && end > s)) continue;
      taken.push([i, end]);
      if (!hits.some((h) => h.key === term)) {
        hits.push({ pos: i, key: term, word: p.aligned ? p.original.slice(i, end) : term });
      }
    }
  }
  hits.sort((a, b) => a.pos - b.pos);
  const matches = hits.map((h) => h.word);
  const count = matches.length;
  const value = POWER_CURVE[Math.min(count, POWER_CURVE.length - 1)] as number;
  const evidence =
    count === 0
      ? [fill(EVIDENCE.powerNone, { example: POWER_WORD_EXAMPLE })]
      : [fill(EVIDENCE.powerFound, { count, list: list(matches) })];
  if (count >= 3) evidence.push(fill(EVIDENCE.powerStuffing, { count, value }));
  return { id: 'powerWords', label: COMPONENT_LABELS.powerWords, value, rule: RULE_TEXT.powerWords, evidence, matches };
}

export function scoreKeywordMatch(text: string, keyword: string | null, mainTerms: string[]): ComponentScore {
  const p = prepare(text);
  const base = { id: 'keywordMatch' as const, label: COMPONENT_LABELS.keywordMatch, rule: RULE_TEXT.keywordMatch };

  if (keyword === null) {
    const matched = mainTerms.filter((t) => containsTerm(p.lower, t));
    const value = mainTerms.length === 0 ? 0 : Math.round((100 * matched.length) / mainTerms.length);
    return {
      ...base,
      value,
      evidence: [fill(EVIDENCE.keywordFromTopic, { matched: matched.length, total: mainTerms.length, list: list(matched) || 'none' })],
    };
  }

  const kw = keyword.toLowerCase();
  const idx = findTerm(p.lower, kw);
  if (idx !== -1) {
    const start = countGraphemes(p.lower.slice(0, idx));
    const early = start < KEYWORD.earlyWithin;
    return {
      ...base,
      value: early ? KEYWORD.early : KEYWORD.later,
      evidence: [fill(early ? EVIDENCE.keywordEarly : EVIDENCE.keywordLater, { keyword, pos: start + 1, within: KEYWORD.earlyWithin })],
    };
  }
  const kwWords = [...new Set(kw.split(' ').filter(Boolean))];
  const present = kwWords.filter((w) => containsTerm(p.lower, w));
  if (present.length === kwWords.length && kwWords.length > 0) {
    return { ...base, value: KEYWORD.allWords, evidence: [fill(EVIDENCE.keywordAllWords, { keyword })] };
  }
  if (present.length > 0) {
    return { ...base, value: KEYWORD.someWords, evidence: [fill(EVIDENCE.keywordSomeWords, { keyword, list: list(present) })] };
  }
  return { ...base, value: KEYWORD.none, evidence: [fill(EVIDENCE.keywordNone, { keyword })] };
}

// ---------------------------------------------------------------------------
// Total
// ---------------------------------------------------------------------------

export function combine(
  components: Record<ComponentId, ComponentScore>,
  weights: Record<ComponentId, number> = WEIGHTS,
): { total: number; formula: string } {
  let weighted = 0;
  let weightSum = 0;
  const terms: string[] = [];
  for (const id of COMPONENT_ORDER) {
    const w = weights[id];
    const v = components[id].value;
    weighted += w * v;
    weightSum += w;
    terms.push(w === 1 ? String(v) : `${w} × ${v}`);
  }
  const total = weightSum === 0 ? 0 : Math.round(weighted / weightSum);
  return { total, formula: `(${terms.join(' + ')}) / ${weightSum} = ${total}` };
}

export function scoreTitle(text: string, request: TitleRequest): ScoreBreakdown {
  const characters = countGraphemes(text);
  const components: Record<ComponentId, ComponentScore> = {
    curiosity: scoreCuriosity(text),
    clarity: scoreClarity(text, request.mainTerms),
    length: scoreLength(characters),
    powerWords: scorePowerWords(text),
    keywordMatch: scoreKeywordMatch(text, request.keyword, request.mainTerms),
  };
  const weights = { ...WEIGHTS };
  const { total, formula } = combine(components, weights);
  return { total, components, weights, formula, characters, overLength: characters >= LENGTH.overLimit };
}
