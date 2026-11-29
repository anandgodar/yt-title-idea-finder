import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkTitle } from '../../bench/grammar-check';
import type { BenchmarkTopic, TrickyTopic } from '../../bench/run';
import { PATTERNS, TEMPLATES } from '../../src/lib/config';
import { generateIdeas } from '../../src/lib/generator';
import { validateRequest } from '../../src/lib/request';
import { scoreTitle } from '../../src/lib/scorer';
import type { IdeaSet, PatternId, Template, TitleRequest } from '../../src/lib/types';
import { hasPatternMarker } from './helpers/pattern-marker';

const BENCH: BenchmarkTopic[] = JSON.parse(readFileSync(join(__dirname, '../../bench/topics.json'), 'utf8'));
const TRICKY: TrickyTopic[] = JSON.parse(readFileSync(join(__dirname, '../../bench/tricky-topics.json'), 'utf8'));

function titles(topic: string, keyword?: string): string[] {
  return generateIdeas(req(topic, keyword)).ideas.map((i) => i.text);
}

function req(topic: string, keyword?: string): TitleRequest {
  const r = validateRequest({ topic, keyword });
  if (!r.ok) throw new Error(r.error);
  return r.request;
}

function assertInvariants(set: IdeaSet) {
  const { ideas, request } = set;
  expect(ideas).toHaveLength(20);
  expect(new Set(ideas.map((i) => i.text.toLowerCase())).size).toBe(20);
  expect(ideas.map((i) => i.index)).toEqual([...Array(20).keys()]);
  ideas.forEach((idea, i) => {
    expect(idea.pattern).toBe(PATTERNS[i % 5]!.id);
    expect(idea.id).toBe(`${request.seed.toString(36)}-${i}`);
    expect(idea.polished).toBe(false);
    expect(idea.text.trim()).toBe(idea.text);
    expect(idea.text).not.toMatch(/[{}]/);
    expect(idea.score).toEqual(scoreTitle(idea.text, request));
  });
  for (const p of PATTERNS) expect(ideas.filter((i) => i.pattern === p.id)).toHaveLength(4);
  expect(set.source).toBe('rules');
  if (request.keyword) {
    const withKw = ideas.filter((i) => i.hasKeyword);
    expect(withKw.length).toBeGreaterThanOrEqual(10);
    for (const i of withKw) expect(i.text.toLowerCase()).toContain(request.keyword);
  } else {
    expect(ideas.every((i) => !i.hasKeyword)).toBe(true);
  }
}

