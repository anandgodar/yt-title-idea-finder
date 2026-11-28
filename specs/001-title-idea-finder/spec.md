# Feature Specification: YouTube Title Idea Finder

**Feature Branch**: `001-title-idea-finder`

**Created**: 2026-11-28

**Status**: Draft

**Input**: User description: "Build \"YouTube Title Idea Finder\". A creator types a topic or niche (for example \"home espresso for beginners\") and optionally a target keyword, then clicks Generate and gets 20 YouTube title ideas. Each idea is labelled with one title pattern: outcome + constraint (\"Make Café-Quality Espresso at Home for Under $200\"), mistake + fix, number + method, versus, or question. Each idea gets an overall score from 0 to 100 built from five visible sub-scores: curiosity, clarity, length (ideal is under 60 characters; show the character count), power words, and keyword match. The user can sort by score, filter by pattern, expand a title to see why it scored the way it did, copy a single title to the clipboard, and export all 20 ideas as a CSV file (title, pattern, characters, each sub-score, total). The same input always gives the same 20 ideas. An optional \"AI polish\" toggle can rewrite ideas with an LLM when an API key is configured; without a key the toggle is disabled with a short explanation, and everything else still works. There are no user accounts and no data is stored on a server."

## Clarifications

### Session 2026-11-28

- Q: How should the curiosity sub-score (0–100) be calculated? → A: Five equal checks worth 20 points each — open question/"why/how" hook, specific number, contrast, promised outcome/benefit, curiosity-gap phrase from a fixed list.
- Q: How should the clarity sub-score (0–100) be calculated? → A: Five equal checks worth 20 points each — no filler words (fixed list), no unexplained jargon/acronyms (fixed list), 12 words or fewer, topic's main terms present, no shouting (≤1 ALL-CAPS word, no "!!"/"??").
- Q: How should the number of power words found convert into the power-words sub-score? → A: Sweet spot with stuffing penalty — 0 → 0, 1 → 60, 2 → 100, 3 → 90, 4+ → 70 (distinct matches, case-insensitive, multi-word phrases count once).
- Q: What exact format should the exported CSV file use? → A: UTF-8 with BOM, comma-separated, RFC 4180 quoting, CRLF line endings, headers `Title,Pattern,Characters,Curiosity,Clarity,Length,Power Words,Keyword Match,Total`, whole-number scores, pattern as display label.
- Q: Which language-model provider should the optional AI polish call? → A: Anthropic Claude only — `VITE_ANTHROPIC_API_KEY` plus optional `VITE_ANTHROPIC_MODEL` with a small, fast default model.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Generate 20 scored title ideas from a topic (Priority: P1)

A creator planning a video types a topic or niche (e.g. "home espresso for beginners"), optionally adds a target keyword (e.g. "espresso machine"), and clicks Generate. They immediately see 20 distinct title ideas. Each idea shows its pattern label, its character count, an overall score from 0 to 100, and the five sub-scores (curiosity, clarity, length, power words, keyword match).

**Why this priority**: This is the product. Without generated, scored ideas nothing else (sorting, filtering, exporting) has any value. On its own it already gives a creator a usable shortlist.

**Independent Test**: Enter a topic, click Generate, and confirm 20 unique ideas appear, each with a pattern label, character count, total score, and five sub-scores. Repeat with the same input and confirm the result is identical.

**Acceptance Scenarios**:

1. **Given** the topic field contains "home espresso for beginners" and the keyword field is empty, **When** the creator clicks Generate, **Then** exactly 20 unique title ideas are shown, each labelled with exactly one of the five patterns, and each shows a character count, a total score (0–100), and five sub-scores (each 0–100).
2. **Given** the creator has generated ideas for a topic and keyword, **When** they click Generate again with the same topic and keyword (including after reloading the page or on another device), **Then** the same 20 titles appear in the same order with the same scores.
3. **Given** the topic field is empty or contains only spaces, **When** the creator tries to generate, **Then** no ideas are generated and a short message asks them to enter a topic.
4. **Given** a target keyword is provided, **When** ideas are generated, **Then** ideas that contain the keyword score higher on keyword match than otherwise-similar ideas that do not.
5. **Given** a title of 60 characters or more, **When** it is displayed, **Then** its character count is visibly marked as over the recommended length and its length sub-score is reduced.

---

### User Story 2 - Understand why a title scored the way it did (Priority: P1)

The creator expands any idea to see a breakdown: for each of the five sub-scores, the value, the rule that produced it in plain language, and the concrete evidence from the title (e.g. "52 characters — within the ideal 30–59 range", "Power words found: Café-Quality, Under", "Keyword 'espresso machine' not found").

**Why this priority**: Scores without explanation are not trustworthy and do not teach the creator how to write better titles. Transparent scoring is a core project principle.

**Independent Test**: Generate ideas, expand one, and confirm all five sub-scores are listed with a value, a rule description, and evidence drawn from that specific title; confirm the shown total can be reproduced from the sub-scores using the documented weighting.

**Acceptance Scenarios**:

1. **Given** a generated list, **When** the creator expands an idea, **Then** a panel shows each of the five sub-scores with its value, the rule in plain language, and title-specific evidence.
2. **Given** an expanded idea, **When** the creator collapses it or expands another idea, **Then** the panel closes (or the other opens) without changing the list order, filter, or scores.
3. **Given** an idea in which no power words were found, **When** it is expanded, **Then** the power words evidence states that none were found and gives an example of what would count.

---

### User Story 3 - Sort, filter, and copy titles (Priority: P2)

The creator narrows down the 20 ideas: sorts by total score (highest first, or lowest first), filters to one pattern (e.g. only "question" titles), and copies the title they like to the clipboard with one action, receiving confirmation that it was copied.

**Why this priority**: These turn a list into a decision tool and get the chosen title into the creator's upload workflow, but generation and scoring already deliver value without them.

**Independent Test**: Generate ideas, sort by score and confirm descending order, filter by a pattern and confirm only that pattern shows with a visible count, copy a title and paste it elsewhere to confirm the exact text.

**Acceptance Scenarios**:

1. **Given** a generated list, **When** the creator sorts by score high-to-low, **Then** ideas are ordered by total score descending, with ties kept in their original generated order.
2. **Given** a generated list, **When** the creator filters by "versus", **Then** only versus ideas are shown, and the interface shows how many ideas match; choosing "All patterns" restores all 20.
3. **Given** a filter and a sort are both active, **When** the creator changes one, **Then** the other remains applied.
4. **Given** any shown idea, **When** the creator activates its Copy action, **Then** the exact title text is placed on the clipboard and a brief "Copied" confirmation appears (and is announced to assistive technology).
5. **Given** the browser blocks clipboard access, **When** the creator activates Copy, **Then** they see a message explaining the copy failed and the title text is selectable so they can copy it manually.

---

### User Story 4 - Export all ideas as a CSV file (Priority: P2)

The creator exports all 20 ideas to a CSV file to keep, share with an editor, or compare in a spreadsheet. The file contains one row per idea with columns: Title, Pattern, Characters, Curiosity, Clarity, Length, Power Words, Keyword Match, Total.

**Why this priority**: Valuable for creators who plan in spreadsheets, but secondary to finding a good title in the app.

**Independent Test**: Generate ideas, apply a filter, export, open the file in a spreadsheet application, and confirm a header row plus 20 rows with correct values, correct special characters (e.g. "é", "$", quotes, commas), and that the filter did not reduce the row count.

**Acceptance Scenarios**:

1. **Given** a generated list, **When** the creator clicks Export CSV, **Then** a file downloads containing a header row and exactly 20 data rows with the columns Title, Pattern, Characters, Curiosity, Clarity, Length, Power Words, Keyword Match, Total.
2. **Given** a filter is active, **When** the creator exports, **Then** all 20 ideas are still included, in the currently selected sort order.
3. **Given** a title containing commas, quotation marks, or accented characters, **When** the file is opened in a common spreadsheet application, **Then** the title appears intact in a single cell.
4. **Given** no ideas have been generated yet, **When** the creator views the page, **Then** the Export action is unavailable.

---

### User Story 5 - Optional AI polish (Priority: P3)

A creator who has configured their own language-model API key can switch on "AI polish" to have each idea's wording refined by a language model. Polished titles keep their pattern label and are re-scored with the same transparent scoring rules. A creator without a key sees the toggle disabled with a short explanation (e.g. "AI polish needs an API key configured locally. Everything else works without it.").

