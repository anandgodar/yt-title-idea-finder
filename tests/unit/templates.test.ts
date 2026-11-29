// Authoring invariants for TEMPLATES (specs/002-better-title-templates data-model.md § Template,
// contracts/template-syntax.md § Authoring checklist).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as config from '../../src/lib/config';
import { PATTERNS, SLOT_WORDS, TEMPLATES } from '../../src/lib/config';
import { fnv1a32 } from '../../src/lib/random';
import { subjectOf } from '../../src/lib/generator';
import { scoreCuriosity, scorePowerWords } from '../../src/lib/scorer';
import type { PatternId, Template, TopicTrait } from '../../src/lib/types';
import { hasPatternMarker } from './helpers/pattern-marker';

const PLACEHOLDER = /\{([^{}]+)\}/g;
const SLOT_NAMES = Object.keys(SLOT_WORDS) as Array<keyof typeof SLOT_WORDS>;
/** A neutral stand-in for the subject phrase: no power words, no curiosity words. */
const NEUTRAL = 'zzz';
/** Fixed text (incl. punctuation and spaces) longer than this must avoid long subjects (contract § avoid: "about 30"). */
const LONG_STATIC = 34;

const ALL: Array<{ pattern: PatternId; t: Template }> = PATTERNS.flatMap((p) =>
  (TEMPLATES[p.id] as readonly Template[]).map((t) => ({ pattern: p.id, t })),
);

function placeholders(t: Template): string[] {
  return [...t.text.matchAll(PLACEHOLDER)].map((m) => m[1]!);
}

/** All renderings of a template's fixed text: each agreement form × each slot-word combination. */
function renderings(t: Template, opts: { slots: 'all' | 'none' }): string[] {
  let outs = [t.text];
  for (const inner of placeholders(t)) {
    const token = `{${inner}}`;
    let choices: string[];
    if (inner.includes('|')) choices = inner.split('|');
    else if (inner.includes(':') || inner === 'topic' || inner === 'keyword') choices = [NEUTRAL];
    else if (inner === 'number') choices = opts.slots === 'all' ? [...SLOT_WORDS.number] : ['5'];
    else choices = opts.slots === 'all' ? [...SLOT_WORDS[inner as keyof typeof SLOT_WORDS]] : [''];
    outs = outs.flatMap((o) => choices.map((c) => o.replace(token, c)));
  }
  return outs.map((o) => o.replace(/\s+/g, ' ').trim());
}

function staticText(t: Template): string {
  return t.text.replace(PLACEHOLDER, '').replace(/\s+/g, ' ').trim();
}

function subsets<T>(xs: readonly T[]): T[][] {
  return xs.reduce<T[][]>((acc, x) => acc.concat(acc.map((s) => [...s, x])), [[]]);
}

const NUMBERS = ['singular', 'plural', 'uncountable'] as const;
const FLAGS = ['verbPhrase', 'postModified', 'long'] as const;
const TRAIT_SETS: TopicTrait[][] = NUMBERS.flatMap((n) => subsets(FLAGS).map((s) => [n, ...s]));

