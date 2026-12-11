---
name: netlify-rate-limiting
description: "Netlify code-based rate-limit rules for Fanm functions and the app-level budgets behind them. Use when protecting an endpoint from abuse or cost."
user-invocable: false
metadata:
  roster-skill: "Netlify rate limiting"
  lead: netlify-engineer
  shared-by: "security-engineer, agent-console-engineer"
---
# Netlify rate limiting

- Set in the function: `export const config = { path, rateLimit: { windowLimit, windowSize, aggregateBy: ["ip", "domain"] } }`. `windowSize` is at most 180 s. The action is a 429 or a rewrite.
- **Free/Personal plans allow 2 rules per project, Pro 5.** Spend the 2 on: login (5 / 60 s per IP) and agent chat (20 / 60 s per IP). On Pro add the Scorecard/waitlist submit and job creation.
- Enforcement can lag up to 10 s. Function rate limits can't be set in `netlify.toml`.
- Behind the platform rules, keep **app-level budgets in Blobs** (strong consistency): daily messages, daily output tokens, one running job, proposals per hour, form submissions per email per day.
- Return a friendly 429 with when to try again, announced to screen readers.
