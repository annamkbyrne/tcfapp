# A pattern for any third-party client in a Netlify Function

Sources (read 2026-12-11):
- Claude errors and retries: https://platform.claude.com/docs/en/api/errors
- GitHub rate limits: https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
- MDN AbortSignal.timeout(): https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static

Both official APIs give the same retry pattern. Our clients implement it once (see `examples/01-retrying-claude-client`):

1. **A timeout on every request.** `fetch(url, { signal: AbortSignal.timeout(ms) })`. Keep the whole retry budget inside the function's limit (sync functions get 60 s on Netlify).
2. **Retry only what the provider says is retryable.** For Claude: honour `x-should-retry`; otherwise retry 408, 409, 429, 5xx, 529 and network errors. For GitHub: retry rate-limit 403/429s after the reset time, and **never** a write 409/422.
3. **Wait the server's time first:** `retry-after` in seconds. Otherwise use exponential backoff with jitter, capped (Claude's SDK uses 0.5 s → 8 s).
4. **Stop early on non-recoverable errors:** 400, 401, 403 (non-rate-limit), 404, and Claude's `enforced_spend_limit_reached` 429 (no `retry-after`; it lasts until next month).
5. **A small retry count** (the SDK default is 2 retries, 3 attempts).
6. **Log request IDs** (`request-id` for Claude, `x-github-request-id` for GitHub), never secrets or user PII.
7. **Terms:** Fanm has paid tiers, so it counts as commercial use. Check each API's terms and attribution needs before adding it, and get `software-architect` and `security-engineer` sign-off (CLAUDE.md rule).
