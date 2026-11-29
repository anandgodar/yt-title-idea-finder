// Benchmark core (specs/002-better-title-templates, contracts/bench-cli.md). Pure functions only:
// no file system, no process, no clock. bench/bench.mjs does the I/O.
import { generateIdeas } from '../src/lib/generator';
import { fnv1a32 } from '../src/lib/random';
import { validateRequest } from '../src/lib/request';
import type { TitleIdea, TitleRequest } from '../src/lib/types';
import { checkTitle } from './grammar-check';

// ---------------------------------------------------------------------------
// Types (data-model.md § Tooling types)
// ---------------------------------------------------------------------------

export interface BenchmarkTopic {
  topic: string;
  keyword?: string;
}

/** Hand-written ground truth for the grammar checker. Deliberately not the product's TopicTrait. */
export type Kind =
  | 'singular'
  | 'plural'
  | 'uncountable'
  | 'vowel-sound'
  | 'consonant-sound'
  | 'long'
  | 'leading-article'
  | 'leading-verb'
  | 'keyword-insertion';

export interface TrickyTopic {
  topic: string;
  keyword?: string;
  kinds: Kind[];
  keywordKinds?: Kind[];
}

export type ErrorType =
  | 'wrong-article'
  | 'article-before-plural-or-uncountable'
  | 'doubled-word'
  | 'number-disagreement'
  | 'determiner-before-verb-phrase';

export interface GrammarProblem {
  topic: string;
  keyword?: string;
  title: string;
  type: ErrorType;
  detail: string;
}

export interface Metrics {
  avgTotal: number;
  avgCuriosity: number;
  avgClarity: number;
  avgLength: number;
  avgPowerWords: number;
  avgKeywordMatch: number;
  zeroPowerCount: number;
  zeroPowerPct: number;
  over60Count: number;
  over60Pct: number;
  grammarProblems: number;
}

export interface BenchResult {
  generator: string;
  topics: number;
  titles: number;
  metrics: Metrics;
  problems: GrammarProblem[];
}

export interface BaselineEntry {
  generator: string;
  topics: number;
  titles: number;
  metrics: Metrics;
}

export interface Baseline {
  schemaVersion: 1;
  current: BaselineEntry;
  previous: (BaselineEntry & { reason: string }) | null;
}

export type AverageKey = 'avgTotal' | 'avgCuriosity' | 'avgClarity' | 'avgLength' | 'avgPowerWords' | 'avgKeywordMatch';

