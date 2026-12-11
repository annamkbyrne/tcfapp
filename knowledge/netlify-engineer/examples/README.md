# netlify-engineer: worked examples

| Example | Shows | Run | Result (2026-12-11) |
|---|---|---|---|
| `01-netlify-toml/` | A Fanm `netlify.toml`: Vite build, functions dir, a `background` job, a `@weekly` schedule, SPA fallback, security headers for static files, `sw.js` no-cache and immutable assets. `check_toml.py` parses it with Python `tomllib` and enforces the doc rules (no ignored header names such as `Set-Cookie`, no secrets, supported cron extension) | `python3 -I 01-netlify-toml/check_toml.py` | PASS. A deliberately broken copy (a secret plus `Set-Cookie`) FAILED with both problems |
| `02-streaming-function/` | A streaming function returning a `ReadableStream` body that passes Claude's SSE bytes through, sets its own headers (netlify.toml headers don't apply to functions), and stops before the 60 s streaming limit with a `fanm_continue` event | `cd 02-streaming-function && node --test` | 3/3 pass |
| `03-background-job/` | A `background: true` job made idempotent for Netlify's automatic retries (after 1 min, then 2 min): an ETag claim (`onlyIfMatch`), per-step checkpoints, a write-once result (`onlyIfNew`), against a fake store with Blobs' conditional-write semantics | `cd 03-background-job && node --test` | 4/4 pass |

Note: the fake store copies the documented `onlyIfNew` and `onlyIfMatch` behaviour. Before shipping, run the same tests against real Blobs with `netlify dev`. A production job should also treat a `running` claim with an old `heartbeat` as stale before re-claiming it.
