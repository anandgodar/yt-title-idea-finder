# Implementation Plan: YouTube Title Idea Finder

**Branch**: `001-title-idea-finder` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-title-idea-finder/spec.md`

## Summary

This is a browser-only Vite + React + TypeScript app. A creator enters a topic and an optional keyword
and gets 20 deterministic title ideas, 4 for each of 5 patterns. Each idea is scored by a transparent
rule-based scorer with five sub-scores (curiosity, clarity, length, power words, keyword match) and an
equal-weight total that can be checked by hand. The ideas can be sorted, filtered, explained, copied,
and exported as an RFC 4180 CSV built in the browser.

Generation works by filling a fixed set of templates per pattern. The fill is seeded by a hash of the
normalized input (FNV-1a → mulberry32), so `Math.random` is never used. All word lists, curves and
weights live in one file, `src/lib/config.ts`. The generator and scorer are pure modules in `src/lib`
with no React imports, and Vitest unit-tests them.

An optional AI polish module (`src/lib/polish/`) calls the Anthropic Messages API from the browser with
the user's own `VITE_ANTHROPIC_API_KEY`. The default model is `claude-haiku-5-5`, the call uses
structured JSON output, and the module is loaded lazily. Polished titles are re-scored by the same
scorer. Any failure falls back to the rule-based ideas. One Playwright smoke test covers the main flow
end to end, with no key configured.

## Technical Context

**Language/Version**: TypeScript 5.x (`strict: true`), ES2022 target; Node.js ≥ 20 LTS for tooling

**Primary Dependencies**: runtime: `react`, `react-dom` (19.x), and `@anthropic-ai/sdk`, which is loaded lazily and only by the polish module. Dev: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `@playwright/test`, `@axe-core/playwright`, `eslint` and `typescript-eslint`

**Storage**: none. An optional `localStorage` entry stores the last sort choice.

**Testing**: Vitest (node environment) for `src/lib/**`; Playwright (Chromium) for one E2E smoke test with an axe accessibility scan

**Target Platform**: evergreen desktop and mobile browsers (Chrome, Edge, Firefox, Safari: current and previous major versions). Requires `Intl.Segmenter`, with a fallback.

**Project Type**: single-page web application (client only, no backend)

**Performance Goals**: generate + score 20 ideas in < 50 ms in Node unit tests; submit → rendered results in < 200 ms in the browser (SC-002, Principle VI)

**Constraints**: works fully offline with no API key (FR-035); deterministic across engines (FR-006); no `Math.random` in `src/lib`; no secrets committed; WCAG 2.1 AA; no UI framework (plain CSS)

**Scale/Scope**: 1 screen, about 8 components, 20 items per result set, 5 patterns × 8 templates

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principle | Gate | Pre-research | Post-design |
|---|-----------|------|:---:|:---:|
| I | Simplicity First | Vite + React SPA only; no backend or DB; each runtime dependency justified | ✅ | ✅ React (required by stack). `@anthropic-ai/sdk` is justified in research R9: lazy chunk, polish only. The CSV, hash, PRNG and clipboard code are hand-written. |
| II | Offline by Default | Deterministic rule-based core; works with no network or key; LLM optional, off by default, falls back gracefully; core never imports network or LLM code | ✅ | ✅ Seeded FNV-1a/mulberry32. `polish/` is the only network module and depends on the core, never the reverse (enforced by an ESLint `no-restricted-imports` rule in `src/lib/*.ts`). `PolishResult` never throws. |
| III | Secrets Never Committed | Key only in git-ignored `.env*`; `.env.example` committed with descriptions; user's own key only | ✅ | ✅ `.gitignore` already ignores `.env.*` except `.env.example`. `.env.example` lists `VITE_ANTHROPIC_API_KEY` and `VITE_ANTHROPIC_MODEL` with blank values. The README warns that `VITE_*` values are inlined into builds. |
| IV | Transparent Scoring | Five named components each with value, rule and evidence; rules and weights in one place; total reproducible; no LLM score | ✅ | ✅ `ScoreBreakdown` includes `rule`, `evidence`, `checks` and `formula`. All of them come from `src/lib/config.ts`. Polish output is re-scored by `scoreTitle`, and the model never returns a score. |
| V | Test What Matters | Vitest for generator and scorer before UI polish; determinism, each component, boundaries and explanation data covered; `npm test` gates merge | ✅ | ✅ Test list in research R10. The 29/30/59/60/61 length boundaries, empty topic and missing keyword cases are named. Tasks will order core and tests before UI. |
| VI | Accessible, Fast UI | Keyboard operable, visible focus, AA contrast, labelled inputs, `aria-live` results, < 200 ms | ✅ | ✅ [contracts/ui-contract.md](./contracts/ui-contract.md) defines roles, names, tab order and the live region. axe runs in the smoke test. The perf test is in Vitest. |
| — | Tech constraints | Vite, React, Vitest; no SSR; pure core separate from UI; rule data bundled statically | ✅ | ✅ |
| — | Workflow gates | Constitution Check present; Complexity Tracking for deviations | ✅ | ✅ No deviations (table empty). |

**Result**: PASS, with no violations. Phase 0 had no unresolved `NEEDS CLARIFICATION` items.

## Project Structure

### Documentation (this feature)

```text
specs/001-title-idea-finder/
├── plan.md              # This file
├── research.md          # Phase 0: decisions R1–R12
├── data-model.md        # Phase 1: entities, invariants, state transitions
├── quickstart.md        # Phase 1: setup and validation scenarios V1–V16
├── contracts/
│   ├── lib-api.md       # src/lib public functions and guarantees
│   ├── csv-format.md    # Export file contract
│   └── ui-contract.md   # Accessible roles/names, keyboard, live region
├── checklists/
│   └── requirements.md  # From /speckit-specify
└── tasks.md             # Phase 2 (/speckit-tasks; not created here)
```

### Source Code (repository root)

```text
index.html
package.json
tsconfig.json  tsconfig.node.json
vite.config.ts           # also holds the Vitest config (test.include: tests/unit/**)
playwright.config.ts     # webServer: npm run build && npm run preview
eslint.config.js         # Math.random ban + no-restricted-imports in src/lib
.env.example             # committed; placeholders only
README.md

src/
├── main.tsx
├── lib/                       # PURE CORE: no React, DOM or network (except polish/)
│   ├── types.ts               # TitleRequest, TitleIdea, IdeaSet, ScoreBreakdown, …
│   ├── config.ts              # ALL templates, word lists, curves, weights, rule text
│   ├── normalize.ts           # normalize, mainTerms, countGraphemes, toTitleCase
│   ├── random.ts              # fnv1a32, mulberry32, pick, shuffle
│   ├── request.ts             # validateRequest
│   ├── generator.ts           # generateIdeas
│   ├── scorer.ts              # scoreTitle and the per-component scorers
│   ├── view.ts                # sortIdeas, filterIdeas
│   ├── csv.ts                 # toCsv, exportFileName, CSV_HEADER
│   └── polish/
│       ├── index.ts           # isPolishAvailable, polishIdeas (dynamic import of the SDK)
│       └── prompt.ts          # system prompt, JSON schema, reply validator
├── app/
│   ├── App.tsx                # state (ViewState), wiring
│   ├── download.ts            # Blob + <a download> (adds the BOM)
│   ├── clipboard.ts           # writeText + selection fallback
│   └── components/
│       ├── TitleForm.tsx
│       ├── Toolbar.tsx        # sort, filter, count, export, polish switch, notice
│       ├── IdeaList.tsx
│       ├── IdeaItem.tsx
│       ├── ScoreExplanation.tsx
│       └── LiveRegion.tsx
└── styles/
    ├── tokens.css             # colour and spacing tokens (AA-checked)
    └── app.css

tests/
├── unit/                      # Vitest
│   ├── normalize.test.ts
│   ├── random.test.ts         # golden vectors
│   ├── generator.test.ts      # determinism, invariants, 50-topic property test, perf
│   ├── scorer.test.ts         # each component, boundaries, explanations, total
│   ├── view.test.ts
│   ├── csv.test.ts
│   └── polish.test.ts         # mocked client: success and each failure → fallback
└── e2e/
    └── smoke.spec.ts          # Playwright, the single end-to-end smoke test
```

**Structure Decision**: a single Vite project at the repo root. `src/lib` is the framework-free
core (the user requirement and constitution "pure-function core"). `src/lib/polish` is the isolated
optional enhancement, and dependencies point one way, polish → core. `src/app` holds React and
browser-API glue. Tests sit outside `src` in `tests/unit` (Vitest) and `tests/e2e` (Playwright).

## Key Design Decisions (summary; details in [research.md](./research.md))

1. **Determinism**: normalize the input, run FNV-1a 32 over its UTF-8 bytes, seed mulberry32 with
   the result, and consume the generator in a fixed order. Patterns are interleaved OC, MF, NM, VS, Q
   ×4 (R2, R3).
2. **Templates**: 8 per pattern (4 with `{keyword}`). With a keyword, 2 keyword templates and
   2 others are used per pattern, so 10 of 20 titles contain the keyword (FR-007). Duplicates are
   re-drawn deterministically (R3).
3. **Scoring curves**: Length is 100 for 30–59 characters, −4 per character below 30, and from 60
   upward 85 − 5 per character over 60. Keyword match is 100, 80, 50, 25 or 0 by prominence. The
   total is the rounded weighted mean, with equal weights (R5).
4. **CSV**: hand-written RFC 4180 + CRLF, with the BOM added at download time. Leading `=`, `+`, `-`
   or `@` are escaped (R7).
5. **AI polish**: `@anthropic-ai/sdk` loaded via `import()`, with `dangerouslyAllowBrowser: true`
   (the header that permits browser CORS calls). The call uses `claude-haiku-5-5`, `effort: 'low'`
   and `output_config.format` JSON schema, with a 15 s timeout and 1 retry. The reply must come back
   with the same 20 ids or it is treated as invalid and discarded. The result type never throws, and
   polished titles are re-scored by the core scorer (R9).

## Complexity Tracking

No constitution violations to justify.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |
