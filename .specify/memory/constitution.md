<!--
Sync Impact Report
==================
Version change: 1.0.0 → 1.1.0
Bump rationale: MINOR. One principle added (VII) and Principle V materially expanded with a
measurable quality bar. No principle removed or redefined, so this is not a MAJOR change.

Modified principles:
  - V. Test What Matters (title unchanged). Added the quality benchmark (10 topics x 20
    ideas), the no-regression rule for generation changes, and the scoring-integrity rule.
Added principles:
  - VII. Titles Must Read Naturally
Added sections: none
Removed sections: none
Other edits:
  - Development Workflow & Quality Gates: Constitution Check now covers Principles I–VII;
    merge gate now requires the benchmark to run without lowering the average.

Templates requiring updates: none modified by this command (templates read the
constitution at runtime).
  - .specify/templates/plan-template.md — ✅ "Constitution Check" gates derive from this file
  - .specify/templates/spec-template.md — ✅ no changes required
  - .specify/templates/tasks-template.md — ✅ no changes required

Follow-up (not placeholders, but required before Principle V's benchmark rule can be met):
  - The benchmark script, fixed topic fixture and committed baseline do not exist yet.
    They are implementation work for a feature spec.

Deferred TODOs: none.

NOTE: Remove this report before committing the amended constitution.
-->

# YouTube Title Idea Finder Constitution

## Core Principles

### I. Simplicity First

- The application MUST be a Vite + React single-page app that runs entirely in the browser.
- There MUST NOT be a backend server, database, or hosted API owned by this project.
- Every new runtime dependency MUST be justified in the plan (what it replaces, why native
  browser/React APIs are insufficient). Prefer zero-dependency, hand-written modules for core
  logic.
- Features MUST start with the smallest design that satisfies the spec (YAGNI); abstractions
  are introduced only once a second concrete use exists.

**Rationale**: A small, local-first tool stays easy to understand, cheap to maintain, and
trivial to run (`npm install && npm run dev`).

### II. Offline by Default, No API Key Required

- Core title generation and scoring MUST be deterministic and rule-based: the same inputs
  MUST always produce the same titles, in the same order, with the same scores.
- Core functionality MUST work with no network connection and no API key configured.
- Any LLM-based enhancement MUST be optional, OFF by default, explicitly enabled by the user,
  and MUST degrade gracefully (fall back to rule-based output) when the key is missing, the
  network fails, or the request errors.
- Core generator and scorer modules MUST NOT import network or LLM code; enhancements live in
  a separate, isolated module.

**Rationale**: Creators get value instantly without accounts, costs, or privacy trade-offs,
and determinism makes behavior testable and trustworthy.

### III. Secrets Never Committed

- API keys and other secrets MUST live only in a git-ignored `.env` file (e.g. `.env`,
  `.env.local`).
- A committed `.env.example` MUST list every supported variable with placeholder values and a
  one-line description.
- Secrets MUST NOT appear in source code, tests, fixtures, docs, commit messages, or logs.
- Because Vite exposes `VITE_*` variables to the client bundle, any key used MUST be the
  user's own, entered or configured locally; the project MUST NOT ship a shared key.

**Rationale**: A client-only app cannot hide secrets, so the only safe posture is keeping them
out of the repository and out of distributed builds.

### IV. Transparent, Explainable Scoring

- Every score shown to the user MUST be decomposable into its named components: curiosity,
  clarity, length (target: under 60 characters), power words, and keyword match.
- For each component the UI MUST be able to show the value, the rule that produced it, and
  the concrete evidence (e.g. matched power words, character count, missing keyword).
- Scoring rules and weights MUST be defined in one documented location in code; the overall
  score MUST be a reproducible function of the component scores.
- Opaque or unexplained scores (including any LLM-produced score) MUST NOT be presented as
  part of the core score.

**Rationale**: Creators learn and trust the tool only when they can see why a title scored
the way it did and how to improve it.

### V. Test What Matters

- The title generator and the scorer MUST have Vitest unit tests before UI polish work
  begins on any feature that depends on them.
- Tests MUST cover determinism (same input → same output), each scoring component in
  isolation, boundary cases (empty input, 59/60/61-character titles, missing keyword), and
  the explanation data returned for each score.
- `npm test` MUST pass before any merge to `main`.
- UI tests are encouraged for critical interactions but MUST NOT block core logic work.

**Quality benchmark**:

- The repo MUST ship a fixed, committed benchmark of 10 topics x 20 ideas per topic (200
  titles), runnable with a single documented command.
- The benchmark MUST report: the average total score; the average of each sub-score
  (curiosity, clarity, length, power words, keyword match); the share of titles with zero
  power words; and the share of titles of 60 or more characters.
- The benchmark topics and idea count MUST NOT change without a constitution-level reason
  recorded in the change; a baseline of the current results MUST be committed alongside it.
- Any change to generation (templates, word lists, topic handling, ranking) MUST NOT lower
  the benchmark average total score versus the committed baseline. The before/after
  benchmark output MUST be included in the change description.

**Scoring integrity**:

- Quality improvements MUST come from better titles, never from changing scoring rules,
  weights, thresholds or word lists to produce higher numbers.
- A change to the scorer MUST be a separate change from any generation change, MUST be
  justified on what makes a better title (not on the benchmark result), and MUST report
  the benchmark under both the old and new rules before the baseline is reset.
- Generation MUST NOT special-case the benchmark topics or otherwise target the benchmark
  instead of general title quality.

**Rationale**: The generator and scorer are the product; testing them first protects the
value that users actually rely on. A fixed benchmark makes quality measurable, and keeping
the scorer out of the improvement loop keeps that measure honest.

### VI. Accessible, Fast UI

- All functionality MUST be fully operable by keyboard alone, with visible focus states and
  logical tab order.
- Text and interactive elements MUST meet WCAG 2.1 AA contrast (4.5:1 for body text, 3:1
  for large text and UI components).
- Form inputs MUST have associated labels; dynamic results MUST be announced to assistive
  technology (e.g. an `aria-live` region).
- Generating and scoring results for a typical input MUST complete in under 200 ms locally
  on a mid-range laptop, measured from submit to rendered results.

**Rationale**: A fast, accessible tool serves every creator and keeps the iterate-and-compare
loop feeling instant.

### VII. Titles Must Read Naturally

- Every generated title MUST be grammatical English that a creator would actually publish.
  Templates that produce broken phrasing (e.g. "Does Espresso Machine Really Take") MUST be
  fixed or removed.
- Titles MUST use correct articles ("a"/"an"/"the" where English requires one) and correct
  singular/plural agreement between the topic and the surrounding words.
- Titles MUST be under 60 characters wherever the pattern allows. A title MAY reach 60 or
  more characters only when the user's topic itself makes a shorter grammatical title
  impossible.
- Generator tests MUST include grammar cases: singular and plural topics, topics starting
  with a vowel sound, and multi-word topics, each checked against expected natural output.

**Rationale**: A high score on an awkward title is worthless; creators only use titles they
would be comfortable publishing as written.

## Technology & Performance Constraints

- **Stack**: Vite, React, TypeScript or JavaScript (decided in the first plan), Vitest for
  unit tests. No server runtime, no SSR framework.
- **Architecture**: Pure-function core (`generator`, `scorer`) separated from React UI
  components; core modules have no DOM, network, or React dependencies.
- **Data**: Rule data (templates, power-word lists, weights) is bundled as static local
  files. Any persisted user data stays in the browser (e.g. `localStorage`).
- **Performance budget**: Core generate + score path under 200 ms locally; performance
  checks SHOULD be part of the scorer/generator test suite or a documented manual check.
- **Optional enhancements**: LLM features sit behind an explicit, default-off toggle and
  require a user-provided key from `.env`.

## Development Workflow & Quality Gates

- Work follows the Spec Kit flow: specify → (clarify) → plan → tasks → implement.
- Every plan MUST include a Constitution Check confirming compliance with Principles I–VII
  and listing any justified deviations in a Complexity Tracking table.
- Task ordering MUST place generator/scorer implementation and their Vitest tests before
  UI polish tasks.
- Before merging to `main`: tests pass, the quality benchmark runs and its average total
  score is not lower than the committed baseline, no secrets in the diff, `.env.example` is updated
  for any new variable, new dependencies are justified, and keyboard/contrast checks have
  been performed on changed UI.

## Governance

- This constitution supersedes other project practices and guidance. Where a spec, plan, or
  task conflicts with it, the constitution wins until it is amended.
- **Amendments**: Proposed via `/speckit-constitution`, documented with a Sync Impact Report,
  reviewed by the project owner, and committed with a message describing the change.
- **Versioning**: Semantic versioning applies. MAJOR for removing or redefining a principle;
  MINOR for adding a principle or section or materially expanding guidance; PATCH for
  clarifications and wording fixes.
- **Compliance review**: Each plan's Constitution Check and each merge review MUST verify
  compliance. Deviations MUST be justified in writing; unjustified complexity is rejected.

**Version**: 1.1.0 | **Ratified**: 2026-11-28 | **Last Amended**: 2026-11-28
