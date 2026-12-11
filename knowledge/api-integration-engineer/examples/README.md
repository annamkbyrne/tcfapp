# api-integration-engineer: worked examples

Plain Node 22 ES modules tested with `node:test`. No npm install, no network calls and no real keys: every API is faked at `fetch`.

| Example | Shows | Run | Result (2026-12-11) |
|---|---|---|---|
| `01-retrying-claude-client/` | A Claude Messages client that follows the errors page: documented headers, a timeout, `retry-after`, `x-should-retry`, backoff 0.5–8 s, no retry on 400 or the spend-cap 429, 3 attempts max | `cd 01-retrying-claude-client && node --test` | 10/10 pass |
| `02-strict-matcher-tool/` | The Matcher's `strict: true` tool with a closed schema and an `enum` of curated IDs (forced `tool_choice` returns a 400 on Opus/Sonnet 5.5), plus a server-side validator that drops unknown IDs, guarantee language and race-based reasons | `cd 02-strict-matcher-tool && node --test` | 2/2 pass |
| `03-github-rate-limits/` | Wait logic from GitHub's rate-limit doc: primary (`x-ratelimit-reset`), secondary (`retry-after`, else ≥ 60 s then exponential), never retrying write 409/422 | `cd 03-github-rate-limits && node --test` | 6/6 pass |

A live check also ran on 2026-12-11: `gh api -i rate_limit` returned `x-ratelimit-limit` and `x-ratelimit-resource: core` headers, matching the documented header names. The limit was 15000 because that session token is a GitHub App token; a fine-grained PAT gets 5,000.
