---
name: netlify-functions
description: "Netlify Functions limits and config: 60 s sync and streaming, 15 min background, 30 s scheduled, payload limits, config exports, context API. Use when writing or reviewing any function."
user-invocable: false
metadata:
  roster-skill: "Netlify Functions (sync, streaming, background, scheduled)"
  lead: netlify-engineer
  shared-by: "agent-console-engineer, api-integration-engineer, software-architect"
---
# Netlify Functions

Verified limits (docs.netlify.com, 2026-12-11):
- Synchronous: **60 s**. Buffered response payload **6 MB**.
- Streaming: **60 s**, response up to **20 MB**. Return a `ReadableStream` in a `Response`.
- Background: **15 min**, return **202** immediately, **256 KB** request payload, no streaming, retried on error after 1 then 2 more minutes. Enable with `export const config = { background: true }` or a `-background` file-name suffix.
- Scheduled: **30 s**, `config.schedule` cron.
- Memory 1024 MB default.

Patterns:
- Modern signature: `export default async (req: Request, context: Context) => Response` and `export const config = { path: "/api/..." }`.
- `context.cookies`, `context.ip`, `context.waitUntil` for work after the response.
- Env vars come from the Netlify UI/CLI, **not** `netlify.toml`, and change only on a new deploy.
- Never return upstream error bodies to the client; log request IDs.
- Background runs must be idempotent: pass only an ID, load state from Blobs, exit if already processed.
