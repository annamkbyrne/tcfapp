# Netlify Functions: API, config and time limits

Sources (read 2026-12-11):
- Get started: https://docs.netlify.com/build/functions/get-started/
- Functions API reference: https://docs.netlify.com/build/functions/api/
- Configuration for functions: https://docs.netlify.com/build/functions/configuration/
- Background functions: https://docs.netlify.com/build/functions/background-functions/
- Scheduled functions: https://docs.netlify.com/build/functions/scheduled-functions/

## Shape of a function

- Put the file in `netlify/functions/` (the default): `hello.mjs`, `hello/hello.mjs` or `hello/index.mjs`. If a `.js` and a `.ts` file share a name, only the JS one is deployed.
- It has a default export `async (req, context) => Response`, using the web `Request` and `Response`.
- `export const config = { path: "/api/chat" }` gives it a custom route. Without one, the URL is `/.netlify/functions/<name>`. `path` can be an array and supports `:params` and `*`. `excludedPath` and `preferStatic: true` let static files win.

## Default limits (from the configuration page; none are configurable)

| Setting | Value |
|---|---|
| Synchronous execution | **60 s** |
| Scheduled execution | **30 s** |
| Background execution | **15 min** |
| Buffered request/response payload | 6 MB |
| Streamed response payload | **20 MB** |
| Background request/response payload | **256 KB** |
| Memory | 1024 MB by default (`memory` and `vcpu` can be configured) |

The default region is `cmh` (US East, Ohio). `config.region` can't be used with framework adapters.

## Config object keys (API reference)

`background`, `excludedPath`, `method` (limits which HTTP methods invoke it), `memory`, `path`, `preferStatic`, `rateLimit`, `region`, `schedule` and `vcpu`.

`rateLimit` takes `{ windowLimit, windowSize (seconds), aggregateBy: "ip" | "domain" | both, action: "rate_limit" | "rewrite", to? }`.

## Streaming

- Return a `ReadableStream` as the `Response` body. Streaming functions have a **60 s execution limit and a 20 MB response limit**.
- If an upstream `fetch` already returns a streaming body, you can pass `res.body` straight through, with `content-type: text/event-stream`.

## Background functions

- Turn one on with `config.background = true` (or `[functions.name] background = true`, or the legacy `-background` filename suffix).
- The client gets an **empty 202 immediately**. The function runs up to **15 min**.
- **On error it is retried after 1 min, then again 2 min later**, so jobs must be idempotent.
- There is no response streaming, and results must go somewhere else (Blobs), which the client polls.

## Scheduled functions

- `config.schedule = "@hourly"` (or a cron expression, **UTC**), or `[functions."name"] schedule = "..."`. Supported extensions are `@yearly`, `@monthly`, `@weekly`, `@daily` and `@hourly`; `@reboot` and `@annually` are not.
- The body is JSON `{ "next_run": "<ISO-8601>" }`. There is no payload or POST data.
- There is a **30 s limit**. They only run on schedule for **published** deploys (not Deploy Previews or branch deploys), and they can't be called by URL ("Run now" in the UI, or `netlify functions:invoke`).

## Context highlights

`context.cookies.get/set/delete` (CookieStore format), `context.ip`, `context.geo`, `context.requestId`, `context.deploy`, `context.site`, `context.params`, and `context.waitUntil(promise)`, which runs work after the response is sent but still counts toward the time limit and billing.
