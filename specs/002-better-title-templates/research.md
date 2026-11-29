# Research: Better Title Templates

All Technical Context unknowns are resolved below. Nothing is left as NEEDS CLARIFICATION.

## R1. Running a TypeScript benchmark with no new dependencies

- **Decision**: The package script is `"bench": "node bench/bench.mjs"`. `bench.mjs` is plain ESM that
  imports `runnerImport` from `vite` and uses it to load `bench/run.ts`, which in turn imports
  `src/lib/*` (extensionless imports, same as the app). Arguments pass through as
  `npm run bench -- --check`.
- **Rationale**: Vite 8 is already a devDependency, and `runnerImport` (added in Vite 6.1)
  transpiles and resolves TS exactly as the app build does. A prototype loaded the current generator,
  produced 200 scored titles and exited in about 2.6 s on the exFAT dev drive, well inside SC-009's
  10 s. It works on Node 20 (the `engines` floor).
- **Alternatives considered**:
  - `tsx` or `vite-node`: each is a new devDependency, which the request rules out.
  - Node's native type stripping (Node ≥ 22.6/23.6): `src/lib` uses extensionless relative imports,
    which Node's ESM resolver rejects. It also needs Node newer than the `engines` floor.
  - Running the bench as a Vitest file: Vitest output wraps the report, `--check` would need env
    vars, and the exit status would mix test failures with gate failures.

## R2. How slot filling gets articles and number agreement right

- **Decision**: Every subject phrase (the topic, or the keyword in a `{keyword}` template) is
  analysed once by `analyzePhrase()` into `PhraseInfo` (see data-model). Templates use explicit
  slot forms:
  - `{topic}`: the bare core with any leading article removed, for modifier or possessive use
    ("Keto Diet Mistakes", "Your Air Fryers").
  - `{a:topic}`: "a"/"an" by opening sound for a singular countable phrase, the user's own "the" if
    they typed one, and nothing for plural or uncountable phrases.
  - `{the:topic}`: "the" for singular countable or user-typed "the", nothing otherwise.
  - `{Singular|Plural}` agreement tokens (e.g. `{Is|Are}`, `{Does|Do}`, `{It|They}`), resolved
    against the template's subject. Uncountable takes the singular form.

  Leading-verb phrases ("learn piano") render as a gerund phrase ("learning piano") and count as
  uncountable.
- **Rationale**: The current failure ("Does Espresso Machine Really Take") comes from one bare
  `{keyword}` slot used in a position that needs a determiner. Making the determiner a choice the
  template has to state keeps the rule visible in the template text and testable without a PRNG.
