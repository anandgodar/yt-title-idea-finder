# Contract: CSV export format

Source: FR-021 to FR-024 and Clarifications (2026-11-28).

| Property       | Value |
|----------------|-------|
| Encoding       | UTF-8, **with** a leading BOM (`EF BB BF`) |
| MIME type      | `text/csv;charset=utf-8` |
| Delimiter      | `,` |
| Line ending    | `CRLF` (`\r\n`) after **every** row, including the last |
| Quoting        | RFC 4180: wrap a field in `"` iff it contains `,` `"` `\r` or `\n`; double any inner `"` |
| Header (exact) | `Title,Pattern,Characters,Curiosity,Clarity,Length,Power Words,Keyword Match,Total` |
| Rows           | Exactly 20, all ideas, in the **current sort order**, ignoring the filter |
| Numbers        | Whole integers, no padding, no `%` |
| Pattern        | Display label, e.g. `Mistake + Fix` |
| Characters     | Grapheme count, the same number shown in the UI |
| Injection guard| A title starting with `=`, `+`, `-` or `@` is prefixed with `'` |
| File name      | `title-ideas-<slug>.csv`, e.g. `title-ideas-home-espresso-for-beginners.csv`; `title-ideas.csv` if the slug is empty |

## Example (illustrative values)

```text
﻿Title,Pattern,Characters,Curiosity,Clarity,Length,Power Words,Keyword Match,Total\r\n
Make Café-Quality Espresso at Home for Under $200,Outcome + Constraint,49,40,100,100,100,80,84\r\n
"Espresso ""Rules"" Nobody Tells You, Explained",Question,43,40,80,100,60,100,76\r\n
```

## Acceptance tests (unit, `tests/unit/csv.test.ts`)

1. Header row matches the string above byte for byte.
2. `toCsv(ideas).split('\r\n')` yields 22 parts: header, 20 rows, and a trailing empty string.
3. A title with `,` and `"` round-trips through a minimal RFC 4180 parser to the exact original.
4. `é`, `$`, `&` and emoji survive. The BOM is added by `downloadCsv`, which is checked in the E2E test by reading the downloaded bytes.
5. `exportFileName('  Café   Crème!! ')` returns `'title-ideas-cafe-creme.csv'`.
