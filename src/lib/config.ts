// THE single source of truth for every tunable value (constitution Principle IV).
// Data only: no logic. Templates, word lists, curves, weights, rule text and evidence wording.
import type { ComponentId, PatternId, Template, TitlePattern, TopicTrait } from './types';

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
 * 12 templates per pattern: 6 with a `{topic}` subject and 6 with a `{keyword}` subject
 * (specs/002-better-title-templates/contracts/template-syntax.md).
 *
 * Subject forms: `{topic}` bare core · `{a:topic}` a/an for singular countable · `{the:topic}`
 * "the" for singular countable · `{Singular|Plural}` agreement with the subject.
 * Random slots: {number} {outcome} {constraint} {mistake} {alternative} {audience} {timeframe}.
 *
 * `avoid` lists the subject traits a template cannot handle (FR-002):
 * - bare subject as a modifier ("{topic} Mistakes"): plural, verbPhrase, postModified, determined
 * - "Master {the:topic}" style objects: verbPhrase, postModified (the short "Master … Without Stress"
 *   and "Can You Master … Fast?" forms keep post-modified subjects, which read fine there)
 * - possessive ("Your {topic}"): the object traits plus determined; oc-12 also uncountable, since
 *   "Your News" or "Your Fishing" does not read naturally
 * - more than about 30 characters of fixed words: long
 * - "{keyword} Success" / "Better at {topic}": anything but activities and fields (uncountable, not mass)
 * - anything but subject-first "{subject}: …" templates: clause (a question or "how to" is no noun)
 * - any added article ({a:…}/{the:…}), possessive or "Which {keyword}": unknownCount (a name such
 *   as "python" or "new york" takes none)
 * - modifiers, adjectives, possessives, price comparisons, "Which" and "Master {the:topic}": fixedName
 *   (a name with its own "the", such as "the beatles", always renders as "the beatles")
 * - modifiers, adjectives, possessives and "Master {the:topic}": superlative ("the best camera" is
 *   a pick, not a thing to master, and "5 Best Camera Mistakes" breaks the phrase)
 * - price comparisons ("Cheap vs Expensive", "Budget or Premium", "Cheap or Premium"): animate (people
 *   or animals), intangible ("news", "history") and activity ("chess", "video editing": done, not
 *   bought); any "Master …" framing: animate and intangible;
 *   "Worth It", "Beginner vs Pro" and "Old vs New": animate; "Why Your … Fail": animate and intangible
 * Every pattern has at least 4 templates with ~22 characters of fixed text or less, so a subject of
 * up to ~37 characters still gives titles under 60 (Constitution VII, FR-003).
 * Every template carries 1–2 power words and passes at least 2 curiosity checks by construction.
 */
const CLAUSE = ['clause'] as const satisfies readonly TopicTrait[];
/** Templates that add an article to the subject: not for a word of unknown countability. */
const ARTICLE = ['clause', 'unknownCount'] as const satisfies readonly TopicTrait[];
const MODIFIER = ['plural', 'verbPhrase', 'postModified', 'determined', 'clause', 'superlative', 'fixedName'] as const satisfies readonly TopicTrait[];
const MODIFIER_LONG = [...MODIFIER, 'long'] as const satisfies readonly TopicTrait[];
/** "Master {the:topic}" style objects. */
const SHORT_OBJECT = ['verbPhrase', 'clause', 'unknownCount', 'superlative', 'animate', 'fixedName'] as const satisfies readonly TopicTrait[];
const OBJECT = [...SHORT_OBJECT, 'postModified'] as const satisfies readonly TopicTrait[];
const POSSESSIVE = ['verbPhrase', 'postModified', 'clause', 'determined', 'unknownCount', 'superlative', 'fixedName'] as const satisfies readonly TopicTrait[];
/** Any "Master …" framing: not for people or animals ("Master Dogs") or things like news. */
const MASTERY = ['animate', 'intangible'] as const satisfies readonly TopicTrait[];
/** Price comparisons: only for things that can be bought, not people, intangibles or activities. */
const PRICE = ['animate', 'intangible', 'activity', 'fixedName'] as const satisfies readonly TopicTrait[];
const COUNT_ADJECTIVE = ['singular', 'verbPhrase', 'postModified', 'determined', 'clause', 'superlative', 'animate', 'fixedName'] as const satisfies readonly TopicTrait[];
const COUNT_ADJECTIVE_LONG = [...COUNT_ADJECTIVE, 'long'] as const satisfies readonly TopicTrait[];
/** "{topic} Success" reads naturally only for activities and fields (uncountable, not mass). */
const ACTIVITY_ONLY = ['singular', 'plural', 'verbPhrase', 'postModified', 'mass', 'determined', 'clause', 'superlative', 'fixedName'] as const satisfies readonly TopicTrait[];

