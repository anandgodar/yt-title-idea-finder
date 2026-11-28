# Contract: UI (accessible names and roles)

The Playwright smoke test and assistive technology both rely on these names, so they are a contract.
Selectors use **roles and accessible names** (`getByRole`, `getByLabel`), not CSS classes.
`data-testid` is used only where no accessible role exists.

## Input form (`<form>`; submitting by Enter or the button calls Generate, FR-002)

| Element | Role / name | Notes |
|---------|-------------|-------|
| Topic   | `textbox` "Topic or niche" | `required`, `maxLength=100`, visible counter `n/100` linked by `aria-describedby` |
| Keyword | `textbox` "Target keyword (optional)" | `maxLength=60`, counter `n/60` |
| Generate| `button` "Generate" | |
| Error   | `alert` | "Enter a topic to generate ideas." shown on empty submit (FR-003); focus returns to Topic |

## Toolbar (shown once results exist)

| Element | Role / name | Notes |
|---------|-------------|-------|
| Sort    | `combobox` "Sort" | Options: "Generated order", "Score: high to low", "Score: low to high" |
| Filter  | `combobox` "Pattern" | Options: "All patterns", then the 5 pattern labels |
| Count   | text, `data-testid="match-count"` | e.g. "Showing 4 of 20" (FR-018) |
| Export  | `button` "Export CSV" | `disabled` until results exist (FR-024) |
| Polish  | `switch` (`<input type="checkbox" role="switch">`) "AI polish" | Off by default. When no key: `disabled`, with `aria-describedby` pointing to the text "AI polish needs an API key configured locally. Everything else works without it." |
| Notice  | `status` | Polish failure notice (FR-028); non-blocking and dismissible |

## Results

| Element | Role / name | Notes |
|---------|-------------|-------|
| List    | `list` "Title ideas" | `<ol>` |
| Item    | `listitem` | Shows title text, pattern badge, character count (with "over 60" styling and text when ≥ 60), total score, the 5 sub-scores, and an "AI-polished" badge if polished |
| Expand  | `button` "Why this score" | `aria-expanded`, `aria-controls` = panel id |
| Panel   | `region` labelled by the title | 5 component rows (value, rule, evidence, checks) plus the formula line (FR-015/016) |
| Copy    | `button` "Copy title" | Confirmation "Copied" is shown inline and in the live region (FR-020) |
| Empty   | text + `button` "Show all patterns" | Shown only if a filter yields 0 results |

## Live region

- One visually hidden `<div role="status" aria-live="polite">` at the app root.
- Announces: "20 title ideas generated", "Sorted by score, high to low", "Showing 4 Versus ideas",
  "Copied: <title>", "AI polish applied", "AI polish unavailable: <reason>" (FR-033).

## Keyboard and focus (FR-032)

- Tab order: Topic → Keyword → Generate → Sort → Pattern → AI polish → Export → then, for each item: Why this score → Copy.
- Every interactive element shows a visible `:focus-visible` outline: at least 2px, contrast ≥ 3:1 against adjacent colours.
- `Escape` inside an open panel collapses it and returns focus to its toggle.

## Contrast (FR-034)

- Colour tokens are defined once in `src/styles/tokens.css`. Body text contrast is ≥ 4.5:1 and UI
  borders, badges and focus rings are ≥ 3:1. axe-core verifies this in the smoke test.
