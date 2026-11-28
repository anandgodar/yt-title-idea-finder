import { describe, expect, it } from 'vitest';
import {
  combine,
  scoreClarity,
  scoreCuriosity,
  scoreKeywordMatch,
  scoreLength,
  scorePowerWords,
  scoreTitle,
} from '../../src/lib/scorer';
import { validateRequest } from '../../src/lib/request';
import type { ComponentId, ComponentScore, TitleRequest } from '../../src/lib/types';

function req(topic: string, keyword?: string): TitleRequest {
  const r = validateRequest({ topic, keyword });
  if (!r.ok) throw new Error(r.error);
  return r.request;
}

function comps(values: [number, number, number, number, number]): Record<ComponentId, ComponentScore> {
  const ids: ComponentId[] = ['curiosity', 'clarity', 'length', 'powerWords', 'keywordMatch'];
  return Object.fromEntries(
    ids.map((id, i) => [id, { id, label: id, value: values[i], rule: 'r', evidence: ['e'] }]),
  ) as Record<ComponentId, ComponentScore>;
}

describe('scoreLength', () => {
  it.each([
    [5, 0],
    [25, 80],
    [29, 96],
    [30, 100],
    [45, 100],
    [59, 100],
    [60, 85],
    [61, 80],
    [65, 60],
    [77, 0],
    [120, 0],
  ])('%i characters → %i', (n, expected) => {
    expect(scoreLength(n).value).toBe(expected);
  });
});

describe('scorePowerWords', () => {
  it.each([
    ['Learn Chess Today', 0],
    ['Proven Chess Tips', 60],
    ['Proven and Easy Chess Tips', 100],
    ['Proven and Easy Chess Tips: The Ultimate Guide', 90],
    ['Proven and Easy Chess Tips: The Ultimate, Perfect Guide', 70],
    ['Proven, Easy, Ultimate, Perfect, Fast Chess', 70],
  ])('%s → %i', (title, expected) => {
    expect(scorePowerWords(title).value).toBe(expected);
  });
  it('counts distinct matches case-insensitively', () => {
    const s = scorePowerWords('Easy Chess, EASY Openings, easy Wins');
    expect(s.value).toBe(60);
    expect(s.matches).toEqual(['Easy']);
  });
  it('counts a multi-word phrase once', () => {
    const s = scorePowerWords('Play Chess Like a Pro');
    expect(s.value).toBe(60);
    expect(s.matches).toEqual(['Like a Pro']);
  });
  it('matches whole words only', () => {
    expect(scorePowerWords('Breakfast Bestiary').value).toBe(0);
  });
});

describe('scoreCuriosity', () => {
  it('returns 5 checks worth 20 or 0 and value equals their sum', () => {
    for (const title of ['Learn Chess Today', '5 Chess Openings vs Classic Defenses', 'Why Is Chess So Hard? The Secret to Better Results']) {
      const s = scoreCuriosity(title);
      expect(s.checks).toHaveLength(5);
      for (const c of s.checks!) expect(c.points).toBe(c.passed ? 20 : 0);
      expect(s.value).toBe(s.checks!.reduce((sum, c) => sum + c.points, 0));
    }
  });
  it('scores 0 when no check passes', () => {
    expect(scoreCuriosity('Learn Chess Today').value).toBe(0);
  });
  it('number + contrast = 40', () => {
    const s = scoreCuriosity('5 Chess Openings vs Classic Defenses');
    expect(s.value).toBe(40);
    const passed = s.checks!.filter((c) => c.passed).map((c) => c.id);
    expect(passed).toEqual(['curiosity.number', 'curiosity.contrast']);
  });
  it('passes all five checks', () => {
    expect(scoreCuriosity('Why 3 Chess Mistakes Stop Your Progress: The Secret').value).toBe(100);
  });
  it('treats a question mark as a hook', () => {
    const s = scoreCuriosity('Chess Openings?');
    expect(s.checks!.find((c) => c.id === 'curiosity.hook')!.passed).toBe(true);
  });
});

