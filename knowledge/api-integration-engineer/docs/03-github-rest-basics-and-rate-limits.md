# GitHub REST API: versioning, auth and rate limits

Sources (read 2026-12-11):
- Rate limits: https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
- Repository contents: https://docs.github.com/en/rest/repos/contents
- Git Database (trees, commits, refs): https://docs.github.com/en/rest/git/trees, https://docs.github.com/en/rest/git/commits, https://docs.github.com/en/rest/git/refs

## Request basics

```
Accept: application/vnd.github+json
Authorization: Bearer <fine-grained PAT, Functions env var only>
X-GitHub-Api-Version: 2026-03-10
```

## Primary rate limits

- Unauthenticated: 60 requests per hour per IP. A personal access token: **5,000 per hour**, shared with anything else acting as that user.
- Every response has `x-ratelimit-limit`, `-remaining`, `-used`, `-reset` (UTC epoch seconds) and `-resource`. These headers are authoritative. `GET /rate_limit` doesn't count against the primary limit.
- Over the limit you get a **403 or 429** with `x-ratelimit-remaining: 0`. Don't retry before `x-ratelimit-reset`.

## Secondary rate limits

- At most **100 concurrent requests**.
- At most 900 points per minute per REST endpoint. GET, HEAD and OPTIONS cost 1 point; POST, PATCH, PUT and DELETE cost 5.
- At most 90 s of CPU time per 60 s.
- Content creation: about **80 per minute and 500 per hour**. Commits count.
- When you hit one: if there is `retry-after`, wait that long. If `x-ratelimit-remaining` is 0, wait until `x-ratelimit-reset`. **Otherwise wait at least one minute**, then back off exponentially and give up after N tries. "Continuing to make requests while you are rate limited may result in the banning of your integration."

## Client rules for Fanm

- Serialise writes (the docs warn that parallel contents writes conflict). The approve flow uses one atomic commit (see the agent-console-engineer knowledge).
- Never retry a 409 or 422 on a write: they mean the data changed or the request is invalid. Re-read and re-propose instead.
- Log `x-github-request-id` and the status, never the token.
