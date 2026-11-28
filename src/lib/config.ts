// THE single source of truth for every tunable value (constitution Principle IV).
// Data only: no logic. Templates, word lists, curves, weights, rule text and evidence wording.
import type { ComponentId, PatternId, Template, TitlePattern } from './types';

/** Ordered: this is also the interleave order of generated ideas (OC, MF, NM, VS, Q). */
export const PATTERNS = [
  {
    id: 'outcome-constraint',
    label: 'Outcome + Constraint',
    description: 'Promises a result within a limit of time, money or skill.',
  },
  {
    id: 'mistake-fix',
    label: 'Mistake + Fix',
    description: 'Names a common mistake and offers the fix.',
  },
  {
    id: 'number-method',
    label: 'Number + Method',
    description: 'A numbered list of tips, steps or techniques.',
  },
  {
    id: 'versus',
    label: 'Versus',
    description: 'Compares two options so the viewer can pick a side.',
  },
  {
    id: 'question',
    label: 'Question',
    description: 'Asks the question the viewer already has.',
  },
] as const satisfies readonly TitlePattern[];

/**
 * 8 templates per pattern; exactly 4 contain `{keyword}`.
 * Slots: {topic} {keyword} {number} {outcome} {constraint} {mistake} {alternative} {audience} {timeframe}.
 * `{topic}` and `{keyword}` are inserted as noun phrases, so every template must read correctly
 * with any noun phrase ("chess", "home espresso for beginners").
 */
export const TEMPLATES = {
  'outcome-constraint': [
    { id: 'oc-1', text: 'Master {topic} in {timeframe}' },
    { id: 'oc-2', text: 'Get {outcome} From {topic} {constraint}' },
    { id: 'oc-3', text: '{topic} {constraint}: The Simple Guide' },
    { id: 'oc-4', text: 'How to Improve at {topic} {constraint}' },
    { id: 'oc-5', text: '{keyword} {constraint}: {outcome} in {timeframe}' },
    { id: 'oc-6', text: 'The Easy Way to {keyword} Success {constraint}' },
    { id: 'oc-7', text: '{keyword} for {audience}: {outcome} {constraint}' },
    { id: 'oc-8', text: 'Level Up Your {keyword} in {timeframe}, No Experience Needed' },
  ],
  'mistake-fix': [
    { id: 'mf-1', text: 'Stop Making These {number} {topic} Mistakes' },
    { id: 'mf-2', text: '{number} {topic} Mistakes Beginners Make (and How to Fix Them)' },
    { id: 'mf-3', text: 'The {topic} Mistake Nobody Tells You About' },
    { id: 'mf-4', text: 'Stop {mistake}: The {topic} Fix That Actually Works' },
    { id: 'mf-5', text: '{number} {keyword} Mistakes That Ruin Your Results' },
    { id: 'mf-6', text: 'Fix This {keyword} Mistake Before It Costs You' },
    { id: 'mf-7', text: 'Common {keyword} Mistakes and the Easy Fix for Each' },
    { id: 'mf-8', text: '{mistake}? Here Is How to Fix Your {keyword}' },
  ],
  'number-method': [
    { id: 'nm-1', text: '{number} {topic} Tips That Actually Work' },
    { id: 'nm-2', text: '{number} Simple Steps to Better {topic}' },
    { id: 'nm-3', text: 'The {number}-Step {topic} Method Anyone Can Follow' },
    { id: 'nm-4', text: '{number} Proven {topic} Techniques for {audience}' },
    { id: 'nm-5', text: '{number} {keyword} Tricks I Wish I Knew Sooner' },
    { id: 'nm-6', text: 'My {number}-Step {keyword} Routine for {outcome}' },
    { id: 'nm-7', text: '{keyword}: {number} Essential Techniques in {timeframe}' },
    { id: 'nm-8', text: '{number} {keyword} Secrets the Pros Use' },
  ],
  versus: [
    { id: 'vs-1', text: '{topic} on a Budget vs All Out: Which Wins?' },
    { id: 'vs-2', text: '{topic} vs {alternative}: Which Is Better?' },
    { id: 'vs-3', text: 'Beginner vs Pro: {topic} Compared' },
    { id: 'vs-4', text: '{alternative} or Classic {topic}? An Honest Comparison' },
    { id: 'vs-5', text: '{keyword} vs {alternative}: The Honest Truth' },
    { id: 'vs-6', text: 'Cheap vs Expensive {keyword}: Is It Worth It?' },
    { id: 'vs-7', text: '{keyword}: {alternative} vs the Classic Method' },
    { id: 'vs-8', text: 'Old vs New {keyword}: What Actually Works' },
  ],
  question: [
    { id: 'q-1', text: 'Is {topic} Actually Worth It?' },
    { id: 'q-2', text: 'Why Is {topic} So Hard? (The Real Answer)' },
    { id: 'q-3', text: 'What Nobody Tells You About {topic}' },
    { id: 'q-4', text: 'How Do the Pros Approach {topic}?' },
    { id: 'q-5', text: 'Is {keyword} Worth It for {audience}?' },
    { id: 'q-6', text: 'Why Your {keyword} Is Not Working (and the Fix)' },
    { id: 'q-7', text: 'What Is the Best Way to Learn {keyword}?' },
    { id: 'q-8', text: 'How Long Does {keyword} Really Take to Master?' },
  ],
} as const satisfies Record<PatternId, readonly Template[]>;

