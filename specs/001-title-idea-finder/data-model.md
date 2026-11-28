# Data Model: YouTube Title Idea Finder

**Feature**: `001-title-idea-finder` | **Date**: 2026-11-28 | **Plan**: [plan.md](./plan.md)

All entities are in-memory TypeScript types defined in `src/lib/types.ts`. Nothing is persisted
except an optional `localStorage` sort preference. Code signatures live in
[contracts/lib-api.md](./contracts/lib-api.md).

---

## PatternId / TitlePattern

| Field         | Type                                                        | Notes |
|---------------|-------------------------------------------------------------|-------|
| `id`          | `'outcome-constraint' \| 'mistake-fix' \| 'number-method' \| 'versus' \| 'question'` | Stable machine id |
| `label`       | `string`                                                    | Display and CSV label: `Outcome + Constraint`, `Mistake + Fix`, `Number + Method`, `Versus`, `Question` |
| `description` | `string`                                                    | One-line help shown in the filter and the explanation |

- Fixed set of 5, defined in `config.ts` as `PATTERNS` (an ordered array; the order is also the interleave order).

## TitleRequest

| Field          | Type             | Validation |
|----------------|------------------|-----------|
| `topicRaw`     | `string`         | Required; ≤ 100 characters (input `maxLength` plus a validation check) |
| `keywordRaw`   | `string`         | Optional; ≤ 60 characters |
| `topic`        | `string`         | `normalize(topicRaw)`: trimmed, whitespace collapsed, lowercased, NFC; **must be non-empty** (FR-003) |
| `keyword`      | `string \| null` | `normalize(keywordRaw)`, or `null` when empty |
| `mainTerms`    | `string[]`       | Topic words minus config stopwords (research R6); never empty if the topic is non-empty |
| `seed`         | `number`         | `fnv1a32(utf8(topic + '␟' + (keyword ?? '')))`, unsigned 32-bit |

- **Identity**: two requests are "the same input" iff `topic` and `keyword` are equal after normalization (FR-006).
- `validateRequest(raw)` returns either `{ ok: true, request }` or
  `{ ok: false, error: 'topic-empty' | 'topic-too-long' | 'keyword-too-long' }`.

## TitleIdea

| Field        | Type             | Notes |
|--------------|------------------|-------|
| `id`         | `string`         | `${seed.toString(36)}-${index}`; stable React key. Never sent to the model |
| `index`      | `number`         | 0–19 position in generated order; used for the original-order sort and tie-breaks (FR-017), and as the integer wire `id` in the AI polish request and reply (research R9) |
| `text`       | `string`         | Display title (title case); the exact string copied and exported |
| `pattern`    | `PatternId`      | Exactly one (FR-004) |
| `templateId` | `string`         | e.g. `mf-3`; for debugging and tests, not shown in the UI |
| `hasKeyword` | `boolean`        | The template used a `{keyword}` slot filled with the real keyword |
| `polished`   | `boolean`        | `true` only for AI-polished ideas (FR-027) |
| `score`      | `ScoreBreakdown` | Always computed by the rule-based scorer |

**Invariants for an IdeaSet (unpolished)**: exactly 20 ideas; texts unique case-insensitively;
exactly 4 per pattern (FR-005); if `keyword` is set, `count(hasKeyword) ≥ 10` (FR-007);
`index` values are exactly 0..19.

## IdeaSet

| Field        | Type           | Notes |
|--------------|----------------|-------|
| `request`    | `TitleRequest` | |
| `ideas`      | `TitleIdea[]`  | Generated order |
| `source`     | `'rules' \| 'ai-polish'` | |

The UI keeps `original: IdeaSet` (always rules) and `polished: IdeaSet | null`. The shown set is
`polishOn && polished ? polished : original` (FR-029).

## ScoreBreakdown

| Field        | Type                                  | Notes |
|--------------|---------------------------------------|-------|
| `total`      | `number` (int 0–100)                  | `round(Σ wᵢ·sᵢ / Σ wᵢ)` (FR-009) |
| `components` | `Record<ComponentId, ComponentScore>` | All five are always present (FR-008) |
| `weights`    | `Record<ComponentId, number>`         | Copied from config at scoring time |
| `formula`    | `string`                              | Human-readable working, e.g. `(80 + 100 + 100 + 60 + 80) / 5 = 84` (FR-016) |
| `characters` | `number`                              | Grapheme count (research R4) |
| `overLength` | `boolean`                             | `characters ≥ 60` (FR-011) |