export const TEMPLATES = {
  'outcome-constraint': [
    { id: 'oc-1', text: '{topic}: How to Master {It|Them} Fast {constraint}', avoid: MASTERY },
    { id: 'oc-2', text: '{topic}: Fast Wins in {timeframe}?' },
    { id: 'oc-3', text: 'Master {the:topic} Without Stress', avoid: [...SHORT_OBJECT, 'intangible'] },
    { id: 'oc-4', text: '{topic} in {timeframe}? Easy Wins', avoid: CLAUSE },
    { id: 'oc-5', text: "How I'd Master {the:topic} Fast {constraint}", avoid: [...OBJECT, 'intangible'] },
    { id: 'oc-6', text: '{topic}: Easy to Master Without Stress', avoid: MASTERY },
    { id: 'oc-7', text: '{keyword} Without Stress: Master {It|Them} Fast', avoid: [...CLAUSE, ...MASTERY] },
    { id: 'oc-8', text: '{keyword}: Easy Wins in {timeframe}?' },
    { id: 'oc-9', text: '{keyword}: The Secret to Faster Results {constraint}' },
    { id: 'oc-10', text: '{keyword} {constraint}: Why the Best Improve Fast', avoid: CLAUSE },
    { id: 'oc-11', text: '{keyword} Success {constraint}? The Honest Secret', avoid: ACTIVITY_ONLY },
    { id: 'oc-12', text: 'How to Master Your {keyword} Fast {constraint}', avoid: [...POSSESSIVE, 'uncountable', ...MASTERY] },
  ],
  'mistake-fix': [
    { id: 'mf-1', text: '{number} {topic} Mistakes and the Simple Fix', avoid: MODIFIER },
    { id: 'mf-2', text: 'Why Your {topic} {Fails|Fail} (and the Easy Fix)', avoid: [...POSSESSIVE, 'animate', 'intangible'] },
    { id: 'mf-3', text: '{topic}: Stop {number} Mistakes Fast' },
    { id: 'mf-4', text: '{topic} Gone Wrong? Easy Fix', avoid: CLAUSE },
    { id: 'mf-5', text: '{topic}: Stop These {number} Simple Mistakes' },
    { id: 'mf-6', text: '{topic}: {number} Mistakes, One Secret Fix' },
    { id: 'mf-7', text: '{keyword} Mistakes? The Secret Fix That Works', avoid: MODIFIER_LONG },
    { id: 'mf-8', text: '{number} {keyword} Mistakes Beginners Make (Easy Fix)', avoid: MODIFIER_LONG },
    { id: 'mf-9', text: '{keyword}: {number} Mistakes, Easy Fix' },
    { id: 'mf-10', text: '{keyword}: Fix {number} Mistakes Fast' },
    { id: 'mf-11', text: '{keyword}: {number} Wrong Moves and the Simple Fix' },
    { id: 'mf-12', text: '{keyword}: {number} Mistakes I Wish I Knew About' },
  ],
  'number-method': [
    { id: 'nm-1', text: '{number} Simple {topic} Secrets That Actually Work', avoid: MODIFIER_LONG },
    { id: 'nm-2', text: '{topic}: {number} Secrets for Faster Progress' },
    { id: 'nm-3', text: '{topic}: {number} Fast, Easy Wins' },
    { id: 'nm-4', text: '{topic}: {number} Essential Steps to Master {It|Them}', avoid: MASTERY },
    { id: 'nm-5', text: '{number} Easy Ways to Get Better at {topic} Fast', avoid: ['singular', 'plural', 'postModified', 'mass', 'clause', 'superlative', 'fixedName'] },
    { id: 'nm-6', text: '{topic}: {number} Simple Secrets' },
    { id: 'nm-7', text: '{keyword}: {number} Best Pro Secrets' },
    { id: 'nm-8', text: '{number} Quick {keyword} Secrets I Wish I Knew', avoid: MODIFIER },
    { id: 'nm-9', text: '{keyword}: {number} Secret Steps to Faster Results' },
    { id: 'nm-10', text: '{keyword}: {number} Quick, Proven Wins' },
    { id: 'nm-11', text: 'The {number} Best {keyword} Tips for Faster Results', avoid: MODIFIER_LONG },
    { id: 'nm-12', text: '{keyword} in {number} Steps: The Ultimate Secret', avoid: CLAUSE },
  ],
  versus: [
    { id: 'vs-1', text: 'Cheap vs Expensive {topic}: Which Is Best?', avoid: [...COUNT_ADJECTIVE_LONG, ...PRICE] },
    { id: 'vs-2', text: '{topic}: Honest Pick or Hype?', avoid: ['animate'] },
    { id: 'vs-3', text: '{topic}: Beginner vs Pro, Honest Results', avoid: ['animate'] },
    { id: 'vs-4', text: '{topic}: DIY or Pro? Best Bet' },
    { id: 'vs-5', text: '{topic}: Hard or Easy? The Honest Truth', avoid: ['animate'] },
    { id: 'vs-6', text: 'Old vs New {topic}: The Surprising Winner', avoid: [...COUNT_ADJECTIVE, 'intangible'] },
    { id: 'vs-7', text: '{keyword}: Cheap vs Pricey, Honest Results', avoid: PRICE },
    { id: 'vs-8', text: '{keyword}: Worth It or Not? An Honest Test', avoid: ['animate'] },
    { id: 'vs-9', text: '{keyword}: Easy or Overrated?' },
    { id: 'vs-10', text: '{keyword}: Quick Fix or Hype?' },
    { id: 'vs-11', text: '{keyword}: Old or New? The Honest Secret' },
    { id: 'vs-12', text: 'The Best {keyword} Choice: Cheap or Premium?', avoid: [...MODIFIER, ...PRICE] },
  ],
  question: [
    { id: 'q-1', text: 'What Really Makes {the:topic} Easy to Master?', avoid: [...ARTICLE, 'superlative', ...MASTERY] },
    { id: 'q-2', text: 'Why {Is|Are} {the:topic} So Hard to Master?', avoid: [...ARTICLE, 'superlative', ...MASTERY] },
    { id: 'q-3', text: 'Can You Master {the:topic} Fast?', avoid: [...SHORT_OBJECT, 'intangible'] },
    { id: 'q-4', text: 'How Do the Pros Master {the:topic} So Fast?', avoid: [...OBJECT, 'intangible'] },
    { id: 'q-5', text: 'Honest Review: {Is|Are} {a:topic} Really Worth It?', avoid: [...ARTICLE, 'animate'] },
    { id: 'q-6', text: '{Is|Are} {a:topic} {a Secret Weapon|Secret Weapons}?', avoid: ARTICLE },
    { id: 'q-7', text: 'Which {keyword} {Is|Are} Actually Best for {audience}?', avoid: ['uncountable', 'verbPhrase', 'postModified', 'long', 'determined', 'clause', 'unknownCount', 'superlative', 'animate', 'fixedName'] },
    { id: 'q-8', text: '{keyword}: How Long to Really Master {It|Them}?', avoid: MASTERY },
    { id: 'q-9', text: '{keyword}: How Do the Best Improve So Fast?' },
    { id: 'q-10', text: '{keyword}: Are You Making These {number} Simple Mistakes?', avoid: ['long'] },
    { id: 'q-11', text: '{keyword}: The Simple Secret?' },
    { id: 'q-12', text: "{keyword}: What's the Secret?" },
  ],
} as const satisfies Record<PatternId, readonly Template[]>;