describe('generateIdeas', () => {
  it('is deterministic across calls', () => {
    const r = req('home espresso for beginners');
    expect(generateIdeas(r)).toEqual(generateIdeas(r));
  });

  it('gives identical output for inputs that differ only in case and whitespace', () => {
    const a = generateIdeas(req('home espresso for beginners'));
    const b = generateIdeas(req('  Home   ESPRESSO for beginners '));
    expect(b.ideas).toEqual(a.ideas);
    const c = generateIdeas(req('chess', 'opening traps'));
    const d = generateIdeas(req('CHESS ', '  Opening   TRAPS'));
    expect(d.ideas).toEqual(c.ideas);
  });

  it('holds all invariants without a keyword', () => {
    assertInvariants(generateIdeas(req('home espresso for beginners')));
  });

  it('puts the keyword in at least 10 ideas and those score higher on Keyword Match', () => {
    const set = generateIdeas(req('home espresso for beginners', 'espresso machine'));
    assertInvariants(set);
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const kw = set.ideas.filter((i) => i.hasKeyword).map((i) => i.score.components.keywordMatch.value);
    const other = set.ideas.filter((i) => !i.hasKeyword).map((i) => i.score.components.keywordMatch.value);
    expect(mean(kw)).toBeGreaterThan(mean(other));
  });

  it('handles a keyword that is not in the topic', () => {
    const set = generateIdeas(req('chess', 'opening traps'));
    assertInvariants(set);
    const kw = set.ideas.filter((i) => i.hasKeyword);
    expect(kw.length).toBeGreaterThanOrEqual(10);
    for (const idea of kw) {
      const km = idea.score.components.keywordMatch;
      expect(km.value).toBeGreaterThanOrEqual(80);
      expect(km.evidence.join(' ')).toContain('opening traps');
      expect(km.evidence.join(' ')).not.toContain('"chess"');
    }
  });

  it('marks long titles as over length with a reduced Length score', () => {
    const topic = 'a very long topic about restoring vintage mechanical wristwatches at home with basic tools';
    const set = generateIdeas(req(topic));
    const over = set.ideas.filter((i) => i.score.overLength);
    expect(over.length).toBeGreaterThan(0);
    for (const i of over) expect(i.score.components.length.value).toBeLessThan(100);
  });

  const TOPICS = [
    'chess', 'home espresso for beginners', 'budget travel in japan', 'sourdough bread', 'python programming',
    'guitar for beginners', 'marathon training', 'indoor plants', 'personal finance', 'video editing',
    '$', '&', '🎸', 'café crème', 'crème brûlée at home', 'jalapeño salsa', 'naïve bayes', 'über eats delivery',
    'smørrebrød', 'ångström units', 'a', 'the', 'how to', 'ai art', 'diy furniture', 'iphone photography',
    'rock & roll guitar', 'cats vs dogs', 'k-pop dance', 'c++ templates', '3d printing', 'learn 日本語',
    'emoji 👍🏽 reactions', 'tax $ savings', 'yoga', 'woodworking for beginners on a budget',
    'x'.repeat(100), `${'word '.repeat(19)}word`.slice(0, 100), 'résumé writing tips', 'home gym setup',
    'electric cars', 'film photography', 'meal prep for the week', 'learning spanish fast',
    'speedrunning retro games', 'beekeeping', 'minimalist living', 'stand-up comedy writing', 'bird watching',
    'watercolor painting',
  ];

  it('covers 50 varied topics', () => {
    expect(TOPICS).toHaveLength(50);
  });

  it.each(TOPICS.map((t) => [t]))('holds all invariants for topic %j (SC-004)', (topic) => {
    assertInvariants(generateIdeas(req(topic)));
    assertInvariants(generateIdeas(req(topic, 'quick tips')));
  });

  it('generates and scores 20 ideas in under 50 ms (SC-002)', () => {
    const r = req('home espresso for beginners', 'espresso machine');
    generateIdeas(r); // warm-up
    const start = performance.now();
    generateIdeas(r);
    expect(performance.now() - start).toBeLessThan(50);
  });

  // Principle VI / plan § Performance Goals: trait analysis and up to 12 templates per pattern
  // must stay well inside the budget, including the long-topic fallback path.
  it.each([
    ['typical', 'chess', 'opening traps'],
    ['long', 'budget meal prep for college students on a tight weekly budget', undefined],
  ])('generates and scores a %s topic in under 50 ms', (_kind, topic, keyword) => {
    const r = req(topic, keyword);
    generateIdeas(r); // warm-up
    const start = performance.now();
    generateIdeas(r);
    expect(performance.now() - start).toBeLessThan(50);
  });
});

