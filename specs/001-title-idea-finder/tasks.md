---

description: "Task list for YouTube Title Idea Finder (001-title-idea-finder)"
---

# Tasks: YouTube Title Idea Finder

**Input**: Design documents from `/specs/001-title-idea-finder/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (lib-api.md, csv-format.md, ui-contract.md), quickstart.md

**Tests**: INCLUDED. Constitution Principle V requires Vitest unit tests for the generator and scorer (determinism, each component, boundaries, explanation data) before UI work, and research R10 lists the test files. Test tasks within each story are written FIRST and must FAIL before the implementation task that satisfies them.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested independently. Within every story, `src/lib` core + Vitest tests come before React UI (constitution workflow gate).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story the task belongs to (US1–US5)
- Paths are relative to the repository root (single Vite project, per plan.md "Project Structure")

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization, tooling and guardrails

- [X] T001 Create `package.json` at repo root with scripts `dev`, `build` (`tsc -b && vite build`), `preview`, `test` (`vitest run`), `test:e2e` (`playwright test`), `lint` (`eslint .`), `typecheck` (`tsc --noEmit`) per quickstart.md "Scripts"; add runtime deps `react`, `react-dom` (19.x), `@anthropic-ai/sdk`, and dev deps `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `@playwright/test`, `@axe-core/playwright`, `eslint`, `typescript-eslint`, `@types/react`, `@types/react-dom`; run `npm install`
- [X] T002 [P] Create `tsconfig.json` (`strict: true`, target ES2022, `jsx: react-jsx`, `moduleResolution: bundler`, includes `src` and `tests`) and `tsconfig.node.json` (for `vite.config.ts`, `playwright.config.ts`)
- [X] T003 [P] Create `vite.config.ts` with `@vitejs/plugin-react` and an inline Vitest config (`test.environment: 'node'`, `test.include: ['tests/unit/**/*.test.ts']`), and add `src/vite-env.d.ts` declaring `ImportMetaEnv` with optional `VITE_ANTHROPIC_API_KEY` and `VITE_ANTHROPIC_MODEL`
- [X] T004 [P] Create `eslint.config.js` (flat config, `typescript-eslint` recommended) with `no-restricted-properties` banning `Math.random` in `src/lib/**`, and `no-restricted-imports` in `src/lib/*.ts` (top level only) banning `react`, `react-dom`, `@anthropic-ai/sdk` and `./polish/*` so the core never imports UI or network code (plan Constitution Check II, research R2)
- [X] T005 [P] Create `playwright.config.ts` (Chromium only, `testDir: tests/e2e`, `webServer: npm run build && npm run preview`, `baseURL` from the preview port, explicitly blank `VITE_ANTHROPIC_API_KEY` in the webServer env so the smoke test runs with no key)
- [X] T006 [P] Create `.env.example` with `VITE_ANTHROPIC_API_KEY=` and `VITE_ANTHROPIC_MODEL=` (blank values) and the exact comments from quickstart.md "Setup", including the warning that `VITE_*` values are inlined into builds; verify `.gitignore` still ignores `.env.local` (`git check-ignore .env.local`)
- [X] T007 [P] Create `index.html` (lang="en", viewport meta, `<title>YouTube Title Idea Finder</title>`, `<div id="root">`, module script `/src/main.tsx`) and `src/main.tsx` rendering `<App />` from `src/app/App.tsx` inside `React.StrictMode` and importing `src/styles/tokens.css` and `src/styles/app.css`
- [X] T008 Create the empty directory skeleton from plan.md: `src/lib/polish/`, `src/app/components/`, `src/styles/`, `tests/unit/`, `tests/e2e/` (add placeholder files only where a tool requires them), and confirm `npm run typecheck` and `npm run lint` run cleanly

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Types, config, and the deterministic primitives every story builds on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Tests for Foundational (write first, must fail)

- [X] T009 [P] Write `tests/unit/random.test.ts`: golden vectors `fnv1a32('') === 0x811c9dc5` plus at least 2 more fixed strings (one with "é", one with an emoji, hashed over UTF-8 bytes); at least 3 pinned outputs of `mulberry32(seed)`; `pick` and `shuffle` determinism; `shuffle` returns a copy and is a permutation (contracts/lib-api.md `random.ts`)
- [X] T010 [P] Write `tests/unit/normalize.test.ts`: `normalize` trims, collapses `\s+`, lowercases and applies NFC (decomposed vs precomposed "é" equal); `mainTerms` drops config stopwords, dedupes, keeps order, and returns all words when every word is a stopword (research R6); `countGraphemes` counts "👍🏽" and "é" as 1; `toTitleCase` keeps minor words lowercase except first word and preserves `DIY`, `$200`, `iPhone` (research R3)
- [X] T011 [P] Write `tests/unit/request.test.ts`: `validateRequest` returns `topic-empty` for `''` and `'   '`, `topic-too-long` for 101 characters, `keyword-too-long` for 61 characters, `keyword: null` for empty keyword, and identical `topic`/`keyword`/`seed` for "  Home   ESPRESSO " vs "home espresso" (data-model.md `TitleRequest` identity rule)

