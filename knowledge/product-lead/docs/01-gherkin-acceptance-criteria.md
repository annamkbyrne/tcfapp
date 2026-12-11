# Gherkin for acceptance criteria

Source: https://cucumber.io/docs/gherkin/reference/ (fetched 2026-12-11)

- One **`Feature:`** per `.feature` file, first primary keyword. Free text under it (business rules) is ignored at runtime but shown in reports.
- **`Rule:`** (Gherkin 6+) groups the examples that illustrate one business rule.
- **`Example:`** = **`Scenario:`**. Recommended **3–5 steps** per example.
- Steps: **`Given`** puts the system in a known state (past, no user interaction), **`When`** is the event or action, **`Then`** is an **observable** outcome (UI, message, report), **not** a database row. `And` / `But` continue; `*` for list-like steps.
- Step keywords are ignored when matching step definitions, so `Given there is money` and `Then there is money` are duplicates: write unambiguous domain language.
- "Imagine it's 1922": describe behaviour without UI or technology details; those live in step definitions.
- **`Background:`** holds `Given` steps shared by every scenario in a Feature or Rule. Keep it short (≤ 4 lines) and vivid.
- **`Scenario Outline:`** (= `Scenario Template`) + **`Examples:`** table runs once per row; parameters are `<name>`.
- Secondary: `"""` doc strings, `|` data tables (escape `\|`, `\n`, `\\`), `@tags`, `#` comments (line start only; no block comments).
- Colons: `Feature:`, `Rule:`, `Scenario:`, `Background:`, `Examples:` take one; step keywords don't. A wrong colon makes tests be ignored.
- Use the users' own language (`# language:` header for others).

## Fanm rules for criteria
- Every story has a `.feature` with at least one happy path, one edge case and one hard-rule scenario (SAMPLE label, no promise of funding, no race-based eligibility).
- Numbers that matter (scores, thresholds, tie order) go in `Scenario Outline` tables so QA can automate them directly.
