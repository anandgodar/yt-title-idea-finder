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
const NOT_VERBS_BEFORE_OBJECT = new Set<string>(GRAMMAR.notVerbsBeforeObject);
const SUPERLATIVES = new Set<string>(GRAMMAR.superlatives);
const COUNTABLE = new Set<string>(GRAMMAR.countableNouns);
const ANIMATE = new Set<string>(GRAMMAR.animateHeads);
const INTANGIBLE = new Set<string>(GRAMMAR.intangibleHeads);
/** Words that cannot head a noun phrase on their own ("the", "my", "how to"). */
const FUNCTION_WORDS = new Set<string>([...ARTICLES, ...DETERMINERS, ...QUESTION_WORDS, 'to']);

/** Letters and digits only, for lexicon lookups ("fryers," → "fryers"). */
function bare(word: string): string {
  return word.replace(/[^\p{L}\p{N}'-]/gu, '');
}

/** Names a field of study by its ending ("biology", "chemistry"). */
function isField(h: string): boolean {
  return h.endsWith('ics') || GRAMMAR.fieldSuffixes.some((s) => h.length > s.length + 1 && h.endsWith(s));
}

/** learn → learning, bake → baking, tie → tying, swim → swimming, mop → mopping. */
export function gerund(verb: string): string {
  // One syllable ending in a single vowel + consonant doubles it (w, x and y never double).
  const cvc = /^[^aeiou]*[aeiou][b-df-hj-np-tvz]$/.test(verb);
  if (DOUBLING.has(verb) || cvc) return verb + verb.slice(-1) + 'ing';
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
  if (isField(h)) return 'uncountable';
  if (h.length > 3 && h.endsWith('s') && !GRAMMAR.notPluralEndings.some((e) => h.endsWith(e))) return 'plural';
  return 'singular';
}

/** Uncountable heads that name a substance or thing rather than an activity, skill or field. */
function isMass(head: string, number: PhraseInfo['number']): boolean {
  if (number !== 'uncountable') return false;
  const h = bare(head);
  return !(ACTIVITY_HEADS.has(h) || (h.length > 4 && h.endsWith('ing')) || isField(h));
}

/** A word that can open a verb phrase before its object ("paint a room"): a plain word, not a gerund. */
function canBeVerb(word: string): boolean {
  return (
    /^\p{L}+$/u.test(word) &&
    !FUNCTION_WORDS.has(word) &&
    !PREPOSITIONS.has(word) &&
    !NOT_VERBS_BEFORE_OBJECT.has(word) &&
    !SUPERLATIVES.has(word)
  );
}

/**
 * A head found in the lexicon as an ordinary noun: uncountable by rule or list, animate, or a
 * countable noun in either number ("diet", "starters" → "starter", "boxes" → "box").
 */
function isCommonNoun(head: string, number: PhraseInfo['number']): boolean {
  const h = bare(head);
  if (number === 'uncountable' || ANIMATE.has(h) || IRREGULAR_PLURALS.has(h) || INTANGIBLE.has(h)) return true;
  if (COUNTABLE.has(h)) return true;
  if (number !== 'plural') return false;
  const singulars = [h.slice(0, -1), h.endsWith('es') ? h.slice(0, -2) : '', h.endsWith('ies') ? h.slice(0, -3) + 'y' : ''];
  return singulars.some((w) => w !== '' && COUNTABLE.has(w));
}

/** "best", "top", or a long -iest form ("easiest"); "priest" is too short to count. */
function isSuperlative(word: string): boolean {
  return SUPERLATIVES.has(word) || (word.length >= 7 && word.endsWith('iest'));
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

  // A ranked pick ("best camera for vlogging", "top budget phones"): a noun phrase that needs "the".
  const superlative = !clause && !determined && words.length >= 2 && isSuperlative(words[0]!);

  // A verb phrase: "how to X", a known leading verb ("cook rice"), or any plain word directly
  // before an article or determiner ("paint a room", "train your dog"). A gerund before its object
  // ("restoring the car") is already an activity and keeps its form.
  const beforeObject =
    !clause && !determined && !superlative && words.length >= 2 &&
    (ARTICLES.has(words[1]!) || DETERMINERS.has(words[1]!)) && canBeVerb(words[0]!);
  const gerundBeforeObject = beforeObject && words[0]!.length > 4 && words[0]!.endsWith('ing');
  const verbPhrase =
    !clause && !superlative && (howTo || beforeObject || (words.length >= 2 && LEADING_VERBS.has(words[0]!)));
  const coreWords = verbPhrase && !gerundBeforeObject ? [gerund(words[0]!), ...words.slice(1)] : words;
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
  const nounPhrase = !verbPhrase && !clause;
  if (nounPhrase && number === 'uncountable') traits.add(isMass(head, number) ? 'mass' : 'activity');
  if (superlative) traits.add('superlative');
  if (nounPhrase && ANIMATE.has(bare(head))) traits.add('animate');
  if (nounPhrase && INTANGIBLE.has(bare(head))) traits.add('intangible');
  // Singular by form with a head that is not a known countable noun: possibly a name ("python",
  // "excel", "new york", "taylor swift") or a mass noun ("golf"), so no article, possessive or
  // "Which" is added. A typed article settles it, and a single letter or symbol is not a word to judge.
  const letters = (head.match(/\p{L}/gu) ?? []).length;
  if (
    nounPhrase && !determined && !superlative && leadingArticle === null && number === 'singular' &&
    letters >= 2 && !COUNTABLE.has(bare(head))
  ) {
    traits.add('unknownCount');
  }
  // A typed "the" before a head that is no known common noun is part of a name ("the beatles",
  // "the big apple"); "the keto diet" or "the kids" keep the ordinary article rules.
  if (nounPhrase && !determined && !superlative && leadingArticle === 'the' && letters >= 2 && !isCommonNoun(head, number)) {
    traits.add('fixedName');
  }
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
 * - every form: "the" + core for a fixed name ("the beatles"), whose article belongs to the name.
 * - `bare`: the core. A subject with its own determiner ("my …"), a clause or a head of unknown
 *   countability ("python", "new york") always renders bare.
 * - `a`: a/an + core for singular countable; "the" for a typed "the" or a superlative ("the best
 *   camera"), never "a best"; otherwise the core.
 * - `the`: "the" + core for singular countable, a typed "the" or a superlative; otherwise the core.
 */
export function renderPhrase(info: PhraseInfo, form: 'bare' | 'a' | 'the'): string {
  const t = info.traits;
  if (t.includes('fixedName')) return `the ${info.core}`;
  if (form === 'bare' || t.includes('determined') || t.includes('clause') || t.includes('unknownCount')) return info.core;
  if (info.leadingArticle === 'the' || t.includes('superlative')) return `the ${info.core}`;
  if (info.number !== 'singular') return info.core;
  return form === 'a' ? `${indefiniteArticle(info)} ${info.core}` : `the ${info.core}`;
}

/** Picks the singular or plural form; uncountable and verb-phrase subjects take the singular. */
export function agree<T>(info: PhraseInfo, singular: T, plural: T): T {
  return info.number === 'plural' ? plural : singular;
}