### Implementation for Foundational

- [X] T012 Define all core types in `src/lib/types.ts`: `PatternId`, `TitlePattern`, `TitleRequest`, `TitleIdea`, `IdeaSet`, `ComponentId`, `ComponentScore`, `Check`, `ScoreBreakdown`, `Template` — field names and types exactly as in data-model.md (`TitlePattern.id` union, `TitleRequest.keyword` as `string | null`, `IdeaSet.source` as `'rules' | 'ai-polish'`, `ComponentScore.checks`/`matches` optional, `ScoreBreakdown.components` as a full `Record<ComponentId, ComponentScore>`); no logic, no imports outside `src/lib`
- [X] T013 Create `src/lib/config.ts` (data only, `as const`/`satisfies`, no logic) exporting every constant listed in contracts/lib-api.md `config.ts`: `PATTERNS` (5 entries in interleave order OC, MF, NM, VS, Q with ids/labels/descriptions per data-model.md `TitlePattern.id`, `TitlePattern.label`, `TitlePattern.description`); `TEMPLATES` (8 per pattern, exactly 4 containing `{keyword}`, ids like `mf-3`, written so any noun-phrase topic reads grammatically, research R3); `SLOT_WORDS`; `POWER_WORDS`; `CURIOSITY` (`hookWords`, `contrastWords`, `outcomeWords`, `gapPhrases` incl. "secret", "nobody tells you", "actually"); `CLARITY` (`fillerWords` incl. "very", "just", "basically", "stuff", "things"; `jargon`; `maxWords: 12`); `STOPWORDS` (research R6 list); `LENGTH`; `POWER_CURVE`; `KEYWORD`; `WEIGHTS` (all 1); `RULE_TEXT` (plain-language rule per component); `LIMITS` (`topicMax: 100`, `keywordMax: 60`, per data-model.md `TitleRequest.topicRaw` and `TitleRequest.keywordRaw`)
- [X] T014 [P] Implement `src/lib/random.ts`: `fnv1a32` over `TextEncoder` UTF-8 bytes using `Math.imul` and `>>> 0` (unsigned, data-model.md `TitleRequest.seed`), `mulberry32`, `pick`, `shuffle` (Fisher–Yates copy) per contracts/lib-api.md; make T009 pass
- [X] T015 [P] Implement `src/lib/normalize.ts`: `normalize`, `mainTerms` (never empty for a non-empty topic, data-model.md `TitleRequest.mainTerms`), `countGraphemes` (`Intl.Segmenter` with `[...s].length` fallback, research R4), `toTitleCase` (research R3 minor-word list); make T010 pass
- [X] T016 Implement `src/lib/request.ts` `validateRequest(raw)` returning `{ ok: true, request }` or `{ ok: false, error }` with `RequestError` union from contracts/lib-api.md; enforce data-model.md `TitleRequest.topicRaw` (≤ `LIMITS.topicMax`), `TitleRequest.keywordRaw` (≤ `LIMITS.keywordMax`), `TitleRequest.topic` (non-empty after normalize), `TitleRequest.keyword` (`null` when empty), `TitleRequest.mainTerms`, and `TitleRequest.seed` (`fnv1a32(topic + '␟' + (keyword ?? ''))`, research R2); make T011 pass
- [X] T017 [P] Create `src/styles/tokens.css` (colour, spacing, radius and focus-ring custom properties; body text ≥ 4.5:1, borders/badges/focus ring ≥ 3:1 against background, per contracts/ui-contract.md "Contrast") and `src/styles/app.css` base layout (system font stack, single centered column, `:focus-visible` outline ≥ 2px using the focus token, visually-hidden utility class)
- [X] T018 [P] Create `src/app/components/LiveRegion.tsx`: one visually hidden `<div role="status" aria-live="polite">` that renders a `message` prop, and re-announces identical consecutive messages (e.g. by toggling a key) — contracts/ui-contract.md "Live region"
- [X] T019 Create the `src/app/App.tsx` shell holding `ViewState` with defaults from data-model.md `ViewState` (`ViewState.sort = 'generated'`, `ViewState.filter = 'all'`, `ViewState.expandedId = null`, `ViewState.polishOn = false`, `ViewState.polishStatus = 'idle'`, `ViewState.notice = null`, `ViewState.announcement = ''`) plus `original: IdeaSet | null` and `polished: IdeaSet | null`; render a page heading and `<LiveRegion message={announcement} />`

