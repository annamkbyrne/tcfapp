---
name: unit-function-tests
description: "Unit and function tests for Fanm with Vitest and mocked fetch: Scorecard scoring and tie order, allow-list matcher, budgets, Claude and GitHub fixtures. Use when writing or reviewing logic or Functions."
user-invocable: false
metadata:
  roster-skill: "Unit and function tests (Vitest, mocked fetch)"
  lead: qa-engineer
  shared-by: "frontend-builder, agent-console-engineer, api-integration-engineer, security-engineer"
---
# Unit and function tests

- Vitest for pure logic in `src/lib/` and `netlify/lib/`; tests in `tests/unit/` and `tests/functions/`.
- **Scorecard:** score = `round(points / 24 × 100)`; stages 0–24 Idea, 25–49 Launch, 50–74 Loan-ready, 75–89 Funded, 90–100 Scale (test both sides of each boundary); top-3 fixes are the lowest-scoring questions, skipping full marks, ties broken in order **2, 3, 1, 4, 6, 7, 8, 5**; Q8 "Prefer not to say" = 1 point; cases for all-max and all-zero.
- **Allow-list matcher:** `../`, `%2e%2e`, absolute paths, backslashes, null bytes, `NETLIFY.toml`, `.env.local`, deny beats allow.
- **Functions:** mock `fetch` with recorded fixtures for Claude (SSE stream with text, `input_json_delta`, `ping`, `overloaded_error`) and GitHub (200, 401, 403, 409, 422, 429). No real keys in CI.
- Approve flow: double approval → 409; stale `baseSha` → `stale`; denied path rejected at approval.
- Auth: 401 without a session; 403 on a wrong Origin; lockout after 5 failures.
- Background runner: two invocations for one `jobId` process it once.