`ComponentId = 'curiosity' | 'clarity' | 'length' | 'powerWords' | 'keywordMatch'`

## ComponentScore

| Field      | Type            | Notes |
|------------|-----------------|-------|
| `id`       | `ComponentId`   | |
| `label`    | `string`        | `Curiosity`, `Clarity`, `Length`, `Power Words`, `Keyword Match` |
| `value`    | `number` (int 0–100) | |
| `rule`     | `string`        | Plain-language rule, from config (FR-015) |
| `evidence` | `string[]`      | Title-specific sentences, e.g. `"52 characters — within the ideal 30–59 range"` |
| `checks?`  | `Check[]`       | Present for curiosity and clarity (5 each) |
| `matches?` | `string[]`      | Power words found (distinct, as they appear in the title) |

## Check

| Field    | Type      | Notes |
|----------|-----------|-------|
| `id`     | `string`  | e.g. `curiosity.number`, `clarity.noFiller` |
| `label`  | `string`  | e.g. "Specific number" |
| `passed` | `boolean` | |
| `points` | `number`  | 20 if passed, else 0 |
| `detail` | `string`  | e.g. `"Found: 3"`, `"Filler words: just, very"` |

**Sub-score rules** (exact values in `config.ts`; details in [research.md](./research.md) R5):

| Component     | Rule summary |
|---------------|--------------|
| Curiosity     | 5 × 20-point checks: question/why/how hook · specific number · contrast · promised outcome · curiosity-gap phrase |
| Clarity       | 5 × 20-point checks: no filler · no jargon/acronym · ≤ 12 words · topic main terms present (all, or ≥ 2 when there are more than 3) · no shouting (≤ 1 ALL-CAPS word, no `!!`/`??`) |
| Length        | 30–59 → 100; < 30 → 100 − 4·(30 − n); ≥ 60 → 85 − 5·(n − 60); floored at 0 |
| Power words   | Distinct matches → 0:0, 1:60, 2:100, 3:90, 4+:70; stuffing note when ≥ 3 (FR-012) |
| Keyword match | Phrase in first 20 characters 100 · phrase later 80 · all words, not contiguous 50 · some words 25 · none 0; with no keyword, the % of topic main terms present |

## ViewState (UI only, `src/app/`)

| Field          | Type | Default | Notes |
|----------------|------|---------|-------|
| `sort`         | `'generated' \| 'score-desc' \| 'score-asc'` | `'generated'` | Optionally remembered in `localStorage` |
| `filter`       | `PatternId \| 'all'` | `'all'` | Independent of `sort` (FR-019) |
| `expandedId`   | `string \| null` | `null` | One panel open at a time (US2 scenario 2) |
| `polishOn`     | `boolean` | `false` | Forced `false` and disabled when no key (FR-025/026) |
| `polishStatus` | `'idle' \| 'loading' \| 'done' \| 'failed'` | `'idle'` | |
| `notice`       | `string \| null` | `null` | Non-blocking polish failure message (FR-028) |
| `announcement` | `string` | `''` | Text for the `aria-live` region (FR-033) |

**Derived**: `visibleIdeas = sortIdeas(filterIdeas(shown.ideas, filter), sort)`;
`exportIdeas = sortIdeas(shown.ideas, sort)`. Export ignores the filter (FR-021, US4 scenario 2).

## State transitions

```text
                 Generate (valid)                    polishOn && key
  [Empty] ───────────────────────▶ [Results:rules] ─────────────────▶ [Polishing]
     ▲   Generate (invalid) → error msg   │  ▲                           │ ok        │ fail/timeout
     │                                     │  │ polish off                ▼           ▼
     │                                     │  └──────────────── [Results:polished]  [Results:rules + notice]
     │                                     │
     └──── (no reset; new Generate replaces both original and polished sets, keeps sort/filter)
```

- A new Generate while polishing aborts the in-flight request (`AbortController`).
- Sort and filter persist across Generate and polish changes. `expandedId` persists across polish
  changes (polished ideas keep their ids) but resets to `null` on a new Generate because ids change.
- Export is enabled iff `original !== null` (FR-024).

## ExportFile

| Field      | Value |
|------------|-------|
| Name       | `title-ideas-${slug(topicRaw)}.csv` |
| Encoding   | UTF-8 with BOM |
| Rows       | Header + 20, CRLF |
| Columns    | `Title,Pattern,Characters,Curiosity,Clarity,Length,Power Words,Keyword Match,Total` |

Full format: [contracts/csv-format.md](./contracts/csv-format.md).
