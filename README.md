# YouTube Title Idea Finder

Enter a video topic (and, optionally, a target keyword) and get **20 YouTube title ideas**, four for
each of five proven patterns:

| Pattern | Example shape |
|---|---|
| Outcome + Constraint | "Master Chess in 30 Days" |
| Mistake + Fix | "Stop Making These 5 Chess Mistakes" |
| Number + Method | "7 Simple Steps to Better Chess" |
| Versus | "Chess vs Online Courses: Which Is Better?" |
| Question | "Is Chess Actually Worth It?" |

Every idea gets a **transparent score** out of 100 that you can check by hand, and you can sort,
filter, copy and export the ideas as CSV.

- **Offline and free by default.** Generation and scoring are deterministic and rule-based, run
  entirely in your browser, and need no account, network or API key.
- **Deterministic.** The same topic and keyword always give the same titles, in the same order, with
  the same scores, on any device. Case and extra spaces don't matter.
- **Optional AI polish.** If you configure your own Anthropic API key locally, an off-by-default
  "AI polish" switch rewrites the titles. Polished titles are re-scored by the same rules.


![20 scored title ideas for "home espresso for beginners"](docs/screenshots/app-results.png)

<table><tr>
<td><img src="docs/screenshots/app-why-this-score.png" alt="Why this score panel with pass/fail evidence"></td>
<td><img src="docs/screenshots/app-filter-sort.png" alt="Filtered by pattern and sorted by score"></td>
</tr></table>

## Getting started

Requires Node.js 20 or later.

```bash
npm install
npm run dev          # http://localhost:5173
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check (`tsc -b`) and build to `dist/` |
| `npm run preview` | Serve the built `dist/` |
| `npm test` | Vitest unit tests for the core (generator, scorer, CSV, sort/filter, AI polish with a mocked client) |
| `npm run test:e2e` | Playwright smoke test in Chromium, with an accessibility scan. Builds and previews **without** a key. Run `npx playwright install chromium` once first. |
| `npm run lint` | ESLint, including the `Math.random` ban and the "core never imports UI or network code" rule in `src/lib` |
| `npm run typecheck` | `tsc --noEmit` for the app and the tool configs |
| `npm run bench` | Title quality benchmark (see below) |

## Title quality benchmark

`npm run bench` generates a fixed set of 10 topics × 20 ideas (`bench/topics.json`). It prints a
Markdown report: the average total, the five sub-score averages, the zero-power-word and 60+-character
counts, each next to the committed baseline (`bench/baseline.json`) with the Δ and the target status.
It also runs a rule-based grammar check on the 320 titles for the 16 tricky topics in
`bench/tricky-topics.json`. It works offline, needs no API key, and gives the same output on every run.

| Command | Effect |
|---|---|
| `npm run bench` | Print the report |
| `npm run bench -- --check` | Merge gate: exit 1 if the average total or any sub-score average is **below** the baseline, or any tricky-topic grammar problem is found. Equal to baseline passes. Missing a target (total ≥ 75, zero-power < 20%, 60+ < 5%) is reported but does not fail the gate. |
| `npm run bench -- --write-baseline` | Capture `bench/baseline.json` when there is none |
| `npm run bench -- --write-baseline --reason "…"` | Reset the baseline: the old figures are kept as `previous` together with the reason |

**Merge rule**: any change to generation (templates, word lists, topic handling) must pass
`npm run bench -- --check` and include the before/after report in its description. Never change the
scorer or a scoring constant to raise the numbers. To reset the baseline, first run `--check` against
the old baseline, then run `--write-baseline --reason "…"`.

## How scoring works

The total is the **rounded average of five sub-scores**, each from 0 to 100, with equal weights. Open
"Why this score" on any idea to see each sub-score's value, the rule behind it, the evidence from that
title, and the formula, e.g. `(80 + 100 + 100 + 60 + 80) / 5 = 84`.

| Sub-score | Rule |
|---|---|
| Curiosity | 5 checks × 20 points: a question or why/how hook, a specific number, a contrast word, a promised outcome, a curiosity-gap phrase |
| Clarity | 5 checks × 20 points: no filler words, no jargon or acronyms, 12 words or fewer, the topic's main terms present, no shouting |
| Length | 30–59 characters → 100; shorter loses 4 per character; from 60 characters it starts at 85 and loses 5 per character |
| Power Words | Distinct power words: 0 → 0, 1 → 60, 2 → 100, 3 → 90, 4+ → 70 (stuffing is penalised) |
| Keyword Match | Keyword in the first 20 characters → 100, later → 80, all words but apart → 50, some words → 25, none → 0. With no keyword, the share of the topic's main terms present |

**`src/lib/config.ts` is the single source of truth** for every template, word list, curve, weight,
rule text and explanation wording. Change a value there and the generator, scorer, explanations and
tests all follow.

## Optional: AI polish

AI polish sends the topic, the keyword and the 20 titles (nothing else) to the Anthropic Messages API
using **your own** key. The default model is `claude-haiku-5-5`. If the request fails for any reason
(offline, bad key, rate limit, timeout, unusable reply), you keep the original ideas and see a short
notice. The SDK is loaded only when you turn polish on.

```bash
cp .env.example .env.local
# then edit .env.local and set VITE_ANTHROPIC_API_KEY to your own key
npm run dev
```

`.env.local` is git-ignored. Never commit a key.

> ⚠️ **Security warning.** Vite inlines every `VITE_*` variable into the JavaScript bundle. A `dist/`
> built while a key is set **contains that key in plain text**. AI polish is meant for local use only.
> Never deploy or share a build made with a key. Build public copies with no key configured.

## Project layout

```text
src/lib/         pure, deterministic core (no React, DOM or network)
  config.ts      all tunable values
  generator.ts   template-based generation (seeded FNV-1a → mulberry32)
  grammar.ts     offline phrase analysis for articles and agreement in templates
  scorer.ts      the five sub-scores and the total
  csv.ts         RFC 4180 CSV export
  polish/        optional AI polish, the only module that talks to the network
