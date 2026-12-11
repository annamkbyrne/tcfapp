# Product-lead worked examples

| Example | What good looks like | Run | Result |
|---|---|---|---|
| `01-scorecard-feature/scorecard.feature` | Gherkin acceptance criteria straight from PRD Part VII #13. There is one `Rule` per business rule, a `Scenario Outline` table for the score-to-stage mapping, the tie-order and "Prefer not to say" edge cases, and a hard-rule Rule (never promise funding) | `node check-feature.mjs` (`@cucumber/gherkin` 43.1.0) | **PASS**: 3 rules, 5 scenarios, 8 outline rows |
| `02-backlog-slice/scorecard-demo-slice.md` | A prioritised slice (MoSCoW) with one owner per story, the acceptance criteria and a hard-rule check for each story, what is out of scope, the definition of done, and which stories can run in parallel | Reviewed against the PRD | n/a |

## What the checker catches (run 2026-12-11)
`check-feature.mjs` parses the file with the official Cucumber parser and recomputes every outline row with the PRD formula, `round(points / 24 × 100)` plus the stage bands. Two negative checks were run:
- The `21 → 88` row's stage was changed to "V. Scale". The checker printed `FAIL score 88: table says V. Scale, rule gives IV. Funded`.
- The colon was removed from a `Rule:` keyword. The parser threw `(29:3): expected: … got 'Rule The three fixes…'`. This is the "wrong colon" trap the Gherkin reference warns about.

The file was restored after each check, and it passes again.
