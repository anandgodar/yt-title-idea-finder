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

## Phase 7: grammar convergence (T038–T044)

Three critical gaps found by `/speckit-converge`, plus three partial ones, are fixed in generation only.
The scorer and the scoring exports are unchanged (the hash checks still pass).

- **Long topics stay under 60 (T038)**: every pattern now has at least 4 short forms (about 22 characters
  of fixed text or less). "budget meal prep for college students" (37 characters) went from 6 to **20 of
  20** titles under 60. A draft under the 30-character ideal is now a soft miss, like a 60+ draft, so the
  short forms do not crowd very short topics ("chess", "x") below 30. Fallback order: first 30–59 draft,
  else the longest under-30 one, else the shortest 60+ one (research R5 amendment).
- **Leading determiners (T039)**: "my", "your", "our", "these" and the like are kept in the core and add a
  `determined` trait. No a/an/the/your is added before them, and modifier, adjective and possessive
  templates avoid them ("Is My First Marathon a Secret Weapon?", not "Is a My First Marathon…").
- **How-to and questions (T040)**: "how to X" is rewritten to the gerund ("how to start a podcast" →
  "Starting a Podcast", like `learn piano`). Other question phrasings and bare "how to" get a `clause`
  trait, and only subject-first `{subject}: …` templates accept it ("Why Sourdough Fails: 5 Mistakes to
  Stop" style; a test enforces that every other template avoids `clause`).
- **Mass nouns (T041)**: `GRAMMAR.uncountableHeads` gained music genres (jazz, blues, rock, hip-hop…),
  materials (glass, wood, clay, leather…), foods and general mass nouns, on linguistic grounds only.
- **Generic grammar regression (T042)**: every varied SC-006 topic, with and without a keyword, is
  checked for doubled determiners and articles before question words.
- **Possessive and "better at" phrasing (T043)**: a new `mass` trait marks uncountable substances
  ("coffee", "news") as opposed to activities and fields ("chess", "yoga"). `oc-12` ("Master Your …")
  avoids all uncountable subjects, and `nm-5` ("Get Better at …") and the "Success" template avoid `mass`.
- **Templates**: still 12 per pattern (6 topic, 6 keyword). The rewordings keep 1–2 power words and
  at least 2 curiosity checks each, and several gained a curiosity gap ("Really") or a second power
  word, so the shorter forms did not lower any average.

### Benchmark before Phase 7

The "Benchmark after" report above (generator `fnv1a32-b50b2bc2`, total 78.33).

### Benchmark after Phase 7 (`npm run bench -- --check` against the pre-Phase-7 baseline)

# Title quality benchmark

Topics: 10 · Titles: 200 · Generator: fnv1a32-bf6b5bd3

| Metric | Baseline | Current | Δ | Target | Status |
| --- | --- | --- | --- | --- | --- |
| Average total | 78.3 | 78.5 | +0.2 | ≥ 75.0 | met |
| Average curiosity | 44.2 | 44.5 | +0.3 | — | — |
| Average clarity | 94.0 | 94.0 | 0.0 | — | — |
| Average length | 99.7 | 100.0 | +0.3 | — | — |
| Average power words | 82.4 | 82.8 | +0.4 | — | — |
| Average keyword match | 71.4 | 71.4 | 0.0 | — | — |
| Zero-power-word titles | 0 (0.0%) | 0 (0.0%) | 0 (0.0) | < 20% | met |
| Titles of 60+ characters | 0 (0.0%) | 0 (0.0%) | 0 (0.0) | < 5% | met |

## Grammar (tricky topics)

Topics: 16 · Titles: 320 · Problems: 0 · SC-004: met

none

## Merge check

PASS: every average is at or above baseline and there are no grammar problems.

The baseline was then reset (FR-015a) with
`npm run bench -- --write-baseline --reason "002-better-title-templates Phase 7: grammar convergence (T038-T043)"`.
`bench/baseline.json` now holds these figures in `current` (total 78.535) and the pre-Phase-7 figures in
`previous`, with the reason. `--check` against the new baseline passes.

## Phase 8: convergence (T045–T051)

Three critical and three partial gaps found by `/speckit-converge`, fixed in generation only. The scorer
and the scoring rules are unchanged. Four new topic traits (`src/lib/types.ts`), all chosen on
linguistic grounds (`GRAMMAR` lexicon in `src/lib/config.ts`):

- **Names and fields of study (T045)**: `unknownCount` marks a lone, singular-looking word that is not a
  known countable noun ("python", "excel", "minecraft"). It is rendered bare, and every template that adds
  an article or "Which …" avoids it: no "Is a Python…" or "Master the Excel…". Fields of study are
  uncountable activities: `science`, `design`, `medicine` and the like, plus the endings `-ology`/`-istry`
  next to `-ics`. A short `countableNouns` list keeps "a Ukulele" and "an Espresso Machine".
- **Verb phrases (T046)**: a plain word directly before an article or determiner opens a verb phrase
  ("paint a room" → "Painting a Room", "train your dog" → "Training Your Dog"). Words like "half"/"all"
  are excluded. `leadingVerbs` gained everyday verbs that are not also common noun modifiers ("cook rice"
  → "Cooking Rice"). The gerund rule now doubles any one-syllable CVC verb (plan → planning).
- **Superlatives (T047)**: `superlative` marks a phrase that opens with "best", "top", "cheapest", a long
  "-iest" word and the like. It takes "the" where an article is needed, never "a/an" ("Is the Best Camera
  for Vlogging a Secret Weapon?"). Modifier, adjective, possessive, "Master {the:topic}" and "Old vs New"
  templates avoid it.
- **Buying and mastery framing (T049)**: `animate` (people and animals: kids, children, dogs…) and
  `intangible` (news, history, advice…). Price comparisons ("Cheap vs Expensive", "Budget or Premium",
  "Best Value", "Cheap vs Pricey") avoid both. "Master {the:topic}", "Master Your" and "Old vs New" avoid
  `animate`.
- **Coverage**: with these traits every pattern keeps at least 4 compatible templates (T017). Some
  pools go lower: every topic question adds an article, and only two topic versus templates are not price
  comparisons. Pools fall back to each other, as they do for clause subjects.
- **Regression tests (T048)**: the Phase 8 topics were added to the varied SC-006 list. The generic
  grammar test now also rejects `a/an` before best/top/minecraft/excel/python, `the` before those names,
  `a/an … science` and "Master the <verb>". "the best" alone is allowed because it is fixed template text
  ("How Do the Best Improve So Fast?").
- **Known limits**: "Master Scissors Without Stress" still appears, because tools are not in the
  `animate`/`intangible` lexicon. A few `{It|Them}` mastery templates still apply to people ("Kids: 10
  Essential Steps to Master Them"). Removing them would leave fewer than 4 topic templates in the
  outcome-constraint pool without new template text.

### Benchmark after Phase 8 (`npm run bench -- --check` against the post-Phase-7 baseline)

The 10 benchmark topics are not affected by the new traits. The generator hash changed, and every
figure is the same:

#### Title quality benchmark

Topics: 10 · Titles: 200 · Generator: fnv1a32-58655420

| Metric | Baseline | Current | Δ | Target | Status |
| --- | --- | --- | --- | --- | --- |
| Average total | 78.5 | 78.5 | 0.0 | ≥ 75.0 | met |
| Average curiosity | 44.5 | 44.5 | 0.0 | — | — |
| Average clarity | 94.0 | 94.0 | 0.0 | — | — |
| Average length | 100.0 | 100.0 | 0.0 | — | — |
| Average power words | 82.8 | 82.8 | 0.0 | — | — |
| Average keyword match | 71.4 | 71.4 | 0.0 | — | — |
| Zero-power-word titles | 0 (0.0%) | 0 (0.0%) | 0 (0.0) | < 20% | met |
| Titles of 60+ characters | 0 (0.0%) | 0 (0.0%) | 0 (0.0) | < 5% | met |

#### Grammar (tricky topics)

Topics: 16 · Titles: 320 · Problems: 0 · SC-004: met

none

#### Merge check

PASS: every average is at or above baseline and there are no grammar problems.

### Final baseline reset (T050, T051)

`npm run bench -- --write-baseline --reason "002-better-title-templates: final reset after Phase 8"` put
the post-Phase-8 figures in `current`. Each earlier reset had moved the old `current` into `previous`,
so after Phase 7 `previous` held the first post-feature run (78.33) instead of the pre-feature
measurement. That broke the US2 independent test (previous figures must match the generator as it was
before this feature). `previous` was therefore restored to the pre-feature entry from the capture commit
(`13a22b5`: generator `fnv1a32-c0f3f58e`, total 63.305, 34 grammar problems; see bench-before.md), with
a reason covering the whole feature. `--check` against the new baseline passes.

## Phases 9 and 10: convergence (T052–T057)

Fixed in generation only. The scorer, the scoring rules, the benchmark topics and the baseline numbers
were not touched to make the gate pass.

- **Multi-word names (T052)**: the `unknownCount` rule now covers multi-word noun phrases whose head is
  not a known common noun ("new york", "taylor swift"). They render bare, and the article, possessive and
  "Which" templates avoid them. `countableNouns` gained everyday compound heads (machine, speech,
  starter, course, workout…) so "an Espresso Machine" and "a Wedding Speech" still work.
- **Framing limits on the remaining templates (T053)**: every "Master …" template now avoids `animate`
  and `intangible`; "Worth It", "Beginner vs Pro" and "Why Your … Fail" avoid `animate` ("Why Your … Fail"
  avoids `intangible` too). No more "Dogs: How to Master Them Fast", "Why Your Dogs Fail" or "How Do the
  Pros Master News So Fast?".
- **Merge gate regression (T054 → T055)**: after T053, `--check` failed with "Average keyword match below
  baseline: 71.3 < 71.4" (71.25 vs 71.375). The whole drop was "video editing" + "premiere pro". Before
  T053 that topic happened to draw "Video Editing: Beginner vs Pro, Honest Results", which partly matches
  the keyword through "Pro" (25 points). The new `avoid` lists changed the shuffle, so it no longer did.
  The same output showed a real general defect: price framing on activities ("Cheap vs Expensive Video
  Editing", "Video Editing: Best Value or Hype?"; readthrough.md row 10 had already rejected "Personal
  Finance: Best Value or Hype?").
  - New trait `activity`: an uncountable noun phrase is now either `mass` (coffee, news, glass) or
    `activity` (chess, video editing, budget travel, data science). Activities are done, not bought, so
    every price comparison (`PRICE`) avoids them.
  - vs-2 and vs-5 were price comparisons as well. Without new text, an activity topic would keep only 3
    topic versus templates. They now read "{topic}: Honest Pick or Hype?" and "{topic}: Hard or Easy?
    The Honest Truth" (avoid `animate`). Price framing stays on vs-1, vs-7 and vs-12 for things that can
    be bought. Activity subjects keep ≥ 4 templates in each pool (T017). With `intangible` as well
    ("history") they keep ≥ 4 per pattern, as `intangible` did since Phase 8.
  - Result: keyword match 71.375 (equal to the baseline, which passes), total 78.915, curiosity 44.8,
    power words 84.4. Every other sub-score is at or above its baseline.
- **Names with their own "the" (T056)**: new trait `fixedName` covers a typed "the" before a head that is
  not a known common noun in either number ("the beatles", "the big apple"). It always renders with its
  article ("The Beatles: 10 Simple Secrets", "Are the Beatles Secret Weapons?"). Possessive, modifier,
  adjective, price comparison, "Which", "Better at", "Success" and "Master {the:topic}" templates avoid
  it. No more "Why Your Beatles Fail", "Beatles: 3 Mistakes", "Cheap vs Expensive Beatles", "Old vs New
  Beatles" or "Master the Beatles Without Stress". "the keto diet" and "the kids" have known heads and
  keep the usual rules. Known limit: a known-noun gap such as "the french language" is also treated as a
  fixed name. It keeps its "the", which reads fine.
- **Tests**: grammar.test.ts covers `activity` on every uncountable activity row and adds the
  `fixedName` cases. templates.test.ts checks that price comparisons avoid `activity` and covers the new
  trait combinations. generator.test.ts adds activities ("no price comparison"), "the beatles"
  (`\byour beatles\b`, `^beatles\b`) and "the big apple" to the general-topic regression test. Six
  seed-dependent "contains this exact title" checks now use a different keyword. Each one still asserts
  the same title shape.

### Benchmark after Phase 10 (`npm run bench -- --check` against the committed post-Phase-8 baseline)

#### Title quality benchmark

Topics: 10 · Titles: 200 · Generator: fnv1a32-7b329e10

| Metric | Baseline | Current | Δ | Target | Status |
| --- | --- | --- | --- | --- | --- |
| Average total | 78.5 | 78.9 | +0.4 | ≥ 75.0 | met |
| Average curiosity | 44.5 | 44.8 | +0.3 | — | — |
| Average clarity | 94.0 | 94.0 | 0.0 | — | — |
| Average length | 100.0 | 100.0 | 0.0 | — | — |
| Average power words | 82.8 | 84.4 | +1.6 | — | — |
| Average keyword match | 71.4 | 71.4 | 0.0 | — | — |
| Zero-power-word titles | 0 (0.0%) | 0 (0.0%) | 0 (0.0) | < 20% | met |
| Titles of 60+ characters | 0 (0.0%) | 0 (0.0%) | 0 (0.0) | < 5% | met |

#### Grammar (tricky topics)

Topics: 16 · Titles: 320 · Problems: 0 · SC-004: met

none

#### Merge check

PASS: every average is at or above baseline and there are no grammar problems.

### Baseline reset (T057, FR-015a)

The check above passed against the committed baseline first. Then `npm run bench -- --write-baseline
--reason "002-better-title-templates (whole feature, Phases 1-10): …"` put these figures in `current`
(generator `fnv1a32-7b329e10`, total 78.915), and `previous` was restored to the pre-feature entry
(generator `fnv1a32-c0f3f58e`, total 63.305), as in T050. `--check` against the new baseline passes;
see [bench-after.md](./bench-after.md).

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

- `npm test`: 13 files, 1119 tests pass after Phase 10 (1057 after Phase 8, 942 after Phase 7, 777 before it): grammar, checker, template
  invariants incl. short-form and refined-trait coverage, bench, generator incl. hand-approved titles,
  SC-006/SC-007, pattern fit, scorer integrity
- `npm run lint`, `npm run typecheck`, `npm run build`: clean
- `npm run test:e2e`: smoke test passes offline with no API key
- `git diff main -- src/lib/scorer.ts tests/unit/scorer.test.ts src/app src/lib/csv.ts src/lib/view.ts src/lib/polish`: empty

🤖 Generated with [Claude Code](https://claude.com/claude-code)
