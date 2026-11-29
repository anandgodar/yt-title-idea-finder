// Offline phrase analysis for grammar-aware slot filling (specs/002-better-title-templates
// research R2/R3). Pure and total: rules plus the GRAMMAR lexicon in config.ts.
import { GRAMMAR } from './config';
import type { PhraseInfo, TopicTrait } from './types';

const ARTICLES = new Set(['the', 'a', 'an']);
const PREPOSITIONS = new Set<string>(GRAMMAR.prepositions);
const TRAILING_ADVERBS = new Set<string>(GRAMMAR.trailingAdverbs);
const UNCOUNTABLE = new Set<string>(GRAMMAR.uncountableHeads);
const IRREGULAR_PLURALS = new Set<string>(GRAMMAR.irregularPlurals);
const LEADING_VERBS = new Set<string>(GRAMMAR.leadingVerbs);
const DOUBLING = new Set<string>(GRAMMAR.gerundDoubling);

/** Letters and digits only, for lexicon lookups ("fryers," → "fryers"). */
function bare(word: string): string {
  return word.replace(/[^\p{L}\p{N}'-]/gu, '');
}

/** learn → learning, bake → baking, tie → tying, swim → swimming. */
export function gerund(verb: string): string {
  if (DOUBLING.has(verb)) return verb + verb.slice(-1) + 'ing';
  if (verb.endsWith('ie')) return verb.slice(0, -2) + 'ying';
  if (verb.endsWith('e') && !/(ee|ye|oe)$/.test(verb) && verb.length > 2) return verb.slice(0, -1) + 'ing';
  return verb + 'ing';
}

/** True when `word` is read starting with a vowel sound ("an" word). */
export function startsWithVowelSound(word: string): boolean {
  const w = word.toLowerCase().replace(/^[^\p{L}\p{N}]+/u, '');
  if (w === '') return false;
  const digits = /^\d+/.exec(w);
  if (digits) {
    const n = digits[0];
    return n.startsWith(GRAMMAR.vowelDigits.leading) || (GRAMMAR.vowelDigits.exact as readonly string[]).includes(n);
  }
  if (GRAMMAR.silentH.some((h) => w.startsWith(h))) return true;
  if (!/^[aeiou]/.test(w)) return false;
  return !GRAMMAR.consonantSoundPrefixes.some((p) => w.startsWith(p));
}

function numberOfHead(head: string): PhraseInfo['number'] {
  const h = bare(head);
  if (IRREGULAR_PLURALS.has(h)) return 'plural';
  if (UNCOUNTABLE.has(h)) return 'uncountable';
  if (h.length > 4 && h.endsWith('ing')) return 'uncountable';
  if (h.endsWith('ics')) return 'uncountable';
  if (h.length > 3 && h.endsWith('s') && !GRAMMAR.notPluralEndings.some((e) => h.endsWith(e))) return 'plural';
  return 'singular';
}

/** Analyses a normalized, non-empty phrase. Never throws; `core` is never empty. */
export function analyzePhrase(phrase: string): PhraseInfo {
  const raw = phrase;
  let words = raw.split(' ').filter((w) => w !== '');
  if (words.length === 0) words = [raw === '' ? '?' : raw];

  let leadingArticle: PhraseInfo['leadingArticle'] = null;
  if (words.length > 1 && ARTICLES.has(words[0]!)) {
    leadingArticle = words[0] as 'the' | 'a' | 'an';
    words = words.slice(1);
  }

  const verbPhrase = words.length >= 2 && LEADING_VERBS.has(words[0]!);
  const coreWords = verbPhrase ? [gerund(words[0]!), ...words.slice(1)] : words;
  const core = coreWords.join(' ');

  // Head: last word before the first preposition after the first word, skipping trailing adverbs.
  const prepAt = words.findIndex((w, i) => i > 0 && PREPOSITIONS.has(w));
  const beforePrep = prepAt === -1 ? words : words.slice(0, prepAt);
  let headIndex = beforePrep.length - 1;
  while (headIndex > 0 && TRAILING_ADVERBS.has(beforePrep[headIndex]!)) headIndex--;
  const head = beforePrep[headIndex]!;

  const number = verbPhrase ? 'uncountable' : numberOfHead(head);

  const traits = new Set<TopicTrait>([number]);
  if (verbPhrase) traits.add('verbPhrase');
  if (prepAt !== -1) traits.add('postModified');
  if (coreWords.length >= GRAMMAR.longWords || core.length >= GRAMMAR.longChars) traits.add('long');

  return {
    raw,
    core,
    leadingArticle,
    head,
    number,
    vowelSound: startsWithVowelSound(coreWords[0]!),
    traits: [...traits].sort(),
  };
}

/** "a" or "an" by the core's opening sound. */
export function indefiniteArticle(info: PhraseInfo): 'a' | 'an' {
  return info.vowelSound ? 'an' : 'a';
}

/**
 * Renders the phrase for a slot form (contracts/template-syntax.md § Slot forms).
 * - `bare`: the core.
 * - `a`: a/an + core for singular countable; the user's own "the" if typed; otherwise the core.
 * - `the`: "the" + core for singular countable or a typed "the"; otherwise the core.
 */
export function renderPhrase(info: PhraseInfo, form: 'bare' | 'a' | 'the'): string {
  if (form === 'bare') return info.core;
  if (info.leadingArticle === 'the') return `the ${info.core}`;
  if (info.number !== 'singular') return info.core;
  return form === 'a' ? `${indefiniteArticle(info)} ${info.core}` : `the ${info.core}`;
}

/** Picks the singular or plural form; uncountable and verb-phrase subjects take the singular. */
export function agree<T>(info: PhraseInfo, singular: T, plural: T): T {
  return info.number === 'plural' ? plural : singular;
}