**Checkpoint**: `npm test` passes for random/normalize/request; `npm run lint` passes; app renders an empty shell

---

## Phase 3: User Story 1 - Generate 20 scored title ideas from a topic (Priority: P1) 🎯 MVP

**Goal**: A creator enters a topic (and optional keyword), presses Generate, and sees 20 unique, deterministic ideas — 4 per pattern — each with pattern label, character count (marked when ≥ 60), total score and five sub-scores.

**Independent Test**: Quickstart V1–V5: enter "home espresso for beginners" → 20 unique ideas, 4 per pattern, all five sub-scores and total shown; repeat with "  Home   ESPRESSO for beginners " → identical output; empty topic → alert and no results; keyword "espresso machine" → ≥ 10 titles contain it and score higher on Keyword Match; long topic → titles ≥ 60 chars marked over with reduced Length.

### Tests for User Story 1 (write first, must fail)

- [X] T020 [P] [US1] Write scorer component tests in `tests/unit/scorer.test.ts`: `scoreLength` boundaries 29→96, 30→100, 59→100, 60→85, 61→80, 5→0, 77→0; `scorePowerWords` curve 0/60/100/90/70 for 0/1/2/3/4+ distinct case-insensitive matches with multi-word phrases counted once; `scoreCuriosity` and `scoreClarity` each return exactly 5 checks worth 20 or 0 points and `value` equals the sum (e.g. a title hitting number + contrast = 40; clarity fails on "just", on 13 words, on two ALL-CAPS words, on "!!"); `scoreKeywordMatch` tiers 100/80/50/25/0 (phrase within first 20 graphemes, later, all words non-contiguous, some words, none) and the no-keyword case `round(100 × matched / total)` main terms; `combine` gives `round(Σ wᵢ·sᵢ / Σ wᵢ)` and a formula string like `(80 + 100 + 100 + 60 + 80) / 5 = 84`; every `value` and `total` is an integer in [0, 100]; `overLength` is true iff `characters ≥ 60`
- [X] T021 [P] [US1] Write `tests/unit/generator.test.ts`: `generateIdeas(r)` deep-equals itself across calls and for requests from inputs differing only in case/whitespace; exactly 20 ideas, unique case-insensitively, `index` 0..19, `ideas[i].pattern === PATTERNS[i % 5].id`, 4 per pattern; with keyword "espresso machine" ≥ 10 ideas have `hasKeyword` and contain it case-insensitively; every `idea.score` deep-equals `scoreTitle(idea.text, request)`; all `polished === false` and `source === 'rules'`; 50-topic property test (varied: single word "chess", 100-char topic, "$", "&", emoji, accented letters) holds all invariants (SC-004); keyword-bearing ideas have higher mean Keyword Match than non-keyword ideas; keyword not in the topic (topic "chess", keyword "opening traps") still yields 20 valid ideas, ≥ 10 containing "opening traps", every keyword-bearing idea scores ≥ 80 on Keyword Match, and its evidence names "opening traps", not the topic, as the scored keyword (spec Edge Cases); perf test: generate + score < 50 ms (SC-002); a source scan of `src/lib/*.ts` finds no `Math.random`, `Date` or `crypto` (research R2 backstop)

### Implementation for User Story 1