// FR-019: hand-approved expected titles per category, alongside the FR-016a rule checker.
describe('grammar-aware titles (FR-001, FR-019)', () => {
  it('singular: "espresso machine" gets an article where a verb needs one', () => {
    const plain = titles('espresso machine');
    expect(plain).toContain('Why Is the Espresso Machine So Hard to Master?');
    expect(titles('espresso machine', 'latte art')).toContain('How Do the Pros Master the Espresso Machine So Fast?');
    expect(titles('espresso machine', 'grinders')).toContain('Honest Review: Is an Espresso Machine Really Worth It?');
    expect(titles('espresso machine', 'milk frothing')).toContain('Is an Espresso Machine a Secret Weapon?');
    for (const [topic, kw] of [['espresso machine'], ['espresso machine', 'latte art'], ['espresso machine', 'milk frothing'], ['espresso machine', 'budget'], ['home espresso for beginners', 'espresso machine']]) {
      for (const t of titles(topic!, kw)) {
        expect(t).not.toMatch(/\b(does|is|was|has) espresso machine\b/i);
        expect(t).not.toMatch(/\ba espresso\b/i);
      }
    }
  });

  it('plural: "sourdough starters" agrees with its verbs and never takes a/an', () => {
    expect(titles('sourdough starters', 'hydration')).toContain('Why Your Sourdough Starters Fail (and the Easy Fix)');
    expect(titles('sourdough starters', 'jars')).toContain('Why Are Sourdough Starters So Hard to Master?');
    for (const kw of [undefined, 'hydration', 'feeding', 'budget', 'beginners']) {
      for (const t of titles('sourdough starters', kw)) {
        expect(t).not.toMatch(/sourdough starters (fails|is|has|does)\b/i);
        expect(t).not.toMatch(/\b(a|an|is|does|this|that) sourdough starters\b/i);
      }
    }
  });

  it('vowel sound: "an Electric Guitar", "a Ukulele"', () => {
    const guitar = [...titles('electric guitar', 'chords'), ...titles('electric guitar', 'strumming')];
    expect(guitar).toContain('Honest Review: Is an Electric Guitar Really Worth It?');
    expect(guitar).toContain('Is an Electric Guitar a Secret Weapon?');
    expect(titles('electric guitar')).toContain('Why Is the Electric Guitar So Hard to Master?');
    expect(titles('ukulele')).toContain('Honest Review: Is a Ukulele Really Worth It?');
    for (const t of [...guitar, ...titles('electric guitar'), ...titles('ukulele'), ...titles('ukulele', 'chords')]) {
      expect(t).not.toMatch(/\ba electric\b|\ban ukulele\b/i);
    }
  });

  it('multi-word: "budget meal prep for college students" is grammatical and under 60 where possible', () => {
    const set = generateIdeas(req('budget meal prep for college students'));
    const entry = TRICKY.find((t) => t.topic === 'budget meal prep for college students')!;
    expect(set.ideas.map((i) => i.text)).toContain('Is Budget Meal Prep for College Students a Secret Weapon?');
    for (const i of set.ideas) expect(checkTitle(i.text, entry)).toEqual([]);
    // Every pattern has a compatible template that fits this 37-character topic under 60.
    for (const p of PATTERNS) {
      const under = set.ideas.filter((i) => i.pattern === p.id && !i.score.overLength);
      expect(under.length, p.id).toBeGreaterThanOrEqual(1);
    }
  });

  // T038 / Constitution VII / FR-003 / US1-AC4: a shorter grammatical title exists, so use it.
  it('long topic: "budget meal prep for college students" gives ≥ 18 of 20 titles under 60', () => {
    const set = generateIdeas(req('budget meal prep for college students'));
    expect(set.ideas.filter((i) => !i.score.overLength).length).toBeGreaterThanOrEqual(18);
    expect(set.ideas.map((i) => i.text)).not.toContain('Budget Meal Prep for College Students Without Stress: Faster Results');
  });

  // T038 / research R5: the short forms that serve long topics do not crowd short topics below the
  // 30-character ideal; a title under 30 is used only when no compatible template reaches 30.
  it.each<[string, string | undefined]>([['chess', undefined], ['yoga', undefined], ['cake', undefined], ['x', undefined], ['ai art', undefined], ['chess', 'opening traps']])(
    'short topic %j / %j: every title is 30–59 characters',
    (topic, keyword) => {
      for (const i of generateIdeas(req(topic, keyword)).ideas) {
        expect(i.score.characters, i.text).toBeGreaterThanOrEqual(30);
        expect(i.score.overLength, i.text).toBe(false);
      }
    },
  );

  // T039 / FR-001 / FR-002: the user's own determiner is kept and nothing is added before it.
  it('leading determiner: "my first marathon" takes no extra article, possessive or modifier slot', () => {
    for (const topic of ['my first marathon', 'your morning routine', 'these running shoes', 'our home gym']) {
      for (const kw of [undefined, 'quick tips']) {
        for (const t of titles(topic, kw)) {
          expect(t).not.toMatch(/\b(a|an|the|your|my|our|their) (my|your|our|his|her|their|this|these|that|those)\b/i);
          expect(t).not.toMatch(new RegExp(`\\d+ (simple |quick )?${topic}`, 'i'));
          expect(t).not.toMatch(new RegExp(`${topic} (mistakes|secrets|tips|success|choice)\\b`, 'i'));
          expect(t).not.toMatch(new RegExp(`\\b(expensive|new|premium|which|best) ${topic}`, 'i'));
        }
      }
    }
    expect(titles('my first marathon', 'gear')).toContain('How Do the Pros Master My First Marathon So Fast?');
    expect(titles('my first marathon')).toContain('What Really Makes My First Marathon Easy to Master?');
    expect(titles('my first marathon', 'gear')).toContain('Honest Review: Is My First Marathon Really Worth It?');
  });

  // T040 / FR-001 / FR-002: "how to X" becomes the activity "X-ing"; other questions stay subject-first.
  it('how-to and question topics never take an article or a noun-only slot', () => {
    const podcast = titles('how to start a podcast');
    expect(podcast).toContain('Honest Review: Is Starting a Podcast Really Worth It?');
    expect(podcast).toContain('What Really Makes Starting a Podcast Easy to Master?');
    for (const topic of ['how to start a podcast', 'how to', 'why sourdough fails', 'how to get fit', 'what is keto']) {
      for (const kw of [undefined, 'quick tips']) {
        for (const t of titles(topic, kw)) {
          expect(t).not.toMatch(/\b(a|an|the|your) (how|why|what)\b/i);
          expect(t).not.toMatch(/\b(is|are|does|master|at|which|\d+) (how|why|what)\b/i);
          expect(t).not.toMatch(/\bhow to start\b/i);
        }
      }
    }
    for (const t of titles('why sourdough fails')) expect(t, t).toMatch(/^Why Sourdough Fails: /);
  });

  // T041 / FR-001: mass nouns take no a/an and no "Which X Is …".
  it('mass nouns: jazz, glass, leather and wood take no article', () => {
    for (const topic of ['jazz', 'glass', 'leather', 'wood', 'hip-hop', 'blues']) {
      for (const kw of [undefined, 'quick tips']) {
        for (const t of titles(topic, kw)) {
          expect(t).not.toMatch(new RegExp(`\\b(a|an|which) ${topic}\\b`, 'i'));
          expect(t).not.toMatch(new RegExp(`\\b${topic} (are|fail)\\b`, 'i'));
        }
      }
    }
    expect(titles('jazz', 'chords')).toContain('What Really Makes Jazz Easy to Master?');
    expect(titles('jazz', 'scales')).toContain('Why Is Jazz So Hard to Master?');
  });

  // T043 / FR-006 / SC-010: "Your X" and "better at X" only where they read naturally.
  it('no "Master Your" or "Better at" on uncountable substances; possessive mastery kept for things', () => {
    for (const topic of ['news', 'coffee', 'fishing', 'home espresso', 'wine', 'glass']) {
      for (const kw of [undefined, 'quick tips']) {
        for (const t of titles(topic, kw)) {
          expect(t).not.toMatch(new RegExp(`master your ${topic}`, 'i'));
          if (topic !== 'fishing') expect(t).not.toMatch(new RegExp(`better at ${topic}`, 'i'));
        }
      }
    }
    const machine = ['', 'budget', 'latte art', 'milk frothing', 'cleaning', 'descaling'].flatMap((k) => titles('espresso machine', k || undefined));
    expect(machine.some((t) => /^How to Master Your Espresso Machine Fast /.test(t))).toBe(true);
  });

  // T045 / FR-001 / FR-002: names and fields of study take no added article.
  it('names and fields: "minecraft", "excel", "python", "data science" take no a/an/the', () => {
    for (const topic of ['minecraft', 'excel', 'python', 'data science', 'computer science', 'biology']) {
      for (const kw of [undefined, 'quick tips']) {
        for (const t of titles(topic, kw)) {
          expect(t).not.toMatch(new RegExp(`\\b(a|an|the|which) ${topic}\\b`, 'i'));
        }
      }
    }
    expect(titles('computer science', 'quick tips')).toContain('Honest Review: Is Computer Science Really Worth It?');
    expect(titles('data science')).toContain('Is Data Science a Secret Weapon?');
    // A known countable noun keeps its article.
    expect(titles('ukulele')).toContain('Honest Review: Is a Ukulele Really Worth It?');
  });

  // T046 / FR-001 / FR-007: a verb before its object is a verb phrase, rendered as the gerund.
  it('verb phrases: "paint a room" and "cook rice" render as "Painting a Room" / "Cooking Rice"', () => {
    for (const [topic, core] of [['paint a room', 'Painting a Room'], ['cook rice', 'Cooking Rice'], ['train your dog', 'Training Your Dog']] as const) {
      const all = [...titles(topic), ...titles(topic, 'quick tips')];
      expect(all.some((t) => t.includes(core)), topic).toBe(true);
      for (const t of all) {
        expect(t).not.toMatch(new RegExp(`\\b${topic}\\b`, 'i'));
        expect(t).not.toMatch(/\b(master|the|cheap vs expensive|old vs new) (paint|cook|train)\b/i);
      }
    }
  });

  // T047 / FR-001 / Edge Cases: a leading superlative takes "the", never "a/an", and no modifier slot.
  it('superlatives: "best camera for vlogging" and "top budget phones" never take a/an or a modifier', () => {
    expect(titles('best camera for vlogging')).toContain('Is the Best Camera for Vlogging a Secret Weapon?');
    for (const topic of ['best camera for vlogging', 'top budget phones', 'best budget laptops for programming students 2026']) {
      for (const kw of [undefined, 'quick tips']) {
        for (const t of titles(topic, kw)) {
          expect(t).not.toMatch(new RegExp(`\\b(a|an) ${topic}`, 'i'));
          expect(t).not.toMatch(new RegExp(`\\b(master|old vs new|cheap vs expensive|budget vs premium|which|\\d+( simple| quick)?) (the |your )?${topic}`, 'i'));
          expect(t).not.toMatch(new RegExp(`${topic} (mistakes|secrets|tips|success|choice)\\b`, 'i'));
        }
      }
    }
  });

  // T049 / FR-005 / FR-006 / SC-010: no buying or "Master X" framing for people, animals or news.
  it('people, animals and intangibles: no price comparison and no "Master Kids"', () => {
    for (const topic of ['kids', 'children', 'dogs', 'news', 'history', 'raising children']) {
      // Without a keyword every template's subject is the topic.
      for (const kw of [undefined]) {
        for (const t of titles(topic, kw)) {
          expect(t).not.toMatch(/cheap vs|vs expensive|budget (vs|or) premium|best value|cheap or premium|cheap vs pricey/i);
          if (!['news', 'history'].includes(topic)) expect(t).not.toMatch(new RegExp(`master (the |your )?${topic}`, 'i'));
        }
      }
    }
  });

  // T055 / FR-001 / FR-007: an activity or field is done, not bought, so no price comparison.
  it('activities and fields: no price comparison ("Cheap vs Expensive Video Editing")', () => {
    for (const topic of ['video editing', 'chess', 'budget travel', 'vegetable gardening', 'jazz', 'data science']) {
      for (const t of titles(topic)) {
        expect(t).not.toMatch(/cheap vs|vs expensive|budget (vs|or) premium|best value|cheap or premium|cheap vs pricey/i);
      }
    }
    // Things that can be bought keep them.
    const bought = ['espresso machine', 'running shoes', 'coffee', 'drone'].flatMap((t) => titles(t));
    expect(bought.some((t) => /cheap vs|best value|budget or premium|cheap or premium|cheap vs pricey/i.test(t))).toBe(true);
  });

  // T056 / FR-001 / FR-002 / Edge Cases: a typed "the" on a name stays; "the keto diet" keeps the usual rules.
  it('names with their own "the": "The Beatles: …", no possessive, price comparison or "Master the Beatles"', () => {
    for (const kw of [undefined, 'quick tips']) {
      const set = titles('the beatles', kw);
      for (const t of set) {
        expect(t).not.toMatch(/\byour beatles\b|^beatles\b|\b(a|an|the) the beatles\b/i);
        if (!/beatles/i.test(t)) continue; // a "quick tips" keyword template
        expect(t).toMatch(/\bthe beatles\b/i);
        expect(t).not.toMatch(/cheap vs|vs expensive|old vs new|cheap or premium|cheap vs pricey/i);
        expect(t).not.toMatch(/master the beatles/i);
        expect(t).not.toMatch(/\d+ (simple |quick )?the beatles\b|\bwhich the beatles\b/i);
      }
      expect(set.some((t) => /^The Beatles: /.test(t))).toBe(true);
    }
    const keto = titles('the keto diet');
    expect(keto.some((t) => /\b(a|the) keto diet\b/i.test(t))).toBe(true);
    expect(keto.some((t) => /^Keto Diet: /.test(t))).toBe(true);
  });

  // T052 / FR-001 / FR-002: a multi-word name takes no article, possessive or "Which".
  it('multi-word names: "new york" and "taylor swift" render bare; common compounds keep a/an', () => {
    for (const topic of ['new york', 'taylor swift']) {
      for (const kw of [undefined, 'quick tips']) {
        for (const t of titles(topic, kw)) {
          expect(t).not.toMatch(new RegExp(`\\b(a|an|the|your|which) ${topic}\\b`, 'i'));
          expect(t).not.toMatch(new RegExp(`master (the |your )?${topic}`, 'i'));
        }
      }
    }
    expect(titles('new york')).toContain('New York: How Long to Really Master It?');
    expect(titles('taylor swift')).toContain('Taylor Swift: Beginner vs Pro, Honest Results');
    expect(titles('espresso machine', 'grinders')).toContain('Honest Review: Is an Espresso Machine Really Worth It?');
    expect(titles('wedding speech', 'quick tips')).toContain('Honest Review: Is a Wedding Speech Really Worth It?');
    expect(titles('wedding speech')).toContain('How Do the Pros Master the Wedding Speech So Fast?');
    expect(titles('ukulele')).toContain('Honest Review: Is a Ukulele Really Worth It?');
  });

  // T053 / FR-006 / SC-010: no "Master", "Worth It" or "Your … Fail" framing for people and
  // animals; no "Master" or "Your … Fail" for things like news.
  it('people, animals and intangibles: no "Master", "Worth It" or "Your … Fail" framing', () => {
    for (const topic of ['dogs', 'kids', 'news']) {
      for (const t of titles(topic)) {
        expect(t).not.toMatch(/\bmaster\b/i);
        expect(t).not.toMatch(/\byour \w+ fails?\b/i);
        if (topic !== 'news') {
          expect(t).not.toMatch(/worth it/i);
          expect(t).not.toMatch(/beginner vs pro/i);
        }
      }
    }
    // The keyword is the subject of keyword templates; the topic templates still follow the rules.
    for (const topic of ['dogs', 'kids']) {
      for (const t of titles(topic, 'quick tips')) {
        expect(t).not.toMatch(new RegExp(`master (the |your )?${topic}|your ${topic} fail|${topic}: how long to really master`, 'i'));
        expect(t).not.toMatch(new RegExp(`(is|are) (an? )?${topic} really worth it`, 'i'));
      }
    }
  });

  it('the rule checker finds zero problems on all 16 tricky entries (SC-004)', () => {
    expect(TRICKY).toHaveLength(16);
    for (const entry of TRICKY) {
      for (const t of titles(entry.topic, entry.keyword)) expect(checkTitle(t, entry), t).toEqual([]);
    }
  });
});

