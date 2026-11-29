# Change description: 002-better-title-templates

Better generated titles from grammar-aware slot filling and reworked templates. The scorer is not touched.

## What changed

- **Benchmark** (`npm run bench`, `bench/`): 10 topics × 20 ideas plus 16 tricky topics (320 titles)
  checked by a rule-based grammar checker. `--check` is the merge gate. The pre-feature baseline was
  captured and committed (`13a22b5`) before any template or generator change.
- **`src/lib/grammar.ts`**: offline phrase analysis (singular, plural or uncountable; vowel sound; leading
  article; verb phrase; post-modified; long) and the slot forms `{a:topic}`, `{the:topic}` and
  `{Singular|Plural}`.
- **Generator**: templates that declare an `avoid` trait are filtered out before the seeded shuffle. A
  `{keyword}` template with no keyword now takes the full topic. Drafts of 60 or more characters are
  redrawn; the shortest one is used only when no compatible template fits under 60.
- **Templates**: 60 in total (12 per pattern, 6 topic and 6 keyword). Each has 1–2 power words and passes
  at least 2 curiosity checks by construction. Slot words are shorter and contain no power words.
- **Scoring**: unchanged. `scorer.ts` and all 12 scoring exports are hash-checked against the pre-feature
  capture, and the 200 pre-feature benchmark titles re-score identically (SC-008).

## Benchmark before (pre-feature generator)

# Title quality benchmark

Topics: 10 · Titles: 200 · Generator: fnv1a32-c0f3f58e

| Metric | Baseline | Current | Δ | Target | Status |
| --- | --- | --- | --- | --- | --- |
| Average total | 63.3 | 63.3 | 0.0 | ≥ 75.0 | not met |
| Average curiosity | 37.9 | 37.9 | 0.0 | — | — |
| Average clarity | 93.8 | 93.8 | 0.0 | — | — |
| Average length | 91.4 | 91.4 | 0.0 | — | — |
| Average power words | 22.3 | 22.3 | 0.0 | — | — |
| Average keyword match | 71.1 | 71.1 | 0.0 | — | — |
| Zero-power-word titles | 129 (64.5%) | 129 (64.5%) | 0 (0.0) | < 20% | not met |
| Titles of 60+ characters | 40 (20.0%) | 40 (20.0%) | 0 (0.0) | < 5% | not met |

## Grammar (tricky topics)

Topics: 16 · Titles: 320 · Problems: 34 · SC-004: not met

- air fryers: "Why Your Air Fryers Is Not Working (and the Fix)" — number-disagreement
- air fryers: "Is Air Fryers Actually Worth It?" — number-disagreement
- air fryers: "Fix This Air Fryers Mistake Before It Costs You" — number-disagreement
- air fryers: "Why Is Air Fryers So Hard? (The Real Answer)" — number-disagreement
- houseplants: "Is Houseplants Worth It for Students?" — number-disagreement
- houseplants: "How Long Does Houseplants Really Take to Master?" — number-disagreement
- sourdough starters: "How Long Does Sourdough Starters Really Take to Master?" — number-disagreement
- sourdough starters: "Is Sourdough Starters Worth It for Students?" — number-disagreement
- electric guitar: "How Long Does Electric Guitar Really Take to Master?" — wrong-article
- electric guitar: "Is Electric Guitar Actually Worth It?" — wrong-article
- online course: "Is Online Course Actually Worth It?" — wrong-article
- hour-long workout: "Why Is Hour-long Workout So Hard? (The Real Answer)" — wrong-article
- ukulele: "Is Ukulele Actually Worth It?" — wrong-article
- ukulele: "How Long Does Ukulele Really Take to Master?" — wrong-article
- one-pot meals: "Why Your One-pot Meals Is Not Working (and the Fix)" — number-disagreement
- one-pot meals: "How Long Does One-pot Meals Really Take to Master?" — number-disagreement
- one-pot meals: "Fix This One-pot Meals Mistake Before It Costs You" — number-disagreement
- one-pot meals: "Why Is One-pot Meals So Hard? (The Real Answer)" — number-disagreement
- beginner watercolor painting techniques: "Is Beginner Watercolor Painting Techniques Actually Worth It?" — number-disagreement
- beginner watercolor painting techniques: "Why Is Beginner Watercolor Painting Techniques So Hard? (The Real Answer)" — number-disagreement
- the keto diet: "Is Keto Diet Worth It for Students?" — wrong-article
- learn piano: "Skipping Practice? Here Is How to Fix Your Learn Piano" — determiner-before-verb-phrase
- learn piano: "7 Learn Piano Tricks I Wish I Knew Sooner" — determiner-before-verb-phrase
- learn piano: "What Nobody Tells You About Learn Piano" — determiner-before-verb-phrase
- learn piano: "Stop Making These 5 Learn Piano Mistakes" — determiner-before-verb-phrase
- learn piano: "Is Learn Piano Actually Worth It?" — determiner-before-verb-phrase
- learn piano: "Level Up Your Learn Piano in 2 Weeks, No Experience Needed" — determiner-before-verb-phrase
- learn piano: "Common Learn Piano Mistakes and the Easy Fix for Each" — determiner-before-verb-phrase
- learn piano: "7 Proven Learn Piano Techniques for Absolute Beginners" — determiner-before-verb-phrase
- learn piano: "What Is the Best Way to Learn Learn Piano?" — doubled-word
- learn piano: "5 Learn Piano Mistakes That Ruin Your Results" — determiner-before-verb-phrase
- learn piano: "The 5-Step Learn Piano Method Anyone Can Follow" — determiner-before-verb-phrase
- learn piano: "Is Learn Piano Worth It for Busy Parents?" — determiner-before-verb-phrase
- home espresso for beginners + keyword "espresso machine": "How Long Does Espresso Machine Really Take to Master?" — wrong-article