- [X] T022 [US1] Implement `src/lib/scorer.ts`: `scoreCuriosity`, `scoreClarity` (clarity main-terms check: all main terms, or ≥ 2 when more than 3, research R6), `scoreLength`, `scorePowerWords`, `scoreKeywordMatch` (word-boundary, case-insensitive against normalized keyword), `combine`, and `scoreTitle` — all values, lists and rule text read from `src/lib/config.ts` only. Populate data-model.md `ComponentScore.id`, `ComponentScore.label`, `ComponentScore.value` (int 0–100), `ComponentScore.rule`, `ComponentScore.evidence`, `ComponentScore.checks` (curiosity and clarity only, each a data-model.md `Check` with `Check.id`, `Check.label`, `Check.passed`, `Check.points` (20 or 0), `Check.detail`), `ComponentScore.matches` (power words, distinct, as they appear); and `ScoreBreakdown.total`, `ScoreBreakdown.components`, `ScoreBreakdown.weights`, `ScoreBreakdown.formula`, `ScoreBreakdown.characters` (via `countGraphemes`), `ScoreBreakdown.overLength` per data-model.md; make T020 pass
- [X] T023 [US1] Implement `src/lib/generator.ts` `generateIdeas(request)`: one `mulberry32(request.seed)` instance consumed in fixed order; per pattern seeded-shuffle its 8 templates and select 2 keyword + 2 non-keyword templates when a keyword is given, else any 4 with `{keyword}` filled by joined main terms; fill slots from `SLOT_WORDS` via `pick`; title-case; case-insensitive duplicate re-draw up to 5 attempts then next unused template (research R3); interleave OC, MF, NM, VS, Q ×4. Set data-model.md `TitleIdea.id` (`${seed.toString(36)}-${index}`), `TitleIdea.index` (0–19), `TitleIdea.text`, `TitleIdea.pattern`, `TitleIdea.templateId`, `TitleIdea.hasKeyword` (true only when a real keyword filled the slot), `TitleIdea.polished` (`false`), `TitleIdea.score` (`scoreTitle`), and `IdeaSet.request`, `IdeaSet.ideas`, `IdeaSet.source` (`'rules'`); make T021 pass
- [X] T024 [P] [US1] Create `src/app/components/TitleForm.tsx`: `<form>` with labelled textboxes "Topic or niche" (`required`, `maxLength` = `LIMITS.topicMax`) and "Target keyword (optional)" (`maxLength` = `LIMITS.keywordMax`), each with a visible `n/100` / `n/60` counter linked via `aria-describedby`, and a "Generate" button; submit (button or Enter) calls `onGenerate({ topic, keyword })`; renders an `alert` "Enter a topic to generate ideas." when given an error and returns focus to Topic (contracts/ui-contract.md "Input form", FR-001–003)
- [X] T025 [P] [US1] Create `src/app/components/IdeaItem.tsx`: `<li>` showing title text, pattern badge (data-model.md `TitlePattern.label`), character count with "over 60" styling and visible text when data-model.md `ScoreBreakdown.overLength` is true, total score, and the five sub-scores with their labels (FR-008, FR-011)
- [X] T026 [US1] Create `src/app/components/IdeaList.tsx`: `<ol aria-label="Title ideas">` rendering `IdeaItem` per idea keyed by `TitleIdea.id` (contracts/ui-contract.md "Results")
- [X] T027 [US1] Wire generation in `src/app/App.tsx`: `TitleForm.onGenerate` → `validateRequest` → on error show the form alert; on success `generateIdeas` → set `original`, clear `polished`, reset `expandedId`, keep `sort`/`filter`, set announcement "20 title ideas generated"; render `IdeaList` with `original.ideas`
- [X] T028 [US1] Style the form, list, item, badges, sub-score row and the over-length marker in `src/styles/app.css` using tokens only (over-length must not rely on colour alone)

**Checkpoint**: US1 is fully functional — quickstart V1–V5 pass manually and `npm test` is green. This is the MVP.

---

## Phase 4: User Story 2 - Understand why a title scored the way it did (Priority: P1)

**Goal**: Expanding an idea shows each sub-score's value, plain-language rule and title-specific evidence, plus the formula that produces the total.

**Independent Test**: Quickstart V6: expand any idea → 5 rows each with value, rule and evidence (plus pass/fail checks for curiosity and clarity) and the formula line; recompute the total by hand from the shown sub-scores; expanding another idea closes the first without changing order, filter or scores; Escape collapses and returns focus.

### Tests for User Story 2 (write first, must fail)

- [X] T029 [P] [US2] Add explanation-data tests to `tests/unit/scorer.test.ts`: every component has non-empty `rule` (equal to `RULE_TEXT[id]`) and ≥ 1 `evidence` sentence specific to the title (length evidence contains the character count, e.g. "52 characters — within the ideal 30–59 range"); no power words → evidence says none were found and names an example power word (US2 scenario 3); ≥ 3 power words → evidence lists them and states the stuffing reduction (FR-012); curiosity/clarity `checks` list passed and failed checks and clarity details name offending words (FR-014, FR-014a); no keyword → keyword-match evidence says it was scored against the topic; missing keyword phrase → evidence like "Keyword 'espresso machine' not found"; `formula` numbers equal the component values and its result equals `total` (SC-005)

### Implementation for User Story 2

- [X] T030 [US2] Complete evidence wording in `src/lib/scorer.ts` (data-model.md `ComponentScore.evidence`, `ComponentScore.rule`, `Check.detail`, `ScoreBreakdown.formula`) so every T029 assertion passes, keeping all wording templates and example words in `src/lib/config.ts` (Principle IV: one location)
- [X] T031 [P] [US2] Create `src/app/components/ScoreExplanation.tsx`: `role="region"` labelled by the idea's title element, five component rows (label, value, rule, evidence list, and for curiosity/clarity a pass/fail list of `checks` with text — not colour-only — and points), plus the formula line (contracts/ui-contract.md "Results" Panel, FR-015/016)
- [X] T032 [US2] Add the "Why this score" toggle to `src/app/components/IdeaItem.tsx` (`aria-expanded`, `aria-controls` = panel id), mount `ScoreExplanation` only when expanded (research R12), and handle `Escape` inside the open panel to collapse it and return focus to its toggle (contracts/ui-contract.md "Keyboard and focus")
- [X] T033 [US2] Wire data-model.md `ViewState.expandedId` in `src/app/App.tsx` and `src/app/components/IdeaList.tsx`: one panel open at a time; toggling the same id closes it; reset to `null` on a new Generate; expanding never changes order, filter or scores (US2 scenario 2)
- [X] T034 [US2] Style the explanation panel, check list and formula line in `src/styles/app.css` (tokens only, AA contrast)