describe('scoreClarity', () => {
  const terms = ['chess'];
  const check = (title: string, id: string, mt = terms) =>
    scoreClarity(title, mt).checks!.find((c) => c.id === id)!;

  it('returns 5 checks worth 20 or 0 and value equals their sum', () => {
    const s = scoreClarity('Learn Chess Openings Today', terms);
    expect(s.checks).toHaveLength(5);
    expect(s.value).toBe(100);
    expect(s.value).toBe(s.checks!.reduce((sum, c) => sum + c.points, 0));
  });
  it('fails on filler words like "just"', () => {
    const s = scoreClarity('Just Learn Chess Openings', terms);
    expect(s.value).toBe(80);
    expect(check('Just Learn Chess Openings', 'clarity.noFiller').passed).toBe(false);
  });
  it('fails on more than 12 words', () => {
    const title = 'One Two Three Four Five Six Seven Eight Nine Ten Eleven Chess Thirteen';
    expect(check(title, 'clarity.wordCount').passed).toBe(false);
    expect(check('One Two Three Four Five Six Seven Eight Nine Ten Eleven Chess', 'clarity.wordCount').passed).toBe(true);
  });
  it('fails on two ALL-CAPS words', () => {
    expect(check('LEARN CHESS Openings', 'clarity.noShouting').passed).toBe(false);
    expect(check('Learn CHESS Openings', 'clarity.noShouting').passed).toBe(true);
  });
  it('fails on "!!" and "??"', () => {
    expect(check('Learn Chess!!', 'clarity.noShouting').passed).toBe(false);
    expect(check('Learn Chess??', 'clarity.noShouting').passed).toBe(false);
  });
  it('fails on jargon and unknown acronyms', () => {
    expect(check('Leverage Chess Openings', 'clarity.noJargon').passed).toBe(false);
    expect(check('Chess for NPC Players', 'clarity.noJargon').passed).toBe(false);
    expect(check('DIY Chess Board', 'clarity.noJargon').passed).toBe(true);
  });
  it('requires all main terms, or at least 2 when there are more than 3', () => {
    expect(check('Home Espresso Tips', 'clarity.topicTerms', ['home', 'espresso']).passed).toBe(true);
    expect(check('Espresso Tips', 'clarity.topicTerms', ['home', 'espresso']).passed).toBe(false);
    const four = ['budget', 'travel', 'japan', 'winter'];
    expect(check('Budget Japan Guide', 'clarity.topicTerms', four).passed).toBe(true);
    expect(check('Japan Guide', 'clarity.topicTerms', four).passed).toBe(false);
  });
});

describe('scoreKeywordMatch', () => {
  const kw = 'espresso machine';
  it.each([
    ['Espresso Machine Tips for Home Baristas', 100],
    ['Abcdefghijklmnopqr Espresso Machine', 100], // starts at grapheme 19 (0-based)
    ['Abcdefghijklmnopqrs Espresso Machine', 80], // starts at grapheme 20
    ['Ten Great Tips for Using Your New Espresso Machine', 80],
    ['Machine Care for Better Espresso', 50],
    ['Espresso Basics', 25],
    ['Chess Tips', 0],
  ])('%s → %i', (title, expected) => {
    expect(scoreKeywordMatch(title, kw, ['home', 'espresso']).value).toBe(expected);
  });
  it('matches on word boundaries only', () => {
    expect(scoreKeywordMatch('Espressos and Machines', kw, []).value).toBe(0);
  });
  it('scores against topic main terms when no keyword is given', () => {
    expect(scoreKeywordMatch('Home Coffee Tips', null, ['home', 'espresso']).value).toBe(50);
    expect(scoreKeywordMatch('Home Espresso Tips', null, ['home', 'espresso']).value).toBe(100);
    expect(scoreKeywordMatch('Chess Tips', null, ['home', 'espresso', 'machine']).value).toBe(0);
    expect(scoreKeywordMatch('Home Tips', null, ['home', 'espresso', 'machine']).value).toBe(33);
  });
});

