# Quickstart & Validation Guide

**Feature**: `001-title-idea-finder` | **Plan**: [plan.md](./plan.md)

This guide covers running the app and checking that it meets the spec. It contains no implementation
code. See [contracts/](./contracts/) and [data-model.md](./data-model.md) for interfaces.

## Prerequisites

- Node.js ≥ 20 LTS and npm
- For E2E only: `npx playwright install chromium`
- For AI polish only: your own Anthropic API key

## Setup

```bash
npm install
cp .env.example .env.local      # optional; leave the key blank to run fully offline
npm run dev                     # http://localhost:5173
```

`.env.example` (committed, placeholders only):

```dotenv
# Your own Anthropic API key. Enables the optional "AI polish" toggle. Leave blank to disable.
# WARNING: Vite inlines VITE_* values into the bundle. Never deploy a build made with a real key.
VITE_ANTHROPIC_API_KEY=
# Optional. Claude model for AI polish. Defaults to claude-haiku-5-5.
VITE_ANTHROPIC_MODEL=
```

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Vite dev server |
| `npm run build` | `tsc -b && vite build` |
| `npm run preview` | Serve `dist/` (used by Playwright) |
| `npm test` | Vitest unit tests (must pass before merge, Principle V) |
| `npm run test:e2e` | Playwright smoke test (builds and previews **without** a key) |
| `npm run lint` | ESLint, including the `Math.random` ban in `src/lib/**` |
| `npm run typecheck` | `tsc --noEmit` |

## Validation scenarios

| # | Scenario | Steps | Expected | Covers |
|---|----------|-------|----------|--------|
| V1 | Generate | Topic "home espresso for beginners" → Enter | 20 ideas; 4 per pattern; each shows its characters, total and 5 sub-scores | US1, FR-002/004/005/008 |
| V2 | Determinism | Repeat V1 with "  Home   ESPRESSO for beginners "; reload; try another browser | Identical titles, order and scores | FR-006, SC-003 |
| V3 | Empty topic | Clear topic → Generate | Alert "Enter a topic…"; no results | FR-003 |
| V4 | Keyword | Add keyword "espresso machine" → Generate | ≥ 10 titles contain it; keyword-bearing titles score higher on Keyword Match | FR-007/013 |
| V5 | Length marking | Use a long topic (≈ 90 characters) | Titles ≥ 60 characters are marked over, with a reduced Length score | FR-010/011 |
| V6 | Explanation | Expand any idea | 5 rows with value, rule and evidence, plus the formula; the total matches by hand | US2, FR-015/016, SC-005 |
| V7 | Sort + filter | Pattern "Versus", then Sort high→low; change sort again | 4 shown, "Showing 4 of 20", descending; the filter stays applied | US3, FR-017–019 |
| V8 | Copy | Copy a title, paste into a text editor | Exact text; "Copied" is announced | FR-020 |
| V9 | Export | Filter active → Export CSV; open in Excel / Numbers / Google Sheets | 20 rows, current sort, header exact, accents and quotes intact | US4, FR-021–023, SC-006 |
| V10 | No key | Run with no `.env.local` | Polish toggle disabled with explanation; V1–V9 still pass | FR-026, SC-007 |
| V11 | Offline | DevTools → Offline → V1, V6–V9 | All pass | FR-035 |
| V12 | Polish (key set) | Set key → restart dev server → toggle AI polish → Generate | Titles rewritten, "AI-polished" badges, same patterns, rule-based scores; toggle off restores V1 output | US5, FR-027/029 |
| V13 | Polish failure | Key set, go offline (or use a bad key) → polish | Original ideas plus a non-blocking notice | FR-028 |
| V14 | Keyboard + a11y | Complete V1, V6–V9 using only the keyboard; `npm run test:e2e` | All reachable, visible focus; axe reports 0 violations | FR-032–034, SC-008 |
| V15 | Performance | `npm test` (perf test) and DevTools Performance on Generate | Core < 50 ms in Node; submit → paint < 200 ms | SC-002, Principle VI |
| V16 | Secrets | `git grep -nE 'sk-ant-' ; git check-ignore .env.local` | No matches; `.env.local` is ignored | Principle III, FR-030 |

## Automated coverage map

- `npm test` covers V1–V6 logic, V7 sort and filter logic, CSV content for V9, and V13 via a mocked SDK client and V15 core timing.
- `npm run test:e2e` covers V1, V6, V7, V8, V9 (download contents), V10 and V14 in Chromium.
- Manual only: V2 across browsers, V9 in real spreadsheet applications, V11, V12 (spends real API credit), and V15 UI timing.