**Checkpoint**: US1 and US2 both work independently; quickstart V6 passes.

---

## Phase 5: User Story 3 - Sort, filter, and copy titles (Priority: P2)

**Goal**: Sort by score (both directions) or generated order with stable ties, filter to one pattern with a visible count, combine both, and copy a title with an announced confirmation and a manual fallback.

**Independent Test**: Quickstart V7–V8: filter "Versus" → "Showing 4 of 20"; sort high→low → descending, ties in generated order; change sort → filter stays; "All patterns" → 20; Copy → exact text on clipboard and "Copied" announced; with clipboard blocked → error message and the title text selected for manual copy.

### Tests for User Story 3 (write first, must fail)

- [X] T035 [P] [US3] Write `tests/unit/view.test.ts`: `sortIdeas` for `'generated'` (by `index`), `'score-desc'` and `'score-asc'` by `score.total` with ties broken by `index` ascending in both directions; input array not mutated; `filterIdeas` by each `PatternId` returns exactly 4 for a generated set and `'all'` returns 20; `sortIdeas(filterIdeas(x, f), s)` equals `filterIdeas(sortIdeas(x, s), f)` (FR-017–019)

### Implementation for User Story 3

- [X] T036 [US3] Implement `src/lib/view.ts` `SortMode`, `sortIdeas` (stable copy, ties by data-model.md `TitleIdea.index`) and `filterIdeas` (by data-model.md `TitleIdea.pattern` or `'all'`) per contracts/lib-api.md; make T035 pass
- [X] T037 [P] [US3] Implement `src/app/clipboard.ts` `copyText(text)`: `navigator.clipboard.writeText`, resolving `{ ok: true }` or `{ ok: false }` when the API is missing or rejects, plus `selectElementText(el)` using a `Range` for the manual fallback (research R8)
- [X] T038 [US3] Create `src/app/components/Toolbar.tsx` with combobox "Sort" (options "Generated order", "Score: high to low", "Score: low to high" mapped to data-model.md `ViewState.sort` values), combobox "Pattern" ("All patterns" then the 5 `TitlePattern.label`s, mapped to data-model.md `ViewState.filter`), and the count text `data-testid="match-count"` "Showing N of 20"; render it only when results exist (contracts/ui-contract.md "Toolbar")
- [X] T039 [US3] Wire sort/filter in `src/app/App.tsx`: `visibleIdeas = useMemo(sortIdeas(filterIdeas(shown.ideas, filter), sort))` per data-model.md "Derived"; changing one never resets the other; announce "Sorted by score, high to low" / "Showing 4 Versus ideas"; remember `sort` in `localStorage` (key `yt-title-idea-finder:sort`) with every read/write wrapped in `try/catch` and invalid stored values ignored (research R11)
- [X] T040 [US3] Add the "Copy title" button to `src/app/components/IdeaItem.tsx`: on success show inline "Copied" and announce "Copied: <title>" via App; on failure show an inline error explaining the copy failed and select the title text with `selectElementText` (FR-020, US3 scenario 5)
- [X] T041 [US3] Add the empty state to `src/app/components/IdeaList.tsx`: when the filtered list is empty show a message and a "Show all patterns" button that sets filter to `'all'` (Edge Cases)
- [X] T042 [US3] Style the toolbar, selects, count, copy button and inline confirmation/error in `src/styles/app.css`

**Checkpoint**: US1–US3 work independently; quickstart V7–V8 pass.

---

## Phase 6: User Story 4 - Export all ideas as a CSV file (Priority: P2)

**Goal**: Export all 20 current ideas (current sort, ignoring filter) as an RFC 4180, CRLF, UTF-8-with-BOM CSV with the exact header and a topic-based file name.

**Independent Test**: Quickstart V9: with a filter active, Export CSV → file `title-ideas-<slug>.csv` with header + 20 rows in current sort order; open in a spreadsheet app → accents, `$`, quotes and commas intact in single cells; before any generation Export is disabled.

### Tests for User Story 4 (write first, must fail)

- [X] T043 [P] [US4] Write `tests/unit/csv.test.ts` covering the 5 acceptance tests in contracts/csv-format.md: header byte-for-byte; `toCsv(ideas).split('\r\n')` has 22 parts (header, 20 rows, trailing empty); a title with `,` and `"` round-trips through a minimal RFC 4180 parser in the test; `é`, `$`, `&` and emoji survive and `toCsv` output has no BOM; `exportFileName('  Café   Crème!! ') === 'title-ideas-cafe-creme.csv'`; plus: empty slug → `title-ideas.csv`, slug capped at 60 chars, titles starting with `=`, `+`, `-`, `@` are prefixed with `'`, Pattern column uses the display label, Characters equals `score.characters`, all numbers are integers

