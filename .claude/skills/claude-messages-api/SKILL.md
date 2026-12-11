---
name: claude-messages-api
description: "Calling the Claude Messages API from Netlify Functions: models, request shape, errors, retries, the spend cap. Use when writing any server code that calls Claude."
user-invocable: false
metadata:
  roster-skill: "Claude Messages API"
  lead: api-integration-engineer
  shared-by: "agent-console-engineer"
---
# Claude Messages API

- `POST https://api.anthropic.com/v1/messages` via the official SDK `@anthropic-ai/sdk`, **only in a Netlify Function**. Never set `dangerouslyAllowBrowser`.
- Required: `model`, `max_tokens`, `messages`. Put instructions in the top-level `system`.
- Models (server-side allow-list in `netlify/lib/models.mjs`): `claude-opus-5-5` (default for complex work), `claude-sonnet-5-5`, `claude-haiku-5-5`, `claude-fable-5-2`. Reject any other ID.
- Key: `ANTHROPIC_API_KEY` env var, Functions scope.
- Errors: 429 `rate_limit_error` (respect `retry-after`), 529 `overloaded_error`, 500 `api_error`. The SDK retries twice with backoff. A 429 from the monthly spend cap has **no** `retry-after`: stop and show a clear message.
- Always set `max_tokens` to fit the function's time limit. Log the request ID and usage, never the key or full prompts with member data.
- Details: `docs/04-agent-console.md`.