/** Word lists for the random slots. Keys match the slot names. */
export const SLOT_WORDS = {
  number: ['3', '5', '7', '10'],
  outcome: ['Better Results', 'Pro-Level Results', 'Real Progress', 'Faster Results', 'Results That Last'],
  constraint: ['Without Expensive Gear', 'on a Tight Budget', 'With Zero Experience', 'in Your Spare Time', 'Without Wasting Money'],
  mistake: ['Rushing the Basics', 'Skipping Practice', 'Copying the Pros', 'Buying Too Much Gear', 'Ignoring the Fundamentals'],
  alternative: ['Cheap Gear', 'Premium Gear', 'Doing It Yourself', 'Hiring a Pro', 'Online Courses'],
  audience: ['Total Beginners', 'Busy People', 'Students', 'Busy Parents', 'Absolute Beginners'],
  timeframe: ['7 Days', '30 Days', 'One Weekend', '10 Minutes a Day', '2 Weeks'],
} as const satisfies Record<string, readonly string[]>;

/** Words that stay lowercase in title case unless they come first (or follow a colon). */
export const TITLE_CASE_MINOR_WORDS = ['a', 'an', 'the', 'and', 'or', 'for', 'to', 'of', 'in', 'on', 'at', 'vs', 'with'] as const;

/** Distinct, case-insensitive; multi-word phrases count once. */
export const POWER_WORDS = [
  'ultimate', 'proven', 'secret', 'secrets', 'simple', 'easy', 'essential', 'instantly', 'effortless',
  'complete', 'best', 'perfect', 'fast', 'faster', 'quick', 'powerful', 'surprising', 'genius',
  'foolproof', 'honest', 'master', 'mistakes', 'insane', 'step-by-step', 'game-changing', 'like a pro',
] as const;

export const CURIOSITY = {
  /** A question mark also passes the hook check. */
  hookWords: ['why', 'how', 'what', 'which', 'should', 'does', 'can'],
  contrastWords: ['vs', 'versus', 'instead', 'but', 'without', 'not', 'never', 'stop', 'wrong', "isn't", 'or'],
  outcomeWords: [
    'master', 'better', 'faster', 'results', 'success', 'improve', 'level up', 'like a pro', 'fix',
    'works', 'wins', 'progress', 'finally',
  ],
  gapPhrases: [
    'secret', 'secrets', 'nobody tells you', 'actually', 'the truth', 'really', 'hidden', 'surprising',
    'i wish i knew', 'what happens', 'the real answer',
  ],
} as const;