### Implementation for User Story 4

- [X] T044 [US4] Implement `src/lib/csv.ts` `CSV_HEADER`, `toCsv(ideas)` and `exportFileName(topicRaw)` per contracts/csv-format.md and research R7 (data-model.md `ExportFile.Name`, `ExportFile.Columns`, `ExportFile.Rows`; pattern via `TitlePattern.label`; characters via `ScoreBreakdown.characters`); make T043 pass
- [X] T045 [P] [US4] Implement `src/app/download.ts` `downloadCsv(csv, fileName)`: prepend the BOM `'﻿'` (data-model.md `ExportFile.Encoding`), `new Blob([...], { type: 'text/csv;charset=utf-8' })`, object URL, temporary `<a download>` click, revoke URL; return `{ ok: false }` if anything throws (research R7)
- [X] T046 [US4] Add the "Export CSV" button to `src/app/components/Toolbar.tsx`, `disabled` iff `original === null` (FR-024), and wire it in `src/app/App.tsx` with `exportIdeas = sortIdeas(shown.ideas, sort)` (ignores filter, data-model.md "Derived") → `toCsv` → `downloadCsv(csv, exportFileName(topicRaw))`
- [X] T047 [US4] Add the download-blocked fallback in `src/app/App.tsx` (or a small `src/app/components/CsvFallbackDialog.tsx`): a native `<dialog>` with a labelled read-only `<textarea>` containing the CSV text and a Close button that returns focus to "Export CSV" (research R7 Fallback)

**Checkpoint**: US1–US4 work independently; quickstart V9 passes.

---

## Phase 7: User Story 5 - Optional AI polish (Priority: P3)

**Goal**: With the creator's own Anthropic key, an off-by-default "AI polish" switch rewrites ideas, which keep their pattern, are re-scored by the rule-based scorer and are marked AI-polished; failures fall back to the original ideas with a notice. Without a key the switch is disabled with an explanation and everything else works.

**Independent Test**: Quickstart V10 (no key: switch disabled with explanation, V1–V9 still pass), V12 (key set: polish → rewritten, badged, same patterns, rule-based scores; off → original V1 output) and V13 (offline or bad key → original ideas + non-blocking notice).

### Tests for User Story 5 (write first, must fail)

- [X] T048 [P] [US5] Write `tests/unit/polish.test.ts` with an injected mock `createClient`: `isPolishAvailable` false for missing/blank/whitespace key, true for a non-blank key; success → `{ ok: true }`, `set.source === 'ai-polish'`, every idea `polished: true`, same `id`/`index`/`pattern`, `score` deep-equals `scoreTitle(newText, request)`; request sent uses `DEFAULT_MODEL` (`claude-haiku-5-5`) when `VITE_ANTHROPIC_MODEL` is unset, `output_config` with `effort: 'low'` and a JSON schema, `thinking: { type: 'disabled' }` when the model is `DEFAULT_MODEL` and no `thinking` field when `VITE_ANTHROPIC_MODEL` names another model, no `temperature`, no prefill, `timeout: 15000`, `maxRetries: 1`, and only topic, keyword and `{id, pattern, title}` items in the payload, where each `id` is the idea's integer `index` (0–19) and no string `TitleIdea.id` appears anywhere in the request; a reply with ids in shuffled order maps back to the right ideas by `index`; each failure maps to the right `reason` and never throws: no key → `no-key`, connection error → `offline`, 401 → `auth`, 429 → `rate-limit`, timeout → `timeout`, `stop_reason: 'refusal'` → `refusal`, `max_tokens` / bad JSON / missing, extra, duplicate or non-integer ids / empty or > 120-grapheme title → `invalid-output`, other status → `api-error`, aborted signal → `aborted`; messages never contain the key (research R9)

### Implementation for User Story 5

