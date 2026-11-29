# Contract: `npm run bench`

This is the developer CLI. It runs from the repo root, fully offline, and needs no API key. The
entry point is `bench/bench.mjs`, which loads `bench/run.ts` through Vite `runnerImport`
(research R1).

## Invocations

| Command | Effect | Exit status |
|---|---|---|
| `npm run bench` | Prints the report to stdout. | `0` (always, unless there is a usage or I/O error) |
| `npm run bench -- --check` | Prints the report followed by a **Merge check** section. | `0` pass · `1` one or more gate failures |
| `npm run bench -- --write-baseline` | Captures `bench/baseline.json` when none exists. Prints the report. | `0` · `2` if a baseline exists and `--reason` is missing |
| `npm run bench -- --write-baseline --reason "<text>"` | Resets: the old `current` moves to `previous` with the reason (FR-015a). | `0` |
| `--check` together with `--write-baseline`, an unknown flag, unreadable fixtures, or a malformed baseline | Prints a one-line error to stderr. | `2` |

With no baseline file and no `--write-baseline`, the Baseline and Δ columns show `—` and `--check`
exits with `2` ("no baseline committed").

## Determinism

Output is byte-identical between runs of the same code (FR-014, US2-3). There are no timestamps,
durations, absolute paths or locale-dependent formatting. Numbers use `toFixed(1)`. Δ is printed
with an explicit sign (`+1.2`, `-0.4`, `0.0`).

## Report layout (stdout, Markdown, FR-013a)

```markdown
# Title quality benchmark

Topics: 10 · Titles: 200 · Generator: fnv1a32-1a2b3c4d

| Metric | Baseline | Current | Δ | Target | Status |
|---|---|---|---|---|---|
| Average total | 63.3 | 76.4 | +13.1 | ≥ 75.0 | met |
| Average curiosity | 37.9 | 58.0 | +20.1 | — | — |
| Average clarity | 93.8 | 94.0 | +0.2 | — | — |
| Average length | 91.4 | 98.1 | +6.7 | — | — |
| Average power words | 22.3 | 71.5 | +49.2 | — | — |
| Average keyword match | 71.1 | 72.0 | +0.9 | — | — |
| Zero-power-word titles | 129 (64.5%) | 22 (11.0%) | -107 (-53.5) | < 20% | met |
| Titles of 60+ characters | 40 (20.0%) | 4 (2.0%) | -36 (-18.0) | < 5% | met |

## Grammar (tricky topics)

Topics: 16 · Titles: 320 · Problems: 0 · SC-004: met

none
```

The figures above are illustrative, apart from the pre-feature baseline column (research R7).

- **Target and Status**: `≥ 75.0` total (SC-001), `< 20%` zero-power share (SC-002) and `< 5%` 60+
  share (SC-003). The status for these is `met` or `not met` from full-precision values. Every
  other row shows `—`.
- **Count rows**: show `count (pct%)`. Δ shows `count delta (pct-point delta)`.
- **Grammar section, when there are problems**: the `none` line is replaced by one line per
  problem, in fixture order and then title order:
  `- <topic>[ + keyword "<kw>"]: "<title>" — <error-type>`

## Merge check section (only with `--check`)

```markdown
## Merge check

PASS: every average is at or above baseline and there are no grammar problems.
```

Or, on failure (exit 1), one line per failing condition, in the order total, curiosity, clarity,
length, power words, keyword match, grammar:

```markdown
## Merge check

FAIL
- Average total below baseline: 63.1 < 63.3
- Average curiosity below baseline: 37.2 < 37.9
- Grammar: 3 problems on tricky topics
```

Comparisons use the full-precision values. A rounded display can show equal figures for a
failing metric; in that case 3 decimals are printed for both values so the failure is visible.
SC-001–SC-003 misses never appear here (FR-018).

## Baseline file

Its shape is defined in [data-model.md § Baseline](../data-model.md#baseline-benchbaselinejson).
The file is written with `JSON.stringify(value, null, 2) + '\n'` and is committed.
