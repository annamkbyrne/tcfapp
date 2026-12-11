# Netlify Functions as the only backend

Sources (fetched 2026-12-11):
- https://docs.netlify.com/build/functions/get-started/
- https://docs.netlify.com/build/functions/api/
- https://docs.netlify.com/build/functions/configuration/
- https://docs.netlify.com/build/functions/background-functions/
- https://docs.netlify.com/build/functions/scheduled-functions/

## Shape
- A function is a module in `netlify/functions/` with `export default async (req: Request, context: Context) => Response` and an optional `export const config = { path, method, rateLimit, … }`.
- `context` gives `cookies`, `geo`, `ip`, `requestId`, `waitUntil()`, `params` for path params.

## Limits that shape the design
| Type | Time limit | Payload |
|---|---|---|
| Synchronous | **60 s** | 6 MB buffered request/response |
| Streaming response | **60 s** | 20 MB streamed |
| Background (`-background` suffix or `config.background`) | **15 min** | 256 KB request; returns **202** at once; result must be stored (Blobs) |
| Scheduled (`config.schedule`, cron UTC) | **30 s** | runs only on **published** deploys; body has `next_run` |

- Background functions are **retried** after 1 minute and again 2 minutes later on error, so they must be idempotent (ETag claim, `onlyIfNew` results).
- **Custom headers from `netlify.toml` / `_headers` do not apply to function responses**; functions set their own security headers.

## Fanm consequences
- Every Claude call longer than a few seconds streams (chat) or goes background + poll (Console jobs over 60 s).
- No server state between invocations: everything durable is in Blobs; per-request work only.
- Secrets live only in Functions-scoped env vars (see netlify-engineer `02-environment-variables.md`).
