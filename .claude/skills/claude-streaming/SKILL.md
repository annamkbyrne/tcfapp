---
name: claude-streaming
description: "Streaming Claude responses through a Netlify streaming function to the browser: SSE event types, partial tool input, truncation at the 60 s limit. Use when building chat."
user-invocable: false
metadata:
  roster-skill: "Claude streaming"
  lead: agent-console-engineer
  shared-by: "api-integration-engineer"
---
# Claude streaming

- `stream: true` returns SSE: `message_start` → per block `content_block_start`, `content_block_delta` (`text_delta`, `input_json_delta`, `thinking_delta`), `content_block_stop` → `message_delta` (stop_reason, cumulative usage) → `message_stop`. Also `ping` and `error` (`overloaded_error`). Ignore unknown event types.
- `input_json_delta` carries partial JSON for tool input: concatenate, parse only at `content_block_stop`.
- Relay to the browser as your own small SSE protocol (`text`, `proposal`, `truncated`, `error`, `done`). Never forward raw upstream events or errors.
- Netlify streaming functions stop at **60 s**: track elapsed time, and at about 50 s stop, save the partial reply to Blobs and send `{"type":"truncated","resume":true}` so the UI shows **Continue**.
- Record output tokens from `message_delta` usage into the daily budget.
- The browser shows text in an `aria-live="polite"` region, announcing complete sentences rather than every token.
