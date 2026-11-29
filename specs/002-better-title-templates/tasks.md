---

description: "Task list for 002-better-title-templates"
---

# Tasks: Better Title Templates

**Input**: Design documents from `/specs/002-better-title-templates/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/bench-cli.md, contracts/template-syntax.md, quickstart.md

**Tests**: Requested. FR-019 and Principles V/VII require grammar, checker, template-invariant, bench and scorer-integrity tests (plan § Testing).

**Organization**: Tasks are grouped by user story. **Order note**: US1 and US2 are both P1, but the plan's delivery order (plan § Delivery order, step 1) requires the benchmark and the pre-feature baseline to exist **before** any change to `TEMPLATES`, `SLOT_WORDS` or `generator.ts`. US2 therefore comes first; US1 is the MVP value increment built on top of it.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1, US2, US3 from spec.md
- Paths are relative to the repo root (single project: `src/`, `bench/`, `tests/`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Wire the `bench/` folder into tooling without touching generation code.

- [X] T001 Create the `bench/` directory and add `"bench": "node bench/bench.mjs"` to `scripts` in package.json (no new dependencies; research R1)
- [X] T002 [P] Add `"bench"` to `include` in tsconfig.json so `bench/run.ts` and `bench/grammar-check.ts` are type-checked by `npm run typecheck`
- [X] T003 [P] Make sure eslint.config.js lints `bench/**/*.{ts,mjs}` with Node globals (add a `files: ['bench/**']` block with `globals.node` if the existing config does not already cover it)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Committed fixtures and shared bench types that every later phase reads.

**⚠️ CRITICAL**: Do NOT edit `TEMPLATES`, `SLOT_WORDS`, `generator.ts` or `types.ts` until T013 (baseline capture) is committed.

- [X] T004 [P] Create bench/topics.json with exactly the 10 entries from research R7 (topic + optional keyword), following data-model.md `BenchmarkTopic.topic` and `BenchmarkTopic.keyword`
- [X] T005 [P] Create bench/tricky-topics.json with exactly the 16 entries and kind tags from the data-model.md TrickyTopic table, following data-model.md `TrickyTopic.topic`, `TrickyTopic.keyword`, `TrickyTopic.kinds` and `TrickyTopic.keywordKinds` (`keywordKinds: ["singular","vowel-sound"]` only on the "home espresso for beginners" + "espresso machine" entry)
- [X] T006 Define the bench-side types at the top of bench/run.ts: `BenchmarkTopic`, `TrickyTopic`, `Kind`, `ErrorType`, `GrammarProblem`, `Metrics`, `BenchResult`, `Baseline`, `GateFailure`, exactly as in data-model.md (`TrickyTopic.kinds`, `GrammarProblem.type`, every `Metrics` key, `BenchResult.topics`/`BenchResult.titles`, `Baseline.schemaVersion`/`Baseline.current`/`Baseline.previous`, `GateFailure.metric`); export them for bench/grammar-check.ts and tests

**Checkpoint**: Fixtures committed; bench types compile.

---

## Phase 3: User Story 2 - Measure title quality with one command (Priority: P1, delivered first)

**Goal**: `npm run bench` prints the FR-013a Markdown report for 10 × 20 titles plus the 16-entry tricky-topic grammar check, offline and deterministic; `--check` is the FR-018 merge gate; `bench/baseline.json` holds the pre-feature measurement.

**Independent Test**: On the unmodified generator, run `npm run bench` twice and `diff` the outputs (identical, < 10 s); `npm run bench -- --write-baseline` creates `bench/baseline.json` with `previous: null` and figures ≈ R7 (63.305 total, 129/200 zero-power, 40/200 60+); `npm test` passes `grammar-check.test.ts` and `bench.test.ts`.

### Tests for User Story 2

- [X] T007 [P] [US2] Write tests/unit/grammar-check.test.ts: ≥ 2 known-bad titles per `ErrorType` (data-model.md `GrammarProblem.type`: `wrong-article`, `article-before-plural-or-uncountable`, `doubled-word`, `number-disagreement`, `determiner-before-verb-phrase`) built from tricky entries (e.g. "Is a Electric Guitar Worth It?", "An Ukulele Guide", "Why Sourdough Starters Fails", "This Houseplants Trick", "a the keto diet", "A Coffee Secret", "Learn Piano Mistakes"), plus a set of known-good titles ("Is an Electric Guitar Worth It?", "Why Sourdough Starters Fail", "Learning Piano Without Lessons") that must yield no problems; also unit-test the checker's generic vowel-sound helper (uni/one/eu/hour/8/11/18 cases)
- [X] T008 [P] [US2] Write tests/unit/bench.test.ts against pure functions in bench/run.ts using hand-built `BenchResult`/`Baseline` values: (a) report section order, header with no timestamps, table columns *Metric · Baseline · Current · Δ · Target · Status*, `toFixed(1)` and signed Δ (`+1.2`, `-0.4`, `0.0`), count rows as `count (pct%)` and Δ as `count delta (pct-point delta)`; (b) no-baseline rendering shows `—`; (c) `checkGate`: value equal to baseline passes, a lower sub-score fails and is named, grammar problems fail, SC-001–SC-003 misses alone pass, failures ordered total → curiosity → clarity → length → power words → keyword match → grammar, 3-decimal display when rounded values look equal; (d) `toBaseline` capture (`previous: null`) and reset (old `current` → `previous` with `reason`) per data-model.md `Baseline.current` / `Baseline.previous` state transitions; (e) grammar problem lines formatted `- <topic>[ + keyword "<kw>"]: "<title>" — <error-type>`, in fixture then title order

### Implementation for User Story 2

- [X] T009 [P] [US2] Implement bench/grammar-check.ts: `checkTitle(title, entry): GrammarProblem[]` with the 5 rules from research R8, using only the fixture's `kinds`/`keywordKinds` (data-model.md `TrickyTopic.kinds`, `TrickyTopic.keywordKinds`) as ground truth; it MUST NOT import src/lib/grammar.ts. Case-insensitive, word-boundary matching; each problem records topic, keyword, title, `type` (data-model.md `GrammarProblem.type`) and a `detail` string
- [X] T010 [US2] Implement the pure core of bench/run.ts: `runBenchmark(topics, tricky, generator)` (calls `generateIdeas` from src/lib/generator.ts for each topic, computes at full precision data-model.md `Metrics.avgTotal`, `Metrics.avgCuriosity`, `Metrics.avgClarity`, `Metrics.avgLength`, `Metrics.avgPowerWords`, `Metrics.avgKeywordMatch` (means over the 200 titles), `Metrics.zeroPowerCount` (titles with empty `components.powerWords.matches`), `Metrics.zeroPowerPct` (`zeroPowerCount / titles × 100`), `Metrics.over60Count` (titles with `score.overLength`), `Metrics.over60Pct` (`over60Count / titles × 100`) and `Metrics.grammarProblems` (count over the 320 tricky titles) — and runs `checkTitle` over all 320 tricky titles), `renderReport(result, baseline, tricky)` (layout in contracts/bench-cli.md, SC-001 `≥ 75.0`, SC-002 `< 20%`, SC-003 `< 5%`, SC-004 in the grammar section), `checkGate(result, baseline): GateFailure[]` (data-model.md `GateFailure.metric`; `current < baseline` fails, equal passes; `grammarProblems > 0` fails), `renderGate(failures)` and `toBaseline(result, existing, reason)`
- [X] T011 [US2] Implement bench/bench.mjs: parse argv (`--check`, `--write-baseline`, `--reason "<text>"`), reject unknown flags and `--check` + `--write-baseline` together (exit 2), load bench/run.ts via `runnerImport` from `vite`, read the JSON fixtures and optional bench/baseline.json (malformed or unreadable → one-line stderr error, exit 2), compute the generator id (data-model.md `BenchResult.generator`, format `fnv1a32-<hex>`) over `src/lib/{generator,grammar,config,normalize,random,scorer,types}.ts` sorted by path with `\r\n` → `\n` and a missing grammar.ts skipped (research R6, reusing `fnv1a32` from src/lib/random.ts), print the report, then: `--check` → gate section, exit 1 on failure, exit 2 with "no baseline committed" if none; `--write-baseline` → write `JSON.stringify(v, null, 2) + '\n'`, exit 2 if a baseline exists and `--reason` is missing (contracts/bench-cli.md)
- [X] T012 [US2] Verify determinism and speed on the **unmodified** generator: run `npm run bench` twice, `diff` the outputs, and time it (< 10 s, SC-009); fix any non-determinism in bench/run.ts or bench/bench.mjs
- [X] T013 [US2] Capture the pre-feature baseline: `npm run bench -- --write-baseline` to create bench/baseline.json (data-model.md `Baseline.schemaVersion` = 1, `Baseline.previous` = null); record the measured figures vs the spec's 64.8 (R7) in specs/002-better-title-templates/research.md § R7 Finding and save the full report as specs/002-better-title-templates/bench-before.md for FR-020; then replace each "(baseline: see bench/baseline.json)" note in spec.md SC-001, SC-002, SC-003 and SC-005 with the measured value (1 decimal; counts as `n of 200, p%`)
- [X] T014 [US2] In the same pre-change state, write a one-off script in the scratchpad (not committed) that generates the 200 benchmark titles and writes tests/unit/fixtures/scorer-sample.json (each title with its full `ScoreBreakdown`), and record the `fnv1a32` hashes of src/lib/scorer.ts text and of the JSON of each scoring export (POWER_WORDS, CURIOSITY, CLARITY, STOPWORDS, LENGTH, POWER_CURVE, KEYWORD, CHECK_POINTS, WEIGHTS, RULE_TEXT, CHECKS, EVIDENCE) in tests/unit/fixtures/scorer-hashes.json (research R9)
- [X] T015 [US2] Commit bench/, tests/unit/fixtures/, package.json, tsconfig.json and the research.md note **before** any template or generator change (plan § Delivery order step 1)

**Checkpoint**: `npm run bench` and `npm run bench -- --check` (PASS against itself) work on the old generator; baseline committed.

---

## Phase 4: User Story 1 - Get titles worth publishing as written (Priority: P1) 🎯 MVP

**Goal**: Grammar-aware slot filling plus reworked templates, so titles are grammatical, mostly under 60 characters, carry 1–2 power words and a real curiosity hook, while keeping 20 ideas / 4 per pattern.

**Independent Test**: `npm run bench -- --check` passes (exit 0) with `Problems: 0 · SC-004: met` and SC-001–SC-003 `met`; `npm test` passes the grammar, template and hand-approved generator tests; quickstart § 5 spot-checks hold in `npm run dev`.

### Tests for User Story 1

- [X] T016 [P] [US1] Write tests/unit/grammar.test.ts for `analyzePhrase`, `indefiniteArticle`, `renderPhrase` and `agree` (research R3): every data-model.md `PhraseInfo` field — `PhraseInfo.raw`, `PhraseInfo.core` (never empty; leading article stripped; gerund for verb phrases: learn → learning, bake → baking, swim → swimming), `PhraseInfo.leadingArticle`, `PhraseInfo.head` (last word before first preposition: "budget meal prep for college students" → "prep"), `PhraseInfo.number` (exactly one of singular/plural/uncountable), `PhraseInfo.vowelSound` (electric/online/hour/8/11/18 → true; ukulele/one-pot/uni/eu/use → false), `PhraseInfo.traits` (sorted, no duplicates; data-model.md `TopicTrait` values incl. `verbPhrase`, `postModified`, `long` thresholds) — for all 16 tricky topics and a handful of extra general topics; plus a totality test over arbitrary normalized strings
- [X] T017 [P] [US1] Write tests/unit/templates.test.ts authoring invariants (data-model.md `Template.id`, `Template.text`, `Template.avoid`; contracts/template-syntax.md § Authoring checklist): 12 templates per pattern (6 `{topic}`, 6 `{keyword}`, exactly one subject kind each); for every reachable trait set (each `number` × each subset of flags) each pattern's topic and keyword pools keep ≥ 4 templates after `avoid` filtering; static text + worst-case slot words has 1–2 power words, never ≥ 3; static text passes ≥ 2 curiosity checks; no unknown slot names; agreement tokens only in templates with a subject; pattern markers (Versus has "vs"/"or", Question ends "?", Number + Method has `{number}`, Mistake + Fix has mistake/fix/stop/wrong, Outcome + Constraint has an outcome word plus a constraint/timeframe slot or without/in/on limit)

### Implementation for User Story 1

- [X] T018 [US1] Add types in src/lib/types.ts: `TopicTrait` union and `PhraseInfo` (data-model.md `TopicTrait`, `PhraseInfo.raw`, `PhraseInfo.core`, `PhraseInfo.leadingArticle`, `PhraseInfo.head`, `PhraseInfo.number`, `PhraseInfo.vowelSound`, `PhraseInfo.traits`), and the optional readonly `avoid` on `Template` (data-model.md `Template.avoid`); leave `TitleIdea`, `IdeaSet`, `TitleRequest`, `ScoreBreakdown` unchanged
- [X] T019 [US1] Add the `GRAMMAR` lexicon to src/lib/config.ts (data-model.md Config additions: `prepositions`, `uncountableHeads` (~40 general English mass nouns from hobby, learning, travel and money domains, chosen on linguistic grounds only; some will coincide with benchmark or tricky heads such as chess, bread, espresso, coffee, finance, prep, travel, photography, and that is expected, but no entry may be added solely to fix a benchmark or tricky title (FR-007)), `irregularPlurals`, `notPluralEndings`, `consonantSoundPrefixes`, `silentH`, `vowelDigits`, `leadingVerbs`, `gerundDoubling`, `longWords: 5`, `longChars: 35`) with lists from research R3; do not touch any scoring constant
- [X] T020 [US1] Implement src/lib/grammar.ts (pure, no imports beyond config/types): `analyzePhrase(phrase): PhraseInfo`, `indefiniteArticle(info)`, `renderPhrase(info, form: 'bare' | 'a' | 'the')`, `agree(info, singular, plural)` per research R2/R3 and contracts/template-syntax.md § Slot forms; uncountable and verb-phrase subjects take the singular agreement form; make T016 pass
- [X] T021 [US1] Change slot filling in src/lib/generator.ts: determine each template's subject (`topic` or `keyword`; with no keyword, `{keyword}` templates take the full normalized topic instead of `mainTerms.join(' ')`, `hasKeyword` stays false), analyse it once, filter templates by `avoid` **before** the seeded shuffle, render `{topic}`/`{keyword}`/`{a:…}`/`{the:…}`/`{S|P}` via grammar.ts, then collapse whitespace and `toTitleCase` as before (contracts/template-syntax.md § Generation algorithm steps 1–3); existing templates must still render and `npm test` must still pass
- [X] T022 [US1] Add the under-60 preference to `draw()` in src/lib/generator.ts: a draft ≥ 60 characters is a soft failure (redraw, then next template in the same pool), remember the shortest over-length draft and use it only if no compatible template yields < 60 (research R5; step 4 of the contract); keep the PRNG consumption order fixed so output stays a pure function of (topic, keyword)
- [X] T023 [US1] Rewrite `TEMPLATES` in src/lib/config.ts: 12 per pattern (6 topic, 6 keyword), ids `oc-1`…`q-12` (data-model.md `Template.id`), slot syntax per contracts/template-syntax.md (data-model.md `Template.text`), `avoid` per the authoring rules table (data-model.md `Template.avoid`), each with 1–2 power words and ≥ 2 curiosity checks by construction; no benchmark or tricky-topic special cases (FR-007); make T017 pass
- [X] T024 [US1] Rewrite `SLOT_WORDS` in src/lib/config.ts to shorter phrasings that keep the worst-case power-word count ≤ 2 per template (research R5); re-run T017
- [X] T025 [US1] Iterate on TEMPLATES/SLOT_WORDS in src/lib/config.ts with `npm run bench -- --check` until it exits 0, grammar problems are 0 (SC-004), SC-001–SC-003 are `met`, and curiosity and power-word averages beat baseline (SC-005); never edit scorer.ts or scoring constants, bench fixtures or the baseline to get there
- [X] T026 [US1] Update tests/unit/generator.test.ts: keep existing invariants (20 unique, 4 per pattern, labels, determinism, ≥ half carry the keyword) and replace assertions on old title text; add hand-approved expected titles (FR-019) for singular ("espresso machine": contains "an Espresso Machine", never "Does Espresso Machine"), plural ("sourdough starters": "Fail" not "Fails", no "a Sourdough Starters"), vowel-sound ("electric guitar" → "an Electric Guitar", "ukulele" → "a Ukulele"), and multi-word ("budget meal prep for college students": grammatical, < 60 where possible) topics, plus a run of `checkTitle` from bench/grammar-check.ts over all 16 tricky entries asserting zero problems
- [X] T027 [US1] Add an SC-006 test in tests/unit/generator.test.ts over the 10 entries of bench/topics.json, the 16 entries of bench/tricky-topics.json, and ≥ 50 varied general topics (singular, plural, uncountable, vowel-sound, verb phrases, leading "the", long, with/without keyword, plus at least one single-word topic, one repetitive topic such as "cake cake", and one topic that is itself ≥ 60 characters): every set has exactly 20 unique ideas, 4 per pattern, and for the ≥ 60-character topic every title is still produced (the shortest-draft fallback from T022); and an SC-007 test repeating one input 100 times with identical titles, order and scores
- [X] T028 [US1] Do the SC-010 read-through: pick 40 titles across varied topics with a fixed seed list, record publish/tweak/reject per title in specs/002-better-title-templates/readthrough.md, and fix templates (back to T025) until ≥ 30 of 40 are publishable

**Checkpoint**: MVP — titles improved, gate passes against the pre-feature baseline.

---

## Phase 5: User Story 3 - Trust that nothing else changed (Priority: P2)

**Goal**: Prove scoring is byte-identical and all other user-facing behavior is unchanged.

**Independent Test**: `npm test` passes with scorer.test.ts unchanged, the scorer-hash and re-score tests green, and the e2e smoke suite passing.

- [X] T029 [P] [US3] Add a scorer-integrity block to tests/unit/templates.test.ts: hash src/lib/scorer.ts text and the JSON of each scoring export with `fnv1a32` and compare with tests/unit/fixtures/scorer-hashes.json (from T014) (research R9 test 1)
- [X] T030 [P] [US3] Create tests/unit/scorer-sample.test.ts: re-score every title in tests/unit/fixtures/scorer-sample.json with `scoreTitle` and assert deep equality with the stored `ScoreBreakdown` (SC-008; research R9 test 2)
- [X] T031 [US3] Run `git diff main -- src/lib/scorer.ts tests/unit/scorer.test.ts src/app src/lib/csv.ts src/lib/view.ts src/lib/polish` and confirm it is empty; then run `npm test`, `npm run typecheck`, `npm run lint` and `npm run test:e2e` and fix any regression outside the title text (FR-012)
- [X] T032 [US3] Add a pattern-fit check to tests/unit/generator.test.ts for US3-3: for several topics, each generated idea's text carries its pattern's marker (same marker rules as T017) and its `pattern` label matches the template's pattern

**Checkpoint**: All three stories independently verified.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T033 [P] Document `npm run bench`, `--check`, `--write-baseline --reason` and the merge-gate rule in README.md (one short section)
- [X] T034 [P] Add a generator performance assertion to tests/unit/generator.test.ts: generate + score for a typical and a long topic in < 50 ms (Principle VI, plan § Performance Goals)
- [X] T035 Run quickstart.md §§ 2–5 end to end and fix anything that diverges
- [X] T036 Final change (FR-015a): run `npm run bench -- --check > specs/002-better-title-templates/bench-after.md` against the pre-feature baseline (must PASS), then `npm run bench -- --write-baseline --reason "002-better-title-templates: templates reworked"`; confirm bench/baseline.json has the new `current` and the old figures in `previous` with the reason (data-model.md `Baseline.current`, `Baseline.previous`)
- [X] T037 Prepare the change description (FR-020): paste bench-before.md and bench-after.md, the note on the 63.3 vs 64.8 baseline difference (R7), and the SC-010 read-through result

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)** → **Foundational (Phase 2)** → **US2 (Phase 3)** → **US1 (Phase 4)** → **US3 (Phase 5)** → **Polish (Phase 6)**
- US2 must finish through T015 (baseline committed) before **any** US1 implementation task (T018+). US1 test tasks T016–T017 can be written earlier but will fail until T020/T023.
- US3's T029–T030 need only T014's fixtures, so they can be written right after Phase 3 and run continuously during Phase 4 as a guard.
- T036 runs last, after T025–T035 are green.

### Within stories

- US2: T007/T008 (tests) ∥ T009 → T010 → T011 → T012 → T013 → T014 → T015
- US1: T016/T017 (tests) → T018 → T019 → T020 → T021 → T022 → T023 → T024 → T025 → T026 → T027 → T028
- T019, T023 and T024 all edit src/lib/config.ts; T021 and T022 both edit src/lib/generator.ts — run those sequentially.

### Parallel opportunities

- Phase 1: T002 ∥ T003
- Phase 2: T004 ∥ T005
- US2: T007 ∥ T008 ∥ T009 (three different files)
- US1: T016 ∥ T017
- US3: T029 ∥ T030
- Polish: T033 ∥ T034

## Parallel Example: User Story 2

```text
Task: "Write tests/unit/grammar-check.test.ts (known-bad per ErrorType, known-good)"
Task: "Write tests/unit/bench.test.ts (report layout, gate, baseline transitions)"
Task: "Implement bench/grammar-check.ts checkTitle()"
```

## Parallel Example: User Story 1

```text
Task: "Write tests/unit/grammar.test.ts for analyzePhrase/indefiniteArticle/renderPhrase/agree"
Task: "Write tests/unit/templates.test.ts authoring invariants"
```

## Implementation Strategy

### MVP

1. Phases 1–2, then Phase 3 (US2) through T015: the benchmark exists and the pre-feature baseline is committed. This is required first by the constitution (Principle V) and the plan.
2. Phase 4 (US1): grammar module, slot forms, template rework, iterating on `npm run bench -- --check`. **Stop and validate**: gate passes, SC-001–SC-004 met. This is the MVP that users notice.

### Incremental delivery

1. US2 → commit (benchmark + baseline, old generator untouched).
2. US1 in small commits: grammar.ts + tests; generator slot filling (old templates still render); new templates; iterate.
3. US3 → integrity tests and full regression pass.
4. Polish → README, perf check, baseline reset (T036) as the final change, PR with before/after reports.

## Notes

- [P] = different files, no dependency on incomplete tasks.
- Never edit src/lib/scorer.ts or the scoring constants in src/lib/config.ts; never tune templates to specific benchmark or tricky topics (FR-007, FR-011).
- Commit after each task or logical group; stop at any checkpoint to validate a story on its own.

---

## Phase 7: Convergence

- [X] T038 CRITICAL: Make long multi-word topics stay under 60 characters wherever a shorter grammatical title exists: "budget meal prep for college students" (37 chars) currently yields 14 of 20 titles at 60+ (e.g. "Budget Meal Prep for College Students Without Stress: Faster Results", 68) although short templates such as "{topic} Gone Wrong? Easy Fix" fit; add or adapt short-form templates in src/lib/config.ts `TEMPLATES` so every pattern keeps ≥ 4 templates that render under 60 for `long` subjects up to ~40 characters, and add a test in tests/unit/generator.test.ts that this topic gives ≥ 18 of 20 titles under 60 per Constitution VII / FR-003 / US1/AC4 (contradicts)
- [X] T039 CRITICAL: Handle topics that start with a possessive or other determiner ("my", "your", "our", "his", "her", "their", "this", "these", "that", "those"): "my first marathon" currently gives "How I'd Master the My First Marathon Fast", "Is a My First Marathon a Secret Weapon?", "Why Your My First Marathon Fails" and "5 My First Marathon Mistakes"; in src/lib/grammar.ts (lexicon in src/lib/config.ts `GRAMMAR`) treat a leading determiner like the user's own article (no added a/an/the/your before it) and add a trait that `avoid`s "{topic} Mistakes"-style modifier templates, with grammar.test.ts and generator.test.ts cases per Constitution VII / FR-001 / FR-002 (missing)
- [X] T040 CRITICAL: Handle topics phrased as a how-to or question ("how to start a podcast", "how to", "why sourdough fails"): they currently give "Honest Review: Is a How to Start a Podcast Really Worth It?" and "Why Is the How to Start a Podcast So Hard to Master?"; detect a leading question word in src/lib/grammar.ts (rewrite "how to X" to the gerund core "X-ing" like verb phrases, or add a trait that templates needing a noun subject `avoid`), and add generator.test.ts cases asserting no "a How to"/"the How to" output per Constitution VII / FR-001 / FR-002 (missing)
- [X] T041 Fix mass nouns that the uncountable rules miss: "jazz" gives "Is a Jazz a Secret Weapon?" and "Which Jazz Is Actually Best for Students?", "glass" gives "Is a Glass a Secret Weapon?"; extend `GRAMMAR.uncountableHeads` in src/lib/config.ts on linguistic grounds only (music genres such as jazz/blues/rock/hip-hop, materials such as glass/wood/clay/leather, and similar general mass nouns; no benchmark-driven entries, FR-007), and add grammar.test.ts cases per FR-001 / Edge Cases (mass/uncountable topics) (partial)
- [X] T042 Add a general-topic grammar regression test in tests/unit/generator.test.ts: for the ≥ 50 varied topics already used by the SC-006 test, assert no title matches the generic error shapes (`\b(a|an|the|your) (my|your|our|their|this|these|the|a|an|how|why|what)\b`, `\b(a|an) a\b`) so grammar is checked beyond the 16 tricky entries per FR-001 / FR-007 / FR-019 (partial)
- [X] T043 Reduce awkward possessive and mastery phrasings on uncountable non-activity subjects ("How to Master Your News Fast", "How to Master Your Fishing Fast", "10 Easy Ways to Get Better at Coffee Fast"): tighten `avoid` on oc-12 and nm-5 in src/lib/config.ts so they apply only to subjects where "Your X" / "better at X" reads naturally, keeping ≥ 4 compatible templates per pattern (T017) per FR-006 / SC-010 (partial)
- [X] T044 After T038–T043, run `npm test`, `npm run typecheck`, `npm run lint` and `npm run bench -- --check` against the current committed baseline (must PASS with 0 grammar problems and SC-001–SC-004 met); if generation changed, update specs/002-better-title-templates/bench-after.md and change-description.md with the new report, and reset bench/baseline.json only via `--write-baseline --reason "..."` per FR-015a / FR-020 (partial)

---

## Phase 8: Convergence

- [X] T045 CRITICAL: Stop adding articles before proper nouns, software/product names and fields of study: "minecraft" gives "Is a Minecraft a Secret Weapon?", "excel" gives "Master the Excel Without Stress", "python" gives "Is a Python Really Worth It?", "data science"/"computer science" give "Is a Data Science Really Worth It?" and "Is a Computer Science a Secret Weapon?"; in src/lib/grammar.ts (lexicon in src/lib/config.ts `GRAMMAR`) add general rules on linguistic grounds only (e.g. mass heads such as science/engineering/marketing/design/-ics, and a safe default for single-word singular subjects of unknown countability: bare form with templates that need `{a:…}`/`{the:…}` `avoid`ing it), keep ≥ 4 compatible templates per pattern (T017), and add grammar.test.ts and generator.test.ts cases per Constitution VII / FR-001 / FR-002 (contradicts)
- [X] T046 CRITICAL: Detect verb-phrase topics beyond the fixed `GRAMMAR.leadingVerbs` list: "paint a room" gives "Master the Paint a Room Without Stress" and "cook rice" gives "Cheap vs Expensive Cook Rice" / "Master Cook Rice Without Stress"; in src/lib/grammar.ts treat a first word followed by an article/determiner or a bare object as a verb phrase where the head is a common verb (extend `leadingVerbs` with general everyday verbs such as cook/paint/clean/train/plant/fold/style/repair/install, chosen on linguistic grounds, FR-007) and render it as the gerund core ("Painting a Room", "Cooking Rice"), with grammar.test.ts and generator.test.ts cases per Constitution VII / FR-001 / FR-002 (contradicts)
- [X] T047 CRITICAL: Handle topics that start with a superlative or ranking word ("best", "top", "cheapest", "ultimate"…): "best camera for vlogging" gives "Is a Best Camera for Vlogging a Secret Weapon?" and "Can You Master the Best Camera for Vlogging Fast?", "best budget laptops for programming students 2026" gives "Are Best Budget Laptops for Programming Students 2026 Secret Weapons?", "top budget phones" gives "Old vs New Top Budget Phones"; in src/lib/grammar.ts add a trait for a leading superlative (render with "the" where an article is needed, never "a/an", and let `{topic} Is/Are …`, "Master {topic}" and "Old vs New {topic}" templates `avoid` it), keep ≥ 4 compatible templates per pattern, and add grammar.test.ts and generator.test.ts cases per Constitution VII / FR-001 / Edge Cases (contradicts)
- [X] T048 Extend the general-topic grammar regression test in tests/unit/generator.test.ts (T042) with the topics from T045–T047 (minecraft, excel, python, data science, computer science, paint a room, cook rice, best camera for vlogging, top budget phones) and the error shapes `\b(a|an|the) (best|top|minecraft|excel|python)\b`, `\b(a|an) \w+ science\b` and "Master the <verb>" so these cases stay fixed beyond the 16 tricky entries per FR-001 / FR-007 / FR-019 (partial)
- [X] T049 Restrict buying and mastery framings to subjects where they make sense: "Cheap vs Expensive Children", "Budget vs Premium News", "Master Scissors Without Stress" and "How I'd Master Kids Fast" are grammatical but unpublishable; add a small general lexicon in src/lib/config.ts `GRAMMAR` (people/animals heads such as kids/children/dogs/cats/baby, and non-purchasable mass heads such as news/history/advice) with a trait that the price-comparison Versus templates and "Master {topic}" templates `avoid`, keeping ≥ 4 compatible templates per pattern (T017), with generator.test.ts cases per FR-005 / FR-006 / SC-010 (partial)
- [X] T050 Restore the pre-feature figures in bench/baseline.json `previous`: after the Phase 7 reset it holds the first post-feature run (78.33) instead of the pre-feature measurement (63.305, generator `fnv1a32-c0f3f58e`, see bench-before.md), so the US2 independent test ("previous baseline figures … match the generator as it was before this feature") fails; when doing this feature's final reset (T051), make `previous` the pre-feature figures with a reason covering the whole feature, and record why in change-description.md per US2/AC4 / Key Entity *Baseline* / FR-015a (contradicts)
- [X] T051 After T045–T050, run `npm test`, `npm run typecheck`, `npm run lint` and `npm run bench -- --check` against the current committed baseline (must PASS with 0 grammar problems and SC-001–SC-004 met); if generation changed, update specs/002-better-title-templates/bench-after.md and change-description.md with the new report, then reset bench/baseline.json via `--write-baseline --reason "..."` per FR-015a / FR-018 / FR-020 (partial)

---

## Phase 9: Convergence

- [X] T052 CRITICAL: Stop adding articles, possessives and "Which" before multi-word proper names: "new york" gives "Honest Review: Is a New York Really Worth It?", "Why Is the New York So Hard to Master?" and "How Do the Pros Master the New York So Fast?"; "taylor swift" gives "Master the Taylor Swift Without Stress", "Why Your Taylor Swift Fails" and "Which Taylor Swift Is Actually Best for Busy People?"; in src/lib/grammar.ts extend the `unknownCount` rule (today single words only) to multi-word noun phrases whose head is not a known common noun (extend `GRAMMAR.countableNouns` in src/lib/config.ts with general everyday heads such as speech/machine/starter/course/workout on linguistic grounds only, FR-007), so such subjects render bare and the article/possessive/"Which" templates `avoid` them; keep "an Espresso Machine", "a Wedding Speech" and "a Ukulele" working, keep ≥ 4 compatible templates per pattern (T017), and add grammar.test.ts cases plus "new york"/"taylor swift" to the general-topic regression test in tests/unit/generator.test.ts (T042/T048) with the shapes `\b(a|an|the|your) (new york|taylor swift)\b` and `\bwhich taylor swift\b` per Constitution VII / FR-001 / FR-002 (contradicts)
- [X] T053 Extend T049's framing limits to the remaining templates: animate subjects still get "Dogs: How to Master Them Fast" (oc-1), "Dogs Without Stress: Master Them Fast" (oc-7), "Dogs: Easy to Master Without Stress" (oc-6), "Kids: 10 Essential Steps to Master Them" (nm-4), "What Really Makes Dogs Easy to Master?" (q-1), "Dogs: How Long to Really Master Them?" (q-8), "Why Your Dogs Fail" (mf-2), "Honest Review: Are Dogs Really Worth It?" (q-5) and "Dogs: Beginner vs Pro" (vs-3), and intangible subjects get "How Do the Pros Master News So Fast?" (q-4) and "How I'd Master News Fast" (oc-5); add `animate` (and `intangible` where "Master …" is used) to the `avoid` lists of those templates in src/lib/config.ts, adding general replacement templates if a pool would drop below 4 compatible templates (T017), and add generator.test.ts cases for "dogs", "kids" and "news" asserting no "Master"/"Worth It"/"Your … Fail" framing per FR-006 / SC-010 (partial)
- [X] T054 After T052–T053, run `npm test`, `npm run typecheck`, `npm run lint` and `npm run bench -- --check` against the committed baseline (must PASS with 0 grammar problems and SC-001–SC-004 met); if generation changed, update specs/002-better-title-templates/bench-after.md and change-description.md with the new report, then reset bench/baseline.json via `--write-baseline --reason "..."` and restore `previous` to the pre-feature figures (generator `fnv1a32-c0f3f58e`, total 63.305) as T050 established, per FR-015a / FR-018 / FR-020 / US2/AC4 (partial)

---

## Phase 10: Convergence

- [X] T055 Restore the keyword-match average so the merge gate passes again: after T053, `npm run bench -- --check` FAILS with "Average keyword match below baseline: 71.3 < 71.4" (71.25 vs committed 71.375). The whole drop is the benchmark topic "video editing" + keyword "premiere pro" (51.25 → 50.0 per-topic mean), caused by the T053 `avoid` changes in src/lib/config.ts moving which `{keyword}` templates are drawn. Adjust the keyword templates or `avoid` lists in src/lib/config.ts on general grounds (no special case for this topic or keyword, FR-007) so the keyword-match average is ≥ 71.375 with no other sub-score below its baseline. Do not touch scorer.ts, scoring constants, bench fixtures or bench/baseline.json to get there. Keep T017's ≥ 4 compatible templates per pool, per FR-018 / SC-005 (contradicts)
- [X] T056 Keep a user-supplied leading "the" on plural proper names instead of dropping it or swapping in a possessive. "the beatles" now gives "Why Your Beatles Fail (and the Easy Fix)", "Beatles: 3 Mistakes, One Secret Fix", "Cheap vs Expensive Beatles: Which Is Best?", "Old vs New Beatles: The Surprising Winner" and "Master the Beatles Without Stress". In src/lib/grammar.ts, treat a leading-article subject whose head is not a known common noun (the existing `unknownCount` / `countableNouns` rule from T052) as a fixed name: render it with its own article ("The Beatles: …"), and have the possessive (`Your {topic}`), price-comparison Versus and "Master {topic}" templates `avoid` it. Keep "the keto diet" working and keep ≥ 4 compatible templates per pattern (T017). Add grammar.test.ts cases and add "the beatles" to the general-topic regression test in tests/unit/generator.test.ts with the shapes `\byour beatles\b` and `^beatles\b`, per FR-001 / FR-002 / Edge Cases (topic already containing an article) (partial)
- [X] T057 After T055–T056 (and T054's checks), run `npm test`, `npm run typecheck`, `npm run lint` and `npm run bench -- --check` against the committed baseline. It must PASS with 0 grammar problems and SC-001–SC-004 met. Then update specs/002-better-title-templates/bench-after.md and change-description.md with the new report, and reset bench/baseline.json via `--write-baseline --reason "..."` with `previous` restored to the pre-feature figures (generator `fnv1a32-c0f3f58e`, total 63.305), per FR-015a / FR-018 / FR-020 / US2/AC4 (partial)

---

## Phase 11: Convergence

- [ ] T058 Detect verb phrases whose verb is followed by an adverb or adjective complement rather than an object: "run faster" gives "The Best Run Faster Choice: Cheap or Premium?" and "The 10 Best Run Faster Tips for Faster Results", "get fit" gives "The Best Get Fit Choice: Cheap or Premium?" and "The 3 Best Get Fit Tips for Faster Results", "sleep better" gives "7 Sleep Better Mistakes Beginners Make (Easy Fix)", "eat healthy" gives "Eat Healthy Mistakes? The Secret Fix That Works". In src/lib/grammar.ts, treat a first word that is a common verb followed by a complement (adverbs/comparatives such as faster/better/more/less/well/healthy/fit/online) as a verb phrase and render the gerund core ("Running Faster", "Getting Fit", "Sleeping Better", "Eating Healthy"). Extend `GRAMMAR.leadingVerbs` in src/lib/config.ts with general everyday verbs (run, get, eat, sleep, walk, stay, feel, look, work, travel, dance, think…) on linguistic grounds only (FR-007), keeping noun uses such as "run club" or "work boots" as nouns, and keep ≥ 4 compatible templates per pattern (T017). Add grammar.test.ts cases and add these four topics to the general-topic regression test in tests/unit/generator.test.ts (T042/T048) with the shapes `\b(best|\d+) (run|get|sleep|eat) \w+ (choice|tips|mistakes|secrets)\b` and `^(run|get|sleep|eat) \w+ mistakes\b`, per Constitution VII / FR-001 / FR-002 / Edge Cases (topic already containing a verb-like word) (contradicts)
- [ ] T059 Keep skill and mastery framing off physical product subjects: "sneakers" gives "How Do the Pros Master Sneakers So Fast?", "Sneakers: How Long to Really Master Them?" and "Sneakers Without Stress: Master Them Fast", and "glasses" gives "How I'd Master Glasses Fast Without Expensive Gear". Add a small general lexicon of wearable and everyday product heads (sneakers, shoes, glasses, jacket, watch, bag…) to src/lib/config.ts `GRAMMAR` on linguistic grounds only (FR-007), with a trait that the "Master …" templates `avoid` (the same mechanism as `animate`/`intangible` from T049/T053). Keep ≥ 4 compatible templates per pool (T017) and add generator.test.ts cases for "sneakers" and "glasses" asserting no "Master" framing, per FR-006 / SC-010 (partial)
- [ ] T060 After T058–T059, run `npm test`, `npm run typecheck`, `npm run lint` and `npm run bench -- --check` against the committed baseline. It must PASS with 0 grammar problems and SC-001–SC-004 met. If generation changed, update specs/002-better-title-templates/bench-after.md and change-description.md with the new report, then reset bench/baseline.json via `--write-baseline --reason "..."` with `previous` restored to the pre-feature figures (generator `fnv1a32-c0f3f58e`, total 63.305), per FR-015a / FR-018 / FR-020 / US2/AC4 (partial)