export interface GateFailure {
  metric: AverageKey | 'grammar';
  baseline?: number;
  current: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Ideas per generated set (FR-008). */
export const TITLES_PER_TOPIC = 20;

/** Gate order: total → curiosity → clarity → length → power words → keyword match (contracts/bench-cli.md). */
export const AVERAGES: ReadonlyArray<{ key: AverageKey; label: string }> = [
  { key: 'avgTotal', label: 'Average total' },
  { key: 'avgCuriosity', label: 'Average curiosity' },
  { key: 'avgClarity', label: 'Average clarity' },
  { key: 'avgLength', label: 'Average length' },
  { key: 'avgPowerWords', label: 'Average power words' },
  { key: 'avgKeywordMatch', label: 'Average keyword match' },
];

/** SC-001 to SC-003. */
export const TARGETS = {
  avgTotal: 75,
  zeroPowerPct: 20,
  over60Pct: 5,
} as const;

/** Files whose content defines the generator id (research R6). */
export const GENERATOR_FILES = [
  'src/lib/config.ts',
  'src/lib/generator.ts',
  'src/lib/grammar.ts',
  'src/lib/normalize.ts',
  'src/lib/random.ts',
  'src/lib/scorer.ts',
  'src/lib/types.ts',
] as const;

// ---------------------------------------------------------------------------
// Running
// ---------------------------------------------------------------------------

function toRequest(entry: { topic: string; keyword?: string }): TitleRequest {
  const r = validateRequest({ topic: entry.topic, keyword: entry.keyword });
  if (!r.ok) throw new Error(`bench: invalid topic "${entry.topic}": ${r.error}`);
  return r.request;
}

/** `fnv1a32-<hex>` over the generator source files, sorted by path, CRLF normalized (research R6). */
export function generatorId(files: ReadonlyArray<{ path: string; text: string }>): string {
  const sorted = [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const joined = sorted.map((f) => `${f.path}\n${f.text.replace(/\r\n/g, '\n')}`).join('\n\u0000\n');
  return `fnv1a32-${fnv1a32(joined).toString(16).padStart(8, '0')}`;
}

export function computeMetrics(ideas: readonly TitleIdea[], grammarProblems: number): Metrics {
  const n = ideas.length;
  const mean = (f: (i: TitleIdea) => number) => (n === 0 ? 0 : ideas.reduce((s, i) => s + f(i), 0) / n);
  const zeroPowerCount = ideas.filter((i) => (i.score.components.powerWords.matches ?? []).length === 0).length;
  const over60Count = ideas.filter((i) => i.score.overLength).length;
  return {
    avgTotal: mean((i) => i.score.total),
    avgCuriosity: mean((i) => i.score.components.curiosity.value),
    avgClarity: mean((i) => i.score.components.clarity.value),
    avgLength: mean((i) => i.score.components.length.value),
    avgPowerWords: mean((i) => i.score.components.powerWords.value),
    avgKeywordMatch: mean((i) => i.score.components.keywordMatch.value),
    zeroPowerCount,
    zeroPowerPct: n === 0 ? 0 : (zeroPowerCount / n) * 100,
    over60Count,
    over60Pct: n === 0 ? 0 : (over60Count / n) * 100,
    grammarProblems,
  };
}

/** Runs the 10 × 20 benchmark and the tricky-topic grammar check. */
export function runBenchmark(
  topics: readonly BenchmarkTopic[],
  tricky: readonly TrickyTopic[],
  generator: string,
): BenchResult {
  const ideas = topics.flatMap((t) => generateIdeas(toRequest(t)).ideas);
  const problems = tricky.flatMap((entry) =>
    generateIdeas(toRequest(entry)).ideas.flatMap((idea) => checkTitle(idea.text, entry)),
  );
  return {
    generator,
    topics: topics.length,
    titles: ideas.length,
    metrics: computeMetrics(ideas, problems.length),
    problems,
  };
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

const DASH = '—';

/** Signed fixed-point: `+1.2`, `-0.4`, `0.0` (never `-0.0`). */
export function signed(value: number, digits = 1): string {
  const s = value.toFixed(digits);
  if (Number(s) === 0) return (0).toFixed(digits);
  return value > 0 ? `+${s}` : s;
}

function signedInt(value: number): string {
  if (value === 0) return '0';
  return value > 0 ? `+${value}` : String(value);
}

function countCell(count: number, pct: number): string {
  return `${count} (${pct.toFixed(1)}%)`;
}

function row(cells: string[]): string {
  return `| ${cells.join(' | ')} |`;
}

function status(met: boolean): string {
  return met ? 'met' : 'not met';
}

export function problemLine(p: GrammarProblem): string {
  const kw = p.keyword !== undefined ? ` + keyword "${p.keyword}"` : '';
  return `- ${p.topic}${kw}: "${p.title}" — ${p.type}`;
}

/** The FR-013a Markdown report. Ends with a newline. */
export function renderReport(result: BenchResult, baseline: Baseline | null, tricky: readonly TrickyTopic[]): string {
  const m = result.metrics;
  const b = baseline?.current.metrics ?? null;
  const lines: string[] = [
    '# Title quality benchmark',
    '',
    `Topics: ${result.topics} · Titles: ${result.titles} · Generator: ${result.generator}`,
    '',
    row(['Metric', 'Baseline', 'Current', 'Δ', 'Target', 'Status']),
    row(['---', '---', '---', '---', '---', '---']),
  ];

  for (const { key, label } of AVERAGES) {
    const target = key === 'avgTotal' ? `≥ ${TARGETS.avgTotal.toFixed(1)}` : DASH;
    const st = key === 'avgTotal' ? status(m.avgTotal >= TARGETS.avgTotal) : DASH;
    lines.push(
      row([
        label,
        b ? b[key].toFixed(1) : DASH,
        m[key].toFixed(1),
        b ? signed(m[key] - b[key]) : DASH,
        target,
        st,
      ]),
    );
  }

  const countRows: Array<{ label: string; count: 'zeroPowerCount' | 'over60Count'; pct: 'zeroPowerPct' | 'over60Pct' }> = [
    { label: 'Zero-power-word titles', count: 'zeroPowerCount', pct: 'zeroPowerPct' },
    { label: 'Titles of 60+ characters', count: 'over60Count', pct: 'over60Pct' },
  ];
  for (const { label, count, pct } of countRows) {
    lines.push(
      row([
        label,
        b ? countCell(b[count], b[pct]) : DASH,
        countCell(m[count], m[pct]),
        b ? `${signedInt(m[count] - b[count])} (${signed(m[pct] - b[pct])})` : DASH,
        `< ${TARGETS[pct]}%`,
        status(m[pct] < TARGETS[pct]),
      ]),
    );
  }

  const trickyTitles = tricky.length * TITLES_PER_TOPIC;
  lines.push(
    '',
    '## Grammar (tricky topics)',
    '',
    `Topics: ${tricky.length} · Titles: ${trickyTitles} · Problems: ${result.problems.length} · SC-004: ${status(result.problems.length === 0)}`,
    '',
  );
  if (result.problems.length === 0) lines.push('none');
  else for (const p of result.problems) lines.push(problemLine(p));

  return lines.join('\n') + '\n';
}

// ---------------------------------------------------------------------------
// Merge gate (FR-018)
// ---------------------------------------------------------------------------

export function checkGate(result: BenchResult, baseline: Baseline): GateFailure[] {
  const failures: GateFailure[] = [];
  const b = baseline.current.metrics;
  for (const { key } of AVERAGES) {
    if (result.metrics[key] < b[key]) failures.push({ metric: key, baseline: b[key], current: result.metrics[key] });
  }
  if (result.metrics.grammarProblems > 0) failures.push({ metric: 'grammar', current: result.metrics.grammarProblems });
  return failures;
}

/** Shows 1 decimal, or 3 when the rounded figures would look equal. */
function comparison(current: number, baseline: number): string {
  const digits = current.toFixed(1) === baseline.toFixed(1) ? 3 : 1;
  return `${current.toFixed(digits)} < ${baseline.toFixed(digits)}`;
}

/** The "Merge check" section. Ends with a newline. */
export function renderGate(failures: readonly GateFailure[]): string {
  const lines = ['## Merge check', ''];
  if (failures.length === 0) {
    lines.push('PASS: every average is at or above baseline and there are no grammar problems.');
  } else {
    lines.push('FAIL');
    for (const f of failures) {
      if (f.metric === 'grammar') {
        lines.push(`- Grammar: ${f.current} ${f.current === 1 ? 'problem' : 'problems'} on tricky topics`);
      } else {
        const label = AVERAGES.find((a) => a.key === f.metric)!.label;
        lines.push(`- ${label} below baseline: ${comparison(f.current, f.baseline ?? 0)}`);
      }
    }
  }
  return lines.join('\n') + '\n';
}

// ---------------------------------------------------------------------------
// Baseline file (data-model.md § Baseline, research R10)
// ---------------------------------------------------------------------------

function entryOf(result: BenchResult): BaselineEntry {
  return { generator: result.generator, topics: result.topics, titles: result.titles, metrics: { ...result.metrics } };
}

/**
 * Capture (no existing file): `previous` is null. Reset (file exists): the old `current` moves to
 * `previous` with `reason`, which is then required.
 */
export function toBaseline(result: BenchResult, existing: Baseline | null, reason?: string): Baseline {
  if (existing === null) return { schemaVersion: 1, current: entryOf(result), previous: null };
  if (reason === undefined || reason.trim() === '') {
    throw new Error('a baseline already exists; pass --reason "<text>" to reset it');
  }
  return { schemaVersion: 1, current: entryOf(result), previous: { ...existing.current, reason } };
}

const METRIC_KEYS: ReadonlyArray<keyof Metrics> = [
  'avgTotal',
  'avgCuriosity',
  'avgClarity',
  'avgLength',
  'avgPowerWords',
  'avgKeywordMatch',
  'zeroPowerCount',
  'zeroPowerPct',
  'over60Count',
  'over60Pct',
  'grammarProblems',
];

function isEntry(v: unknown): v is BaselineEntry {
  if (typeof v !== 'object' || v === null) return false;
  const e = v as Record<string, unknown>;
  if (typeof e.generator !== 'string' || typeof e.topics !== 'number' || typeof e.titles !== 'number') return false;
  const m = e.metrics as Record<string, unknown> | undefined;
  return typeof m === 'object' && m !== null && METRIC_KEYS.every((k) => typeof m[k] === 'number' && Number.isFinite(m[k]));
}

/** Validates parsed JSON as a Baseline; throws with a short message when malformed. */
export function parseBaseline(value: unknown): Baseline {
  if (typeof value !== 'object' || value === null) throw new Error('baseline is not an object');
  const v = value as Record<string, unknown>;
  if (v.schemaVersion !== 1) throw new Error('baseline schemaVersion must be 1');
  if (!isEntry(v.current)) throw new Error('baseline "current" is missing or malformed');
  if (v.previous !== null) {
    if (!isEntry(v.previous) || typeof (v.previous as unknown as Record<string, unknown>).reason !== 'string') {
      throw new Error('baseline "previous" must be null or an entry with a reason');
    }
  }
  return value as Baseline;
}

export function serializeBaseline(b: Baseline): string {
  return JSON.stringify(b, null, 2) + '\n';
}
