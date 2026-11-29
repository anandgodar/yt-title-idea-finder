import { describe, expect, it } from 'vitest';
import {
  checkGate,
  generatorId,
  parseBaseline,
  renderGate,
  renderReport,
  serializeBaseline,
  signed,
  toBaseline,
  type Baseline,
  type BenchResult,
  type GrammarProblem,
  type Metrics,
  type TrickyTopic,
} from '../../bench/run';

const BASE_METRICS: Metrics = {
  avgTotal: 63.305,
  avgCuriosity: 37.9,
  avgClarity: 93.8,
  avgLength: 91.44,
  avgPowerWords: 22.3,
  avgKeywordMatch: 71.075,
  zeroPowerCount: 129,
  zeroPowerPct: 64.5,
  over60Count: 40,
  over60Pct: 20,
  grammarProblems: 34,
};

function result(overrides: Partial<Metrics> = {}, problems: GrammarProblem[] = []): BenchResult {
  return {
    generator: 'fnv1a32-00c0ffee',
    topics: 10,
    titles: 200,
    metrics: { ...BASE_METRICS, grammarProblems: problems.length, ...overrides },
    problems,
  };
}

function baseline(overrides: Partial<Metrics> = {}): Baseline {
  return {
    schemaVersion: 1,
    current: { generator: 'fnv1a32-0badf00d', topics: 10, titles: 200, metrics: { ...BASE_METRICS, ...overrides } },
    previous: null,
  };
}

const TRICKY: TrickyTopic[] = [
  { topic: 'air fryers', kinds: ['plural', 'vowel-sound'] },
  { topic: 'home espresso for beginners', keyword: 'espresso machine', kinds: ['uncountable', 'consonant-sound', 'keyword-insertion'], keywordKinds: ['singular', 'vowel-sound'] },
];

describe('signed', () => {
  it.each([
    [1.23, '+1.2'],
    [-0.4, '-0.4'],
    [0, '0.0'],
    [-0.04, '0.0'],
    [0.04, '0.0'],
    [13.15, '+13.2'],
  ])('%d → %s', (v, s) => expect(signed(v)).toBe(s));
});