## Benchmark after (`npm run bench -- --check` against the pre-feature baseline)

# Title quality benchmark

Topics: 10 · Titles: 200 · Generator: fnv1a32-b50b2bc2

| Metric | Baseline | Current | Δ | Target | Status |
| --- | --- | --- | --- | --- | --- |
| Average total | 63.3 | 78.3 | +15.0 | ≥ 75.0 | met |
| Average curiosity | 37.9 | 44.2 | +6.3 | — | — |
| Average clarity | 93.8 | 94.0 | +0.2 | — | — |
| Average length | 91.4 | 99.7 | +8.2 | — | — |
| Average power words | 22.3 | 82.4 | +60.1 | — | — |
| Average keyword match | 71.1 | 71.4 | +0.3 | — | — |
| Zero-power-word titles | 129 (64.5%) | 0 (0.0%) | -129 (-64.5) | < 20% | met |
| Titles of 60+ characters | 40 (20.0%) | 0 (0.0%) | -40 (-20.0) | < 5% | met |

## Grammar (tricky topics)

Topics: 16 · Titles: 320 · Problems: 0 · SC-004: met

none

## Merge check

PASS: every average is at or above baseline and there are no grammar problems.

The baseline was then reset (FR-015a) with
`npm run bench -- --write-baseline --reason "002-better-title-templates: templates reworked"`.
`bench/baseline.json` now has these figures in `current` and the pre-feature figures in `previous`,
together with the reason.

## Note on the 63.3 baseline vs the 64.8 in the feature request (research R7)

The 10 topics behind the request's figures (64.8 total, curiosity 36, power words 27.8, 114/200
zero-power-word, 46/200 at 60+) were never committed. The committed set measured on the pre-feature
generator gives total **63.3** (63.305), curiosity 37.9, power words 22.3, **129/200** zero-power-word and
**40/200** at 60+, with 34 grammar problems on the tricky list. Following the spec's first Assumption, the
committed measurement is the reference.

## SC-010 read-through

40 titles were taken at fixed positions from 10 varied topics that are not in the benchmark: **35 of 40
publishable** (22 as is, 13 with a minor tweak, 5 rejected; target ≥ 30). The 5 rejects are meaning
mismatches (e.g. "master" applied to running shoes), not grammar problems. Details are in
[readthrough.md](./readthrough.md).

## Validation

- `npm test`: 13 files, 777 tests pass (grammar, checker, template invariants, bench, generator incl.
  hand-approved titles, SC-006/SC-007, pattern fit, scorer integrity)
- `npm run lint`, `npm run typecheck`, `npm run build`: clean
- `npm run test:e2e`: smoke test passes offline with no API key
- `git diff main -- src/lib/scorer.ts tests/unit/scorer.test.ts src/app src/lib/csv.ts src/lib/view.ts src/lib/polish`: empty

🤖 Generated with [Claude Code](https://claude.com/claude-code)