// SC-006: 20 unique ideas, 4 per pattern, for every set; SC-007: 100 identical repeats.
const VARIED = [
  // singular
  'espresso machine', 'electric guitar', 'ukulele', 'online course', 'standing desk', 'drone', 'mechanical keyboard',
  // plural
  'air fryers', 'houseplants', 'running shoes', 'board games', 'index funds', 'succulents', 'watercolor brushes',
  // uncountable
  'coffee', 'personal finance', 'yoga', 'photography', 'vegetable gardening', 'skincare', 'chess', 'music theory',
  // vowel sound and its exceptions
  'hour-long workout', 'eu travel', 'one-pot meals', 'unicycle', 'oil painting', 'eight-week plan',
  // verb phrases
  'learn piano', 'bake bread', 'build muscle', 'start a podcast', 'swim faster', 'write a novel', 'save money',
  // leading article
  'the keto diet', 'a capsule wardrobe', 'an herb garden', 'the stock market',
  // long and post-modified
  'budget meal prep for college students', 'beginner watercolor painting techniques', 'home espresso for beginners',
  'camping with kids in the rain', 'how to negotiate a raise at work',
  // single words, repetitive and edge cases
  'cake', 'cake cake', 'x', '3d printing', 'the', 'how to',
  // a topic that is itself 60+ characters
  'restoring vintage mechanical wristwatches at home with basic hand tools',
  // names, fields, verb phrases, superlatives, people and intangibles (T045–T049)
  'minecraft', 'excel', 'python', 'data science', 'computer science', 'paint a room', 'cook rice',
  'best camera for vlogging', 'top budget phones', 'kids', 'news',
  // multi-word names and common compound nouns (T052)
  'new york', 'taylor swift', 'wedding speech', 'dogs',
  // activities and fields (T055) and names with their own "the" (T056)
  'video editing', 'budget travel', 'the beatles', 'the big apple',
];

