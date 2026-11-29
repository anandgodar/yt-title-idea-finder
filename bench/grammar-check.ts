// Rule-based grammar checker for the tricky-topic list (FR-016a, research R8).
// It judges titles against the fixture's hand-written kind tags, never against the generator's
// own phrase analysis, so it MUST NOT import src/lib/grammar.ts.
import type { ErrorType, GrammarProblem, Kind, TrickyTopic } from './run';

// ---------------------------------------------------------------------------
// Word lists (checker-owned; independent of src/lib/config.ts)
// ---------------------------------------------------------------------------

const ARTICLES = new Set(['a', 'an', 'the']);
const INDEFINITE = new Set(['a', 'an']);
/** Determiners that cannot be followed directly by an article ("your the keto diet"). */
const DETERMINERS = new Set(['a', 'an', 'the', 'your', 'my', 'this', 'these', 'those', 'our', 'their']);

/** Singular determiners that cannot precede a plural subject. a/an are handled by their own rule. */
const SINGULAR_DETERMINERS = new Set(['this', 'that', 'each', 'every', 'another']);
/** Plural determiners that cannot precede a singular or uncountable subject. */
const PLURAL_DETERMINERS = new Set(['these', 'those', 'many', 'several', 'few', 'both']);

const SINGULAR_AUX = new Set(['is', 'was', 'has', 'does', "isn't", "wasn't", "hasn't", "doesn't"]);
const PLURAL_AUX = new Set(['are', 'were', 'have', 'do', "aren't", "weren't", "haven't", "don't"]);

/** Template verbs that follow a subject: third-person singular → base form. */
const VERBS_3SG: Record<string, string> = {
  fails: 'fail',
  ruins: 'ruin',
  matters: 'matter',
  sucks: 'suck',
  beats: 'beat',
  wins: 'win',
  takes: 'take',
  costs: 'cost',
  needs: 'need',
  works: 'work',
  makes: 'make',
  gets: 'get',
  looks: 'look',
  tastes: 'taste',
  helps: 'help',
  goes: 'go',
  comes: 'come',
  changes: 'change',
};
const VERBS_BASE = new Set(Object.values(VERBS_3SG));

/** Words that make a bare verb phrase read as a broken noun modifier ("Learn Piano Mistakes"). */
const NOUN_LIKE = new Set([
  'mistake', 'mistakes', 'tip', 'tips', 'trick', 'tricks', 'secret', 'secrets', 'guide', 'hacks', 'hack',
  'method', 'methods', 'routine', 'basics', 'myths', 'gear', 'setup', 'plan', 'steps', 'habits', 'lessons',
  'techniques', 'rules', 'fix', 'fixes', 'myth', 'goals', 'results', 'success',
]);
/** Words before which a bare verb phrase cannot stand (it needs a noun phrase there). */
const NEEDS_NOUN_PHRASE = new Set([
  ...DETERMINERS,
  'is', 'are', 'does', 'do', 'was', 'about', 'of', 'for', 'with', 'vs', 'versus', 'without',
]);

// Vowel-sound helper (generic, for a/an before any word).
const CONSONANT_SOUND_PREFIXES = ['uni', 'use', 'usu', 'uti', 'uk', 'eu', 'one', 'once', 'ewe', 'ura', 'uro'];
const SILENT_H = ['hour', 'honest', 'honor', 'honour', 'heir', 'herb'];

/** True when `word` is read starting with a vowel sound ("an" word). */
export function startsWithVowelSound(word: string): boolean {
  const w = word.toLowerCase().replace(/^[^\p{L}\p{N}]+/u, '');
  if (w === '') return false;
  const digits = /^\d+/.exec(w);
  if (digits) {
    const n = digits[0];
    return n.startsWith('8') || n === '11' || n === '18';
  }
  if (SILENT_H.some((h) => w.startsWith(h))) return true;
  if (!/^[aeiou]/.test(w)) return false;
  return !CONSONANT_SOUND_PREFIXES.some((p) => w.startsWith(p));
}