describe('combine', () => {
  it('computes the rounded equal-weight mean and a readable formula', () => {
    expect(combine(comps([80, 100, 100, 60, 80]))).toEqual({ total: 84, formula: '(80 + 100 + 100 + 60 + 80) / 5 = 84' });
  });
  it('rounds half up', () => {
    // 412 / 5 = 82.4 → 82; 413 / 5 = 82.6 → 83
    expect(combine(comps([80, 100, 100, 60, 72])).total).toBe(82);
    expect(combine(comps([80, 100, 100, 60, 73])).total).toBe(83);
    expect(combine(comps([100, 100, 100, 100, 5]), { curiosity: 1, clarity: 1, length: 1, powerWords: 1, keywordMatch: 1 }).total).toBe(81);
  });
  it('supports non-equal weights', () => {
    const r = combine(comps([80, 100, 100, 60, 80]), { curiosity: 2, clarity: 1, length: 1, powerWords: 1, keywordMatch: 1 });
    expect(r.total).toBe(83);
    expect(r.formula).toBe('(2 × 80 + 100 + 100 + 60 + 80) / 6 = 83');
  });
});

describe('scoreTitle', () => {
  const titles = [
    'Stop Making These 5 Home Espresso Mistakes',
    'Is Home Espresso Actually Worth It?',
    'A',
    'Home Espresso for Beginners on a Tight Budget: The Simple Guide to Results That Last',
    '👍🏽 Café Crème vs Espresso: Which Is Better?',
  ];
  it('returns integer values in [0, 100] and a total equal to combine()', () => {
    const r = req('home espresso for beginners', 'espresso machine');
    for (const t of titles) {
      const s = scoreTitle(t, r);
      for (const c of Object.values(s.components)) {
        expect(Number.isInteger(c.value)).toBe(true);
        expect(c.value).toBeGreaterThanOrEqual(0);
        expect(c.value).toBeLessThanOrEqual(100);
      }
      expect(Number.isInteger(s.total)).toBe(true);
      expect(s.total).toBeGreaterThanOrEqual(0);
      expect(s.total).toBeLessThanOrEqual(100);
      expect(s.total).toBe(combine(s.components, s.weights).total);
      expect(Object.keys(s.components).sort()).toEqual(['clarity', 'curiosity', 'keywordMatch', 'length', 'powerWords']);
    }
  });
  it('sets overLength iff characters ≥ 60', () => {
    const r = req('chess');
    const t59 = 'x'.repeat(59);
    const t60 = 'x'.repeat(60);
    expect(scoreTitle(t59, r)).toMatchObject({ characters: 59, overLength: false });
    expect(scoreTitle(t60, r)).toMatchObject({ characters: 60, overLength: true });
    expect(scoreTitle('👍🏽 Chess', r).characters).toBe(7);
  });
  it('is deterministic', () => {
    const r = req('chess', 'opening traps');
    expect(scoreTitle(titles[0]!, r)).toEqual(scoreTitle(titles[0]!, r));
  });
});