describe('SC-006 / SC-007', () => {
  it('covers ≥ 50 varied topics including a 60+ character topic', () => {
    expect(VARIED.length).toBeGreaterThanOrEqual(50);
    expect(VARIED.some((t) => t.length >= 60)).toBe(true);
  });

  const SETS: Array<[string, string | undefined]> = [
    ...BENCH.map((b) => [b.topic, b.keyword] as [string, string | undefined]),
    ...TRICKY.map((t) => [t.topic, t.keyword] as [string, string | undefined]),
    ...VARIED.flatMap((t) => [[t, undefined], [t, 'quick tips']] as Array<[string, string | undefined]>),
  ];

  it.each(SETS)('topic %j keyword %j: 20 unique ideas, 4 per pattern', (topic, keyword) => {
    assertInvariants(generateIdeas(req(topic, keyword)));
  });

  // T042 / FR-001 / FR-007 / FR-019: generic article and determiner errors, on every varied topic.
  it.each(VARIED.flatMap((t) => [[t, undefined], [t, 'quick tips']] as Array<[string, string | undefined]>))(
    'topic %j keyword %j: no doubled determiner, article before a question word, name or superlative',
    (topic, keyword) => {
      for (const t of titles(topic, keyword)) {
        expect(t).not.toMatch(/\b(a|an|the|your) (my|your|our|their|this|these|the|a|an|how|why|what)\b/i);
        expect(t).not.toMatch(/\b(a|an) a\b/i);
        // T048: the error shapes found in Phase 8.
        // "the best" alone is fixed template text ("How Do the Best Improve"), so only a/an there.
        expect(t).not.toMatch(/\b(a|an) (best|top|minecraft|excel|python)\b/i);
        expect(t).not.toMatch(/\bthe (minecraft|excel|python)\b/i);
        expect(t).not.toMatch(/\b(a|an) \w+ science\b/i);
        expect(t).not.toMatch(/\bmaster the (paint|cook|train|clean|plant|fold|install|repair|style)\b/i);
        // T052: multi-word names take no article, possessive or "Which".
        expect(t).not.toMatch(/\b(a|an|the|your) (new york|taylor swift)\b/i);
        expect(t).not.toMatch(/\bwhich taylor swift\b/i);
        // T056: a name keeps its own "the": no possessive and never a bare "Beatles" opening.
        expect(t).not.toMatch(/\byour beatles\b/i);
        expect(t).not.toMatch(/^beatles\b/i);
        expect(t).not.toMatch(/\b(your|a|an) big apple\b|^big apple\b/i);
      }
    },
  );

  it('still produces every title for a topic that is itself 60+ characters', () => {
    const set = generateIdeas(req('restoring vintage mechanical wristwatches at home with basic hand tools'));
    assertInvariants(set);
    expect(set.ideas.every((i) => i.text.length > 0)).toBe(true);
    expect(set.ideas.every((i) => i.score.overLength)).toBe(true);
  });

  it('repeats one input 100 times with identical titles, order and scores (SC-007)', () => {
    const first = generateIdeas(req('sourdough starters', 'hydration'));
    for (let i = 0; i < 100; i++) expect(generateIdeas(req('sourdough starters', 'hydration'))).toEqual(first);
  });
});

