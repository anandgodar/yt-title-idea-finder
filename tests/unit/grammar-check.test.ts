import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkTitle, startsWithVowelSound } from '../../bench/grammar-check';
import type { ErrorType, TrickyTopic } from '../../bench/run';

const TRICKY: TrickyTopic[] = JSON.parse(readFileSync(join(__dirname, '../../bench/tricky-topics.json'), 'utf8'));

function entry(topic: string, keyword?: string): TrickyTopic {
  const e = TRICKY.find((t) => t.topic === topic && t.keyword === keyword);
  if (!e) throw new Error(`no tricky entry ${topic}`);
  return e;
}

function types(title: string, e: TrickyTopic): ErrorType[] {
  return checkTitle(title, e).map((p) => p.type);
}

describe('tricky-topics.json', () => {
  it('has the 16 FR-016 entries, each with one number kind and one sound kind', () => {
    expect(TRICKY).toHaveLength(16);
    for (const t of TRICKY) {
      expect(t.kinds.filter((k) => ['singular', 'plural', 'uncountable'].includes(k))).toHaveLength(1);
      expect(t.kinds.filter((k) => ['vowel-sound', 'consonant-sound'].includes(k))).toHaveLength(1);
    }
    expect(TRICKY.filter((t) => t.keyword !== undefined)).toEqual([
      {
        topic: 'home espresso for beginners',
        keyword: 'espresso machine',
        kinds: ['uncountable', 'consonant-sound', 'keyword-insertion'],
        keywordKinds: ['singular', 'vowel-sound'],
      },
    ]);
  });
});

describe('checkTitle: known-bad titles (FR-019)', () => {
  const cases: Array<[ErrorType, string, string, string?]> = [
    ['wrong-article', 'Is a Electric Guitar Worth It?', 'electric guitar'],
    ['wrong-article', 'An Ukulele Guide for Total Beginners', 'ukulele'],
    ['wrong-article', 'Buying a Online Course? Read This First', 'online course'],
    ['wrong-article', 'How Long Does Espresso Machine Really Take to Master?', 'home espresso for beginners', 'espresso machine'],
    ['wrong-article', 'Coffee Mistakes: a Easy Fix', 'coffee'],
    ['article-before-plural-or-uncountable', 'A Sourdough Starters Guide', 'sourdough starters'],
    ['article-before-plural-or-uncountable', 'A Coffee Secret Nobody Tells You', 'coffee'],
    ['article-before-plural-or-uncountable', 'Why an Air Fryers Fails', 'air fryers'],
    ['article-before-plural-or-uncountable', 'Is a Personal Finance Course Worth It?', 'personal finance'],
    ['doubled-word', 'Is a the Keto Diet Worth It?', 'the keto diet'],
    ['doubled-word', 'Why the the Keto Diet Fails', 'the keto diet'],
    ['doubled-word', 'Coffee Coffee Mistakes to Avoid', 'coffee'],
    ['doubled-word', 'Fix Your the Keto Diet Plan', 'the keto diet'],
    ['number-disagreement', 'Why Sourdough Starters Fails', 'sourdough starters'],
    ['number-disagreement', 'This Houseplants Trick Works', 'houseplants'],
    ['number-disagreement', 'Is Air Fryers Worth It?', 'air fryers'],
    ['number-disagreement', 'Why Coffee Are So Hard to Get Right', 'coffee'],
    ['number-disagreement', 'These Ukulele Tips Are Gold', 'ukulele'],
    ['determiner-before-verb-phrase', 'Learn Piano Mistakes to Avoid', 'learn piano'],
    ['determiner-before-verb-phrase', 'Is Learn Piano Worth It?', 'learn piano'],
    ['determiner-before-verb-phrase', 'Fix Your Learn Piano Routine', 'learn piano'],
  ];

  it.each(cases)('flags %s in %j', (type, title, topic, keyword) => {
    expect(types(title, entry(topic, keyword))).toContain(type);
  });

  it('has at least 2 known-bad titles per error type', () => {
    const all: ErrorType[] = [
      'wrong-article',
      'article-before-plural-or-uncountable',
      'doubled-word',
      'number-disagreement',
      'determiner-before-verb-phrase',
    ];
    for (const t of all) expect(cases.filter((c) => c[0] === t).length).toBeGreaterThanOrEqual(2);
  });

  it('records topic, keyword, title, type and detail', () => {
    const [p] = checkTitle('How Long Does Espresso Machine Really Take?', entry('home espresso for beginners', 'espresso machine'));
    expect(p).toMatchObject({
      topic: 'home espresso for beginners',
      keyword: 'espresso machine',
      title: 'How Long Does Espresso Machine Really Take?',
      type: 'wrong-article',
    });
    expect(p!.detail).toContain('espresso machine');
    const [q] = checkTitle('Why Sourdough Starters Fails', entry('sourdough starters'));
    expect(q).not.toHaveProperty('keyword');
  });
});

describe('checkTitle: known-good titles', () => {
  const good: Array<[string, string, string?]> = [
    ['Is an Electric Guitar Worth It?', 'electric guitar'],
    ['Why Sourdough Starters Fail', 'sourdough starters'],
    ['Learning Piano Without Lessons: What Actually Works', 'learn piano'],
    ['How to Learn Piano in 30 Days', 'learn piano'],
    ['Is a Ukulele Worth It for Total Beginners?', 'ukulele'],
    ['An Hour-long Workout That Actually Works', 'hour-long workout'],
    ['Is the Keto Diet Worth It? The Honest Truth', 'the keto diet'],
    ['5 Coffee Mistakes That Ruin Your Results', 'coffee'],
    ['Are Air Fryers Actually Worth It?', 'air fryers'],
    ['Why Your Houseplants Keep Dying (and the Easy Fix)', 'houseplants'],
    ['Is an Espresso Machine Worth It? The Honest Truth', 'home espresso for beginners', 'espresso machine'],
    ['Home Espresso for Beginners: 5 Simple Tips', 'home espresso for beginners', 'espresso machine'],
    ['Personal Finance Without a Budget App', 'personal finance'],
    ['The 8-Step Plan: an 8-Minute Fix', 'coffee'],
  ];
  it.each(good)('finds no problems in %j', (title, topic, keyword) => {
    expect(checkTitle(title, entry(topic, keyword))).toEqual([]);
  });
});

describe('startsWithVowelSound', () => {
  it.each([
    ['electric', true],
    ['online', true],
    ['hour', true],
    ['hour-long', true],
    ['honest', true],
    ['8', true],
    ['8-step', true],
    ['11', true],
    ['18', true],
    ['80', true],
    ['apple', true],
    ['ukulele', false],
    ['uni', false],
    ['university', false],
    ['one', false],
    ['one-pot', false],
    ['eu', false],
    ['european', false],
    ['useful', false],
    ['house', false],
    ['10', false],
    ['1', false],
    ['7-day', false],
  ])('%s → %s', (word, expected) => {
    expect(startsWithVowelSound(word)).toBe(expected);
  });
});
