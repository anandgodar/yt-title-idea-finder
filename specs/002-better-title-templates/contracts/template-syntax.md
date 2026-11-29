# Contract: Template syntax and slot filling

This contract covers the `TEMPLATES` entries in `src/lib/config.ts`, as interpreted by
`generator.ts` with `grammar.ts`. A template is a `Template` (see data-model), and its `text` uses
the placeholders below. Every placeholder matches `/\{([^{}]+)\}/`.

## Subject phrase

A template's **subject** is the phrase in its `topic` or `keyword` slot. A template uses one or
the other, never both.

- Templates that use `topic` slots take the normalized topic.
- Templates that use `keyword` slots take the keyword when one was given. Otherwise they take the
  full normalized topic (research R4; this replaces the old `mainTerms.join(' ')` fallback).

The subject is analysed once with `analyzePhrase()`, and its `traits` decide whether the template
can be used (`avoid`) and how the slot forms below render.

## Slot forms

| Placeholder | Renders | Example (espresso machine / air fryers / coffee / the keto diet / learn piano) |
|---|---|---|
| `{topic}` / `{keyword}` | The bare `core` (leading article removed, gerund for verb phrases) | espresso machine / air fryers / coffee / keto diet / learning piano |
| `{a:topic}` / `{a:keyword}` | singular → `a`/`an` + core, or the typed `the`; plural or uncountable → core | an espresso machine / air fryers / coffee / the keto diet / learning piano |
| `{the:topic}` / `{the:keyword}` | singular → `the` + core; otherwise core | the espresso machine / air fryers / coffee / the keto diet / learning piano |
| `{S\|P}` (e.g. `{Is\|Are}`, `{Does\|Do}`, `{It\|They}`, `{Fails\|Fail}`) | `S` for singular or uncountable, `P` for plural | Is / Are / Is / Is / Is |
| `{number}` `{outcome}` `{constraint}` `{mistake}` `{alternative}` `{audience}` `{timeframe}` | Seeded pick from `SLOT_WORDS[name]` (unchanged mechanism) | — |

After filling, the result has its whitespace collapsed and goes through `toTitleCase` (unchanged).
Articles inserted mid-title therefore come out lowercase ("Is an Espresso Machine…"), and they
are capitalized at the start of the title or after a colon.

## `avoid` (FR-002)

The template is dropped, before the seeded shuffle, when the subject's traits intersect `avoid`.
Authoring rules:

| Usage in text | Must avoid |
|---|---|
| Bare `{topic}` as a **modifier** before a noun ("{topic} Mistakes", "{number} {topic} Tips") | `plural`, `verbPhrase`, `postModified` |
| Bare `{topic}` as a standalone noun phrase ("Master {topic}") | `singular` (use `{the:topic}` or `{a:topic}` instead) |
| Possessive ("Your {topic}") | `verbPhrase` |
| A long static text (more than about 30 characters of fixed words) | `long` |
| Possessive ("Your {topic}"), modifier, or adjective before the subject | `determined` (the user's own "my …") |
| Anything but a subject-first `{subject}: …` template | `clause` (a question or bare "how to" is not a noun) |
| "{keyword} Success", "Better at {topic}", "Master Your {keyword}" | `mass` (and `uncountable` for "Your") |
| Price comparison ("Cheap vs Expensive", "Cheap or Premium", "Cheap vs Pricey") | `animate`, `intangible`, `activity` (T049, T055) |
| Possessive, modifier, adjective, price comparison, "Which", "Better at", "Success", "Master {the:topic}" | `fixedName` (T056) |

Every pattern keeps at least 4 short forms (≤ ~22 characters of fixed text) so that a subject of
up to 37 rendered characters still gives titles under 60 (T038, tested in `templates.test.ts`).

## Generation algorithm (changes from feature 001 in bold)

For each pattern, in `PATTERNS` order:

1. **Filter** the pattern's templates by `avoid` against their subject's traits.
2. Shuffle the filtered list with the shared PRNG (unchanged).
3. Split it into a keyword pool and a topic pool when a keyword was given (unchanged), and follow
   the plan `[kw, topic, kw, topic]`, or `[any × 4]` with no keyword.
4. `draw()` fills the slots. A duplicate is redrawn up to `DUPLICATE_RETRIES` times (unchanged).
   **A draft of 60 or more characters is treated as a soft failure: redraw, then try the next
   template, while remembering the shortest over-length draft. That draft is used only if no
   compatible template gives a title under 60 characters.** A draft under the 30-character ideal
   is a soft failure in the same way (Phase 7): the longest one is remembered and used only when
   no compatible template gives 30–59 characters, before any 60+ draft is considered.
5. Interleave the results and score them with the unchanged `scoreTitle` (unchanged).

The PRNG is consumed in a fixed order, so the output stays a pure function of `(topic, keyword)`
(FR-009).

## Authoring checklist (tested in `templates.test.ts`)

- The static text has 1 or 2 power words, and the static text plus any slot word combination
  never has 3 or more.
- The static text passes at least 2 curiosity checks (hook or question mark, number slot,
  contrast word, outcome word, gap phrase).
- The template genuinely fits its pattern (FR-006). This is a reviewer check, and the pattern's
  defining marker is asserted by a test: Versus has "vs" or "or", Question ends in "?", Number +
  Method has `{number}`, Mistake + Fix has "mistake"/"fix"/"stop"/"wrong", and Outcome +
  Constraint has an outcome word plus a constraint or timeframe slot or a "without/in/on" limit.
- For every trait combination, each pool keeps at least 4 usable templates.
