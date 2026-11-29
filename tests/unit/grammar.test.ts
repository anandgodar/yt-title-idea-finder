import { describe, expect, it } from 'vitest';
import { agree, analyzePhrase, gerund, indefiniteArticle, renderPhrase, startsWithVowelSound } from '../../src/lib/grammar';
import { normalize } from '../../src/lib/normalize';
import type { PhraseInfo, TopicTrait } from '../../src/lib/types';

type Expect = Pick<PhraseInfo, 'core' | 'leadingArticle' | 'head' | 'number' | 'vowelSound'> & { traits: TopicTrait[] };

// The 16 tricky topics (bench/tricky-topics.json) plus a handful of general topics.
const CASES: Array<[string, Expect]> = [
  ['air fryers', { core: 'air fryers', leadingArticle: null, head: 'fryers', number: 'plural', vowelSound: true, traits: ['plural'] }],
  ['houseplants', { core: 'houseplants', leadingArticle: null, head: 'houseplants', number: 'plural', vowelSound: false, traits: ['plural'] }],
  ['sourdough starters', { core: 'sourdough starters', leadingArticle: null, head: 'starters', number: 'plural', vowelSound: false, traits: ['plural'] }],
  ['electric guitar', { core: 'electric guitar', leadingArticle: null, head: 'guitar', number: 'singular', vowelSound: true, traits: ['singular'] }],
  ['online course', { core: 'online course', leadingArticle: null, head: 'course', number: 'singular', vowelSound: true, traits: ['singular'] }],
  ['hour-long workout', { core: 'hour-long workout', leadingArticle: null, head: 'workout', number: 'singular', vowelSound: true, traits: ['singular'] }],
  ['ukulele', { core: 'ukulele', leadingArticle: null, head: 'ukulele', number: 'singular', vowelSound: false, traits: ['singular'] }],
  ['one-pot meals', { core: 'one-pot meals', leadingArticle: null, head: 'meals', number: 'plural', vowelSound: false, traits: ['plural'] }],
  ['coffee', { core: 'coffee', leadingArticle: null, head: 'coffee', number: 'uncountable', vowelSound: false, traits: ['mass', 'uncountable'] }],
  ['home espresso', { core: 'home espresso', leadingArticle: null, head: 'espresso', number: 'uncountable', vowelSound: false, traits: ['mass', 'uncountable'] }],
  ['personal finance', { core: 'personal finance', leadingArticle: null, head: 'finance', number: 'uncountable', vowelSound: false, traits: ['activity', 'uncountable'] }],
  [
    'budget meal prep for college students',
    { core: 'budget meal prep for college students', leadingArticle: null, head: 'prep', number: 'uncountable', vowelSound: false, traits: ['activity', 'long', 'postModified', 'uncountable'] },
  ],
  [
    'beginner watercolor painting techniques',
    { core: 'beginner watercolor painting techniques', leadingArticle: null, head: 'techniques', number: 'plural', vowelSound: false, traits: ['long', 'plural'] },
  ],
  ['the keto diet', { core: 'keto diet', leadingArticle: 'the', head: 'diet', number: 'singular', vowelSound: false, traits: ['singular'] }],
  ['learn piano', { core: 'learning piano', leadingArticle: null, head: 'piano', number: 'uncountable', vowelSound: false, traits: ['uncountable', 'verbPhrase'] }],
  [
    'home espresso for beginners',
    { core: 'home espresso for beginners', leadingArticle: null, head: 'espresso', number: 'uncountable', vowelSound: false, traits: ['mass', 'postModified', 'uncountable'] },
  ],
  ['espresso machine', { core: 'espresso machine', leadingArticle: null, head: 'machine', number: 'singular', vowelSound: true, traits: ['singular'] }],
  // General topics.
  ['chess', { core: 'chess', leadingArticle: null, head: 'chess', number: 'uncountable', vowelSound: false, traits: ['activity', 'uncountable'] }],
  ['vegetable gardening', { core: 'vegetable gardening', leadingArticle: null, head: 'gardening', number: 'uncountable', vowelSound: false, traits: ['activity', 'uncountable'] }],
  ['index funds', { core: 'index funds', leadingArticle: null, head: 'funds', number: 'plural', vowelSound: true, traits: ['plural'] }],
  ['bake bread', { core: 'baking bread', leadingArticle: null, head: 'bread', number: 'uncountable', vowelSound: false, traits: ['uncountable', 'verbPhrase'] }],
  ['swim faster', { core: 'swimming faster', leadingArticle: null, head: 'faster', number: 'uncountable', vowelSound: false, traits: ['uncountable', 'verbPhrase'] }],
  ['an umbrella', { core: 'umbrella', leadingArticle: 'an', head: 'umbrella', number: 'singular', vowelSound: true, traits: ['singular'] }],
  ['university applications', { core: 'university applications', leadingArticle: null, head: 'applications', number: 'plural', vowelSound: false, traits: ['plural'] }],
  ['electronics', { core: 'electronics', leadingArticle: null, head: 'electronics', number: 'uncountable', vowelSound: true, traits: ['activity', 'uncountable'] }],
  ['glass', { core: 'glass', leadingArticle: null, head: 'glass', number: 'uncountable', vowelSound: false, traits: ['mass', 'uncountable'] }],
  ['raising children', { core: 'raising children', leadingArticle: null, head: 'children', number: 'plural', vowelSound: false, traits: ['animate', 'plural'] }],
  ['learning spanish fast', { core: 'learning spanish fast', leadingArticle: null, head: 'spanish', number: 'uncountable', vowelSound: false, traits: ['activity', 'uncountable'] }],
  ['8-bit music', { core: '8-bit music', leadingArticle: null, head: 'music', number: 'uncountable', vowelSound: true, traits: ['activity', 'uncountable'] }],
  // Mass nouns (T041): music genres are activities ("better at jazz"); materials and stuff are mass.
  ['jazz', { core: 'jazz', leadingArticle: null, head: 'jazz', number: 'uncountable', vowelSound: false, traits: ['activity', 'uncountable'] }],
  ['blues guitar', { core: 'blues guitar', leadingArticle: null, head: 'guitar', number: 'singular', vowelSound: false, traits: ['singular'] }],
  ['blues', { core: 'blues', leadingArticle: null, head: 'blues', number: 'uncountable', vowelSound: false, traits: ['activity', 'uncountable'] }],
  ['hip-hop', { core: 'hip-hop', leadingArticle: null, head: 'hip-hop', number: 'uncountable', vowelSound: false, traits: ['activity', 'uncountable'] }],
  ['wood', { core: 'wood', leadingArticle: null, head: 'wood', number: 'uncountable', vowelSound: false, traits: ['mass', 'uncountable'] }],
  ['polymer clay', { core: 'polymer clay', leadingArticle: null, head: 'clay', number: 'uncountable', vowelSound: false, traits: ['mass', 'uncountable'] }],
  ['leather', { core: 'leather', leadingArticle: null, head: 'leather', number: 'uncountable', vowelSound: false, traits: ['mass', 'uncountable'] }],
  ['news', { core: 'news', leadingArticle: null, head: 'news', number: 'uncountable', vowelSound: false, traits: ['intangible', 'mass', 'uncountable'] }],
  ['fishing', { core: 'fishing', leadingArticle: null, head: 'fishing', number: 'uncountable', vowelSound: false, traits: ['activity', 'uncountable'] }],
  // Leading possessive or demonstrative (T039): kept in the core, no article added.
  ['my first marathon', { core: 'my first marathon', leadingArticle: null, head: 'marathon', number: 'singular', vowelSound: false, traits: ['determined', 'singular'] }],
  ['your morning routine', { core: 'your morning routine', leadingArticle: null, head: 'routine', number: 'singular', vowelSound: false, traits: ['determined', 'singular'] }],
  ['these running shoes', { core: 'these running shoes', leadingArticle: null, head: 'shoes', number: 'plural', vowelSound: false, traits: ['determined', 'plural'] }],
  ['our home gym', { core: 'our home gym', leadingArticle: null, head: 'gym', number: 'singular', vowelSound: true, traits: ['determined', 'singular'] }],
  // How-to and question phrasings (T040).
  ['how to start a podcast', { core: 'starting a podcast', leadingArticle: null, head: 'podcast', number: 'uncountable', vowelSound: false, traits: ['uncountable', 'verbPhrase'] }],
  ['how to get fit', { core: 'getting fit', leadingArticle: null, head: 'fit', number: 'uncountable', vowelSound: false, traits: ['uncountable', 'verbPhrase'] }],
  ['how to', { core: 'how to', leadingArticle: null, head: 'how', number: 'uncountable', vowelSound: false, traits: ['clause', 'uncountable'] }],
  ['why sourdough fails', { core: 'why sourdough fails', leadingArticle: null, head: 'fails', number: 'uncountable', vowelSound: false, traits: ['clause', 'uncountable'] }],
  ['what is keto', { core: 'what is keto', leadingArticle: null, head: 'keto', number: 'uncountable', vowelSound: false, traits: ['clause', 'uncountable'] }],
  ['the', { core: 'the', leadingArticle: null, head: 'the', number: 'uncountable', vowelSound: false, traits: ['clause', 'uncountable'] }],
  [
    'restoring vintage mechanical wristwatches',
    { core: 'restoring vintage mechanical wristwatches', leadingArticle: null, head: 'wristwatches', number: 'plural', vowelSound: false, traits: ['long', 'plural'] },
  ],
  // Names and fields of study (T045): a lone word of unknown countability takes no article.
  ['minecraft', { core: 'minecraft', leadingArticle: null, head: 'minecraft', number: 'singular', vowelSound: false, traits: ['singular', 'unknownCount'] }],
  ['excel', { core: 'excel', leadingArticle: null, head: 'excel', number: 'singular', vowelSound: true, traits: ['singular', 'unknownCount'] }],
  ['python', { core: 'python', leadingArticle: null, head: 'python', number: 'singular', vowelSound: false, traits: ['singular', 'unknownCount'] }],
  ['drone', { core: 'drone', leadingArticle: null, head: 'drone', number: 'singular', vowelSound: false, traits: ['singular'] }],
  ['data science', { core: 'data science', leadingArticle: null, head: 'science', number: 'uncountable', vowelSound: false, traits: ['activity', 'intangible', 'uncountable'] }],
  ['computer science', { core: 'computer science', leadingArticle: null, head: 'science', number: 'uncountable', vowelSound: false, traits: ['activity', 'intangible', 'uncountable'] }],
  ['biology', { core: 'biology', leadingArticle: null, head: 'biology', number: 'uncountable', vowelSound: false, traits: ['activity', 'uncountable'] }],
  ['chemistry', { core: 'chemistry', leadingArticle: null, head: 'chemistry', number: 'uncountable', vowelSound: false, traits: ['activity', 'uncountable'] }],
  // Verb phrases beyond the fixed list (T046): a plain word before an article or determiner.
  ['paint a room', { core: 'painting a room', leadingArticle: null, head: 'room', number: 'uncountable', vowelSound: false, traits: ['uncountable', 'verbPhrase'] }],
  ['cook rice', { core: 'cooking rice', leadingArticle: null, head: 'rice', number: 'uncountable', vowelSound: false, traits: ['uncountable', 'verbPhrase'] }],
  ['train your dog', { core: 'training your dog', leadingArticle: null, head: 'dog', number: 'uncountable', vowelSound: false, traits: ['uncountable', 'verbPhrase'] }],
  ['half a marathon', { core: 'half a marathon', leadingArticle: null, head: 'marathon', number: 'singular', vowelSound: false, traits: ['singular'] }],
  // Leading superlatives (T047): a ranked pick.
  ['best camera for vlogging', { core: 'best camera for vlogging', leadingArticle: null, head: 'camera', number: 'singular', vowelSound: false, traits: ['postModified', 'singular', 'superlative'] }],
  ['top budget phones', { core: 'top budget phones', leadingArticle: null, head: 'phones', number: 'plural', vowelSound: false, traits: ['plural', 'superlative'] }],
  ['easiest houseplants', { core: 'easiest houseplants', leadingArticle: null, head: 'houseplants', number: 'plural', vowelSound: true, traits: ['plural', 'superlative'] }],
  // People, animals and things that cannot be bought (T049).
  ['kids', { core: 'kids', leadingArticle: null, head: 'kids', number: 'plural', vowelSound: false, traits: ['animate', 'plural'] }],
  ['dogs', { core: 'dogs', leadingArticle: null, head: 'dogs', number: 'plural', vowelSound: false, traits: ['animate', 'plural'] }],
  ['history', { core: 'history', leadingArticle: null, head: 'history', number: 'uncountable', vowelSound: false, traits: ['activity', 'intangible', 'uncountable'] }],
  // Multi-word names (T052): a singular head that is not a known countable noun takes no article.
  ['new york', { core: 'new york', leadingArticle: null, head: 'york', number: 'singular', vowelSound: false, traits: ['singular', 'unknownCount'] }],
  ['taylor swift', { core: 'taylor swift', leadingArticle: null, head: 'swift', number: 'singular', vowelSound: false, traits: ['singular', 'unknownCount'] }],
  ['music theory', { core: 'music theory', leadingArticle: null, head: 'theory', number: 'singular', vowelSound: false, traits: ['singular', 'unknownCount'] }],
  ['new york pizza for beginners', { core: 'new york pizza for beginners', leadingArticle: null, head: 'pizza', number: 'singular', vowelSound: false, traits: ['long', 'postModified', 'singular'] }],
  // Common compound heads stay countable and keep a/an.
  ['wedding speech', { core: 'wedding speech', leadingArticle: null, head: 'speech', number: 'singular', vowelSound: false, traits: ['singular'] }],
  ['sourdough starter', { core: 'sourdough starter', leadingArticle: null, head: 'starter', number: 'singular', vowelSound: false, traits: ['singular'] }],
  ['eight-week plan', { core: 'eight-week plan', leadingArticle: null, head: 'plan', number: 'singular', vowelSound: true, traits: ['singular'] }],
  // A typed article or a superlative settles the article.
  ['the new york marathon', { core: 'new york marathon', leadingArticle: 'the', head: 'marathon', number: 'singular', vowelSound: false, traits: ['singular'] }],
  // T056: a typed "the" before a head that is no known common noun is part of a name.
  ['the big apple', { core: 'big apple', leadingArticle: 'the', head: 'apple', number: 'singular', vowelSound: false, traits: ['fixedName', 'singular'] }],
  ['the beatles', { core: 'beatles', leadingArticle: 'the', head: 'beatles', number: 'plural', vowelSound: false, traits: ['fixedName', 'plural'] }],
  ['the rolling stones', { core: 'rolling stones', leadingArticle: 'the', head: 'stones', number: 'plural', vowelSound: false, traits: ['fixedName', 'plural'] }],
  // Known common nouns in either number keep the ordinary rules.
  ['the kids', { core: 'kids', leadingArticle: 'the', head: 'kids', number: 'plural', vowelSound: false, traits: ['animate', 'plural'] }],
  ['the air fryers', { core: 'air fryers', leadingArticle: 'the', head: 'fryers', number: 'plural', vowelSound: true, traits: ['plural'] }],
];

