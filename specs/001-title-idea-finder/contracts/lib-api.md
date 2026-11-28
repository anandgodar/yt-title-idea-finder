# Contract: `src/lib` public API

The pure TypeScript core. **No React, DOM, or network imports** in anything except `src/lib/polish/`.
Types are defined in [../data-model.md](../data-model.md).
Every function here except `polishIdeas` is synchronous, pure, and deterministic.

## `src/lib/normalize.ts`

```ts
export function normalize(input: string): string;          // trim, collapse \s+, lowercase, NFC
export function mainTerms(topic: string): string[];         // research R6
export function countGraphemes(text: string): number;       // Intl.Segmenter, code-point fallback
export function toTitleCase(text: string): string;          // research R3
```

## `src/lib/random.ts`

```ts
export function fnv1a32(text: string): number;              // over UTF-8 bytes, unsigned
export type Prng = () => number;                             // [0, 1)
export function mulberry32(seed: number): Prng;
export function pick<T>(rng: Prng, items: readonly T[]): T;
export function shuffle<T>(rng: Prng, items: readonly T[]): T[];  // Fisher–Yates, returns copy
```

Golden-vector tests pin `fnv1a32('') === 0x811c9dc5`, plus at least 3 fixed outputs of
`mulberry32(seed)` so that a refactor cannot silently change every user's results.

## `src/lib/request.ts`

```ts
export type RequestError = 'topic-empty' | 'topic-too-long' | 'keyword-too-long';
export function validateRequest(raw: { topic: string; keyword?: string }):
  | { ok: true; request: TitleRequest }
  | { ok: false; error: RequestError };
```

## `src/lib/generator.ts`

```ts
export function generateIdeas(request: TitleRequest): IdeaSet;   // source: 'rules'
```

**Guarantees** (each one a unit test):
- `generateIdeas(r)` deep-equals `generateIdeas(r)` across calls and processes, and for `r` built from inputs that differ only in case or whitespace.
- 20 ideas, unique case-insensitively, 4 per pattern, `index` 0..19, and `ideas[i].pattern === PATTERNS[i % 5].id`.
- When a keyword is given, at least 10 ideas have `hasKeyword` and contain the keyword (case-insensitive).
- Every idea's `score` equals `scoreTitle(idea.text, request)`.
- Never calls `Math.random`, `Date`, or `crypto`.

## `src/lib/scorer.ts`

```ts
export function scoreTitle(text: string, request: TitleRequest): ScoreBreakdown;

// Exposed for isolated unit tests (Principle V):
export function scoreCuriosity(text: string): ComponentScore;
export function scoreClarity(text: string, mainTerms: string[]): ComponentScore;
export function scoreLength(characters: number): ComponentScore;
export function scorePowerWords(text: string): ComponentScore;
export function scoreKeywordMatch(text: string, keyword: string | null, mainTerms: string[]): ComponentScore;
export function combine(components: Record<ComponentId, ComponentScore>,
                        weights?: Record<ComponentId, number>): { total: number; formula: string };
```

**Guarantees**: every `value` is an integer in [0, 100]; `total === combine(...).total`;
`scoreLength(59).value === 100`, `scoreLength(60).value === 85`, `scoreLength(61).value === 80`;
the power-word curve gives 0/60/100/90/70 for 0/1/2/3/4+ matches; when no power words are found,
`evidence` includes an example power word (US2 scenario 3); when no keyword is given, keyword-match
`evidence` says it was scored against the topic.

## `src/lib/config.ts`

The single source for every tunable value (Principle IV, user requirement):

```ts
export const PATTERNS: readonly TitlePattern[];
export const TEMPLATES: Record<PatternId, readonly Template[]>; // 8 each: 4 with {keyword}
export const SLOT_WORDS: { numbers; outcomes; constraints; mistakes; alternatives; audiences; timeframes };
export const POWER_WORDS: readonly string[];
export const CURIOSITY: { hookWords; contrastWords; outcomeWords; gapPhrases };
export const CLARITY: { fillerWords; jargon; maxWords: 12 };
export const STOPWORDS: readonly string[];
export const LENGTH: { idealMin: 30; idealMax: 59; shortPenaltyPerChar: 4; overStart: 85; overPenaltyPerChar: 5 };
export const POWER_CURVE: readonly [0, 60, 100, 90, 70];
export const KEYWORD: { earlyWithin: 20; early: 100; later: 80; allWords: 50; someWords: 25; none: 0 };
export const WEIGHTS: Record<ComponentId, number>;  // all 1
export const RULE_TEXT: Record<ComponentId, string>;
export const LIMITS: { topicMax: 100; keywordMax: 60 };
```

`config.ts` has **no logic**: it holds data only and is typed with `as const` / `satisfies`.

## `src/lib/view.ts`

```ts
export type SortMode = 'generated' | 'score-desc' | 'score-asc';
export function sortIdeas(ideas: readonly TitleIdea[], mode: SortMode): TitleIdea[];   // stable; ties by index
export function filterIdeas(ideas: readonly TitleIdea[], f: PatternId | 'all'): TitleIdea[];
```

## `src/lib/csv.ts`

```ts
export const CSV_HEADER: readonly string[];        // exact FR-021 header
export function toCsv(ideas: readonly TitleIdea[]): string;   // no BOM; CRLF; RFC 4180
export function exportFileName(topicRaw: string): string;
```

See [csv-format.md](./csv-format.md). The browser-only `downloadCsv()` (Blob + `<a download>`)
lives in `src/app/download.ts`, not in `src/lib`.

## `src/lib/polish/index.ts` (the only module with network access)

```ts
export function isPolishAvailable(env?: ImportMetaEnv): boolean;
export const DEFAULT_MODEL = 'claude-haiku-5-5';

export type PolishResult =
  | { ok: true; set: IdeaSet }                       // source 'ai-polish', ideas polished + re-scored
  | { ok: false; reason: 'no-key' | 'offline' | 'auth' | 'rate-limit' | 'timeout'
                       | 'refusal' | 'invalid-output' | 'api-error' | 'aborted'; message: string };

export function polishIdeas(original: IdeaSet, opts?: {
  signal?: AbortSignal;
  createClient?: (apiKey: string) => MessagesClientLike;   // injection point for unit tests
}): Promise<PolishResult>;                                // never throws
```

- Loads `@anthropic-ai/sdk` with `await import()` inside the function body.
- Imports `scoreTitle` from `../scorer` for re-scoring. Dependencies point one way only: polish → core, never core → polish.
- See [research.md](../research.md) R9 for the request shape, validation, and error mapping.
