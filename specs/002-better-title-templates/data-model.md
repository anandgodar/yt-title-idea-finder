# Data Model: Better Title Templates

The types below are additions or changes to `src/lib/types.ts` (product) and `bench/run.ts`
(tooling). Feature 001 types that are not listed here are unchanged.

## Product types (`src/lib/types.ts`)

### TopicTrait

```ts
type TopicTrait =
  | 'singular'      // countable, one: "espresso machine", "ukulele"
  | 'plural'        // "air fryers", "one-pot meals"
  | 'uncountable'   // "coffee", "personal finance", gerunds, -ics, leading-verb phrases
  | 'verbPhrase'    // starts with a listed imperative verb and has ≥ 2 words: "learn piano"
  | 'postModified'  // a preposition after the first word: "home espresso for beginners"
  | 'long'          // ≥ 5 words or ≥ 35 characters
  | 'mass'          // uncountable substance, not an activity or field: "coffee", "news", "glass" (T041/T043)
  | 'determined'    // opens with the user's own possessive/demonstrative: "my first marathon" (T039)
  | 'clause'        // not a noun phrase: "why sourdough fails", a bare "how to", function words only (T040)
  | 'activity'      // uncountable activity or field, the counterpart of `mass`: "chess", "video editing" (T055)
  | 'fixedName';    // a typed "the" before a head that is no known common noun: "the beatles" (T056)
```

Phases 8–9 also added `unknownCount`, `superlative`, `animate` and `intangible`; `src/lib/types.ts` holds
the full list with comments. An uncountable noun phrase is exactly one of `mass` or `activity`. A
`fixedName` always renders with its own "the", whatever the slot form.

Exactly one of `singular`, `plural` or `uncountable` applies. The other traits are optional
flags. A `clause` is treated as `uncountable` (singular agreement, no article). "how to X" is
rewritten to the gerund core ("how to start a podcast" → "starting a podcast", `verbPhrase`).
`determined` and `clause` subjects always render bare: no article is ever added before them.

### PhraseInfo (output of `analyzePhrase(phrase)`)

| Field | Type | Rule (research R3) |
|---|---|---|
| `raw` | string | The normalized phrase as given. |
| `core` | string | `raw` with any leading article removed. For `verbPhrase`, the gerund form ("learning piano"). |
| `leadingArticle` | `'the' \| 'a' \| 'an' \| null` | The stripped first word, if it was an article. |
| `head` | string | The last word before the first preposition, or the last word. |
| `number` | `'singular' \| 'plural' \| 'uncountable'` | From `head` and the lexicon. |
| `vowelSound` | boolean | Of `core`'s first word, with the documented exceptions. |
| `traits` | `TopicTrait[]` | `number` plus whichever flags apply. Sorted, no duplicates. |

**Validation**: `core` is never empty. `analyzePhrase` is pure and total: any normalized
non-empty string returns a value.

### Template (changed)

| Field | Type | Notes |
|---|---|---|
| `id` | string | Unchanged format (`oc-1` … `q-12`). |
| `text` | string | Uses the slot syntax in [contracts/template-syntax.md](./contracts/template-syntax.md). |
| `avoid` | `readonly TopicTrait[]` (optional) | The template is not used when its subject phrase has any of these traits. |

**Invariants** (enforced by `tests/unit/templates.test.ts`):

- 12 templates per pattern: 6 subject-`{topic}` and 6 subject-`{keyword}`. A template has exactly
  one subject kind.
- For every reachable trait set (each `number` × each subset of flags), every pattern keeps at
  least 4 compatible templates in each pool.
- The template's static text plus the worst-case slot words contain 1–2 power words from
  `POWER_WORDS`, never 3 or more.
- The static text satisfies at least 2 of the 5 curiosity checks.
- No unknown slot names, and agreement tokens only appear in templates that have a subject.

`TitleIdea`, `IdeaSet`, `TitleRequest` and `ScoreBreakdown` are **unchanged** (FR-012). The
`templateId` values change because the templates change.

### Config additions (`src/lib/config.ts`)

`GRAMMAR` (data only):

- `prepositions`
- `uncountableHeads`
- `irregularPlurals`
- `notPluralEndings` (`ss`, `us`, `is`, `ics`)
- `consonantSoundPrefixes`
- `silentH`
- `vowelDigits`
- `leadingVerbs`
- `gerundDoubling`
- `longWords: 5`
- `longChars: 35`

The scoring constants are untouched.

## Tooling types (`bench/`)

### BenchmarkTopic (`bench/topics.json`)

