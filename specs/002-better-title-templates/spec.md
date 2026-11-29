# Feature Specification: Better Title Templates

**Feature Branch**: `002-better-title-templates`

**Created**: 2026-11-28

**Status**: Draft

**Input**: User description: "Improve the quality of the generated titles ("better title templates"). Today a fixed benchmark of 10 topics x 20 ideas scores an average of 64.8/100: curiosity averages 36, power words 27.8, 114 of 200 titles have zero power words, 46 of 200 are 60 characters or longer, and some titles read badly, for example "How Long Does Espresso Machine Really Take to Master?". Users should get titles they would actually publish: natural grammar, a power word or two where it fits, a real curiosity hook, and under 60 characters. Keep everything users rely on: 20 ideas, exactly 4 per pattern, the five patterns, the same input always giving the same ideas, and the scoring rules exactly as they are. Add a benchmark command that anyone can run to print the numbers above, with a committed baseline, and set targets: average total of at least 75, zero-power-word titles under 20%, titles of 60+ characters under 5%, and no grammar problems on a list of tricky topics (plural topics, topics starting with a vowel sound, long multi-word topics)."

## Clarifications

### Session 2026-11-28

- Q: How should the benchmark decide, with no human involved, that a generated title has a grammar problem? → A: A local, deterministic rule checker scans every tricky-topic title for named error types, plus a small set of hand-approved expected titles per category in the unit tests.
- Q: Which topics should go on the committed tricky-topic list? → A: 15 topics drawn from the spec's own examples (3 plural, 5 vowel-sound incl. consonant-sound exceptions, 3 uncountable, 2 long multi-word, 2 starting with an article or verb) plus one keyword-insertion case, each tagged with its kind.
- Q: What form should the benchmark's printed report and the committed baseline take? → A: A Markdown report (header; metrics table with Baseline · Current · Δ · Target · Status; grammar section listing each problem) printed to the terminal, and a committed JSON baseline at full precision.
- Q: When the benchmark runs as a merge check, which results should make it fail? → A: Fail if the average total or any of the five sub-score averages is below baseline, or any tricky-topic grammar problem is found; SC-001–SC-003 targets are reported only and never cause failure.
- Q: Once this feature is done, should the committed baseline be replaced with the new, improved results? → A: Yes. In the feature's final change, regenerate the baseline from the improved generator and keep the pre-feature figures in the same file as the previous baseline.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Get titles worth publishing as written (Priority: P1)

A creator enters a topic (and optionally a keyword) and gets 20 ideas, as today. The difference is that the ideas read like titles a real channel would publish: grammatical, with correct articles and singular/plural agreement, usually under 60 characters, usually carrying one or two power words, and with a genuine curiosity hook (an open question, a specific number, a contrast, a promised outcome, or a curiosity-gap phrase) instead of a flat statement.

**Why this priority**: This is the whole point of the feature. Creators only use titles they would be comfortable publishing; an awkward or overlong title is worthless whatever its score.

**Independent Test**: Generate ideas for a handful of everyday topics and for every topic on the tricky-topic list; read every title and confirm none contains broken grammar, and that the benchmark targets in Success Criteria are met.

**Acceptance Scenarios**:

1. **Given** the topic "espresso machine", **When** the creator generates ideas, **Then** no title contains phrasing like "Does Espresso Machine Really Take" — the topic is used with a correct article or rephrased so the sentence is grammatical (e.g. "How Long Does an Espresso Machine Really Take to Master?").
2. **Given** a plural topic such as "sourdough starters", **When** ideas are generated, **Then** every verb and determiner that refers to the topic agrees with the plural (e.g. "Why Sourdough Starters Fail", never "Why Sourdough Starters Fails" or "a Sourdough Starters").
3. **Given** a topic starting with a vowel sound such as "electric guitar" or "hour-long workout", **When** ideas are generated, **Then** any indefinite article before the topic is "an" when the sound is a vowel and "a" otherwise (e.g. "an Electric Guitar", "a Ukulele").
4. **Given** a long multi-word topic such as "budget meal prep for college students", **When** ideas are generated, **Then** every title is grammatical, and titles stay under 60 characters wherever a grammatical title of that length is possible for that topic.
5. **Given** any topic, **When** ideas are generated, **Then** there are still exactly 20 unique ideas, exactly 4 of each of the five patterns, each labelled with its pattern.