- **Alternatives considered**: post-processing finished titles with regex fixes (fragile, and it
  hides the template's intent); singularizing plural topics for modifier slots ("Air Fryer
  Mistakes") was rejected because the scorer's topic-term check matches whole words, so "fryer"
  would fail the "fryers" term and cost clarity and keyword points. Plural topics avoid modifier
  templates instead (R4).

## R3. Detecting number, vowel sound, leading articles and verbs offline

- **Decision**: Use simple rules plus a small documented lexicon in `config.ts` (`GRAMMAR`):
  - **Head noun**: the last word before the first preposition (`for`, `of`, `with`, `in`, `on`, `to`,
    `at`, `from`), or the last word if there is none. "budget meal prep for college students" →
    "prep"; "home espresso for beginners" → "espresso".
  - **Plural**: the head is in the irregular-plural list (people, children, men, women, feet, teeth,
    mice), or it ends in `s` but not in `ss`/`us`/`is`/`ics` and is not in the uncountable list.
  - **Uncountable**: the head is in the mass-noun list (coffee, espresso, finance, chess, music,
    bread, prep, fitness, …, about 40 common hobby, learning and money words), ends in `-ing`
    (gardening, editing), or ends in `-ics`. Leading-verb phrases are also uncountable.
  - **Vowel sound**: the first letter is a/e/i/o/u, except consonant-sound prefixes (`uni`, `use`,
    `usu`, `uti`, `uk`, `eu`, `one`, `once`, `ewe`); also silent-h words (hour, honest, honor, heir,
    herb) and digits read with a vowel (8, 11, 18, 80–89).
  - **Leading article**: a first word of `the`, `a` or `an` is stripped into
    `leadingArticle`.
  - **Leading verb**: the first word is in a short list of unambiguous imperative verbs (learn,
    make, build, start, grow, bake, play, draw, write, lose, train, fix, clean, save, invest,
    speak, sing, edit, knit, sew, study, read, swim, ride, drive, brew, organize, declutter,
    meditate) **and** the phrase has 2 or more words. Gerund rules: drop a final silent `e`; turn
    `ie` into `ying`; double the final consonant from a short list (swim → swimming, plan →
    planning, …).
  - **Long**: 5 or more words, or 35 or more characters. **Post-modified**: contains one of the
    prepositions above after the first word.
- **Rationale**: The spec Assumptions require local rules with a small exception list. These rules
  cover all 16 tricky entries and general topics in the same domains. Every lexicon entry is a
  general English fact, not a benchmark topic.
- **Known limits (accepted)**: normalization lowercases input, so acronyms ("seo") cannot be told
  apart from words. Ambiguous noun/verb first words ("budget", "paint", "plant", "cook", "fish")
  are left off the verb list on purpose. Gerund topics lose the scorer's whole-word match for the
  verb ("learning" vs "learn"). We accept that for grammaticality, and it only affects
  leading-verb topics.

## R4. Keeping 4 ideas per pattern while some templates opt out (FR-002, FR-008, FR-010)

- **Decision**: `Template` gains an optional `avoid: TopicTrait[]`. Before the seeded shuffle, the
  generator drops templates whose `avoid` matches the traits of their subject phrase (the topic,
  or the keyword for `{keyword}` templates). Each pattern grows to **12 templates: 6 topic and 6
  keyword**. A `templates.test.ts` invariant checks that **for every combination of traits**, each
  pool keeps at least 4 compatible templates. With a keyword, this keeps the existing `[kw, topic,
  kw, topic]` plan, so 10 of 20 ideas carry the keyword.
- **No keyword**: a `{keyword}` template is filled with the **full topic phrase**, not
  `mainTerms.join(' ')` as today. The old behaviour produced fragments like "Home Espresso
  Beginners". `hasKeyword` stays false.
- **Rationale**: This is the smallest change that satisfies FR-002's "adapt or not be used". Testing
  every trait combination is what guarantees FR-008 for arbitrary topics (SC-006's 50 varied
  topics).
- **Alternatives considered**: separate template sets per topic kind (the template count grows
  combinatorially); skipping filtering and relying only on slot forms (some phrasings, such as
  modifier use of a post-modified phrase, can't be fixed by an article choice).

## R5. Staying under 60 characters (FR-003)

- **Decision**: `draw()` handles a draft of 60 or more characters like a duplicate on the first
  pass: it redraws the slots, then moves to the next template in the same pool. It remembers the
  shortest over-length draft. If every compatible template in every pool gives 60 or more
  characters, the shortest one is used, which only happens when the topic itself is that long.
  Slot word lists are also trimmed to shorter phrasings.
- **Amendment (Phase 7, T038)**: every pattern now has at least 4 short forms (~22 characters of
  fixed text) so a 37-character topic still fits under 60. So that those forms do not push very
  short topics below the 30-character ideal, a draft under 30 is a soft failure too: it is redrawn
  and the next template tried, and the longest one is remembered. The fallback order is: first
  30–59-character draft, else the longest under-30 draft, else the shortest 60+ draft.
- **Rationale**: This is deterministic (one fixed PRNG order), needs no length table per template,
  and matches the FR-003 wording "only when the topic itself makes a shorter title impossible".
- **Alternatives considered**: a static length budget per template (it breaks as soon as topic
  length varies); truncating titles (ungrammatical).

## R6. Generator identifier in the report header (FR-013a)

- **Decision**: `generator: fnv1a32-<hex>`, computed in `bench.mjs` over the contents of
  `src/lib/{generator,grammar,config,normalize,random,scorer,types}.ts`, sorted by path, with `\r\n`
  normalized to `\n`. It reuses `fnv1a32` from `src/lib/random.ts`. A missing `grammar.ts` (pre-feature)
  is skipped.
- **Rationale**: It is stable across runs of the same code, changes whenever generation or scoring
  code changes, and works without git (for example in tarballs or a dirty tree).
- **Alternatives considered**: git SHA (dirty trees give a misleading id, and it needs git); a
  hand-bumped version constant (easy to forget).

## R7. Benchmark topic set and the baseline figures

- **Decision**: `bench/topics.json` holds these 10 entries:

  | # | Topic | Keyword |
  |---|---|---|
  | 1 | home espresso for beginners | espresso machine |
  | 2 | chess | opening traps |
  | 3 | sourdough bread | — |
  | 4 | budget travel | cheap flights |
  | 5 | home workouts | — |
  | 6 | investing for beginners | index funds |
  | 7 | acoustic guitar | — |
  | 8 | photography for beginners | camera settings |
  | 9 | vegetable gardening | — |
  | 10 | video editing | premiere pro |

  The set mixes singular countable, plural, uncountable, vowel-sound, multi-word and keyword
  cases. It overlaps the tricky list in exactly one entry, on purpose: #1 ("home espresso for
  beginners" + "espresso machine") is also the tricky list's keyword-insertion case, because it is
  the spec's own failing example. The two runs measure different things (scores vs grammar), so the
  overlap does not double-count anything.
- **Finding**: The 10 topics behind the spec's 64.8 figure were never committed. A prototype run of
  this set on the current generator (commit `6fd7a7b`) gives: total **63.305**, curiosity 37.9,
  clarity 93.8, length 91.44, power words 22.3, keyword match 71.075, zero-power-word **129/200**,
  60+ characters **40/200**. As the spec's first Assumption allows, the committed measurement is the
  reference, and the difference from 64.8 must be noted in the change description. The baseline
  is captured by the first implementation task, before any template change.
- **Measured (T013, committed `bench/baseline.json`, generator `fnv1a32-c0f3f58e`)**: the
  committed capture reproduces the prototype exactly: total **63.305** (63.3), curiosity 37.9,
  clarity 93.8, length 91.44, power words 22.3, keyword match 71.075, zero-power-word
  **129/200 (64.5%)**, 60+ characters **40/200 (20.0%)**, and 34 grammar problems on the 320
  tricky-topic titles. Against the spec's quoted figures this is 1.5 points lower on the total
  (63.3 vs 64.8), curiosity +1.9 (37.9 vs 36), power words −5.5 (22.3 vs 27.8), 15 more
  zero-power-word titles (129 vs 114) and 6 fewer 60+ titles (40 vs 46). The committed
  measurement is the reference (spec Assumption 1); this note goes in the change description.
- **Alternatives considered**: trying to reverse-engineer the original set (unknowable; tuning
  topics to match a number would itself target the benchmark).

## R8. Grammar checker design (FR-016a)

- **Decision**: `bench/grammar-check.ts` exports `checkTitle(title, entry): GrammarProblem[]`. It
  uses the **fixture's kind tags** as ground truth, not `src/lib/grammar.ts`'s analysis, so a
  generator bug cannot hide itself. Rules (case-insensitive, on word boundaries):
  1. `wrong-article`: "a"/"an" directly before the topic or keyword core does not match its tagged
     sound. Other "a/an + word" pairs are checked with the vowel-sound rule, which has its own
     tests.
  2. `article-before-plural-or-uncountable`: "a"/"an" directly before a core tagged plural or
     uncountable.
  3. `doubled-word`: the same word twice in a row, or two articles in a row ("a the", "the the").
  4. `number-disagreement`: a plural core followed by a singular verb (is, was, has, does, isn't,
     doesn't, or a template verb ending in -s from the checker's verb list), or preceded by
     this/that/each/every/a/an; a singular or uncountable core followed by are/were/have/do/don't,
     or preceded by these/those/many/several.
  5. `determiner-before-verb-phrase`: for entries tagged `leading-verb`, the raw verb phrase
     ("learn piano") appears after a/an/the/your/my or directly before a noun-like template word
     ("Learn Piano Mistakes").
- **Rationale**: It meets the 4 required error types plus one extra for the "starts with a verb"
  kind. It is deterministic and needs no network. Each problem records topic, title and type.
- **Testing**: `grammar-check.test.ts` feeds at least 2 known-bad titles per error type (e.g.
  "Is a Electric Guitar Worth It?", "Why Sourdough Starters Fails", "a the keto diet") and a set of
  known-good titles that must produce no problems.

## R9. Proving the scorer is untouched (FR-011, SC-008)

- **Decision**: There are two tests:
  1. `templates.test.ts` hashes (`fnv1a32`) the text of `src/lib/scorer.ts` and the JSON of every
     scoring export from `config.ts`. It compares them with constants recorded when the baseline is
     captured.
  2. The baseline capture task also writes `tests/unit/fixtures/scorer-sample.json`, holding the
     200 pre-feature benchmark titles with their full `ScoreBreakdown`. A test re-scores them and
     asserts deep equality.

  Together these cover SC-008 directly.
- **Rationale**: The hash test catches any edit, and the re-score test shows the behaviour is
  identical on real titles.
- **Alternatives considered**: relying on code review alone (Principle V asks for tests).

## R10. Baseline file lifecycle (FR-015, FR-015a)

- **Decision**: `npm run bench -- --write-baseline [--reason "<text>"]` writes `bench/baseline.json`.
  If a baseline already exists, its `current` block moves to `previous` together with the `--reason`,
  which is required in that case. Only the latest previous baseline is kept, which is what FR-015a
  asks for. `--write-baseline` and `--check` together is a usage error (exit 2), so a reset can
  never silently skip the gate. The final change runs `--check` first, then `--write-baseline`.
- **Rationale**: It keeps the reset rule mechanical and auditable inside the committed file.