describe('TEMPLATES shape', () => {
  it.each(PATTERNS.map((p) => [p.id]))('%s has 12 templates: 6 topic, 6 keyword, ids in order', (id) => {
    const list = TEMPLATES[id as PatternId] as readonly Template[];
    expect(list).toHaveLength(12);
    expect(list.filter((t) => subjectOf(t) === 'topic')).toHaveLength(6);
    expect(list.filter((t) => subjectOf(t) === 'keyword')).toHaveLength(6);
    const prefix = list[0]!.id.split('-')[0];
    expect(list.map((t) => t.id)).toEqual(list.map((_, i) => `${prefix}-${i + 1}`));
  });

  it('ids are unique', () => {
    const ids = ALL.map((a) => a.t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(ALL.map((a) => [a.t.id, a.t]))('%s uses exactly one subject kind and only known slots', (_id, t) => {
    const kinds = new Set<string>();
    for (const inner of placeholders(t)) {
      if (inner.includes('|')) {
        expect(inner.split('|'), inner).toHaveLength(2);
        continue;
      }
      if (inner.includes(':')) {
        const [form, name] = inner.split(':');
        expect(['a', 'the']).toContain(form);
        expect(['topic', 'keyword']).toContain(name);
        kinds.add(name!);
        continue;
      }
      if (inner === 'topic' || inner === 'keyword') {
        kinds.add(inner);
        continue;
      }
      expect(SLOT_NAMES as string[]).toContain(inner);
    }
    // Every template has a subject, so agreement tokens always have something to agree with.
    expect(kinds.size).toBe(1);
  });
});

describe('trait coverage (FR-002, FR-008)', () => {
  it.each(TRAIT_SETS.map((s) => [s.join('+'), s]))('%s keeps ≥ 4 templates in each pool', (_name, traits) => {
    for (const p of PATTERNS) {
      const list = TEMPLATES[p.id] as readonly Template[];
      const ok = list.filter((t) => !(t.avoid ?? []).some((a) => traits.includes(a)));
      expect(ok.filter((t) => subjectOf(t) === 'topic').length, `${p.id} topic`).toBeGreaterThanOrEqual(4);
      expect(ok.filter((t) => subjectOf(t) === 'keyword').length, `${p.id} keyword`).toBeGreaterThanOrEqual(4);
    }
  });

  it('long fixed text avoids long subjects', () => {
    for (const { t } of ALL) {
      if (staticText(t).length > LONG_STATIC) expect(t.avoid ?? [], `${t.id}: "${staticText(t)}"`).toContain('long');
    }
  });
});

// Realistic combinations of the refinement traits (mass, determined, clause), which never all
// co-occur: a clause is never a verb phrase or determined; mass only refines uncountable.
const REFINED: TopicTrait[][] = [
  ...subsets(['postModified', 'long'] as const).map((s) => ['uncountable', 'mass', ...s] as TopicTrait[]),
  // T055: activities and fields ("chess", "video editing") lose the price comparisons.
  ...subsets(['postModified', 'long'] as const).map((s) => ['uncountable', 'activity', ...s] as TopicTrait[]),
  ...(['singular', 'plural', 'uncountable'] as const).flatMap((n) =>
    subsets(['postModified', 'long'] as const).map((s) => [n, 'determined', ...s] as TopicTrait[]),
  ),
];
const CLAUSES: TopicTrait[][] = subsets(['long'] as const).map((s) => ['uncountable', 'clause', ...s] as TopicTrait[]);

function usableFor(list: readonly Template[], traits: readonly TopicTrait[]): Template[] {
  return list.filter((t) => !(t.avoid ?? []).some((a) => traits.includes(a)));
}

describe('refined trait coverage (T039–T043)', () => {
  it.each(REFINED.map((s) => [s.join('+'), s]))('%s keeps ≥ 4 templates in each pool', (_name, traits) => {
    for (const p of PATTERNS) {
      const ok = usableFor(TEMPLATES[p.id] as readonly Template[], traits);
      expect(ok.filter((t) => subjectOf(t) === 'topic').length, `${p.id} topic`).toBeGreaterThanOrEqual(4);
      expect(ok.filter((t) => subjectOf(t) === 'keyword').length, `${p.id} keyword`).toBeGreaterThanOrEqual(4);
    }
  });

  // A clause subject fits only "{subject}: …" templates. Pools fall back to each other, so the
  // generator needs 4 per pattern across both pools.
  it.each(CLAUSES.map((s) => [s.join('+'), s]))('%s keeps ≥ 4 templates per pattern', (_name, traits) => {
    for (const p of PATTERNS) {
      expect(usableFor(TEMPLATES[p.id] as readonly Template[], traits).length, p.id).toBeGreaterThanOrEqual(4);
    }
  });

  it('every template that does not open with "{subject}:" avoids clause subjects', () => {
    for (const { t } of ALL) {
      if (!/^\{(topic|keyword)\}:/.test(t.text)) expect(t.avoid ?? [], t.id).toContain('clause');
    }
  });
});

// T045–T049: the Phase 8 traits, in the combinations analyzePhrase can produce. unknownCount is
// always singular, and since T052 may be multi-word ("new york", "taylor swift for beginners");
// superlative and animate are noun phrases of any number; intangible heads are uncountable (news is
// mass, history an activity or field) or plural.
const PHASE8: TopicTrait[][] = [
  ...subsets(['postModified', 'long'] as const).map((s) => ['singular', 'unknownCount', ...s] as TopicTrait[]),
  ...(['singular', 'plural', 'uncountable'] as const).flatMap((n) =>
    subsets(['postModified', 'long'] as const).flatMap((s) => [
      [n, 'superlative', ...s] as TopicTrait[],
      [n, 'animate', ...s] as TopicTrait[],
    ]),
  ),
  // An uncountable noun phrase is either mass ("news") or an activity or field ("history") (T055).
  ...(['mass', 'activity'] as const).flatMap((k) =>
    subsets(['postModified', 'long'] as const).map((s) => ['uncountable', 'intangible', k, ...s] as TopicTrait[]),
  ),
  ['plural', 'intangible'],
];

describe('Phase 8 trait coverage (T045–T049)', () => {
  // Like clause subjects, these traits empty part of a pool (every topic question adds an article;
  // only two topic versus templates are not price comparisons). Pools fall back to each other, so
  // the generator needs ≥ 4 per pattern across both pools (T017).
  it.each(PHASE8.map((s) => [s.join('+'), s]))('%s keeps ≥ 4 templates per pattern', (_name, traits) => {
    for (const p of PATTERNS) {
      expect(usableFor(TEMPLATES[p.id] as readonly Template[], traits).length, p.id).toBeGreaterThanOrEqual(4);
    }
  });

  it('every template that adds an article avoids unknownCount; price comparisons avoid animate, intangible and activity', () => {
    for (const { t } of ALL) {
      if (/\{(a|the):/.test(t.text)) expect(t.avoid ?? [], t.id).toContain('unknownCount');
      if (/cheap|premium|best value|pricey|expensive|budget/i.test(t.text)) {
        expect(t.avoid ?? [], t.id).toContain('animate');
        expect(t.avoid ?? [], t.id).toContain('intangible');
        expect(t.avoid ?? [], t.id).toContain('activity');
      }
    }
  });

  // T053 / FR-006 / SC-010: "Master …" never for people, animals or intangibles; "Worth It",
  // "Your … Fail" and "Beginner vs Pro" never for people or animals.
  it('"Master", "Worth It", "Your … Fail" and "Beginner vs Pro" templates avoid animate subjects', () => {
    for (const { t } of ALL) {
      if (/master/i.test(t.text)) {
        expect(t.avoid ?? [], t.id).toContain('animate');
        expect(t.avoid ?? [], t.id).toContain('intangible');
      }
      if (/worth it|your \{(topic|keyword)\} \{fails|beginner vs pro/i.test(t.text)) expect(t.avoid ?? [], t.id).toContain('animate');
    }
  });
});

/**
 * The shortest rendering of a template for a subject of `chars` characters: articles as the subject
 * slot form needs them, the agreement form for the number, and the shortest slot words.
 */
function shortestLength(t: Template, chars: number, number: 'singular' | 'plural' | 'uncountable'): number {
  const subject = 'z'.repeat(chars);
  const text = t.text.replace(PLACEHOLDER, (_w, inner: string) => {
    if (inner.includes('|')) return inner.split('|')[number === 'plural' ? 1 : 0]!;
    if (inner.includes(':')) return number === 'singular' ? `${inner.split(':')[0] === 'a' ? 'a' : 'the'} ${subject}` : subject;
    if (inner === 'topic' || inner === 'keyword') return subject;
    const words = SLOT_WORDS[inner as keyof typeof SLOT_WORDS] as readonly string[];
    return words.reduce((a, b) => (b.length < a.length ? b : a));
  });
  return text.replace(/\s+/g, ' ').trim().length;
}

// T038 / Constitution VII / FR-003: long multi-word topics still get titles under 60 characters.
// The bound is a rendered subject of 37 characters ("budget meal prep for college students"); a
// singular subject may gain "the "/"a ", so its bare phrase is 33.
describe('short forms for long subjects (T038)', () => {
  it.each([
    ['uncountable', ['uncountable', 'long', 'postModified'], 37],
    ['uncountable', ['uncountable', 'long'], 37],
    ['plural', ['plural', 'long'], 37],
    ['plural', ['plural', 'long', 'postModified'], 37],
    ['singular', ['singular', 'long'], 33],
  ] as const)('%s subject %j of %d characters: ≥ 4 templates per pattern render under 60', (number, traits, chars) => {
    for (const p of PATTERNS) {
      const fits = usableFor(TEMPLATES[p.id] as readonly Template[], traits).filter((t) => shortestLength(t, chars, number) < 60);
      expect(fits.length, `${p.id}: ${fits.map((t) => t.id).join(', ')}`).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('power words and curiosity by construction (FR-004, FR-005)', () => {
  it.each(ALL.map((a) => [a.t.id, a.t]))('%s has 1–2 power words, never 3+ with any slot words', (_id, t) => {
    for (const text of renderings(t, { slots: 'none' })) {
      const n = scorePowerWords(text).matches!.length;
      expect(n, text).toBeGreaterThanOrEqual(1);
      expect(n, text).toBeLessThanOrEqual(2);
    }
    for (const text of renderings(t, { slots: 'all' })) {
      expect(scorePowerWords(text).matches!.length, text).toBeLessThanOrEqual(2);
    }
  });

  it.each(ALL.map((a) => [a.t.id, a.t]))('%s passes ≥ 2 curiosity checks on its fixed text', (_id, t) => {
    for (const text of renderings(t, { slots: 'none' })) {
      const passed = scoreCuriosity(text).checks!.filter((c) => c.passed).length;
      expect(passed, text).toBeGreaterThanOrEqual(2);
    }
  });

  it('slot words contain no power words', () => {
    for (const name of SLOT_NAMES) {
      for (const w of SLOT_WORDS[name]) expect(scorePowerWords(w).matches, `${name}: ${w}`).toEqual([]);
    }
  });
});

describe('pattern markers (FR-006)', () => {
  it.each(ALL.map((a) => [a.t.id, a.pattern, a.t]))('%s carries the %s marker', (_id, pattern, t) => {
    expect(hasPatternMarker(pattern, t.text)).toBe(true);
  });
});

// FR-011 / SC-008 (research R9 test 1): the scorer and every scoring constant are byte-identical
// to the pre-feature capture in tests/unit/fixtures/scorer-hashes.json.
describe('scorer integrity', () => {
  const hashes: { scorerTs: number; exports: Record<string, number> } = JSON.parse(
    readFileSync(join(__dirname, 'fixtures/scorer-hashes.json'), 'utf8'),
  );

  it('src/lib/scorer.ts is unchanged', () => {
    const text = readFileSync(join(__dirname, '../../src/lib/scorer.ts'), 'utf8').replace(/\r\n/g, '\n');
    expect(fnv1a32(text)).toBe(hashes.scorerTs);
  });

  it('covers all 12 scoring exports', () => {
    expect(Object.keys(hashes.exports).sort()).toEqual(
      ['CHECKS', 'CHECK_POINTS', 'CLARITY', 'CURIOSITY', 'EVIDENCE', 'KEYWORD', 'LENGTH', 'POWER_CURVE', 'POWER_WORDS', 'RULE_TEXT', 'STOPWORDS', 'WEIGHTS'].sort(),
    );
  });

  it.each(Object.keys(hashes.exports).map((k) => [k]))('config.%s is unchanged', (name) => {
    const value = (config as Record<string, unknown>)[name];
    expect(value, name).toBeDefined();
    expect(fnv1a32(JSON.stringify(value))).toBe(hashes.exports[name]);
  });
});
