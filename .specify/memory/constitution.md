<!--
Sync Impact Report
==================
Version change: (unversioned template) → 1.0.0
Bump rationale: Initial ratification; all placeholders replaced with concrete governance.

Modified principles (template slot → new title):
  - [PRINCIPLE_1_NAME] → I. Simplicity First
  - [PRINCIPLE_2_NAME] → II. Offline by Default, No API Key Required
  - [PRINCIPLE_3_NAME] → III. Secrets Never Committed
  - [PRINCIPLE_4_NAME] → IV. Transparent, Explainable Scoring
  - [PRINCIPLE_5_NAME] → V. Test What Matters
Added principles:
  - VI. Accessible, Fast UI (user requested six principles; template had five slots)
Added sections:
  - Technology & Performance Constraints (was [SECTION_2_NAME])
  - Development Workflow & Quality Gates (was [SECTION_3_NAME])
Removed sections: none

Templates requiring updates: none modified by this command (templates read the
constitution at runtime).
  - .specify/templates/plan-template.md — ✅ "Constitution Check" gates derive from this file
  - .specify/templates/spec-template.md — ✅ no changes required
  - .specify/templates/tasks-template.md — ✅ no changes required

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

**Rationale**: The generator and scorer are the product; testing them first protects the
value that users actually rely on.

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
- Every plan MUST include a Constitution Check confirming compliance with Principles I–VI
  and listing any justified deviations in a Complexity Tracking table.
- Task ordering MUST place generator/scorer implementation and their Vitest tests before
  UI polish tasks.
- Before merging to `main`: tests pass, no secrets in the diff, `.env.example` is updated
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

**Version**: 1.0.0 | **Ratified**: 2026-11-28 | **Last Amended**: 2026-11-28
