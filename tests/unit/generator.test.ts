import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PATTERNS } from '../../src/lib/config';
import { generateIdeas } from '../../src/lib/generator';
import { validateRequest } from '../../src/lib/request';
import { scoreTitle } from '../../src/lib/scorer';
import type { IdeaSet, TitleRequest } from '../../src/lib/types';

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
