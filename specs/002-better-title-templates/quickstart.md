# Quickstart: validating Better Title Templates

**Prerequisites**: Node ≥ 20 and `npm install` done. No `.env` and no network are needed.

## 1. Capture the pre-feature baseline (first implementation task)

Run this on the generator as it was **before** any template change:

```sh
npm run bench -- --write-baseline
git add bench/ && git commit -m "bench: add benchmark and capture pre-feature baseline"
```

**Expected**: `bench/baseline.json` exists with `previous: null`. The report's Current column is
about total 63.3, curiosity 37.9, power words 22.3, 129/200 zero-power-word titles and 40/200 titles
of 60+ characters (research R7). Note the difference from the spec's 64.8 in the change
description.

## 2. Determinism and speed (US2-3, SC-009)

```sh
npm run bench > /tmp/a.md && npm run bench > /tmp/b.md && diff /tmp/a.md /tmp/b.md && echo identical
time npm run bench
```

**Expected**: prints `identical`, with a wall time under 10 s.

## 3. Unit tests

```sh
npm test
```

**Expected**: everything passes. That includes:

- `grammar.test.ts`
- `grammar-check.test.ts`: known-bad titles are flagged for all 5 error types.
- `templates.test.ts`: coverage per trait, power-word counts, and scorer constants unchanged.
- `bench.test.ts`: report layout, and the gate cases: equal to baseline passes, a lower sub-score
  fails, and an SC target miss alone passes.
- `generator.test.ts`: the existing invariants, plus hand-approved titles for singular, plural,
  vowel-sound and multi-word topics.

## 4. Merge gate (FR-018)

```sh
npm run bench -- --check; echo "exit=$?"
```

**Expected after the template rework**: `PASS` and `exit=0`. The Grammar section says
`Problems: 0 · SC-004: met`. The Status column should show `met` for total ≥ 75, zero-power < 20%
and 60+ < 5% (the feature's goals; a miss is reported but does not fail the check).

To see the gate fail, temporarily edit a value in `bench/baseline.json` (e.g. raise
`avgCuriosity` by 100), rerun the command, and confirm you get `exit=1` with a line naming
curiosity. Then revert the edit.

## 5. Spot-check the spec scenarios in the app

```sh
npm run dev
```

| Input (topic + keyword) | Look for |
|---|---|
| `espresso machine` | No "Does Espresso Machine"; the topic takes an article where a verb needs one ("Why Is the Espresso Machine So Hard to Master?") (US1-1) |
| `espresso machine` + `milk frothing` | "Honest Review: Is an Espresso Machine Really Worth It?" (US1-1) |
| `sourdough starters` (+ `hydration`) | "Are Sourdough Starters…", "Why Your Sourdough Starters Fail (and the Easy Fix)"; never "Fails" or "a Sourdough Starters" (US1-2) |
| `electric guitar` + `chords` / `ukulele` + `chords` | "an Electric Guitar" / "a Ukulele" (US1-3) |
| `budget meal prep for college students` | Grammatical titles; at least one per pattern under 60 characters (US1-4) |
| any topic | 20 ideas, 4 per pattern, same output after a reload (US1-5, US3-2) |

## 6. Final change (FR-015a, FR-020)

```sh
npm run bench -- --check > before-reset.md     # must PASS against the pre-feature baseline
npm run bench -- --write-baseline --reason "002-better-title-templates: templates reworked"
```

**Expected**: `bench/baseline.json` now has the new figures in `current` and the pre-feature ones
in `previous` with the reason. Paste the pre-feature report (step 1) and `before-reset.md` into the
PR description.