export const CLARITY = {
  fillerWords: ['very', 'just', 'basically', 'stuff', 'things', 'literally', 'totally', 'simply', 'kind of', 'sort of'],
  jargon: ['synergy', 'leverage', 'paradigm', 'utilize', 'holistic', 'optimize', 'actionable', 'scalable', 'bandwidth', 'ecosystem'],
  /** ALL-CAPS tokens of 2+ letters count as acronyms (jargon) unless listed here. */
  knownAcronyms: ['DIY', 'TV', 'PC', 'AI', 'USA', 'UK', 'FAQ', 'OK'],
  maxWords: 12,
  /** Topic-terms check passes with all main terms, or this many when there are more than `allTermsUpTo`. */
  allTermsUpTo: 3,
  minTermsWhenMany: 2,
  /** At most this many ALL-CAPS words before it counts as shouting. */
  maxCapsWords: 1,
  shoutingPunctuation: ['!!', '??'],
} as const;

/** Research R6. */
export const STOPWORDS = [
  'a', 'an', 'the', 'for', 'of', 'to', 'in', 'on', 'at', 'and', 'or', 'with', 'how', 'my', 'your',
  'beginners', 'beginner',
] as const;

/** Research R5. 30–59 → 100; < 30 → 100 − 4·(30 − n); ≥ 60 → 85 − 5·(n − 60); floored at 0. */
export const LENGTH = {
  idealMin: 30,
  idealMax: 59,
  shortPenaltyPerChar: 4,
  overLimit: 60,
  overStart: 85,
  overPenaltyPerChar: 5,
} as const;

/** Score by count of distinct power words: 0, 1, 2, 3, 4+. */
export const POWER_CURVE = [0, 60, 100, 90, 70] as const;

export const KEYWORD = { earlyWithin: 20, early: 100, later: 80, allWords: 50, someWords: 25, none: 0 } as const;

export const CHECK_POINTS = 20;

export const WEIGHTS = {
  curiosity: 1,
  clarity: 1,
  length: 1,
  powerWords: 1,
  keywordMatch: 1,
} as const satisfies Record<ComponentId, number>;

/** Display order of the components (also the order used in the formula and CSV). */
export const COMPONENT_ORDER = ['curiosity', 'clarity', 'length', 'powerWords', 'keywordMatch'] as const satisfies readonly ComponentId[];

export const COMPONENT_LABELS = {
  curiosity: 'Curiosity',
  clarity: 'Clarity',
  length: 'Length',
  powerWords: 'Power Words',
  keywordMatch: 'Keyword Match',
} as const satisfies Record<ComponentId, string>;

export const RULE_TEXT = {
  curiosity:
    '5 checks worth 20 points each: a question or why/how hook, a specific number, a contrast word, a promised outcome, and a curiosity-gap phrase.',
  clarity:
    '5 checks worth 20 points each: no filler words, no jargon or acronyms, 12 words or fewer, the topic’s main terms present (all of them, or at least 2 when there are more than 3), and no shouting (at most 1 ALL-CAPS word, no "!!" or "??").',
  length:
    '30–59 characters scores 100. Below 30 loses 4 points per missing character. From 60 characters it starts at 85 and loses 5 points per character over 60. Never below 0.',
  powerWords:
    'Counts distinct power words: 0 → 0, 1 → 60, 2 → 100, 3 → 90, 4 or more → 70. Using more than 2 is treated as stuffing and lowers the score.',
  keywordMatch:
    'Keyword phrase within the first 20 characters → 100, later in the title → 80, all keyword words but not together → 50, some words → 25, none → 0. With no keyword, the percentage of the topic’s main terms present.',
} as const satisfies Record<ComponentId, string>;

