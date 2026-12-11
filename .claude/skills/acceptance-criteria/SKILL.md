---
name: acceptance-criteria
description: "Writing testable acceptance criteria and a definition of done for Fanm tasks. Use when starting a feature or checking whether work is finished."
user-invocable: false
metadata:
  roster-skill: "Acceptance criteria and definition of done"
  lead: product-lead
  shared-by: "qa-engineer, orchestrator"
---
# Acceptance criteria and definition of done

Write criteria as observable Given / When / Then statements tied to the founder need they serve, citing their source (a decision in `docs/decisions.md`, research, a standard, or the PRD passage that inspired them), for example:
"Given the Scorecard email step, when the email has no @, then the button stays disabled and the message 'That email is missing an @ — mind checking it?' is announced."

Every feature's definition of done:
- Criteria pass in a Playwright test on a Deploy Preview (mobile and desktop).
- axe reports 0 violations on each new UI state, and keyboard and screen-reader checks are done.
- Hard rules hold (SAMPLE labels, no guarantees).
- Copy lives in `src/lib/copy/`, not hard-coded.
- No secret reaches the browser bundle.
- Docs updated if behaviour or architecture changed.
