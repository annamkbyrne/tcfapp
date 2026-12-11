---
name: ci-release-gate
description: "The Fanm CI and release gate: lint, unit, build, Playwright and axe on Deploy Previews and on main, Lighthouse budgets. Use when changing CI or deciding whether something can ship."
user-invocable: false
metadata:
  roster-skill: "CI and release gate"
  lead: qa-engineer
  shared-by: "netlify-engineer, orchestrator"
---
# CI and release gate

On every PR (GitHub Actions): lint → unit and function tests → build (with the bundle secret scan) → Playwright and axe against the **Deploy Preview** → Lighthouse mobile budgets.

Because Agent Console approvals commit straight to `main` without a PR, run the same suite on **every push to `main`** and show the result in the Console next to the commit.

Ship only when: all checks pass, the acceptance criteria are met, PRD hard rules hold, and security-relevant changes have `security-engineer` sign-off. QA may block a release and must say why, how to reproduce and how severe.

`.github/workflows/**` is on the Console deny-list and the token has no Workflows permission, so agents can't weaken the gate. Changes to CI go through a PR reviewed by `qa-engineer` and `security-engineer`.