**Why this priority**: A nice enhancement for some users; the core product must be fully useful without it.

**Independent Test**: With no key configured, confirm the toggle is disabled, the explanation is visible, and every other feature works offline. With a key configured, enable polish, generate, and confirm titles are rewritten, still labelled, re-scored, and that turning polish off restores the original deterministic ideas.

**Acceptance Scenarios**:

1. **Given** no API key is configured, **When** the creator views the page, **Then** the AI polish toggle is disabled and a short explanation of why is shown next to it; generation, scoring, sorting, filtering, copying, and export all work.
2. **Given** a key is configured, **When** the creator views the page, **Then** AI polish is available but off by default.
3. **Given** a key is configured and AI polish is on, **When** the creator generates, **Then** each idea is shown in its polished wording, keeps its pattern label, and is scored by the same rule-based scorer, and each polished idea is visibly marked as AI-polished.
4. **Given** AI polish is on, **When** the polish request fails, times out, or returns unusable output, **Then** the original rule-based ideas are shown with a short, non-blocking notice that polish was unavailable.
5. **Given** polished results are shown, **When** the creator turns AI polish off, **Then** the original deterministic 20 ideas for that input are shown again.

---

### Edge Cases

- **Empty or whitespace-only topic**: generation does not run; the creator is prompted to enter a topic.
- **Very long topic or keyword**: input is limited (topic up to 100 characters, keyword up to 60 characters) with a visible counter; generated titles may then exceed 60 characters and are scored down accordingly rather than truncated.
- **Very short topic** (e.g. a single word like "chess"): still produces 20 unique, grammatical ideas.
- **Input differing only in letter case or extra spaces** (e.g. "Home  Espresso" vs "home espresso"): treated as the same input and produces the same 20 ideas.
- **Keyword not present in the topic**: ideas still generate; keyword match reflects whether each title includes the keyword.
- **No keyword provided**: keyword match is scored against the topic's main terms, and the explanation says so.
- **Titles at the length boundary**: 59 characters receives full length credit; 60 and 61 characters are scored progressively lower, and the character count marking reflects this.
- **Special characters in input** (e.g. "$", "&", emoji, accented letters): appear correctly in titles, the character count counts each visible character once, and they survive CSV export.
- **Filter that matches no ideas** (should not occur, since every set has 4 ideas per pattern and polish keeps labels): if it ever does, an empty-state message is shown with a way to clear the filter.
- **No network connection**: everything except AI polish works; AI polish shows as unavailable.
- **Clipboard or file download blocked by the browser**: a clear message is shown with a manual fallback.

## Requirements *(mandatory)*

### Functional Requirements

**Input & generation**

- **FR-001**: System MUST provide a labelled topic/niche input (required, up to 100 characters) and a labelled target keyword input (optional, up to 60 characters).
- **FR-002**: System MUST generate exactly 20 unique title ideas when the creator clicks Generate (or presses Enter in an input) with a non-empty topic.
- **FR-003**: System MUST prevent generation and show a short message when the topic is empty or whitespace-only.
- **FR-004**: System MUST label each idea with exactly one of five patterns: Outcome + Constraint, Mistake + Fix, Number + Method, Versus, Question.
- **FR-005**: System MUST produce 4 ideas of each pattern in every generated set.
- **FR-006**: System MUST be deterministic: the same topic and keyword (after trimming, collapsing repeated spaces, and ignoring letter case) MUST always produce the same 20 titles, in the same order, with the same scores, on any device and at any time.
- **FR-007**: Generated titles MUST incorporate the creator's topic in readable, grammatical form; when a keyword is provided, at least half of the ideas MUST include the keyword.

**Scoring**