src/app/         React UI and browser glue (clipboard, download)
tests/unit/      Vitest
tests/e2e/       Playwright smoke test
bench/           title quality benchmark, fixtures, grammar checker and baseline
specs/           feature spec, plan, research, contracts and tasks
```

## How this was built: GitHub Spec Kit + Claude Code

This app was built end to end with [GitHub Spec Kit](https://github.com/github/spec-kit) (Specify CLI 1.4.6)
driving Claude Code, one stage at a time, with a commit after each stage. Every Spec Kit artifact is in
[`specs/001-title-idea-finder/`](specs/001-title-idea-finder/) and the project principles are in
[`.specify/memory/constitution.md`](.specify/memory/constitution.md).

| Stage | Command | Output |
|---|---|---|
| Init | `specify init yt-title-idea-finder --integration claude` | `.specify/` templates and scripts, `.claude/skills/speckit-*` |
| Constitution | `/speckit-constitution` | six principles (simplicity, offline-first, no committed secrets, transparent scoring, tests, accessibility) |
| Specify | `/speckit-specify` | [`spec.md`](specs/001-title-idea-finder/spec.md): 5 user stories, 35 requirements |
| Clarify | `/speckit-clarify` | 5 questions answered: scoring formulas, CSV format, AI provider |
| Plan | `/speckit-plan` | [`plan.md`](specs/001-title-idea-finder/plan.md), research, data model, contracts, quickstart |
| Tasks | `/speckit-tasks` | [`tasks.md`](specs/001-title-idea-finder/tasks.md): 60 tasks in 8 phases |
| Analyze | `/speckit-analyze` | found 1 high-severity spec bug (AI-polish id type mismatch) and 7 smaller issues, all fixed before coding |
| Implement | `/speckit-implement` | the app: 60/60 tasks, 195 unit tests, Playwright smoke test with an accessibility scan |

<table><tr>
<td><img src="docs/screenshots/spec.png" alt="spec.md"></td>
<td><img src="docs/screenshots/tasks.png" alt="tasks.md"></td>
</tr><tr>
<td><img src="docs/screenshots/analyze-fixes.png" alt="Fixes applied after /speckit-analyze"></td>
<td><img src="docs/screenshots/tests-passing.png" alt="npm test: 195 tests passing"></td>
</tr></table>