describe('analyzePhrase', () => {
  it.each(CASES)('%j', (phrase, expected) => {
    expect(analyzePhrase(phrase)).toEqual({ raw: phrase, ...expected });
  });

  it('is total: any normalized non-empty string gives a valid PhraseInfo', () => {
    const inputs = ['a', 'the', 'an', 'x', '$', '🎸', 'how to', 'the the', 'a b c d e f g', 'learn', '日本語', "rock 'n' roll", 's', 'ss', 'is'];
    for (const s of inputs.map(normalize)) {
      const info = analyzePhrase(s);
      expect(info.core.length, s).toBeGreaterThan(0);
      expect(['singular', 'plural', 'uncountable']).toContain(info.number);
      expect(info.traits.filter((t) => ['singular', 'plural', 'uncountable'].includes(t))).toEqual([info.number]);
      expect(info.traits).toEqual([...new Set(info.traits)].sort());
    }
  });

  it('marks long phrases by word count and by characters', () => {
    expect(analyzePhrase('one two three four five').traits).toContain('long');
    expect(analyzePhrase('one two three four').traits).not.toContain('long');
    expect(analyzePhrase('supercalifragilistic expialidocious x').traits).toContain('long');
  });

  it('only treats a leading verb as a verb phrase with 2+ words', () => {
    expect(analyzePhrase('learn').traits).not.toContain('verbPhrase');
    expect(analyzePhrase('learn').core).toBe('learn');
  });
});