- **FR-008**: System MUST give each idea five sub-scores, each an integer from 0 to 100: curiosity, clarity, length, power words, and keyword match.
- **FR-009**: System MUST compute an overall score (integer 0–100) as a documented weighted combination of the five sub-scores; by default the five sub-scores are weighted equally.
- **FR-010**: Length scoring MUST give full credit to titles of 30–59 characters, reduce the score for titles under 30 characters, and reduce it progressively for titles of 60 characters or more.
- **FR-011**: System MUST display each title's character count, visibly marking counts of 60 or more as over the recommended length.
- **FR-012**: Power-word scoring MUST be based on a fixed, documented list of power words and phrases, matched case-insensitively, with each distinct match counted once (a multi-word phrase counts as one). The sub-score MUST follow a sweet-spot curve that penalizes stuffing: 0 found → 0, 1 → 60, 2 → 100, 3 → 90, 4 or more → 70. The explanation MUST list the words that were found and, when 3 or more are found, state that the score was reduced for stuffing.
- **FR-013**: Keyword-match scoring MUST reflect whether, and how prominently (e.g. nearer the start), the keyword appears in the title; when no keyword is given, it MUST be scored against the topic's main terms.
- **FR-014**: Curiosity scoring MUST be the sum of five equal checks worth 20 points each (0, 20, 40, 60, 80, or 100): (1) an open question or "why/how" hook, (2) a specific number, (3) a contrast (e.g. "vs", "instead of", "mistake"), (4) a promised outcome or benefit, (5) a curiosity-gap phrase from a fixed, documented list (e.g. "secret", "nobody tells you", "actually"). The explanation MUST list which checks passed and which did not.
- **FR-014a**: Clarity scoring MUST be the sum of five equal checks worth 20 points each: (1) no filler words from a fixed, documented list (e.g. "very", "just", "basically", "stuff", "things"), (2) no unexplained jargon or acronyms from a fixed, documented list, (3) 12 words or fewer, (4) the topic's main terms appear in the title (main terms are the topic's words minus a fixed, documented stopword list; the check passes when the title contains all main terms, or at least 2 of them when the topic has more than 3), (5) no shouting (at most one ALL-CAPS word and no repeated "!!" or "??"). The explanation MUST list which checks passed and which did not, naming any offending words.

**Explanation**

- **FR-015**: Users MUST be able to expand and collapse any idea to see, for each sub-score, its value, the rule in plain language, and evidence drawn from that title.
- **FR-016**: The explanation MUST show how the overall score was derived from the sub-scores.

**Sort, filter, copy**

- **FR-017**: Users MUST be able to sort ideas by overall score (high-to-low and low-to-high) and return to the original generated order; ties MUST keep their generated order.
- **FR-018**: Users MUST be able to filter ideas by a single pattern or show all patterns, with the number of matching ideas visible.
- **FR-019**: Sort and filter MUST be independent and combinable; changing one MUST NOT reset the other.
- **FR-020**: Users MUST be able to copy a single idea's exact title text to the clipboard with one action, with a visible and announced confirmation, and a manual fallback if copying fails.

**Export**

- **FR-021**: Users MUST be able to export all 20 current ideas (regardless of active filter, in the current sort order) as a CSV file with exactly this header row: `Title,Pattern,Characters,Curiosity,Clarity,Length,Power Words,Keyword Match,Total`. Scores and character counts MUST be whole numbers; Pattern MUST be the display label (e.g. "Mistake + Fix").
- **FR-022**: The CSV MUST be UTF-8 encoded with a leading byte-order mark, comma-separated, quoted per RFC 4180 (fields containing commas, quotes, or line breaks wrapped in double quotes; inner quotes doubled), with CRLF line endings, so it opens correctly in common spreadsheet applications with accented characters, symbols, commas, and quotation marks in titles preserved.
- **FR-023**: The exported file name MUST include a readable form of the topic (e.g. `title-ideas-home-espresso-for-beginners.csv`).
- **FR-024**: The Export action MUST be unavailable until ideas have been generated.

**AI polish (optional)**

- **FR-025**: System MUST provide an "AI polish" toggle that is off by default.
- **FR-026**: When no API key is configured, the toggle MUST be disabled with a short visible explanation, and all other features MUST remain fully functional.
- **FR-027**: When AI polish is on, polished ideas MUST keep their original pattern label, be re-scored with the same rule-based scoring, and be visibly marked as AI-polished; no score from the language model itself may be shown as part of the score.
- **FR-028**: If polishing fails for any reason, System MUST show the original rule-based ideas with a short, non-blocking notice.
- **FR-029**: Turning AI polish off MUST restore the original deterministic ideas for the current input.
- **FR-030**: The API key MUST be the creator's own, configured locally; the product MUST NOT ship with or display a shared key.
- **FR-030a**: AI polish MUST use Anthropic Claude as its only provider, called directly from the browser. Configuration MUST be via `VITE_ANTHROPIC_API_KEY` (required to enable polish) and `VITE_ANTHROPIC_MODEL` (optional; defaults to a small, fast Claude model), both listed in `.env.example`.

