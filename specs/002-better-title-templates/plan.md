# Implementation Plan: Better Title Templates

**Branch**: `002-better-title-templates` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-better-title-templates/spec.md`

## Summary

Generated titles get better through the templates and slot filling only. The scorer is not touched.
There are three parts:

1. **Benchmark first.** `npm run bench` runs a committed set of 10 topics × 20 ideas and the 16-entry
   tricky-topic list. It prints the Markdown report from FR-013a, and with `--check` it acts as the
   merge gate from FR-018. The first task captures `bench/baseline.json` from the generator **as it is
   now**, before any template changes.
2. **Grammar-aware slot filling.** A new pure module, `src/lib/grammar.ts`, works out a phrase's
   traits: number (singular, plural or uncountable), whether it opens with a vowel sound, whether it
   has a leading article, whether it opens with a verb, and whether it is long or post-modified.
   `generator.ts` uses these traits to fill new slot forms (`{a:topic}`, `{the:topic}`, `{Is|Are}`).
   It skips templates that declare they cannot handle a trait, and it prefers drafts under 60
   characters.
3. **Reworked templates.** `config.ts` gets rewritten `TEMPLATES`, with more templates per pattern so
   that trait filtering still leaves enough choices. Each template carries 1–2 power words and at
   least 2 curiosity checks by construction. New lexicon data (uncountable heads, consonant-sound and
   silent-h exceptions, leading verbs) also goes in `config.ts`. Scoring constants stay
   byte-for-byte unchanged.

The grammar **checker** that the benchmark runs lives in `bench/`. It is deliberately independent of
`src/lib/grammar.ts`: it judges titles against the hand-written kind tags in the tricky-topic
fixture, not against the generator's own analysis.

## Technical Context

**Language/Version**: TypeScript 6 (`strict`), ES2022. Node.js ≥ 20 for tooling (v25 locally).

**Primary Dependencies**: unchanged. No new runtime or dev dependencies. The bench runner loads
TypeScript through Vite's built-in `runnerImport` API (Vite 8 is already a devDependency). See
research R1.

**Storage**: committed JSON fixtures under `bench/` (`topics.json`, `tricky-topics.json`,
`baseline.json`). No runtime storage changes.

**Testing**: Vitest (node environment, `tests/unit/**`). New files: `grammar.test.ts`,
`grammar-check.test.ts`, `templates.test.ts` and `bench.test.ts`. `generator.test.ts` is updated
only where it asserts specific title text. `scorer.test.ts` is unchanged.

**Target Platform**: browser app unchanged. The benchmark is a Node CLI run from the repo root.

**Project Type**: single-page web app (client only) plus a developer CLI script.

**Performance Goals**: `npm run bench` in < 10 s (SC-009; a prototype run takes about 2.6 s on the
exFAT dev drive). Generate + score stays < 50 ms per request in unit tests and < 200 ms in the
browser (Principle VI).

**Constraints**: offline and deterministic (Principle II). No `Math.random` in `src/lib`. The bench
output has no timestamps. `scorer.ts` and the scoring constants in `config.ts` (POWER_WORDS,
CURIOSITY, CLARITY, STOPWORDS, LENGTH, POWER_CURVE, KEYWORD, CHECK_POINTS, WEIGHTS, RULE_TEXT, CHECKS,
EVIDENCE) stay byte-identical. This is enforced by a test (research R9).

**Scale/Scope**: 200 benchmark titles and 320 tricky-topic titles per bench run. About 60 templates
(12 per pattern). One new `src/lib` module of about 150 lines.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design: still passing.*

| Principle | Status | How this plan complies |
|---|---|---|
| I. Simplicity First | ✅ | No new dependencies (runtime or dev). There is one new small pure module (`grammar.ts`), and the bench is two files plus three JSON fixtures. The grammar rules are a small documented lexicon, not an NLP library (R3). |
| II. Offline, deterministic | ✅ | `grammar.ts` is pure and lexicon-based. Template filtering happens before the seeded shuffle, so the same input still gives the same output. The bench runs offline with no key, and its output is identical across runs (no timestamps; the generator id is a content hash, R6). |
| III. Secrets never committed | ✅ | No new env vars. The bench never loads `polish/`. |
| IV. Transparent scoring | ✅ | The scorer is not modified. A test asserts that `scorer.ts` and every scoring constant are unchanged (R9). |
| V. Test what matters + benchmark | ✅ | The benchmark (10 × 20), committed topics and committed baseline are captured **before** template changes. `--check` enforces no-regression on the total and every sub-score. The scorer is untouched (scoring integrity). Templates are general, with no benchmark or tricky-topic special cases (R4). |
| VI. Accessible, fast UI | ✅ | No UI changes. Generation cost grows only by trait analysis and up to 12 templates per pattern, still far under budget. |
| VII. Titles read naturally | ✅ | Slot forms give correct articles and agreement (R2). Templates declare the traits they cannot handle (FR-002). Drafts under 60 characters are preferred (R5). Grammar unit tests cover singular, plural, vowel-sound and multi-word topics with hand-approved expected titles (FR-019). |

No violations, so Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/002-better-title-templates/
├── plan.md              # This file
├── research.md          # Phase 0: decisions R1–R10
├── data-model.md        # Phase 1: TopicTraits, Template, fixtures, BenchResult, Baseline
├── quickstart.md        # Phase 1: validation run guide
├── contracts/
│   ├── bench-cli.md         # `npm run bench` flags, exit codes, report layout, baseline JSON
│   └── template-syntax.md   # slot forms, agreement tokens, `avoid` traits, authoring rules
└── tasks.md             # Phase 2 (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
src/lib/
├── grammar.ts        # NEW  pure: analyzePhrase(), indefiniteArticle(), renderPhrase(), agree()
├── generator.ts      # CHANGED  slot filling via grammar.ts, trait filtering, under-60 preference
├── config.ts         # CHANGED  TEMPLATES + SLOT_WORDS rewritten; GRAMMAR lexicon added; scoring constants untouched
├── types.ts          # CHANGED  Template gains optional `avoid`; TopicTrait / PhraseInfo types
└── scorer.ts         # UNCHANGED (byte-identical)

bench/
├── bench.mjs         # NEW  Node entry: argv, Vite runnerImport of run.ts, fs I/O, exit code
├── run.ts            # NEW  pure: runBenchmark(), renderReport(), checkGate(), toBaseline()
├── grammar-check.ts  # NEW  pure rule checker (FR-016a), independent of src/lib/grammar.ts
├── topics.json       # NEW  10 fixed benchmark topics (5 with keywords)
├── tricky-topics.json# NEW  16 tagged entries from FR-016
└── baseline.json     # NEW  captured from the pre-feature generator; reset in the final change

tests/unit/
├── grammar.test.ts        # NEW  article/number/trait rules, lexicon exceptions
├── grammar-check.test.ts  # NEW  known-bad titles for every error type, known-good titles pass
├── templates.test.ts      # NEW  authoring invariants (coverage per trait, power-word counts, scorer constants unchanged)
├── bench.test.ts          # NEW  report layout, gate conditions (incl. equal-to-baseline passes)
└── generator.test.ts      # CHANGED  hand-approved expected titles per category; existing invariants kept

package.json          # CHANGED  "bench": "node bench/bench.mjs"
tsconfig.json         # CHANGED  include "bench" so run.ts / grammar-check.ts are type-checked
```

**Structure Decision**: This keeps the single-project layout from feature 001. Product code changes
are confined to `src/lib` (generator, config, types, plus the new grammar module), as requested.
The benchmark and its fixtures live in a top-level `bench/` folder that is never imported by the
app bundle. Tests stay in `tests/unit`.

## Delivery order (constraints for /speckit-tasks)

1. Add `bench/` (topics, tricky list, checker, runner, `npm run bench`) against the **current**
   generator. Capture `bench/baseline.json` (`--write-baseline`) and commit it before any change to
   `TEMPLATES`, `SLOT_WORDS` or `generator.ts`. Record the measured figures against the spec's
   64.8 figure (R7).
2. Add `grammar.ts` with its unit tests, and the checker unit tests.
3. Change slot filling in `generator.ts` and the `Template` type. Existing templates still render
   (`{topic}`/`{keyword}` keep working).
4. Rewrite the templates and slot words. Iterate with `npm run bench` until `--check` passes and
   the SC-001–SC-004 targets are met.
5. Add hand-approved expected-title tests (FR-019) and do the SC-010 read-through.
6. Final change (FR-015a): run `npm run bench -- --check` against the pre-feature baseline, then
   `--write-baseline --reason "..."` to reset, keeping the old figures as `previous`. Put the
   before/after reports in the change description (FR-020).

## Complexity Tracking

No Constitution Check violations, so nothing to justify.