describe('explanation data (US2, FR-012, FR-014, FR-015, FR-016, SC-005)', () => {
  const r = req('home espresso for beginners', 'espresso machine');
  const rNoKw = req('home espresso for beginners');

  it('every component has its config rule and title-specific evidence', async () => {
    const { RULE_TEXT } = await import('../../src/lib/config');
    const s = scoreTitle('Stop Making These 5 Home Espresso Mistakes', r);
    for (const c of Object.values(s.components)) {
      expect(c.rule).toBe(RULE_TEXT[c.id]);
      expect(c.rule.length).toBeGreaterThan(0);
      expect(c.evidence.length).toBeGreaterThanOrEqual(1);
      for (const e of c.evidence) expect(e.trim().length).toBeGreaterThan(0);
    }
  });

  it('length evidence states the character count and range', () => {
    expect(scoreLength(52).evidence[0]).toBe('52 characters — within the ideal 30–59 range');
    expect(scoreLength(25).evidence[0]).toContain('25 characters');
    expect(scoreLength(25).evidence[0]).toContain('= 80');
    expect(scoreLength(64).evidence[0]).toContain('64 characters');
    expect(scoreLength(64).evidence[0]).toContain('85 − 5 × 4 = 65');
    expect(scoreLength(90).evidence.join(' ')).toContain('Floored at 0');
  });

  it('with no power words, says none were found and names an example', async () => {
    const { POWER_WORD_EXAMPLE, POWER_WORDS } = await import('../../src/lib/config');
    const ev = scorePowerWords('Learn Chess Today').evidence.join(' ');
    expect(ev).toMatch(/no power words/i);
    expect(ev).toContain(POWER_WORD_EXAMPLE);
    expect(POWER_WORDS as readonly string[]).toContain(POWER_WORD_EXAMPLE);
  });

  it('with 3+ power words, lists them and states the stuffing reduction', () => {
    const s = scorePowerWords('Proven and Easy Chess Tips: The Ultimate Guide');
    const ev = s.evidence.join(' ');
    for (const w of ['Proven', 'Easy', 'Ultimate']) expect(ev).toContain(w);
    expect(ev).toMatch(/stuffing/i);
    expect(ev).toContain('90');
  });

  it('curiosity and clarity checks list passes and failures with details naming offending words', () => {
    const cur = scoreCuriosity('5 Chess Openings vs Classic Defenses');
    expect(cur.checks!.some((c) => c.passed)).toBe(true);
    expect(cur.checks!.some((c) => !c.passed)).toBe(true);
    expect(cur.checks!.find((c) => c.id === 'curiosity.number')!.detail).toBe('Found: 5');
    const ev = cur.evidence.join(' ');
    expect(ev).toContain('Specific number');
    expect(ev).toContain('Curiosity gap');

    const cl = scoreClarity('Just Learn Very Basic CHESS STUFF!!', ['chess']);
    expect(cl.checks!.find((c) => c.id === 'clarity.noFiller')!.detail).toBe('Filler words: very, just, stuff');
    expect(cl.checks!.find((c) => c.id === 'clarity.noShouting')!.detail).toContain('CHESS, STUFF');
    for (const c of cl.checks!) {
      expect(c.label.length).toBeGreaterThan(0);
      expect(c.detail.length).toBeGreaterThan(0);
    }
  });

  it('with no keyword, keyword-match evidence says it was scored against the topic', () => {
    const ev = scoreTitle('Home Espresso Tips', rNoKw).components.keywordMatch.evidence.join(' ');
    expect(ev).toMatch(/no keyword/i);
    expect(ev).toMatch(/topic/i);
    expect(ev).toContain('2 of 2');
  });

  it('when the keyword phrase is missing, evidence says so', () => {
    const ev = scoreTitle('Chess Tips', r).components.keywordMatch.evidence.join(' ');
    expect(ev).toContain('Keyword "espresso machine" not found');
  });

  it('the formula numbers equal the component values and the result equals total', () => {
    for (const t of ['Stop Making These 5 Home Espresso Mistakes', 'Is an Espresso Machine Worth It?', 'A']) {
      const s = scoreTitle(t, r);
      const m = s.formula.match(/^\((.+)\) \/ (\d+) = (\d+)$/);
      expect(m).not.toBeNull();
      const nums = m![1]!.split(' + ').map(Number);
      expect(nums).toEqual(['curiosity', 'clarity', 'length', 'powerWords', 'keywordMatch'].map((id) => s.components[id as ComponentId].value));
      expect(Number(m![2])).toBe(5);
      expect(Number(m![3])).toBe(s.total);
      expect(Math.round(nums.reduce((a, b) => a + b, 0) / 5)).toBe(s.total);
    }
  });
});