- [X] T049 [P] [US5] Implement `src/lib/polish/prompt.ts`: system prompt (keep each title's pattern, keep the keyword when the original had it, stay under 60 characters, add no clickbait the original lacked), the JSON schema `{ titles: [{ id: integer, title: string }] }`, `buildUserMessage(set)` (topic, keyword, 20 `{id, pattern, title}` only, with `id` = data-model.md `TitleIdea.index` as an integer 0–19, never the string `TitleIdea.id`), and `validateReply(text, sentIndexes: number[])` enforcing that the reply's ids are exactly `sentIndexes`, each once and all integers, and non-empty ≤ 120-grapheme trimmed titles (research R9)
- [X] T050 [US5] Implement `src/lib/polish/index.ts`: `DEFAULT_MODEL`, `isPolishAvailable(env = import.meta.env)`, `MessagesClientLike` type, and `polishIdeas(original, { signal, createClient })` that lazily `await import('@anthropic-ai/sdk')` inside the function, creates `new Anthropic({ apiKey, dangerouslyAllowBrowser: true })` by default, sends the request shape from research R9 (including `thinking: { type: 'disabled' }` only when `model === DEFAULT_MODEL`), validates `stop_reason === 'end_turn'` and the reply, maps each reply item back to its idea by `index`, re-scores with `scoreTitle` from `../scorer`, and maps errors to `PolishResult` reasons (contracts/lib-api.md `polish/index.ts`); output sets data-model.md `TitleIdea.polished` (`true`) and `IdeaSet.source` (`'ai-polish'`) while preserving `TitleIdea.id`, `TitleIdea.pattern` and `TitleIdea.index`; never throws, never logs key material; make T048 pass
- [X] T051 [US5] Add the "AI polish" switch to `src/app/components/Toolbar.tsx` (`<input type="checkbox" role="switch">`, off by default); when `isPolishAvailable()` is false it is `disabled` with `aria-describedby` pointing at visible text "AI polish needs an API key configured locally. Everything else works without it." (data-model.md `ViewState.polishOn` forced `false`; FR-025/026); also render the dismissible `role="status"` notice from data-model.md `ViewState.notice` (FR-028)
- [X] T052 [US5] Wire polishing in `src/app/App.tsx` per the data-model.md state transitions: when `polishOn` and results exist, call `polishIdeas(original, { signal })` with an `AbortController` that a new Generate or toggling off aborts; drive data-model.md `ViewState.polishStatus` (`idle`/`loading`/`done`/`failed`); `shown = polishOn && polished ? polished : original`; on failure keep `original`, set `notice` ("AI polish unavailable: <reason>. Showing the original ideas.") and announce it; on success announce "AI polish applied"; toggling off restores `original` without recomputation (FR-029); sort/filter persist
- [X] T053 [US5] Add the "AI-polished" badge to `src/app/components/IdeaItem.tsx` when data-model.md `TitleIdea.polished` is true, and a loading indicator in `src/app/components/Toolbar.tsx` while `polishStatus === 'loading'` (FR-027)
- [X] T054 [US5] Style the switch, explanation text, notice, loading indicator and AI-polished badge in `src/styles/app.css`; run `npm run build` and confirm `@anthropic-ai/sdk` lands in a separate lazy chunk not referenced by the entry chunk (research R9, FR-035)

**Checkpoint**: All five user stories work independently; quickstart V10, V12, V13 pass.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: End-to-end verification, accessibility, docs and release gates

- [X] T055 Write the single Playwright smoke test `tests/e2e/smoke.spec.ts` (no API key, Chromium, role/label selectors from contracts/ui-contract.md): type "home espresso for beginners" → Generate → 20 `listitem`s → expand one ("Why this score") and see the formula → Pattern "Versus" → "Showing 4 of 20" → Sort "Score: high to low" → Copy title (grant `clipboard-read`/`clipboard-write`, read back exact text) → Export CSV (read downloaded bytes: starts with `EF BB BF`, 21 CRLF-terminated lines, exact header) → AI polish switch disabled with its explanation → `@axe-core/playwright` reports 0 violations (SC-008); throughout, record every request with `page.on('request')` and assert all of them went to the preview server's origin, with none to `api.anthropic.com` or any other host (FR-031, SC-007)
- [X] T056 Verify keyboard and focus in the running app and fix in `src/styles/app.css` / components as needed: tab order Topic → Keyword → Generate → Sort → Pattern → AI polish → Export → per item Why this score → Copy; visible `:focus-visible` everywhere; Escape collapses panels (contracts/ui-contract.md "Keyboard and focus", quickstart V14)
- [X] T057 [P] Write `README.md`: what the tool does, `npm install` / `npm run dev`, scripts table, the scoring rules summary pointing to `src/lib/config.ts` as the single source of truth, optional AI polish setup via `.env.local`, and the security warning that `VITE_*` values are inlined into builds so a `dist/` built with a key must never be deployed (research R9 Security note, Principle III)
- [X] T058 [P] Run the secrets check from quickstart V16 (`git grep -nE 'sk-ant-'` finds nothing; `git check-ignore .env.local` succeeds) and confirm `.env.example` lists every variable used in `src/`
- [X] T059 Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run test:e2e`; all must pass (Principle V merge gate)
- [X] T060 Run the manual quickstart.md validation scenarios V1–V16, including V2 in a second browser, V9 in two spreadsheet apps (SC-006), V11 offline and V15 UI timing (< 200 ms submit → paint), and record any failures as follow-up tasks
  - Verified 2026-11-28 (Chromium, automated throwaway checks): V1, V3, V4, V5, V6, V7, V8 (incl. clipboard-blocked fallback), V9 (download bytes), V10, V11 (offline after load), V13 (mocked network failure), V14 (tab order + 3px focus ring, axe 0 violations), V15 (core < 50 ms; submit → paint 31.5 ms), V16. V2 verified across reload and case/whitespace in Chromium. V12 UI wiring verified against a mocked API with a placeholder key (badges, re-scoring, toggle off restores originals).
  - Follow-up (not runnable in this environment, no failures found): V2 in a second browser engine (only Chromium installed); V9 opened in Excel / Numbers / Google Sheets (SC-006); V12 against the real API with a real key.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies; T001 first, then T002–T007 in parallel, then T008
- **Foundational (Phase 2)**: depends on Setup; BLOCKS all user stories. Tests T009–T011 first; T012 → T013 → (T014, T015 in parallel) → T016; T017, T018 in parallel any time; T019 after T012 and T018
- **US1 (Phase 3)**: depends on Foundational only
- **US2 (Phase 4)**: depends on US1's scorer (T022) and IdeaItem/IdeaList (T025, T026)
- **US3 (Phase 5)**: depends on US1 (needs generated ideas and IdeaItem); independent of US2
- **US4 (Phase 6)**: depends on US1; uses `sortIdeas` from US3 (T036) for current-order export — if US4 is built before US3, export in generated order and switch to `sortIdeas` once T036 lands
- **US5 (Phase 7)**: depends on US1 (scorer + generator) and on the Toolbar created in US3 (T038)
- **Polish (Phase 8)**: depends on all desired stories; T055 needs US1–US5 UI in place

### User Story Dependencies

```text
Setup → Foundational → US1 (MVP) ─┬─▶ US2
                                   ├─▶ US3 ─┬─▶ US4
                                   │        └─▶ US5
                                   └────────────────▶ Polish
```

### Within Each User Story

- Vitest tests are written first and must FAIL before implementation (Principle V)
- `src/lib` core (types/config → scorer/generator/view/csv/polish) before `src/app` UI
- Components before App wiring; styling last
- Shared files edited sequentially across stories: `src/app/App.tsx`, `src/app/components/IdeaItem.tsx`, `src/app/components/Toolbar.tsx`, `src/styles/app.css`, `src/lib/scorer.ts`, `tests/unit/scorer.test.ts`

### Parallel Opportunities

- Setup: T002, T003, T004, T005, T006, T007
- Foundational: T009, T010, T011 (tests); T014 + T015; T017 + T018
- US1: T020 + T021 (tests); T024 + T025 (components, after T022/T023 or in parallel with them since they only consume types)
- US2: T029 alongside T031
- US3: T035 + T037; T036 alongside T037
- US4: T043 + T045
- US5: T048 + T049
- Polish: T057 + T058
- After US1, US2 and US3 can proceed in parallel (different files except `IdeaItem.tsx`/`App.tsx`, which must be merged carefully)

---

## Parallel Example: User Story 1

```bash
# Write both US1 test files together (they must fail):
Task: "Write scorer component tests in tests/unit/scorer.test.ts"
Task: "Write tests/unit/generator.test.ts"

# After scorer + generator are green, build the presentational components together:
Task: "Create src/app/components/TitleForm.tsx"
Task: "Create src/app/components/IdeaItem.tsx"
```

## Parallel Example: User Story 5

```bash
Task: "Write tests/unit/polish.test.ts with an injected mock createClient"
Task: "Implement src/lib/polish/prompt.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: `npm test` green; quickstart V1–V5 pass
5. Demo: a creator can already get 20 deterministic, scored ideas

### Incremental Delivery

1. Setup + Foundational → deterministic primitives tested
2. US1 → generate + score (MVP)
3. US2 → explanations (completes the P1 scope: transparent scoring, Principle IV)
4. US3 → sort, filter, copy
5. US4 → CSV export
6. US5 → optional AI polish (never required for any earlier story)
7. Polish phase → E2E smoke + axe, README, release gates

### Parallel Team Strategy

1. Team completes Setup + Foundational together
2. One developer builds US1 (MVP)
3. Then: Developer A → US2, Developer B → US3, then US4/US5 after US3's Toolbar exists

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- [Story] label maps each task to its user story for traceability
- Every tunable value (templates, word lists, curves, weights, rule text, evidence wording) belongs in `src/lib/config.ts`; no thresholds hard-coded elsewhere
- Never use `Math.random`, `Date` or `crypto` in `src/lib` (lint + unit-test enforced)
- Never commit `.env.local` or any real key
- Commit after each task or logical group; stop at any checkpoint to validate a story independently
