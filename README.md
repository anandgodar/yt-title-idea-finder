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
  scorer.ts      the five sub-scores and the total
  csv.ts         RFC 4180 CSV export
  polish/        optional AI polish, the only module that talks to the network
src/app/         React UI and browser glue (clipboard, download)
tests/unit/      Vitest
tests/e2e/       Playwright smoke test
specs/           feature spec, plan, research, contracts and tasks
```
