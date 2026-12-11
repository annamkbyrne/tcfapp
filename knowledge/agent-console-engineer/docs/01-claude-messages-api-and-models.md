# Claude Messages API and models

Sources (read 2026-12-11):
- API overview: https://platform.claude.com/docs/en/api/overview
- Models overview: https://platform.claude.com/docs/en/about-claude/models/overview
- Errors: https://platform.claude.com/docs/en/api/errors
- Rate limits: https://platform.claude.com/docs/en/api/rate-limits

## Endpoint and headers

- The base URL is `https://api.anthropic.com`. Messages are sent with `POST /v1/messages`.
- The headers for a direct HTTP request are listed below. In Fanm the request is always sent from a Netlify Function, never the browser.

| Header | Value | Required |
|---|---|---|
| `Authorization` | `Bearer <token>`, an access token or a Developer API key | Yes, unless `x-api-key` is set |
| `x-api-key` | A Developer API key. This is the legacy fallback for `Authorization`. | No |
| `anthropic-version` | The API version (the docs' example is `2026-10-21`) | Yes |
| `content-type` | `application/json` | Yes |

- The official SDK sends these headers for you.
- Every response carries a `request-id` header such as `req_018E…`. Log it, because support asks for it. Never log the key.
- Request size limit: 128 MB for Messages and Token Counting, 256 MB for Batches. Larger requests get a 413 `request_too_large`.

## Current models (from the models overview)

| Model | API ID | Price per MTok (input / output) | Default effort | Notes |
|---|---|---|---|---|
| Claude Fable 5.2 | `claude-fable-5-2` | $8 / $40 | high | Demanding reasoning and long-horizon agentic work |
| Claude Opus 5.5 | `claude-opus-5-5` | $4 / $20 | medium | The docs' starting point "for most workloads" |
| Claude Sonnet 5.5 | `claude-sonnet-5-5` | $2 / $10 | high | Best mix of speed and intelligence |
| Claude Haiku 5.5 | `claude-haiku-5-5` | from $0.10 / from $0.50 | medium | Fastest; for classification, extraction and routing |

All four have a 1M-token context window and up to 128K output tokens, and all support text and image input and tool use. Put the model ID in config (Functions env), not scattered through code.

## Errors the Console must handle

| Status | `error.type` | What the Console does |
|---|---|---|
| 400 | `invalid_request_error` | Bug or bad input, so don't retry. A 400 that starts "You have reached your specified API usage limits" is our own spend limit. |
| 401 | `authentication_error` | The key is wrong or revoked. Alert; don't retry. |
| 403 | `permission_error` | The key lacks access. Don't retry. |
| 413 | `request_too_large` | Trim the context. |
| 429 | `rate_limit_error` | Wait `retry-after` seconds if the header is present. If `error.details.error_code` is `enforced_spend_limit_reached`, there is no `retry-after` and retrying fails until next month, so stop and tell the user. |
| 500 | `api_error` | Retry with backoff, unless `x-should-retry: false`. |
| 504 | `timeout_error` | For long requests, use streaming. |
| 529 | `overloaded_error` | Retry with backoff. |

The SDK's rule, which our own code copies: follow `x-should-retry` when it is present. Otherwise retry connection errors, 408, 409, 429 and 5xx. Wait `retry-after` if given, else use exponential backoff from 0.5 s to 8 s. The default is 2 retries. **Errors that arrive inside a stream are not retried by the SDK.**

Error bodies always look like `{"type":"error","error":{"type":"…","message":"…"},"request_id":"req_…"}`.

## Limits

- Rate limits use a token bucket, refilled continuously, per organisation (RPM, ITPM, OTPM).
- Each tier has a monthly spend cap. Set our own lower spend limit in the Console as a hard ceiling.
