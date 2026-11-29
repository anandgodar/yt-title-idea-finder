# Feature Specification: Better Title Templates

**Feature Branch**: `002-better-title-templates`

**Created**: 2026-11-28

**Status**: Draft

**Input**: User description: "Improve the quality of the generated titles ("better title templates"). Today a fixed benchmark of 10 topics x 20 ideas scores an average of 64.8/100: curiosity averages 36, power words 27.8, 114 of 200 titles have zero power words, 46 of 200 are 60 characters or longer, and some titles read badly, for example "How Long Does Espresso Machine Really Take to Master?". Users should get titles they would actually publish: natural grammar, a power word or two where it fits, a real curiosity hook, and under 60 characters. Keep everything users rely on: 20 ideas, exactly 4 per pattern, the five patterns, the same input always giving the same ideas, and the scoring rules exactly as they are. Add a benchmark command that anyone can run to print the numbers above, with a committed baseline, and set targets: average total of at least 75, zero-power-word titles under 20%, titles of 60+ characters under 5%, and no grammar problems on a list of tricky topics (plural topics, topics starting with a vowel sound, long multi-word topics)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Get titles worth publishing as written (Priority: P1)

A creator enters a topic (and optionally a keyword) and gets 20 ideas, as today. The difference is that the ideas read like titles a real channel would publish: grammatical, with correct articles and singular/plural agreement, usually under 60 characters, usually carrying one or two power words, and with a genuine curiosity hook (an open question, a specific number, a contrast, a promised outcome, or a curiosity-gap phrase) instead of a flat statement.

**Why this priority**: This is the whole point of the feature. Creators only use titles they would be comfortable publishing; an awkward or overlong title is worthless whatever its score.

**Independent Test**: Generate ideas for a handful of everyday topics and for every topic on the tricky-topic list; read every title and confirm none contains broken grammar, and that the benchmark targets in Success Criteria are met.

**Acceptance Scenarios**:

1. **Given** the topic "espresso machine", **When** the creator generates ideas, **Then** no title contains phrasing like "Does Espresso Machine Really Take" — the topic is used with a correct article or rephrased so the sentence is grammatical (e.g. "How Long Does an Espresso Machine Really Take to Master?").
2. **Given** a plural topic such as "sourdough starters", **When** ideas are generated, **Then** every verb and determiner that refers to the topic agrees with the plural (e.g. "Why Sourdough Starters Fail", never "Why Sourdough Starters Fails" or "a Sourdough Starters").
3. **Given** a topic starting with a vowel sound such as "electric guitar" or "hour-long workouts", **When** ideas are generated, **Then** any indefinite article before the topic is "an" when the sound is a vowel and "a" otherwise (e.g. "an Electric Guitar", "a Ukulele").
4. **Given** a long multi-word topic such as "budget meal prep for college students", **When** ideas are generated, **Then** every title is grammatical, and titles stay under 60 characters wherever a grammatical title of that length is possible for that topic.
5. **Given** any topic, **When** ideas are generated, **Then** there are still exactly 20 unique ideas, exactly 4 of each of the five patterns, each labelled with its pattern.

---

### User Story 2 - Measure title quality with one command (Priority: P1)

A contributor (or anyone who cloned the project) runs a single documented command and gets a printed report for the fixed benchmark of 10 topics x 20 ideas: the average total score, the average of each of the five sub-scores, how many and what share of titles have zero power words, how many and what share are 60 characters or longer, and whether the grammar check on the tricky-topic list passes. They can compare it against a committed baseline to see whether a change made titles better or worse.

**Why this priority**: Without a repeatable measurement, "better titles" cannot be verified and future changes can silently regress quality. The project constitution requires this benchmark and baseline before any generation change can be merged.

**Independent Test**: On a clean checkout, run the documented command twice and confirm it prints the full report, that both runs print identical numbers, and that the committed baseline file matches the report produced by the generator as it was before this feature.

**Acceptance Scenarios**:

1. **Given** a clean checkout with dependencies installed, **When** the contributor runs the benchmark command, **Then** it prints: average total, average curiosity, clarity, length, power words and keyword match, the count and percentage of zero-power-word titles, the count and percentage of titles of 60+ characters, and the tricky-topic grammar result, all without network access.
2. **Given** the benchmark has been run, **When** the contributor looks at the output, **Then** each figure is shown next to the committed baseline value and its difference, and each target from Success Criteria is marked as met or not met.
3. **Given** the benchmark is run twice on the same code, **When** the outputs are compared, **Then** they are identical.
4. **Given** the generator as it existed before this feature, **When** the benchmark is run against it, **Then** the results are the committed baseline (expected to match the figures in the feature description: average total 64.8, curiosity 36, power words 27.8, 114/200 zero-power-word titles, 46/200 titles of 60+ characters).
5. **Given** a change that lowers the average total below the committed baseline, **When** the benchmark is run, **Then** the output makes the regression obvious (and the process for checking it before merge can fail on it).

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
- **FR-005**: Most generated titles MUST include at least one real curiosity hook as defined by the existing curiosity checks (open question or why/how hook, specific number, contrast, promised outcome, or curiosity-gap phrase), and the hook MUST make sense for the topic.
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
- **FR-014**: The benchmark topics (and any keywords used with them) MUST be a fixed, committed list; the benchmark MUST run offline, with no API key, and MUST produce identical output on every run of the same code.
- **FR-015**: A baseline of the benchmark results for the generator as it was before this feature MUST be committed, and the benchmark output MUST show each current figure alongside the baseline and the difference.
- **FR-016**: The benchmark MUST also check a fixed, committed list of tricky topics — at minimum plural topics, topics starting with a vowel sound (including consonant-sound exceptions such as "u" pronounced "you"), uncountable topics, and long multi-word topics — and report the number of grammar problems found and which titles have them.
- **FR-017**: The benchmark output MUST mark each target in Success Criteria SC-001 to SC-004 as met or not met.
- **FR-018**: The benchmark MUST be usable as a merge check: it MUST be possible to run it so that it reports failure when the average total score is lower than the committed baseline or the tricky-topic grammar check finds any problem.
- **FR-019**: The automated test suite MUST include grammar cases for singular, plural, vowel-sound and multi-word topics, each checked against expected natural output.
- **FR-020**: When this feature is delivered, the change description MUST include the benchmark output before and after.

### Key Entities

- **Benchmark Topic Set**: The fixed, committed list of 10 topics (with optional keywords) used to generate 200 titles for measurement. Changes to it require a recorded, constitution-level reason.
- **Tricky Topic List**: A fixed, committed list of topics chosen to expose grammar problems (plural, vowel-sound, uncountable, long multi-word), each with the grammar rules its titles must satisfy.
- **Benchmark Report**: The printed result of one benchmark run: average total, five sub-score averages, zero-power-word count and share, 60+-character count and share, grammar problem count and list, comparison with baseline, and target status.
- **Baseline**: The committed Benchmark Report produced by the generator before this feature; the reference point that future generation changes must not fall below.
- **Title Template**: A reusable phrasing for one pattern into which the topic (and optionally keyword) is inserted; it must produce grammatical titles for the kinds of topics it accepts.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The benchmark average total score is at least 75/100 (baseline: 64.8).
- **SC-002**: Fewer than 20% of benchmark titles (fewer than 40 of 200) contain zero power words (baseline: 114 of 200, 57%).
- **SC-003**: Fewer than 5% of benchmark titles (fewer than 10 of 200) are 60 characters or longer (baseline: 46 of 200, 23%).
- **SC-004**: Zero grammar problems across all titles generated for the tricky-topic list.
- **SC-005**: Average curiosity and average power-word sub-scores are both higher than baseline (baseline: 36 and 27.8), and no sub-score average falls below its baseline value.
- **SC-006**: 100% of generated sets — for the benchmark topics, the tricky topics, and a set of at least 50 varied topics — contain exactly 20 unique ideas with exactly 4 per pattern.
- **SC-007**: Repeating the same input 100 times yields identical titles, order and scores 100% of the time.
- **SC-008**: Scoring any title gives the same result before and after this feature, for 100% of titles in the existing test suite and the baseline benchmark titles.
- **SC-009**: Anyone with a fresh checkout can run the benchmark with one documented command and get the full report in under 10 seconds.
- **SC-010**: In a read-through of 40 randomly chosen generated titles across varied topics, a reviewer would publish (with at most a minor wording tweak) at least 30 of them.

## Assumptions

- The figures in the feature description (64.8 average, curiosity 36, power words 27.8, 114/200 zero-power-word, 46/200 at 60+ characters) were measured with the 10-topic set that will become the committed benchmark; if the committed baseline differs slightly, the committed measurement is the reference and the difference is noted in the change description.
- Because the templates change, the specific titles produced for a given input will differ from those produced before this feature; "the same input always giving the same ideas" means determinism within the new version, not identical titles to the old version.
- A "grammar problem" means a wrong or missing/extra article, singular/plural disagreement, a doubled word or article, or a sentence that is not grammatical English; it is detected by explicit rules for the tricky-topic list and by expected-output tests, not by subjective style review.
- Uncountable topics are included in the tricky-topic list even though the request did not name them, because they are a common source of wrong articles.
- Treating a topic as plural, uncountable or vowel-sound is done by simple local rules (with a small documented list of exceptions), not by any online service, so the tool stays offline and deterministic.
- "Under 60 characters" uses the same character count the scorer and the UI already use.
- The benchmark is a developer/contributor tool run from the project folder; it is not part of the creator-facing interface.
- Optional AI polish is out of scope; its behavior is unchanged and it is not included in the benchmark.
- Titles remain English-only.