/** Checks for curiosity and clarity: labels and detail wording. `{x}` placeholders are filled by the scorer. */
export const CHECKS = {
  curiosity: {
    hook: { id: 'curiosity.hook', label: 'Question or why/how hook', found: 'Found: {list}', missing: 'No question mark or why/how/what hook' },
    number: { id: 'curiosity.number', label: 'Specific number', found: 'Found: {list}', missing: 'No specific number' },
    contrast: { id: 'curiosity.contrast', label: 'Contrast', found: 'Found: {list}', missing: 'No contrast word (for example "vs", "without", "stop")' },
    outcome: { id: 'curiosity.outcome', label: 'Promised outcome', found: 'Found: {list}', missing: 'No promised outcome (for example "better", "results", "master")' },
    gap: { id: 'curiosity.gap', label: 'Curiosity gap', found: 'Found: {list}', missing: 'No curiosity-gap phrase (for example "secret", "nobody tells you", "actually")' },
  },
  clarity: {
    noFiller: { id: 'clarity.noFiller', label: 'No filler words', passed: 'No filler words', failed: 'Filler words: {list}' },
    noJargon: { id: 'clarity.noJargon', label: 'No jargon or acronyms', passed: 'No jargon or acronyms', failed: 'Jargon or acronyms: {list}' },
    wordCount: { id: 'clarity.wordCount', label: '12 words or fewer', passed: '{count} words', failed: '{count} words, over the {max}-word limit' },
    topicTerms: {
      id: 'clarity.topicTerms',
      label: 'Topic terms present',
      passed: 'Contains {matched} of {total} main terms: {list}',
      failed: 'Contains {matched} of {total} main terms; needs {needed}. Missing: {missing}',
    },
    noShouting: {
      id: 'clarity.noShouting',
      label: 'No shouting',
      passed: 'No repeated "!!"/"??" and at most 1 ALL-CAPS word',
      capsFailed: '{count} ALL-CAPS words: {list}',
      punctuationFailed: 'Repeated punctuation: {list}',
    },
  },
} as const;

/** Evidence sentence templates. `{x}` placeholders are filled by the scorer. */
export const EVIDENCE = {
  checksSummary: '{passed} of 5 checks passed: {points} points.',
  checksPassedList: 'Passed: {list}.',
  checksFailedList: 'Not passed: {list}.',
  lengthIdeal: '{n} characters — within the ideal {min}–{max} range',
  lengthShort: '{n} characters — {d} under the ideal {min}–{max} range: 100 − {p} × {d} = {raw}',
  lengthOver: '{n} characters — at or over the {limit}-character guideline: {start} − {p} × {d} = {raw}',
  floored: 'Floored at 0.',
  powerNone: 'No power words found. Adding one, such as "{example}", would raise this score.',
  powerFound: 'Found {count} distinct power word(s): {list}.',
  powerStuffing: 'Stuffing reduction: {count} power words score {value}, below the 2-word peak of 100.',
  keywordEarly: 'Keyword "{keyword}" found at character {pos}, within the first {within} characters.',
  keywordLater: 'Keyword "{keyword}" found at character {pos}, after the first {within} characters.',
  keywordAllWords: 'All words of keyword "{keyword}" appear, but not together as one phrase.',
  keywordSomeWords: 'Keyword "{keyword}" not found as a phrase; only some of its words appear: {list}.',
  keywordNone: 'Keyword "{keyword}" not found, and none of its words appear.',
  keywordFromTopic:
    'No keyword was given, so this was scored against the topic: {matched} of {total} main terms present ({list}).',
} as const;

/** Example used in the "no power words" evidence (US2 scenario 3). */
export const POWER_WORD_EXAMPLE = 'proven';

export const LIMITS = { topicMax: 100, keywordMax: 60 } as const;

/** Separator between topic and keyword in the seed string (U+241F, research R2). */
export const SEED_SEPARATOR = '␟';

/** Max re-draws of a duplicate title before moving to the next template (research R3). */
export const DUPLICATE_RETRIES = 5;