describe('renderReport', () => {
  const improved = result({
    avgTotal: 76.4,
    avgCuriosity: 58,
    avgClarity: 94,
    avgLength: 98.1,
    avgPowerWords: 71.5,
    avgKeywordMatch: 72,
    zeroPowerCount: 22,
    zeroPowerPct: 11,
    over60Count: 4,
    over60Pct: 2,
  });

  it('prints the header, metrics table and grammar section in order (FR-013a)', () => {
    const report = renderReport(improved, baseline(), TRICKY);
    expect(report).toBe(
      [
        '# Title quality benchmark',
        '',
        'Topics: 10 · Titles: 200 · Generator: fnv1a32-00c0ffee',
        '',
        '| Metric | Baseline | Current | Δ | Target | Status |',
        '| --- | --- | --- | --- | --- | --- |',
        '| Average total | 63.3 | 76.4 | +13.1 | ≥ 75.0 | met |',
        '| Average curiosity | 37.9 | 58.0 | +20.1 | — | — |',
        '| Average clarity | 93.8 | 94.0 | +0.2 | — | — |',
        '| Average length | 91.4 | 98.1 | +6.7 | — | — |',
        '| Average power words | 22.3 | 71.5 | +49.2 | — | — |',
        '| Average keyword match | 71.1 | 72.0 | +0.9 | — | — |',
        '| Zero-power-word titles | 129 (64.5%) | 22 (11.0%) | -107 (-53.5) | < 20% | met |',
        '| Titles of 60+ characters | 40 (20.0%) | 4 (2.0%) | -36 (-18.0) | < 5% | met |',
        '',
        '## Grammar (tricky topics)',
        '',
        'Topics: 2 · Titles: 40 · Problems: 0 · SC-004: met',
        '',
        'none',
        '',
      ].join('\n'),
    );
  });

  it('has no timestamps or durations', () => {
    const report = renderReport(improved, baseline(), TRICKY);
    expect(report).not.toMatch(/\d{4}-\d{2}-\d{2}|\d+:\d{2}|\bms\b|seconds/);
  });

  it('shows — for Baseline and Δ when there is no baseline', () => {
    const report = renderReport(result(), null, TRICKY);
    expect(report).toContain('| Average total | — | 63.3 | — | ≥ 75.0 | not met |');
    expect(report).toContain('| Zero-power-word titles | — | 129 (64.5%) | — | < 20% | not met |');
    expect(report).toContain('| Titles of 60+ characters | — | 40 (20.0%) | — | < 5% | not met |');
  });

  it('judges targets on full precision (SC-001 to SC-003)', () => {
    const r = renderReport(result({ avgTotal: 74.96, zeroPowerPct: 19.99, zeroPowerCount: 39, over60Pct: 5, over60Count: 10 }), null, TRICKY);
    expect(r).toContain('| Average total | — | 75.0 | — | ≥ 75.0 | not met |');
    expect(r).toContain('| Zero-power-word titles | — | 39 (20.0%) | — | < 20% | met |');
    expect(r).toContain('| Titles of 60+ characters | — | 10 (5.0%) | — | < 5% | not met |');
  });

  it('shows count delta as a signed integer and zero as 0 (0.0)', () => {
    const r = renderReport(result(), baseline(), TRICKY);
    expect(r).toContain('| Zero-power-word titles | 129 (64.5%) | 129 (64.5%) | 0 (0.0) | < 20% | not met |');
    const up = renderReport(result({ over60Count: 43, over60Pct: 21.5 }), baseline(), TRICKY);
    expect(up).toContain('| 40 (20.0%) | 43 (21.5%) | +3 (+1.5) |');
  });

  it('lists grammar problems in the given order with topic, keyword, title and type', () => {
    const problems: GrammarProblem[] = [
      { topic: 'air fryers', title: 'Is Air Fryers Worth It?', type: 'number-disagreement', detail: 'x' },
      {
        topic: 'home espresso for beginners',
        keyword: 'espresso machine',
        title: 'Does Espresso Machine Work?',
        type: 'wrong-article',
        detail: 'y',
      },
    ];
    const r = renderReport(result({}, problems), baseline(), TRICKY);
    expect(r).toContain('Topics: 2 · Titles: 40 · Problems: 2 · SC-004: not met');
    expect(r.endsWith(
      [
        '- air fryers: "Is Air Fryers Worth It?" — number-disagreement',
        '- home espresso for beginners + keyword "espresso machine": "Does Espresso Machine Work?" — wrong-article',
        '',
      ].join('\n'),
    )).toBe(true);
    expect(r).not.toContain('none');
  });
});

describe('checkGate / renderGate (FR-018)', () => {
  it('passes when every value equals the baseline', () => {
    expect(checkGate(result(), baseline())).toEqual([]);
    expect(renderGate([])).toBe(
      '## Merge check\n\nPASS: every average is at or above baseline and there are no grammar problems.\n',
    );
  });

  it('fails and names a sub-score that drops even when the total rises (US2-6)', () => {
    const f = checkGate(result({ avgTotal: 70, avgCuriosity: 37.2 }), baseline());
    expect(f).toEqual([{ metric: 'avgCuriosity', baseline: 37.9, current: 37.2 }]);
    expect(renderGate(f)).toBe('## Merge check\n\nFAIL\n- Average curiosity below baseline: 37.2 < 37.9\n');
  });

  it('fails on a lower total (US2-5)', () => {
    const f = checkGate(result({ avgTotal: 63.1 }), baseline());
    expect(f.map((x) => x.metric)).toEqual(['avgTotal']);
    expect(renderGate(f)).toContain('- Average total below baseline: 63.1 < 63.3');
  });

  it('fails on grammar problems', () => {
    const p: GrammarProblem = { topic: 't', title: 'T', type: 'doubled-word', detail: '' };
    const f = checkGate(result({}, [p, p, p]), baseline());
    expect(f).toEqual([{ metric: 'grammar', current: 3 }]);
    expect(renderGate(f)).toContain('- Grammar: 3 problems on tricky topics');
    expect(renderGate([{ metric: 'grammar', current: 1 }])).toContain('- Grammar: 1 problem on tricky topics');
  });

  it('passes when only SC-001 to SC-003 targets are missed (US2-7)', () => {
    const r = result({ avgTotal: 64, zeroPowerPct: 60, over60Pct: 19 });
    expect(checkGate(r, baseline())).toEqual([]);
  });

  it('orders failures total → curiosity → clarity → length → power words → keyword match → grammar', () => {
    const p: GrammarProblem = { topic: 't', title: 'T', type: 'doubled-word', detail: '' };
    const f = checkGate(
      result({ avgTotal: 0, avgCuriosity: 0, avgClarity: 0, avgLength: 0, avgPowerWords: 0, avgKeywordMatch: 0 }, [p]),
      baseline(),
    );
    expect(f.map((x) => x.metric)).toEqual([
      'avgTotal',
      'avgCuriosity',
      'avgClarity',
      'avgLength',
      'avgPowerWords',
      'avgKeywordMatch',
      'grammar',
    ]);
    const lines = renderGate(f).split('\n');
    expect(lines.slice(2, 10)).toEqual([
      'FAIL',
      '- Average total below baseline: 0.0 < 63.3',
      '- Average curiosity below baseline: 0.0 < 37.9',
      '- Average clarity below baseline: 0.0 < 93.8',
      '- Average length below baseline: 0.0 < 91.4',
      '- Average power words below baseline: 0.0 < 22.3',
      '- Average keyword match below baseline: 0.0 < 71.1',
      '- Grammar: 1 problem on tricky topics',
    ]);
  });

  it('uses full precision and prints 3 decimals when rounded values look equal', () => {
    const f = checkGate(result({ avgTotal: 63.3 }), baseline({ avgTotal: 63.305 }));
    expect(f).toEqual([{ metric: 'avgTotal', baseline: 63.305, current: 63.3 }]);
    expect(renderGate(f)).toContain('- Average total below baseline: 63.300 < 63.305');
  });
});