---

### User Story 2 - Measure title quality with one command (Priority: P1)

A contributor (or anyone who cloned the project) runs a single documented command and gets a printed report for the fixed benchmark of 10 topics x 20 ideas: the average total score, the average of each of the five sub-scores, how many and what share of titles have zero power words, how many and what share are 60 characters or longer, and whether the grammar check on the tricky-topic list passes. They can compare it against a committed baseline to see whether a change made titles better or worse.

**Why this priority**: Without a repeatable measurement, "better titles" cannot be verified and future changes can silently regress quality. The project constitution requires this benchmark and baseline before any generation change can be merged.

**Independent Test**: On a clean checkout, run the documented command twice and confirm it prints the full report, that both runs print identical numbers, and that the "previous baseline" figures in the committed baseline file match the report produced by the generator as it was before this feature.

**Acceptance Scenarios**:

1. **Given** a clean checkout with dependencies installed, **When** the contributor runs the benchmark command, **Then** it prints: average total, average curiosity, clarity, length, power words and keyword match, the count and percentage of zero-power-word titles, the count and percentage of titles of 60+ characters, and the tricky-topic grammar result, all without network access.
2. **Given** the benchmark has been run, **When** the contributor looks at the output, **Then** each figure is shown next to the committed baseline value and its difference, and each target from Success Criteria is marked as met or not met.
3. **Given** the benchmark is run twice on the same code, **When** the outputs are compared, **Then** they are identical.
4. **Given** the generator as it existed before this feature, **When** the benchmark is run against it, **Then** the results are the pre-feature baseline (recorded as the "previous baseline" after FR-015a's reset). The feature description quotes 64.8 total, curiosity 36, power words 27.8, 114/200 zero-power-word and 46/200 60+-character titles, measured on an uncommitted topic set; per the first Assumption, the committed measurement is the reference and any difference is noted in the change description.
5. **Given** a change that lowers the average total below the committed baseline, **When** the benchmark is run, **Then** the output makes the regression obvious and the merge check fails, naming the regressed metric.
6. **Given** a change that raises the average total but lowers one sub-score average (e.g. curiosity) below its baseline, **When** the merge check is run, **Then** it fails and names that sub-score.
7. **Given** a change that keeps every average at or above baseline and has no grammar problems but misses an SC-001 to SC-003 target, **When** the merge check is run, **Then** it passes and the report shows that target as "not met".

---

### User Story 3 - Trust that nothing else changed (Priority: P2)

A returning creator uses the tool exactly as before: same inputs, same controls, same pattern filters, same sorting, same CSV columns, same score explanations, same scoring rules. The only thing they notice is that the titles are better.

**Why this priority**: Creators rely on the tool's structure and on scores meaning the same thing over time. Improving titles by changing how they are scored would make the scores dishonest.

**Independent Test**: Run the existing test suite (scoring, export, sorting, filtering, determinism, accessibility) and confirm it passes unchanged except for tests that assert specific generated title text; confirm the scoring rules, weights, thresholds and word lists are byte-for-byte unchanged.

**Acceptance Scenarios**:

1. **Given** any title, **When** it is scored after this feature, **Then** it receives exactly the same sub-scores and total it would have received before this feature.
2. **Given** the same topic and keyword entered twice (including across reloads and devices), **When** ideas are generated, **Then** the 20 titles, their order and their scores are identical each time.
3. **Given** the five patterns (Outcome + Constraint, Mistake + Fix, Number + Method, Versus, Question), **When** ideas are generated, **Then** each title genuinely fits the pattern it is labelled with.

---

### Edge Cases

- **Plural topics** ("air fryers", "houseplants", "sourdough starters"): verbs, pronouns and determiners agree; no "a"/"an" before a plural.
- **Vowel-sound topics** ("electric guitar", "online course", "hour-long workout", and consonant-sound exceptions such as "ukulele" or "one-pot meals"): article chosen by sound, not just by first letter.
- **Long multi-word topics** (e.g. 5+ words or 35+ characters): titles stay grammatical; the generator prefers shorter phrasings so the result stays under 60 characters, and only exceeds 60 when the topic itself makes a shorter grammatical title impossible.
- **Topic already containing an article or a verb-like word** ("the keto diet", "learn piano"): no doubled articles ("a the keto diet") and no broken constructions.
- **Mass/uncountable topics** ("coffee", "home espresso", "personal finance"): no "a coffee"/"an home espresso" where English would use no article.
- **Topic that is itself near or over 60 characters**: generation still returns 20 grammatical ideas with exactly 4 per pattern; long titles are acceptable here and are not counted as grammar failures.
- **Keyword provided**: at least half of the ideas still include the keyword (existing rule), and inserting the keyword must not break grammar.
- **Duplicates**: improved templates must still yield 20 unique titles for short, repetitive or single-word topics.
- **Power-word stuffing**: titles should carry one or two power words where natural, not three or more (the existing scoring already penalizes stuffing).

## Requirements *(mandatory)*

### Functional Requirements

**Title quality**

- **FR-001**: Every generated title MUST be grammatical English: correct indefinite articles chosen by the topic's opening sound, no article before plural or uncountable topics where English uses none, no doubled articles, and correct singular/plural agreement between the topic and the surrounding words.
- **FR-002**: Any template that cannot produce a grammatical title for a given kind of topic (e.g. a template that only works for singular nouns) MUST either adapt its wording to the topic or not be used for that topic.
- **FR-003**: Generated titles MUST be under 60 characters wherever the pattern allows; a title MAY reach 60 or more characters only when the topic itself makes a shorter grammatical title impossible.
- **FR-004**: Most generated titles MUST include one or two power words from the existing documented power-word list, used where they read naturally; titles MUST NOT be stuffed with three or more power words as a way to raise scores.
- **FR-005**: Most generated titles MUST include at least one real curiosity hook as defined by the existing curiosity checks (open question or why/how hook, specific number, contrast, promised outcome, or curiosity-gap phrase), and the hook MUST make sense for the topic. "Most" is guaranteed by construction: every template's fixed wording passes at least 2 of the 5 curiosity checks (contracts/template-syntax.md § Authoring checklist, enforced by tests), and the benchmark tracks it through average curiosity (SC-005).
- **FR-006**: Each title MUST genuinely fit its labelled pattern (Outcome + Constraint, Mistake + Fix, Number + Method, Versus, Question).
- **FR-007**: Quality improvements MUST apply to topics in general; generation MUST NOT special-case the benchmark topics or the tricky-topic list.

**Preserved behavior**

- **FR-008**: Each generation MUST still return exactly 20 unique ideas, exactly 4 per pattern, using the same five patterns and labels.
- **FR-009**: Generation MUST remain deterministic: the same normalized topic and keyword MUST always produce the same 20 titles, in the same order, with the same scores. (The titles themselves will differ from those produced before this feature.)
- **FR-010**: When a keyword is provided, at least half of the ideas MUST still include it.
- **FR-011**: The scoring rules, sub-score definitions, weights, thresholds and word lists (power words, curiosity-gap phrases, filler words, jargon, stopwords) MUST remain exactly as they are; this feature MUST NOT modify the scorer.
- **FR-012**: All other user-facing behavior (inputs, sorting, filtering, copying, CSV export format, score explanations, optional AI polish, offline operation, accessibility, response time) MUST remain unchanged.

**Benchmark**

- **FR-013**: The project MUST provide a single documented command that runs the fixed benchmark of 10 topics x 20 ideas (200 titles) and prints: the average total score; the average of each sub-score (curiosity, clarity, length, power words, keyword match); the count and percentage of titles with zero power words; and the count and percentage of titles of 60 or more characters.
- **FR-013a**: The report MUST be printed as Markdown that can be pasted unchanged into a change description, in this order:
  1. **Header**: number of topics, number of titles, and an identifier for the generator version being measured. It MUST NOT contain timestamps or anything else that changes between runs of the same code.
  2. **Metrics table** with the columns *Metric · Baseline · Current · Δ · Target · Status*. Rows: average total, average curiosity, average clarity, average length, average power words, average keyword match, zero-power-word titles (count and %), titles of 60+ characters (count and %). Status is "met", "not met" or "—" (no target). Averages, percentages and Δ are shown to 1 decimal place.
  3. **Grammar (tricky topics) section**: the total problem count, then either "none" or one line per problem giving the topic, the title and the error type (FR-016a).
- **FR-014**: The benchmark topics (and any keywords used with them) MUST be a fixed, committed list; the benchmark MUST run offline, with no API key, and MUST produce identical output on every run of the same code.
- **FR-015**: A baseline of the benchmark results for the generator as it was before this feature MUST be committed as a JSON file holding every metric from FR-013 at full (unrounded) precision. The benchmark output MUST show each current figure alongside the baseline and the difference. Comparisons against the baseline (FR-018) MUST use the full-precision values, not the rounded figures in the report.
- **FR-015a**: During development of this feature the committed baseline is the pre-feature measurement. In the feature's final change, the merge check MUST first be run (and pass) against that pre-feature baseline. The baseline file MUST then be regenerated from the improved generator, and the pre-feature figures kept in the same file as a clearly labelled "previous baseline" with the reason for the reset. From then on the merge check compares against the new baseline. Any later reset MUST follow the same rule: run the check against the old baseline first, keep the old figures as the previous baseline, and record the reason.
- **FR-016**: The benchmark MUST also check a fixed, committed list of tricky topics — at minimum plural topics, topics starting with a vowel sound (including consonant-sound exceptions such as "u" pronounced "you"), uncountable topics, and long multi-word topics — and report the number of grammar problems found and which titles have them. The committed list MUST contain exactly these entries, each tagged with its grammatical kind(s) so the rule checker knows which rules apply:
  - *Plural*: "air fryers", "houseplants", "sourdough starters"
  - *Vowel sound (incl. consonant-sound exceptions)*: "electric guitar", "online course", "hour-long workout" (vowel sound, silent h), "ukulele" (consonant sound, takes "a"), "one-pot meals" (consonant sound, plural)
  - *Uncountable*: "coffee", "home espresso", "personal finance"
  - *Long multi-word*: "budget meal prep for college students", "beginner watercolor painting techniques" (also plural)
  - *Starts with an article or verb*: "the keto diet", "learn piano"
  - *Keyword insertion*: topic "home espresso for beginners" with keyword "espresso machine"
  This makes 16 entries, so 320 checked titles. Changing the list later needs a reason recorded in the change description.
- **FR-016a**: Grammar problems MUST be detected automatically by a local, deterministic rule checker (no network, no third-party grammar service) that runs on every title generated for the tricky-topic list. It MUST flag at least these error types: (1) wrong indefinite article for the topic's opening sound ("a electric guitar", "an ukulele"); (2) an indefinite article before a plural or uncountable topic ("a sourdough starters", "a coffee"); (3) doubled words or articles ("a the keto diet", "the the"); (4) number disagreement between the topic and the template's own verbs or determiners ("Sourdough Starters Fails", "this houseplants"). Each flagged problem MUST record the title, the topic and the error type.
- **FR-017**: The benchmark output MUST mark each target in Success Criteria SC-001 to SC-004 as met or not met, in the Status column of the metrics table (SC-001 to SC-003) and in the grammar section (SC-004).
- **FR-018**: The benchmark MUST be usable as a merge check: it MUST be possible to run it so that it reports failure (a non-success exit status) when any of the following is true: (a) the average total score is lower than the committed baseline; (b) any of the five sub-score averages (curiosity, clarity, length, power words, keyword match) is lower than its committed baseline value; (c) the tricky-topic grammar check finds any problem. Comparisons use full-precision values (FR-015); a value equal to the baseline passes. The SC-001 to SC-003 targets are reported as met/not met but MUST NOT on their own cause the merge check to fail. When it fails, the output MUST name each failing condition.
- **FR-019**: The automated test suite MUST include grammar cases for singular, plural, vowel-sound and multi-word topics, each checked against expected natural output: a small set of hand-approved expected titles per category, alongside the rule checker from FR-016a. The rule checker MUST itself be tested with known-bad titles for each error type so it is shown to catch them.
- **FR-020**: When this feature is delivered, the change description MUST include the benchmark output before and after.

### Key Entities

- **Benchmark Topic Set**: The fixed, committed list of 10 topics (with optional keywords) used to generate 200 titles for measurement. Changes to it require a recorded, constitution-level reason.
- **Tricky Topic List**: The fixed, committed list of 16 entries in FR-016 (15 topics plus one topic+keyword case). Each entry has a topic, an optional keyword, and kind tags (singular/plural/uncountable, vowel-sound/consonant-sound, long, leading article/verb) that tell the rule checker which rules apply.
- **Benchmark Report**: The Markdown result of one benchmark run (layout in FR-013a): average total, five sub-score averages, zero-power-word count and share, 60+-character count and share, grammar problem count and list (topic, title, error type), comparison with baseline, and target status.
- **Baseline**: A committed JSON file holding the full-precision metrics of the current reference generator (the reference point that generation changes must not fall below), plus the "previous baseline" figures and the reason for the last reset (FR-015a). Before this feature's final change it holds the pre-feature measurement; afterwards it holds this feature's results, with the pre-feature figures as the previous baseline.
- **Title Template**: A reusable phrasing for one pattern into which the topic (and optionally keyword) is inserted; it must produce grammatical titles for the kinds of topics it accepts.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The benchmark average total score is at least 75/100 (baseline: see bench/baseline.json).
- **SC-002**: Fewer than 20% of benchmark titles (fewer than 40 of 200) contain zero power words (baseline: see bench/baseline.json).
- **SC-003**: Fewer than 5% of benchmark titles (fewer than 10 of 200) are 60 characters or longer (baseline: see bench/baseline.json).
- **SC-004**: Zero grammar problems across all titles generated for the tricky-topic list.
- **SC-005**: Average curiosity and average power-word sub-scores are both higher than baseline (baseline: see bench/baseline.json), and no sub-score average falls below its baseline value.
- **SC-006**: 100% of generated sets — for the benchmark topics, the tricky topics, and a set of at least 50 varied topics — contain exactly 20 unique ideas with exactly 4 per pattern.
- **SC-007**: Repeating the same input 100 times yields identical titles, order and scores 100% of the time.
- **SC-008**: Scoring any title gives the same result before and after this feature, for 100% of titles in the existing test suite and the baseline benchmark titles.
- **SC-009**: Anyone with a fresh checkout can run the benchmark with one documented command and get the full report in under 10 seconds.
- **SC-010**: In a read-through of 40 randomly chosen generated titles across varied topics, a reviewer would publish (with at most a minor wording tweak) at least 30 of them.

## Assumptions

- The figures in the feature description (64.8 average, curiosity 36, power words 27.8, 114/200 zero-power-word, 46/200 at 60+ characters) were measured with the 10-topic set that will become the committed benchmark; if the committed baseline differs slightly, the committed measurement is the reference and the difference is noted in the change description.
- Because the templates change, the specific titles produced for a given input will differ from those produced before this feature; "the same input always giving the same ideas" means determinism within the new version, not identical titles to the old version.
- A "grammar problem" means a wrong or missing/extra article, singular/plural disagreement, a doubled word or article, or a sentence that is not grammatical English; it is detected by the rule checker in FR-016a on the tricky-topic list and by expected-output tests (FR-019), not by subjective style review. Problems the rules cannot see (e.g. an awkward but grammatical phrasing) are covered by the SC-010 read-through, not by SC-004.
- Uncountable topics are included in the tricky-topic list even though the request did not name them, because they are a common source of wrong articles.
- Treating a topic as plural, uncountable or vowel-sound is done by simple local rules (with a small documented list of exceptions), not by any online service, so the tool stays offline and deterministic.
- "Under 60 characters" uses the same character count the scorer and the UI already use.
- The benchmark is a developer/contributor tool run from the project folder; it is not part of the creator-facing interface.
- Optional AI polish is out of scope; its behavior is unchanged and it is not included in the benchmark.
- Titles remain English-only.
