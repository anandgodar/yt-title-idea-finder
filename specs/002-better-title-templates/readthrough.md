# SC-010 read-through: Better Title Templates

**Method**: 10 varied topics that are not in the benchmark (singular, plural, uncountable, verb phrase,
leading article, with and without keyword). From each generated set, 4 titles are taken at fixed
positions `k mod 5`, `5 + (k+1) mod 5`, `10 + (k+2) mod 5`, `15 + (k+3) mod 5` (k = topic index), so every
pattern is sampled and the choice does not depend on the titles. Each title is judged as written:

- **publish**: would publish as is.
- **tweak**: would publish with one minor wording change.
- **reject**: would not publish.

**Result**: 22 publish, 13 tweak, 5 reject → **35 of 40 publishable** (target ≥ 30: met).

An earlier pass, on the first template draft, scored 33 of 40. It rejected "Easy or Proven Way?", "Fast vs Slow",
"Is … Really the Best?" and "{topic} Success" used with products. Those templates were rewritten, and
"Success" is now limited to uncountable (activity) subjects. The rejects that remain are meaning problems,
not grammar problems: a template phrase ("master", "cheap vs pricey", "quick fix") that does not suit what the
topic is. A rule-based generator cannot see that, and it is the known limit noted in research R3.

| # | Input | Pattern | Title | Score | Verdict | Note |
|---|---|---|---|---|---|---|
| 1 | standing desk | outcome-constraint | Standing Desk: How to Master It Fast on a Budget | 88 | tweak | "master" a desk is a stretch; "set up" reads better |
| 2 | standing desk | mistake-fix | Standing Desk: How to Fix Common Mistakes Fast | 88 | publish |  |
| 3 | standing desk | number-method | Standing Desk in 7 Simple Steps: Faster Results | 88 | tweak | "faster results" is vague for a product |
| 4 | standing desk | versus | Standing Desk: Beginner vs Pro, Honest Results | 80 | tweak | "Beginner vs Pro" fits a skill better than a desk |
| 5 | running shoes | mistake-fix | Running Shoes: 7 Mistakes to Stop (Easy Fix) | 92 | publish |  |
| 6 | running shoes | number-method | Running Shoes: 10 Essential Steps to Master Them | 88 | reject | "master" running shoes makes no sense |
| 7 | running shoes | versus | Budget vs Premium Running Shoes: The Surprising Winner | 80 | publish |  |
| 8 | running shoes | question | What Makes Running Shoes So Easy to Master? | 88 | reject | "master" running shoes makes no sense |
| 9 | personal finance + emergency fund | number-method | Emergency Fund: 7 Best Secrets the Pros Use | 84 | publish |  |
| 10 | personal finance + emergency fund | versus | Personal Finance: Best Value or Hype? | 60 | reject | "best value or hype" does not fit a field like personal finance |
| 11 | personal finance + emergency fund | question | Which Emergency Fund Is Actually Best for Busy Parents? | 76 | tweak | "Which Emergency Fund Account…" would be clearer |
| 12 | personal finance + emergency fund | outcome-constraint | Personal Finance Success in 2 Weeks: The Proven Secret | 72 | publish |  |
| 13 | learn piano | versus | Learning Piano: Beginner vs Pro (Surprising) | 66 | tweak | "(Surprising)" tag is weak |
| 14 | learn piano | question | What Makes Learning Piano So Easy to Master? | 74 | publish |  |
| 15 | learn piano | outcome-constraint | Learning Piano on a Budget: Why the Best Improve Fast | 74 | publish |  |
| 16 | learn piano | mistake-fix | Learning Piano: 10 Mistakes I Wish I Knew About | 66 | publish |  |
| 17 | the keto diet | question | Is the Keto Diet a Secret Weapon? | 80 | publish |  |
| 18 | the keto diet | outcome-constraint | Keto Diet in 7 Days? Easy Wins | 84 | tweak | "Easy Wins" is generic |
| 19 | the keto diet | mistake-fix | 5 Keto Diet Mistakes and the Simple Fix | 88 | publish |  |
| 20 | the keto diet | number-method | Keto Diet: 5 Proven Tips for Faster Progress | 88 | publish |  |
| 21 | houseplants | outcome-constraint | Houseplants on a Budget: The Secret to Faster Results | 88 | tweak | "faster results" is vague for plants |
| 22 | houseplants | mistake-fix | Houseplants: 3 Mistakes, One Secret Fix | 92 | publish |  |
| 23 | houseplants | number-method | Houseplants in 7 Simple Steps: Faster Results | 88 | tweak | "faster results" is vague for plants |
| 24 | houseplants | versus | Budget vs Premium Houseplants: The Surprising Winner | 80 | publish |  |
| 25 | dog training + leash pulling | mistake-fix | 3 Leash Pulling Mistakes Beginners Make (Easy Fix) | 84 | publish |  |
| 26 | dog training + leash pulling | number-method | Dog Training in 7 Simple Steps: Faster Results | 68 | publish |  |
| 27 | dog training + leash pulling | versus | Leash Pulling: Cheap vs Pricey, Honest Results | 76 | reject | price comparison does not fit a behaviour problem |
| 28 | dog training + leash pulling | question | Is Dog Training a Secret Weapon? | 60 | publish |  |
| 29 | bake bread | number-method | Baking Bread: 10 Easy Steps to Faster Results | 74 | tweak | "faster results" is vague |
| 30 | bake bread | versus | Baking Bread: Quick Fix or Real Fix? | 70 | publish |  |
| 31 | bake bread | question | Baking Bread: Are You Making These 7 Mistakes? | 66 | publish |  |
| 32 | bake bread | outcome-constraint | Baking Bread in One Weekend? Easy Wins | 66 | tweak | "Easy Wins" is generic |
| 33 | mechanical keyboard | versus | The Best Mechanical Keyboard Choice: Cheap or Premium? | 80 | publish |  |
| 34 | mechanical keyboard | question | Mechanical Keyboard: What's the Quick Fix? | 80 | reject | "quick fix" implies a problem the topic does not name |
| 35 | mechanical keyboard | outcome-constraint | Mechanical Keyboard in One Weekend? Easy Wins | 80 | tweak | "Easy Wins" is generic |
| 36 | mechanical keyboard | mistake-fix | Mechanical Keyboard: Stop These 7 Simple Mistakes | 88 | publish |  |
| 37 | drone photography + night shots | question | Night Shots: What's the Secret? | 76 | publish |  |
| 38 | drone photography + night shots | outcome-constraint | Drone Photography Success in 30 Days: The Proven Secret | 72 | tweak | "Success" is vague |
| 39 | drone photography + night shots | mistake-fix | Night Shots: 3 Wrong Moves and the Simple Fix | 80 | publish |  |
| 40 | drone photography + night shots | number-method | Drone Photography in 5 Simple Steps: Faster Results | 68 | tweak | "faster results" is vague |