// ---------------------------------------------------------------------------
// Tokenizing
// ---------------------------------------------------------------------------

interface Token {
  /** Lowercase word with edge punctuation removed. */
  word: string;
  /** Punctuation (other than inside the word) directly before this token. */
  breakBefore: boolean;
  /** Punctuation directly after this token. */
  breakAfter: boolean;
}

function tokenize(title: string): Token[] {
  return title
    .replace(/[‘’]/g, "'")
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t !== '')
    .map((raw) => {
      const word = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      const lead = /^[^\p{L}\p{N}]/u.test(raw);
      const trail = /[^\p{L}\p{N}]$/u.test(raw);
      return { word, breakBefore: lead, breakAfter: trail };
    })
    .filter((t) => t.word !== '');
}

/** Start indices where `phrase` (space-separated) occurs as consecutive tokens with no inner break. */
function occurrences(tokens: Token[], phrase: string): number[] {
  const parts = phrase.toLowerCase().split(' ').filter(Boolean);
  const out: number[] = [];
  for (let i = 0; i + parts.length <= tokens.length; i++) {
    let ok = true;
    for (let j = 0; j < parts.length; j++) {
      const t = tokens[i + j]!;
      if (t.word !== parts[j]) ok = false;
      if (j > 0 && t.breakBefore) ok = false;
      if (j < parts.length - 1 && t.breakAfter) ok = false;
    }
    if (ok) out.push(i);
  }
  return out;
}

/** The token directly before index i, if nothing separates them. */
function before(tokens: Token[], i: number): Token | null {
  if (i === 0) return null;
  const prev = tokens[i - 1]!;
  return prev.breakAfter || tokens[i]!.breakBefore ? null : prev;
}

/** The token directly after index i, if nothing separates them. */
function after(tokens: Token[], i: number): Token | null {
  if (i + 1 >= tokens.length) return null;
  const next = tokens[i + 1]!;
  return tokens[i]!.breakAfter || next.breakBefore ? null : next;
}

// ---------------------------------------------------------------------------
// Checking
// ---------------------------------------------------------------------------

interface Subject {
  /** Phrase as it should appear in a title (leading article stripped). */
  core: string;
  /** Raw verb phrase for leading-verb subjects. */
  verbPhrase: string | null;
  kinds: readonly Kind[];
}

function subjectsOf(entry: TrickyTopic): Subject[] {
  const strip = (s: string) => s.toLowerCase().replace(/^(the|a|an) /, '');
  const subjects: Subject[] = [
    {
      core: entry.kinds.includes('leading-article') ? strip(entry.topic) : entry.topic.toLowerCase(),
      verbPhrase: entry.kinds.includes('leading-verb') ? entry.topic.toLowerCase() : null,
      kinds: entry.kinds,
    },
  ];
  if (entry.keyword !== undefined && entry.keywordKinds !== undefined) {
    subjects.push({ core: entry.keyword.toLowerCase(), verbPhrase: null, kinds: entry.keywordKinds });
  }
  return subjects;
}

function numberOf(kinds: readonly Kind[]): 'singular' | 'plural' | 'uncountable' {
  if (kinds.includes('plural')) return 'plural';
  if (kinds.includes('uncountable')) return 'uncountable';
  return 'singular';
}