/** Word lists for the random slots. Keys match the slot names. Short, and free of power words (R5). */
export const SLOT_WORDS = {
  number: ['3', '5', '7', '10'],
  outcome: ['Better Results', 'Real Progress', 'Pro Results', 'Steady Progress', 'Results That Last'],
  constraint: ['on a Budget', 'With Zero Experience', 'in Your Spare Time', 'Without Expensive Gear', 'in 10 Minutes a Day'],
  mistake: ['Rushing the Basics', 'Skipping Practice', 'Copying the Pros', 'Buying Too Much Gear', 'Ignoring the Basics'],
  alternative: ['the Old Way', 'the Lazy Way', 'the Pro Way', 'the Slow Way', 'the Usual Way'],
  audience: ['Beginners', 'Busy People', 'Students', 'Busy Parents', 'Total Beginners'],
  timeframe: ['7 Days', '30 Days', 'One Weekend', '2 Weeks', 'a Month'],
} as const satisfies Record<string, readonly string[]>;

/**
 * Lexicon for grammar.ts (specs/002-better-title-templates research R3). General English facts
 * only: no entry exists to fix a particular topic (FR-007).
 */
export const GRAMMAR = {
  /** A head noun is the last word before the first of these (after the first word). */
  prepositions: ['for', 'of', 'with', 'in', 'on', 'to', 'at', 'from'],
  /** Trailing adverbs skipped when finding the head ("learning spanish fast" → "spanish"). */
  trailingAdverbs: ['fast', 'quickly', 'easily', 'online', 'cheaply', 'alone', 'abroad', 'daily', 'together'],
  /** Mass nouns from hobby, learning, travel and money domains. */
  uncountableHeads: [
    'advice', 'art', 'bread', 'chess', 'coffee', 'cardio', 'equipment', 'espresso', 'finance', 'fitness',
    'food', 'furniture', 'gear', 'grammar', 'health', 'history', 'homework', 'information', 'jewelry',
    'knowledge', 'luggage', 'makeup', 'math', 'money', 'music', 'news', 'nutrition', 'photography', 'poetry',
    'pottery', 'prep', 'research', 'rice', 'skincare', 'sleep', 'software', 'tea', 'travel', 'water',
    'weather', 'wellness', 'wine', 'yoga', 'english', 'spanish', 'french', 'german', 'japanese', 'italian',
    // Music genres.
    'jazz', 'blues', 'rock', 'hip-hop', 'pop', 'reggae', 'punk', 'funk', 'techno', 'folk', 'gospel', 'ska',
    // Materials.
    'glass', 'wood', 'clay', 'leather', 'cotton', 'wool', 'silk', 'steel', 'concrete', 'plastic', 'resin',
    'denim', 'yarn', 'gold', 'silver', 'sand', 'soil', 'compost',
    // Foods and drinks.
    'butter', 'cheese', 'chocolate', 'honey', 'pasta', 'sugar', 'flour', 'salt', 'meat', 'milk', 'beer', 'kombucha',
    // General mass nouns.
    'clothing', 'laundry', 'housework', 'traffic', 'feedback', 'content', 'data', 'electricity', 'energy',
    'confidence', 'motivation', 'productivity', 'happiness', 'stress', 'anxiety', 'luck', 'patience', 'fun',
    // Fields of study and practice ("data science", "graphic design"); see also `fieldSuffixes`.
    'science', 'design', 'medicine', 'law', 'architecture', 'philosophy', 'literature', 'geography',
    'calculus', 'algebra', 'geometry', 'astronomy',
  ],
  /**
   * Uncountable heads that name an activity, skill or field ("better at chess"), as opposed to a
   * substance or thing ("coffee", "news", "glass"). Heads ending in -ing or -ics count as activities.
   */
  activityHeads: [
    'art', 'chess', 'cardio', 'finance', 'fitness', 'grammar', 'history', 'math', 'music', 'nutrition',
    'photography', 'poetry', 'pottery', 'prep', 'research', 'skincare', 'travel', 'yoga', 'homework', 'makeup',
    'english', 'spanish', 'french', 'german', 'japanese', 'italian',
    'jazz', 'blues', 'rock', 'hip-hop', 'pop', 'reggae', 'punk', 'funk', 'techno', 'folk', 'gospel', 'ska',
    'laundry', 'housework', 'productivity',
    'science', 'design', 'medicine', 'law', 'architecture', 'philosophy', 'literature', 'geography',
    'calculus', 'algebra', 'geometry', 'astronomy',
  ],
  /** Possessives and demonstratives: a phrase opening with one already has its determiner. */
  determiners: ['my', 'your', 'our', 'his', 'her', 'its', 'their', 'this', 'these', 'that', 'those'],
  /** A phrase of 2+ words opening with one is a question clause ("why sourdough fails"); "how to X" is rewritten. */
  questionWords: ['how', 'why', 'what', 'when', 'where', 'which', 'who'],
  irregularPlurals: ['people', 'children', 'men', 'women', 'feet', 'teeth', 'mice', 'geese'],
  /** Words ending in "s" that are not plurals by these endings. */
  notPluralEndings: ['ss', 'us', 'is', 'ics'],
  /** Vowel letters read with a consonant sound ("a ukulele", "a one-pot meal"). */
  consonantSoundPrefixes: ['uni', 'use', 'usu', 'uti', 'uk', 'eu', 'one', 'once', 'ewe'],
  /** Words with a silent h ("an hour"). Matched as prefixes. */
  silentH: ['hour', 'honest', 'honor', 'honour', 'heir', 'herb'],
  /** Numbers read with a vowel sound: any starting with 8, and exactly 11 or 18. */
  vowelDigits: { leading: '8', exact: ['11', '18'] },
  /**
   * Unambiguous imperative verbs; a phrase of 2+ words starting with one is a verb phrase ("cook
   * rice"). Verbs that are also common noun modifiers ("paint colors", "plant care", "train travel",
   * "clean eating", "repair shop", "style tips") are left out: any word directly followed by an
   * article or a determiner is read as a verb anyway ("paint a room", "train your dog").
   */
  leadingVerbs: [
    'learn', 'make', 'build', 'start', 'grow', 'bake', 'play', 'draw', 'write', 'lose', 'fix', 'save',
    'invest', 'speak', 'sing', 'edit', 'knit', 'sew', 'study', 'read', 'swim', 'ride', 'drive', 'brew',
    'organize', 'declutter', 'meditate',
    'cook', 'fold', 'install', 'wash', 'teach', 'raise', 'adopt', 'buy', 'sell', 'choose', 'find',
    'improve', 'prepare', 'assemble', 'decorate', 'renovate', 'sharpen', 'boil',
  ],
  /**
   * Words that can come before an article or determiner without being a verb ("half a marathon",
   * "all the gear", "such a mess"), so the verb-before-object rule skips them.
   */
  notVerbsBeforeObject: ['half', 'all', 'both', 'such', 'quite', 'rather', 'what', 'once', 'twice', 'many'],
  /**
   * Superlative and ranking words; a phrase of 2+ words opening with one names a ranked pick, which
   * takes "the" where an article is needed. Words ending in -iest of 7+ letters count too ("easiest").
   */
  superlatives: [
    'best', 'worst', 'top', 'ultimate', 'greatest', 'cheapest', 'fastest', 'latest', 'newest', 'biggest',
    'smallest', 'simplest', 'strongest', 'finest', 'safest', 'lightest', 'most', 'least',
  ],
  /** Suffixes of fields of study, read as uncountable fields like "-ics" ("biology", "chemistry"). */
  fieldSuffixes: ['ology', 'istry'],
  /**
   * Common countable nouns that may head a topic and take a/an ("a ukulele", "an espresso machine").
   * Any other head that is singular by form ("python", "new york") gets `unknownCount` and no added
   * article.
   */
  countableNouns: [
    'ukulele', 'guitar', 'piano', 'violin', 'cello', 'drum', 'flute', 'trumpet', 'saxophone', 'harmonica',
    'banjo', 'synthesizer', 'camera', 'lens', 'laptop', 'computer', 'phone', 'smartphone', 'tablet', 'drone',
    'printer', 'monitor', 'keyboard', 'microphone', 'speaker', 'router', 'bike', 'bicycle', 'unicycle',
    'skateboard', 'scooter', 'car', 'truck', 'motorcycle', 'boat', 'kayak', 'canoe', 'tent', 'backpack',
    'cake', 'pie', 'cookie', 'sandwich', 'burger', 'smoothie', 'cocktail', 'garden', 'aquarium', 'terrarium',
    'house', 'apartment', 'kitchen', 'bathroom', 'bedroom', 'room', 'wardrobe', 'closet', 'desk', 'chair',
    'sofa', 'couch', 'bed', 'mattress', 'puppy', 'dog', 'cat', 'kitten', 'horse', 'rabbit', 'hamster',
    'parrot', 'podcast', 'blog', 'website', 'channel', 'newsletter', 'startup', 'business', 'resume',
    'portfolio', 'interview', 'essay', 'novel', 'book', 'poem', 'song', 'album', 'marathon', 'triathlon',
    'workout', 'diet', 'budget', 'wedding', 'tattoo', 'haircut', 'beard', 'watch', 'wristwatch', 'ring',
    // Everyday heads of compound nouns ("espresso machine", "wedding speech", "sourdough starter").
    'machine', 'maker', 'fryer', 'oven', 'stove', 'grill', 'blender', 'mixer', 'kettle', 'grinder', 'pan',
    'pot', 'knife', 'starter', 'speech', 'presentation', 'course', 'class', 'lesson', 'exam', 'test', 'degree',
    'plan', 'routine', 'schedule', 'recipe', 'meal', 'dish', 'snack', 'salad', 'soup', 'pizza', 'loaf',
    'gym', 'setup', 'kit', 'tool', 'app', 'game', 'console', 'controller', 'headset', 'tv', 'television',
    'video', 'vlog', 'photo', 'picture', 'sketch', 'story', 'script', 'letter',
    'project', 'system', 'engine', 'battery', 'charger', 'light', 'lamp', 'heater', 'fan', 'table', 'shelf',
    'cabinet', 'bag', 'suitcase', 'shoe', 'boot', 'jacket', 'coat', 'dress', 'suit', 'shirt', 'sweater',
    'quilt', 'blanket', 'rug', 'lawn', 'pool', 'deck', 'fence', 'roof', 'garage', 'shed', 'trip', 'vacation',
    'holiday', 'party', 'job', 'career', 'raise', 'loan', 'mortgage', 'account', 'habit', 'goal',
  ],
  /** Heads naming people or animals, singular and plural. */
  animateHeads: [
    'kid', 'kids', 'child', 'children', 'baby', 'babies', 'toddler', 'toddlers', 'teen', 'teens', 'teenager',
    'teenagers', 'person', 'people', 'man', 'men', 'woman', 'women', 'parent', 'parents', 'family', 'families',
    'friend', 'friends', 'partner', 'partners', 'husband', 'wife', 'student', 'students', 'employee',
    'employees', 'customer', 'customers', 'client', 'clients', 'dog', 'dogs', 'cat', 'cats', 'puppy',
    'puppies', 'kitten', 'kittens', 'horse', 'horses', 'rabbit', 'rabbits', 'hamster', 'hamsters', 'parrot',
    'parrots', 'pet', 'pets', 'bird', 'birds',
  ],
  /** Heads naming something that cannot be bought, so price comparisons do not apply. */
  intangibleHeads: [
    'news', 'history', 'advice', 'information', 'knowledge', 'grammar', 'math', 'poetry', 'research',
    'homework', 'weather', 'luck', 'patience', 'happiness', 'motivation', 'confidence', 'stress', 'anxiety',
    'sleep', 'traffic', 'feedback', 'productivity', 'health', 'science', 'philosophy', 'literature',
  ],
  /** Verbs that double their final consonant in the gerund (swim → swimming). */
  gerundDoubling: [
    'swim', 'knit', 'plan', 'run', 'jog', 'shop', 'chop', 'skip', 'begin', 'stop', 'sit', 'cut', 'dig', 'get',
    'put', 'set', 'win', 'hit', 'quit', 'chat', 'drop', 'ship', 'grab', 'spin', 'trim', 'wrap', 'prep', 'jam', 'map',
  ],
  longWords: 5,
  longChars: 35,
} as const;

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