**Privacy, accessibility, performance**

- **FR-031**: System MUST NOT require accounts or sign-in and MUST NOT send or store creator input or results on any server owned by the product. (The only outbound request permitted is the optional AI polish call to Anthropic using the creator's own key, and only when the creator enables it.)
- **FR-032**: All functionality MUST be operable with a keyboard alone, with visible focus and a logical tab order.
- **FR-033**: When results are generated or change (sort, filter, polish), the change MUST be announced to assistive technology.
- **FR-034**: Text and controls MUST meet WCAG 2.1 AA contrast requirements.
- **FR-035**: Core generation and scoring (without AI polish) MUST work with no network connection.

### Key Entities

- **Title Request**: The creator's input — topic (required) and target keyword (optional) — in normalized form; it is the sole determinant of the generated set.
- **Title Idea**: One generated title — its text, its pattern, its character count, its five sub-scores, its overall score, its position in the generated order, and whether it was AI-polished.
- **Title Pattern**: One of five fixed categories (Outcome + Constraint, Mistake + Fix, Number + Method, Versus, Question) with a short description shown to the creator.
- **Score Breakdown**: For one idea, each sub-score's value, rule description, and evidence, plus the weighting used to derive the overall score.
- **Export File**: A CSV snapshot of the 20 current ideas with the defined columns.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time creator can go from opening the tool to copying a chosen title in under 30 seconds.
- **SC-002**: Results appear in under 0.2 seconds after clicking Generate on a typical mid-range laptop (without AI polish).
- **SC-003**: Repeating the same input 100 times (including across page reloads and different browsers) yields identical titles, order, and scores 100% of the time.
- **SC-004**: Every generated set contains exactly 20 unique ideas with exactly 4 of each pattern, across a test set of at least 50 varied topics.
- **SC-005**: For 100% of ideas, the overall score can be reproduced by hand from the five displayed sub-scores using the documented weighting.
- **SC-006**: An exported CSV opens in at least two common spreadsheet applications with 20 data rows and all titles, including ones with accents, symbols, commas, or quotes, intact.
- **SC-007**: With no API key and no network connection, 100% of features other than AI polish work.
- **SC-008**: Every feature can be completed using only the keyboard, and an automated accessibility check reports no contrast or labelling violations.
- **SC-009**: In informal testing, at least 8 of 10 creators say the score explanation helped them understand how to improve a title.

## Assumptions

- Target users are individual YouTube creators working in English; titles are generated in English only for this version.
- "Same input" means same topic and keyword after trimming, collapsing whitespace, and ignoring letter case; the displayed titles use consistent, title-style capitalization.
- The 20 ideas are split evenly, 4 per pattern, so every filter yields results.
- The five sub-scores are weighted equally by default; the weighting is documented in one place so it can be tuned later.
- "Ideal under 60 characters" is interpreted as full length credit for 30–59 characters, with very short titles also scored down because they tend to be vague.
- When no keyword is provided, keyword match is measured against the topic's main terms so every idea still has all five sub-scores and the CSV always has the same columns.
- Export includes all 20 ideas in the current sort order, ignoring filters, because the request says "all 20 ideas".
- AI polish is inherently non-deterministic; the determinism guarantee applies to the default (unpolished) output, which remains available by turning polish off.
- The creator configures their own Anthropic API key locally (see FR-030a); the exact default model is a planning decision. Using AI polish sends only the generated titles and the topic/keyword to Anthropic.
- No history of past generations is kept between sessions in this version; at most, minor preferences (such as last sort choice) may be remembered in the creator's own browser.
- Copy and download rely on standard browser capabilities; when blocked, a manual fallback is offered.
- No analytics, tracking, or accounts are included.