```json
[{ "topic": "home espresso for beginners", "keyword": "espresso machine" }, { "topic": "chess", "keyword": "opening traps" }, …]
```

There are exactly 10 entries, and `keyword` is optional. Changing them needs a constitution-level
reason (Principle V).

### TrickyTopic (`bench/tricky-topics.json`)

| Field | Type | Notes |
|---|---|---|
| `topic` | string | |
| `keyword` | string (optional) | Only on the keyword-insertion entry. |
| `kinds` | `Kind[]` | Ground truth for the checker. |
| `keywordKinds` | `Kind[]` (optional) | Tags for the keyword phrase. |

`Kind` = `singular` \| `plural` \| `uncountable` \| `vowel-sound` \| `consonant-sound` \| `long`
\| `leading-article` \| `leading-verb` \| `keyword-insertion`.

`Kind` is deliberately a separate vocabulary from the product's `TopicTrait` (e.g. `leading-verb`
vs `verbPhrase`; no trait for a leading article, which `PhraseInfo.leadingArticle` covers). The
checker judges titles against these hand-written tags, never against `analyzePhrase()`, so a
generator bug cannot hide itself (plan § Summary, research R8). Do not merge or alias the two.

The file holds exactly the 16 entries from FR-016 (320 titles). Each entry has exactly one of
singular, plural or uncountable, and exactly one of vowel-sound or consonant-sound.

| Topic | Kinds |
|---|---|
| air fryers | plural, vowel-sound |
| houseplants | plural, consonant-sound |
| sourdough starters | plural, consonant-sound |
| electric guitar | singular, vowel-sound |
| online course | singular, vowel-sound |
| hour-long workout | singular, vowel-sound |
| ukulele | singular, consonant-sound |
| one-pot meals | plural, consonant-sound |
| coffee | uncountable, consonant-sound |
| home espresso | uncountable, consonant-sound |
| personal finance | uncountable, consonant-sound |
| budget meal prep for college students | uncountable, consonant-sound, long |
| beginner watercolor painting techniques | plural, consonant-sound, long |
| the keto diet | singular, consonant-sound, leading-article |
| learn piano | uncountable, consonant-sound, leading-verb |
| home espresso for beginners + kw "espresso machine" | uncountable, consonant-sound, keyword-insertion; keywordKinds: singular, vowel-sound |

### GrammarProblem

`{ topic: string; keyword?: string; title: string; type: ErrorType; detail: string }`

`ErrorType` = `wrong-article` \| `article-before-plural-or-uncountable` \| `doubled-word` \|
`number-disagreement` \| `determiner-before-verb-phrase`

### Metrics (full precision, `number`)

| Key | Meaning |
|---|---|
| `avgTotal` | Mean of `score.total` over the 200 titles. |
| `avgCuriosity` | Mean of the curiosity sub-score. |
| `avgClarity` | Mean of the clarity sub-score. |
| `avgLength` | Mean of the length sub-score. |
| `avgPowerWords` | Mean of the power-words sub-score. |
| `avgKeywordMatch` | Mean of the keyword-match sub-score. |
| `zeroPowerCount` | Count of titles where `components.powerWords.matches` is empty. |
| `zeroPowerPct` | `zeroPowerCount / titles × 100`. |
| `over60Count` | Count of titles where `score.overLength` is true. |
| `over60Pct` | `over60Count / titles × 100`. |
| `grammarProblems` | Count over the 320 tricky titles. |

### BenchResult

`{ generator: string; topics: 10; titles: 200; metrics: Metrics; problems: GrammarProblem[] }`

### Baseline (`bench/baseline.json`)

```json
{
  "schemaVersion": 1,
  "current":  { "generator": "fnv1a32-…", "topics": 10, "titles": 200, "metrics": { … } },
  "previous": null | { "generator": "…", "topics": 10, "titles": 200, "metrics": { … }, "reason": "…" }
}
```

**State transitions**:

1. *Capture* (no file yet): `--write-baseline` writes `current`, and `previous` is `null`.
2. *Reset* (file exists): `--write-baseline --reason "…"` moves `current` to `previous` (adding
   `reason`), then writes a new `current`. A missing `--reason` exits with status 2.

During this feature, `current` is the pre-feature measurement. The final change performs one
reset (FR-015a).

### GateFailure

`{ metric: 'avgTotal' | 'avgCuriosity' | … | 'grammar'; baseline?: number; current: number }`

A sub-score fails when `current < baseline` (equal passes). Grammar fails when
`grammarProblems > 0`. SC-001–SC-003 never produce a GateFailure.