describe('gerund', () => {
  it.each([
    ['learn', 'learning'],
    ['bake', 'baking'],
    ['swim', 'swimming'],
    ['knit', 'knitting'],
    ['write', 'writing'],
    ['study', 'studying'],
    ['edit', 'editing'],
    ['tie', 'tying'],
    ['see', 'seeing'],
    ['get', 'getting'],
    ['start', 'starting'],
    ['negotiate', 'negotiating'],
    ['cook', 'cooking'],
    ['paint', 'painting'],
    ['plan', 'planning'],
    ['mop', 'mopping'],
    ['fix', 'fixing'],
    ['sew', 'sewing'],
    ['open', 'opening'],
    ['train', 'training'],
  ])('%s → %s', (v, g) => expect(gerund(v)).toBe(g));
});

describe('startsWithVowelSound', () => {
  it.each([
    ['electric', true],
    ['online', true],
    ['hour', true],
    ['8', true],
    ['11', true],
    ['18', true],
    ['80s', true],
    ['ukulele', false],
    ['one-pot', false],
    ['uni', false],
    ['eu', false],
    ['use', false],
    ['10', false],
    ['house', false],
  ])('%s → %s', (w, v) => expect(startsWithVowelSound(w)).toBe(v));
});

describe('indefiniteArticle / renderPhrase / agree', () => {
  const p = (s: string) => analyzePhrase(s);

  it('chooses a/an by sound', () => {
    expect(indefiniteArticle(p('electric guitar'))).toBe('an');
    expect(indefiniteArticle(p('hour-long workout'))).toBe('an');
    expect(indefiniteArticle(p('ukulele'))).toBe('a');
    expect(indefiniteArticle(p('espresso machine'))).toBe('an');
  });

  it.each([
    ['espresso machine', 'espresso machine', 'an espresso machine', 'the espresso machine'],
    ['air fryers', 'air fryers', 'air fryers', 'air fryers'],
    ['coffee', 'coffee', 'coffee', 'coffee'],
    ['the keto diet', 'keto diet', 'the keto diet', 'the keto diet'],
    ['learn piano', 'learning piano', 'learning piano', 'learning piano'],
    ['ukulele', 'ukulele', 'a ukulele', 'the ukulele'],
    ['an umbrella', 'umbrella', 'an umbrella', 'the umbrella'],
    ['my first marathon', 'my first marathon', 'my first marathon', 'my first marathon'],
    ['these running shoes', 'these running shoes', 'these running shoes', 'these running shoes'],
    ['how to start a podcast', 'starting a podcast', 'starting a podcast', 'starting a podcast'],
    ['why sourdough fails', 'why sourdough fails', 'why sourdough fails', 'why sourdough fails'],
    ['jazz', 'jazz', 'jazz', 'jazz'],
    ['glass', 'glass', 'glass', 'glass'],
    ['python', 'python', 'python', 'python'],
    ['excel', 'excel', 'excel', 'excel'],
    ['data science', 'data science', 'data science', 'data science'],
    ['best camera for vlogging', 'best camera for vlogging', 'the best camera for vlogging', 'the best camera for vlogging'],
    ['top budget phones', 'top budget phones', 'the top budget phones', 'the top budget phones'],
    ['paint a room', 'painting a room', 'painting a room', 'painting a room'],
    ['new york', 'new york', 'new york', 'new york'],
    ['taylor swift', 'taylor swift', 'taylor swift', 'taylor swift'],
    ['wedding speech', 'wedding speech', 'a wedding speech', 'the wedding speech'],
    ['the big apple', 'the big apple', 'the big apple', 'the big apple'],
    ['the beatles', 'the beatles', 'the beatles', 'the beatles'],
  ])('%j renders bare/a/the as %j / %j / %j', (s, b, a, the) => {
    expect(renderPhrase(p(s), 'bare')).toBe(b);
    expect(renderPhrase(p(s), 'a')).toBe(a);
    expect(renderPhrase(p(s), 'the')).toBe(the);
  });

  it('agrees with plural subjects and treats uncountable and verb phrases as singular', () => {
    expect(agree(p('sourdough starters'), 'Fails', 'Fail')).toBe('Fail');
    expect(agree(p('ukulele'), 'Is', 'Are')).toBe('Is');
    expect(agree(p('coffee'), 'Is', 'Are')).toBe('Is');
    expect(agree(p('learn piano'), 'Is', 'Are')).toBe('Is');
  });
});