describe('toBaseline (data-model.md § Baseline state transitions)', () => {
  it('captures with previous: null when no baseline exists', () => {
    const b = toBaseline(result(), null);
    expect(b).toEqual({
      schemaVersion: 1,
      current: { generator: 'fnv1a32-00c0ffee', topics: 10, titles: 200, metrics: { ...BASE_METRICS, grammarProblems: 0 } },
      previous: null,
    });
    expect(b.current).not.toHaveProperty('problems');
  });

  it('resets: the old current moves to previous with the reason', () => {
    const old = baseline();
    const b = toBaseline(result({ avgTotal: 80 }), old, 'templates reworked');
    expect(b.current.metrics.avgTotal).toBe(80);
    expect(b.previous).toEqual({ ...old.current, reason: 'templates reworked' });
  });

  it('refuses a reset without a reason', () => {
    expect(() => toBaseline(result(), baseline())).toThrow(/--reason/);
    expect(() => toBaseline(result(), baseline(), '  ')).toThrow(/--reason/);
  });

  it('round-trips through serializeBaseline / parseBaseline', () => {
    const b = toBaseline(result(), baseline(), 'r');
    const text = serializeBaseline(b);
    expect(text.endsWith('}\n')).toBe(true);
    expect(text).toBe(JSON.stringify(b, null, 2) + '\n');
    expect(parseBaseline(JSON.parse(text))).toEqual(b);
  });

  it('rejects malformed baselines', () => {
    expect(() => parseBaseline(null)).toThrow();
    expect(() => parseBaseline({ schemaVersion: 2, current: baseline().current, previous: null })).toThrow();
    expect(() => parseBaseline({ schemaVersion: 1, current: { generator: 'x' }, previous: null })).toThrow();
    expect(() => parseBaseline({ schemaVersion: 1, current: baseline().current, previous: baseline().current })).toThrow();
  });
});

describe('generatorId (research R6)', () => {
  it('is stable, order-independent and ignores CRLF', () => {
    const a = generatorId([
      { path: 'src/lib/b.ts', text: 'b\n' },
      { path: 'src/lib/a.ts', text: 'a\nx\n' },
    ]);
    const b = generatorId([
      { path: 'src/lib/a.ts', text: 'a\r\nx\r\n' },
      { path: 'src/lib/b.ts', text: 'b\r\n' },
    ]);
    expect(a).toBe(b);
    expect(a).toMatch(/^fnv1a32-[0-9a-f]{8}$/);
    expect(generatorId([{ path: 'src/lib/a.ts', text: 'a2' }])).not.toBe(a);
  });
});
