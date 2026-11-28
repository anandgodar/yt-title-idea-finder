# Phase 0 Research: YouTube Title Idea Finder

**Feature**: `001-title-idea-finder` | **Date**: 2026-11-28 | **Plan**: [plan.md](./plan.md)

The user's planning input fixed most of the technical choices. Technical Context had no open
`NEEDS CLARIFICATION` items. This document records each decision and works out the details that
the spec left to planning: the seeding algorithm, the length and keyword curves, the default
model, the browser call shape, and the test tooling.

---

## R1. Language, build tool, UI framework

- **Decision**: TypeScript (strict) + Vite + React 19, plain CSS (one global stylesheet plus
  CSS custom properties), no UI component library.
- **Rationale**: The constitution requires Vite + React and leaves TS vs JS to the first plan.
  The user chose TypeScript. Strict types make the scorer's explanation data (FR-015/016) and the
  CSV columns (FR-021) checkable at compile time. Plain CSS keeps dependencies at zero beyond
  React (Principle I) and gives full control over focus rings and contrast (Principle VI).
- **Alternatives considered**: JavaScript + JSDoc (weaker contracts); Tailwind / MUI / Chakra
  (extra dependencies, harder to audit contrast, against the user's instruction); CSS Modules
  (not needed for about 8 components).

## R2. Deterministic seeding (no `Math.random`)

- **Decision**:
  1. **Normalize** the input: `trim` → collapse runs of whitespace to one space → `toLowerCase()`
     → Unicode `NFC`. Do this for the topic and the keyword separately.
  2. **Seed string**: `` `${topic}␟${keyword}` `` (U+241F is a unit separator that cannot be
     typed by accident, so `"a b" + ""` ≠ `"a" + "b"`).
  3. **Hash**: 32-bit FNV-1a over the UTF-8 bytes of the seed string (`TextEncoder`), as an unsigned
     integer.
  4. **PRNG**: `mulberry32(seed)`. It is a small, well-known 32-bit generator with integer-only state.
     All randomness in the generator comes from one PRNG instance, consumed in a fixed order.
- **Rationale**: FNV-1a and mulberry32 each take about 10 lines with no dependency. They use only
  `Math.imul` and `>>> 0` integer operations, so results are identical in every JS engine
  (V8, SpiderMonkey, JavaScriptCore). That gives FR-006 and SC-003 on any device. Hashing UTF-8
  bytes rather than UTF-16 code units also makes the seed engine-independent for emoji and
  accented input.
- **Alternatives considered**: `seedrandom` npm package (a dependency for 10 lines of code);
  `crypto.subtle.digest` (async, and too heavy for a seed); hashing with `String.charCodeAt`
  (works, but ties the seed to the UTF-16 representation).
- **Lint guard**: an ESLint `no-restricted-properties` rule bans `Math.random` in `src/lib/**`,
  and a unit test greps the bundle sources as a backstop.

## R3. Template-based generation

- **Decision**: Each pattern has a fixed list of **8 templates** in `src/lib/config.ts`: 4 that
  contain a `{keyword}` slot and 4 that do not. For each pattern, the generator takes the
  templates in a seeded shuffle and picks 4:
  - **Keyword given**: 2 keyword templates + 2 non-keyword templates. That makes 10 of 20 ideas
    contain the keyword, meeting FR-007's "at least half".
  - **No keyword**: `{keyword}` falls back to the topic's *main terms* (R6), and any 4 templates
    are picked.

  Slots (`{topic}`, `{keyword}`, `{number}`, `{outcome}`, `{constraint}`, `{mistake}`,
  `{alternative}`, `{audience}`, `{timeframe}`) are filled by PRNG-indexed picks from word lists in
  the same config file. Output order is pattern-interleaved and fixed: OC, MF, NM, VS, Q, repeated
  4 times. That order is the "generated order" used for tie-breaking (FR-017).
- **Uniqueness**: after filling, titles are compared case-insensitively. If a title duplicates one
  already produced, its slots are re-drawn from the same PRNG, up to 5 attempts. After that, the
  next unused template of the same pattern is used. Because the PRNG sequence is fixed, retries are
  deterministic too. SC-004 is enforced by a 50-topic property test.
- **Grammar**: the topic is inserted as-is (title-cased) as a noun phrase. Templates are written so
  that any noun phrase reads correctly ("Stop Making These 3 {Topic} Mistakes", "{Topic}: {A} vs
  {B}"). Very short topics ("chess") rely on the same templates. Fragments that need an article are
  avoided.
- **Display casing**: a title-case function capitalizes every word except a small fixed list of
  minor words ("a, an, the, and, or, for, to, of, in, on, at, vs, with") unless the word comes
  first. Words already containing an uppercase letter or digit (`DIY`, `$200`, `iPhone`) are kept
  as typed.
- **Alternatives considered**: grammar or Markov generation (non-obvious output, hard to test);
  more templates per pattern (more variety but more to review; 8 is enough for 4 picks plus
  fallbacks).

## R4. Character counting

- **Decision**: Count **grapheme clusters** using `Intl.Segmenter('en', { granularity: 'grapheme' })`,
  with a code-point count (`[...s].length`) as a fallback if `Intl.Segmenter` is missing.
- **Rationale**: The spec says "counts each visible character once" (Edge Cases), so `"👍🏽"` counts
  as 1 and `"é"` counts as 1 whether it is precomposed or decomposed. `Intl.Segmenter` is in all
  evergreen browsers and in Node ≥ 16, so Vitest and the browser agree.
- **Note**: YouTube's own limit counts differently, but the spec's 60-character guidance is about
  readability, so visible characters are the right unit.

## R5. Sub-score formulas (resolving the spec's open curve shapes)

The spec fixes curiosity, clarity and power words exactly (Clarifications). Two curves were left to
planning:

- **Length (FR-010)**, with `n` = grapheme count:
  - `30 ≤ n ≤ 59` → **100**
  - `n < 30` → `max(0, 100 − 4·(30 − n))` (e.g. 25 → 80, 20 → 60, 5 → 0)
  - `n ≥ 60` → `max(0, 85 − 5·(n − 60))` (60 → 85, 61 → 80, 65 → 60, 77 → 0)

  This matches the edge case "59 full credit, 60 and 61 progressively lower". The UI marks counts
  ≥ 60 as over the limit (FR-011).
- **Keyword match (FR-013)**, matched case-insensitively on word boundaries against the
  normalized keyword:
  - Full phrase found, starting within the first 20 graphemes → **100** ("near the start")
  - Full phrase found later → **80**
  - All keyword words present but not as one contiguous phrase → **50**
  - Some keyword words present → **25**
  - None → **0**
  - **No keyword given**: the score is `round(100 × matchedMainTerms / totalMainTerms)` against the
    topic's main terms, and the explanation says it was scored against the topic.
- **Total (FR-009, SC-005)**: `round(Σ wᵢ·sᵢ / Σ wᵢ)` with default weights all `1`, using
  `Math.round`, which rounds half up for positive numbers. With equal weights this is the rounded
  mean of the five sub-scores, which a person can check by hand. The explanation shows the formula
  with the actual numbers, e.g. `(80 + 100 + 100 + 60 + 80) / 5 = 84`.
- All thresholds, points, curves, weights and word lists live in `src/lib/config.ts`
  (Principle IV: one documented location).

## R6. Topic "main terms"

- **Decision**: main terms are the normalized topic split on whitespace, with stopwords removed using
  a fixed list in config ("a, an, the, for, of, to, in, on, at, and, or, with, how, my, your,
  beginners, beginner"). Duplicates are removed and original order is kept. If every word is a
  stopword, all words count as main terms.
- **Used by**: clarity check 4 (topic terms present: a title passes if it contains **all** main
  terms, or at least 2 when there are more than 3; this threshold is also stated in spec FR-014a); keyword match when no keyword is given; and the
  generator's `{keyword}` fallback (main terms joined with spaces).

## R7. CSV export

- **Decision**: Hand-written serializer in `src/lib/csv.ts`, which is pure and returns a `string`.
  The UI wraps it as
  `new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })`, creates an object URL, clicks a
  temporary `<a download>`, then revokes the URL. Rules: RFC 4180 quoting (quote a field if it
  contains `,` `"` `\r` or `\n`; double any inner `"`), CRLF line endings including after the last
  row, the fixed header from FR-021, integers only.
- **File name**: `title-ideas-${slug(topic)}.csv`. The slug is NFKD-normalized with combining marks
  removed, lowercased, runs of non-alphanumeric characters replaced by `-`, leading and trailing
  dashes trimmed, and the result capped at 60 characters. An empty slug becomes `title-ideas.csv`.
- **Formula-injection guard**: a title starting with `=`, `+`, `-` or `@` gets a leading `'` in the
  CSV, following the OWASP CSV-injection recommendation. Generated titles rarely start this way, but
  AI-polished titles could.
- **Fallback (Edge Cases)**: if the download throws or is blocked, show a dialog with the CSV text in
  a read-only `<textarea>` so it can be copied manually.
- **Alternatives considered**: PapaParse (a dependency for about 20 lines of code).

## R8. Clipboard

- **Decision**: `navigator.clipboard.writeText(title)`. On rejection, or if the API is missing,
  show an inline error and select the title text with a `Range` so the user can press Ctrl/Cmd+C.
  Confirmations go to a shared `aria-live="polite"` status region (FR-020, FR-033).

## R9. AI polish: provider, call shape, failure handling

- **Decision**: `src/lib/polish/` is the only module that knows about the network. It uses the
  official **`@anthropic-ai/sdk`** (TypeScript), loaded with a **dynamic `import()`** only when the
  user turns polish on and a key is present. The client is created as
  `new Anthropic({ apiKey, dangerouslyAllowBrowser: true })`. That flag makes the SDK send the
  `anthropic-dangerous-direct-browser-access: true` header that Anthropic requires for CORS calls
  from a browser.
- **Model**: `import.meta.env.VITE_ANTHROPIC_MODEL ?? 'claude-haiku-5-5'` (user's choice; the
  current Haiku is small, fast and cheap, at $0.10 / $0.50 per MTok).
- **Request**: `client.messages.create({ model, max_tokens: 2048, system, messages: [user],
  thinking: { type: 'disabled' },
  output_config: { effort: 'low', format: { type: 'json_schema', schema } } },
  { timeout: 15_000, maxRetries: 1, signal })`.
  - Structured output (`output_config.format`) guarantees the reply's JSON shape:
    `{ "titles": [ { "id": int, "title": string } ] }`. No assistant prefill (it returns a 400 on
    current models).
  - **Wire id**: the `id` sent to and returned by the model is the idea's **integer `index`
    (0–19)**, not the string `TitleIdea.id` (`${seed.toString(36)}-${index}`). Integers are short,
    easy for the model to copy back, and match the schema's `int` type. The string `TitleIdea.id`
    never leaves the browser. Each reply item is mapped back to its idea by `index`.
  - `effort: 'low'` because this is a short rewrite task. Haiku 5.5 defaults to `medium`.
    `temperature` is not sent, because non-default sampling parameters return a 400 on Haiku 5.5.
  - **Thinking disabled**: a rewrite of 20 short titles needs no reasoning, and thinking tokens
    count against `max_tokens`, so a long think could stop the reply at `max_tokens` and force a
    fallback. Haiku 5.5 accepts `thinking: { type: 'disabled' }` at effort `high` or below, and it
    works together with `effort: 'low'` and `output_config.format`. The field is sent **only when
    `model === DEFAULT_MODEL`**. If the user sets `VITE_ANTHROPIC_MODEL` to another model, the
    `thinking` field is left out and `effort: 'low'` alone keeps the call short, because some current
    models (e.g. Claude Opus 5.5, Claude Sonnet 5.5, Claude Fable 5.x) reject `{ type: 'disabled' }`
    with a 400.
  - Input sent: the topic, the keyword, and the 20 `{id, pattern, title}` items only, with `id` =
    `index` (the spec's privacy assumption). The system prompt asks the model to keep each title's
    pattern, keep the keyword when the original had it, stay under 60 characters, and leave out
    clickbait the original did not have.
- **Validation of the reply** (FR-028 "unusable output"): `stop_reason` must be `end_turn`. On
  `refusal`, `max_tokens` or anything else, the call counts as failed. Haiku 5.5 has no server-side
  refusal fallback, so the local rule-based fallback covers it. The JSON must parse, and its `id`
  values must be exactly the integers 0–19 sent, each appearing once (a missing, extra, duplicate or
  non-integer id fails). Every title must be a non-empty string of at most 120 graphemes after
  trimming. Any failure means fall back to the original ideas.
- **Errors**: one `try/catch` per polish run. `Anthropic.APIConnectionError` (offline),
  `Anthropic.AuthenticationError` (bad key), `Anthropic.RateLimitError`, `Anthropic.APIError` (other
  status) and an abort or timeout each map to a short message in a non-blocking notice ("AI polish
  unavailable: couldn't reach Anthropic. Showing the original ideas."). Raw key material and full
  error bodies are never logged.
- **Re-scoring**: polished text goes through the same `scoreTitle()`. The idea, found by `index`,
  keeps its `id`, `pattern` and `index` and gets `polished: true` (FR-027). The original `IdeaSet` stays in state, so turning
  polish off restores it with no recomputation (FR-029).
- **Key detection**: `isPolishAvailable = Boolean(import.meta.env.VITE_ANTHROPIC_API_KEY?.trim())`,
  checked once at startup. With no key the toggle is `disabled` and has `aria-describedby` pointing
  at the explanation text (FR-026).
- **Why the SDK rather than raw `fetch`**: the SDK handles headers, typed errors, timeouts and
  retries, and Anthropic recommends it for TypeScript projects. The constitution requires justifying
  new runtime dependencies (Principle I), so the cost is contained: the dynamic import puts the SDK
  in a **separate chunk that never loads unless polish is used**. The core bundle and the offline
  path (FR-035) are unaffected, and `src/lib/generator|scorer` cannot reach it (Principle II).
- **Alternatives considered**: raw `fetch` (fewer bytes, but re-implements headers, error typing
  and retries by hand); a proxy server to hide the key (rejected: no backend allowed, and the key is
  the user's own per FR-030 and Principle III).
- **Security note** (goes in the README and `.env.example`): `VITE_*` variables are inlined into the
  build. A `dist/` built with a key in `.env` contains that key and must never be deployed publicly.
  This is intended for local use only.

## R10. Testing

- **Unit (Vitest, `environment: 'node'`)**: `tests/unit/` covers `normalize`, `hash`/`prng`
  (golden vectors), `generator` (determinism, 20 unique, 4 per pattern, keyword ≥ 10, 50-topic
  property test, short and long topics, special characters), `scorer` (each sub-score in isolation;
  length boundaries 29/30/59/60/61; power-word curve 0–4+; curiosity and clarity check
  combinations; missing keyword; explanation shape; total reproducibility), `csv` (header, BOM is
  added by the caller, quoting, CRLF, accents, injection guard, slug), `sort-filter`
  (stable ties, combined), `polish` (mocked SDK client: success, refusal, bad JSON, wrong ids,
  timeout, then fallback). A performance test asserts that `generate + score` for 20 ideas takes
  < 50 ms in Node, well under the 200 ms UI budget (SC-002).
- **Component tests**: not required by the constitution. Interaction is covered by the E2E smoke
  test instead (YAGNI). `@testing-library/react` can be added later if UI logic grows.
- **E2E (Playwright, Chromium only)**: one smoke test, `tests/e2e/smoke.spec.ts`, against
  `vite preview`, run with **no** API key. Steps: type a topic → Generate → expect 20 rows → expand
  one row → filter "Versus" (4 shown) → sort high to low → Copy (clipboard permission granted) →
  Export (the downloaded file has 21 lines and the header matches) → AI polish toggle is disabled
  with its explanation → `@axe-core/playwright` reports no violations (SC-008). Throughout the
  test, a `page.on('request')` listener records every request, and the test asserts all of them
  went to the preview server's origin, with none to `api.anthropic.com` or any other host (FR-031,
  SC-007).
- **Dev dependency justification**: `@axe-core/playwright` is the only extra. It makes SC-008's
  "automated accessibility check" executable in the same smoke test, and the alternative is a
  manual-only check.

## R11. Persistence

- **Decision**: none for v1, apart from an optional `localStorage` entry for the last sort choice
  (spec Assumptions). Read and write it inside `try/catch`. No history is kept.

## R12. Performance

- Generation does about 20 template fills and up to 100 retries in the worst case, and scoring does
  about 20 × (5 regex passes over ≤ 120 characters). Both are trivially below 1 ms. React renders 20
  rows, and explanation panels mount only when expanded. No virtualization or memoization tricks are
  needed. `useMemo` covers only the derived sorted and filtered view.
