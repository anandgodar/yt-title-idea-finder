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
const DETERMINERS = new Set<string>(GRAMMAR.determiners);
const QUESTION_WORDS = new Set<string>(GRAMMAR.questionWords);
const ACTIVITY_HEADS = new Set<string>(GRAMMAR.activityHeads);
/** Words that cannot head a noun phrase on their own ("the", "my", "how to"). */
const FUNCTION_WORDS = new Set<string>([...ARTICLES, ...DETERMINERS, ...QUESTION_WORDS, 'to']);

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

/** Uncountable heads that name a substance or thing rather than an activity, skill or field. */
function isMass(head: string, number: PhraseInfo['number']): boolean {
  if (number !== 'uncountable') return false;
  const h = bare(head);
  return !(ACTIVITY_HEADS.has(h) || (h.length > 4 && h.endsWith('ing')) || h.endsWith('ics'));
}

/** Analyses a normalized, non-empty phrase. Never throws; `core` is never empty. */
export function analyzePhrase(phrase: string): PhraseInfo {
  const raw = phrase;
  let words = raw.split(' ').filter((w) => w !== '');
  if (words.length === 0) words = [raw === '' ? '?' : raw];

  // "how to X" is the activity X: rewritten to its gerund like a verb phrase ("starting a podcast").
  const howTo = words.length >= 3 && words[0] === 'how' && words[1] === 'to';
  if (howTo) words = words.slice(2);

  let leadingArticle: PhraseInfo['leadingArticle'] = null;
  if (!howTo && words.length > 1 && ARTICLES.has(words[0]!)) {
    leadingArticle = words[0] as 'the' | 'a' | 'an';
    words = words.slice(1);
  }

  // Not a noun phrase: a question ("why sourdough fails", "how to") or function words only ("the").
  const clause =
    !howTo && (words.every((w) => FUNCTION_WORDS.has(w)) || (words.length >= 2 && QUESTION_WORDS.has(words[0]!)));
  // The user's own determiner ("my first marathon") stays in the core and takes no added article.
  const determined = !clause && words.length >= 2 && DETERMINERS.has(words[0]!);

  const verbPhrase = !clause && (howTo || (words.length >= 2 && LEADING_VERBS.has(words[0]!)));
  const coreWords = verbPhrase ? [gerund(words[0]!), ...words.slice(1)] : words;
  const core = coreWords.join(' ');

  // Head: last word before the first preposition after the first word, skipping trailing adverbs.
  const prepAt = words.findIndex((w, i) => i > 0 && PREPOSITIONS.has(w));
  const beforePrep = prepAt === -1 ? words : words.slice(0, prepAt);
  let headIndex = beforePrep.length - 1;
  while (headIndex > 0 && TRAILING_ADVERBS.has(beforePrep[headIndex]!)) headIndex--;
  const head = beforePrep[headIndex]!;

  // A clause or verb phrase is a single activity: singular agreement, no article.
  const number = verbPhrase || clause ? 'uncountable' : numberOfHead(head);

  const traits = new Set<TopicTrait>([number]);
  if (verbPhrase) traits.add('verbPhrase');
  if (clause) traits.add('clause');
  if (determined) traits.add('determined');
  if (!verbPhrase && !clause && isMass(head, number)) traits.add('mass');
  if (prepAt !== -1 && !clause) traits.add('postModified');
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
 * - `bare`: the core. A subject with its own determiner ("my …") or a clause always renders bare.
 * - `a`: a/an + core for singular countable; the user's own "the" if typed; otherwise the core.
 * - `the`: "the" + core for singular countable or a typed "the"; otherwise the core.
 */
export function renderPhrase(info: PhraseInfo, form: 'bare' | 'a' | 'the'): string {
  if (form === 'bare' || info.traits.includes('determined') || info.traits.includes('clause')) return info.core;
  if (info.leadingArticle === 'the') return `the ${info.core}`;
  if (info.number !== 'singular') return info.core;
  return form === 'a' ? `${indefiniteArticle(info)} ${info.core}` : `the ${info.core}`;
}

/** Picks the singular or plural form; uncountable and verb-phrase subjects take the singular. */
export function agree<T>(info: PhraseInfo, singular: T, plural: T): T {
  return info.number === 'plural' ? plural : singular;
}