// US3-3: each idea genuinely fits the pattern it is labelled with.
describe('pattern fit (US3-3)', () => {
  const byId = new Map<string, PatternId>(
    PATTERNS.flatMap((p) => (TEMPLATES[p.id] as readonly Template[]).map((t) => [t.id, p.id] as [string, PatternId])),
  );
  it.each([['chess', 'opening traps'], ['air fryers', undefined], ['learn piano', undefined], ['the keto diet', 'meal plans'], ['electric guitar', undefined]])(
    '%j / %j',
    (topic, keyword) => {
      for (const idea of generateIdeas(req(topic!, keyword)).ideas) {
        expect(byId.get(idea.templateId), idea.templateId).toBe(idea.pattern);
        expect(hasPatternMarker(idea.pattern, idea.text), `${idea.pattern}: ${idea.text}`).toBe(true);
      }
    },
  );
});

describe('src/lib determinism backstop (research R2)', () => {
  it('has no Math.random, Date or crypto in src/lib/*.ts', () => {
    const dir = join(__dirname, '../../src/lib');
    const files = readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.startsWith('._'));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const code = readFileSync(join(dir, f), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/(^|[^:])\/\/.*$/gm, '$1');
      expect(code, f).not.toMatch(/Math\.random|\bDate\b|\bcrypto\b/);
    }
  });
});