/** All grammar problems in one title generated for `entry`. Order: by rule, then by position. */
export function checkTitle(title: string, entry: TrickyTopic): GrammarProblem[] {
  const tokens = tokenize(title);
  const problems: GrammarProblem[] = [];
  const add = (type: ErrorType, detail: string) => {
    const p: GrammarProblem = { topic: entry.topic, title, type, detail };
    if (entry.keyword !== undefined) p.keyword = entry.keyword;
    problems.push(p);
  };

  const subjects = subjectsOf(entry);
  /** Token indices where a tagged subject starts (the generic article rule skips these). */
  const subjectStarts = new Set<number>();

  for (const s of subjects) {
    const number = numberOf(s.kinds);
    const len = s.core.split(' ').length;
    for (const i of occurrences(tokens, s.core)) {
      subjectStarts.add(i);
      const prev = before(tokens, i);
      const next = after(tokens, i + len - 1);

      // 1 + 2: indefinite article directly before the subject.
      if (prev && INDEFINITE.has(prev.word)) {
        if (number !== 'singular') {
          add('article-before-plural-or-uncountable', `"${prev.word}" before ${number} "${s.core}"`);
        } else {
          const vowel = s.kinds.includes('vowel-sound');
          if ((vowel && prev.word === 'a') || (!vowel && prev.word === 'an')) {
            add('wrong-article', `"${prev.word}" before "${s.core}" (${vowel ? 'vowel' : 'consonant'} sound)`);
          }
        }
      }

      // 4: number disagreement with neighbouring determiners and verbs.
      if (number === 'plural') {
        if (prev && SINGULAR_DETERMINERS.has(prev.word)) add('number-disagreement', `"${prev.word}" before plural "${s.core}"`);
        if (prev && SINGULAR_AUX.has(prev.word)) add('number-disagreement', `"${prev.word}" before plural "${s.core}"`);
        if (next && (SINGULAR_AUX.has(next.word) || next.word in VERBS_3SG)) {
          add('number-disagreement', `plural "${s.core}" followed by "${next.word}"`);
        }
      } else {
        if (prev && PLURAL_DETERMINERS.has(prev.word)) add('number-disagreement', `"${prev.word}" before ${number} "${s.core}"`);
        if (prev && PLURAL_AUX.has(prev.word)) add('number-disagreement', `"${prev.word}" before ${number} "${s.core}"`);
        if (next && (PLURAL_AUX.has(next.word) || VERBS_BASE.has(next.word))) {
          add('number-disagreement', `${number} "${s.core}" followed by "${next.word}"`);
        }
        // A singular countable subject needs a determiner after an auxiliary ("Does Espresso Machine").
        if (number === 'singular' && prev && SINGULAR_AUX.has(prev.word)) {
          add('wrong-article', `missing article: "${prev.word}" directly before singular "${s.core}"`);
        }
      }
    }

    // 5: a bare verb phrase used where a noun phrase is needed.
    if (s.verbPhrase !== null) {
      const vlen = s.verbPhrase.split(' ').length;
      for (const i of occurrences(tokens, s.verbPhrase)) {
        const prev = before(tokens, i);
        const next = after(tokens, i + vlen - 1);
        if (prev && NEEDS_NOUN_PHRASE.has(prev.word)) {
          add('determiner-before-verb-phrase', `"${prev.word}" before verb phrase "${s.verbPhrase}"`);
        }
        if (next && NOUN_LIKE.has(next.word)) {
          add('determiner-before-verb-phrase', `verb phrase "${s.verbPhrase}" used as a modifier of "${next.word}"`);
        }
      }
    }
  }

  // 1 (generic): a/an before any other word, by its opening sound.
  tokens.forEach((t, i) => {
    if (!INDEFINITE.has(t.word) || subjectStarts.has(i + 1)) return;
    const next = after(tokens, i);
    if (!next || ARTICLES.has(next.word)) return;
    const vowel = startsWithVowelSound(next.word);
    if ((vowel && t.word === 'a') || (!vowel && t.word === 'an')) {
      add('wrong-article', `"${t.word}" before "${next.word}"`);
    }
  });

  // 3: doubled words, and an article after another determiner.
  tokens.forEach((t, i) => {
    const next = after(tokens, i);
    if (!next) return;
    if (next.word === t.word) add('doubled-word', `"${t.word}" twice in a row`);
    else if (DETERMINERS.has(t.word) && ARTICLES.has(next.word)) add('doubled-word', `"${t.word} ${next.word}"`);
  });

  return problems;
}
