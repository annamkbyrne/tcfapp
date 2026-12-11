# Orchestrator worked examples

Both were run on 2026-12-11 with Node 22 (`node --test` in each folder). Both read the real agent list from `.claude/agents/`.

| Example | What good looks like | Result |
|---|---|---|
| `01-parallel-plan/` | `plan.json` splits "Ship the Scorecard" into 4 waves. Every task has one owner and disjoint files, and starts in the earliest wave its dependencies allow. `check-plan.mjs` enforces this, and it flags protected paths (`netlify/**`) that must go through a normal commit. `brief-example.md` shows a brief that carries the earlier Handoffs | 5/5 pass; `node check-plan.mjs plan.json ../../../../.claude/agents` gives `ok: true` |
| `02-handoff-routing/` | `handoff.mjs` parses the CLAUDE.md Handoff block (repeated `Next:` lines allowed) and routes each one. It adds the security gate when a change touches Functions, auth or AI, and the QA gate when checks were "not run". Open questions go to the user, not to another expert | 4/4 pass, after a fix |

A bug was found and fixed while writing this: repeated `Next:` lines overwrote each other. The parser now appends them, and it splits `Files changed` on commas.

Wave 1 of the plan starts four experts at once. On the Agent tool that is four Agent calls in one message.
