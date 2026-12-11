# Streaming Claude responses (server-sent events)

Source: https://platform.claude.com/docs/en/build-with-claude/streaming (read 2026-12-11)

Set `"stream": true` on `POST /v1/messages` and the response arrives as server-sent events (SSE). Each event has an SSE name (`event: message_stop`) and JSON `data` whose `type` matches that name.

## Event flow

1. `message_start`: a `Message` object with empty `content`.
2. For each content block: one `content_block_start`, any number of `content_block_delta`, then one `content_block_stop`. Each block has an `index` that matches its place in the final `content` array.
3. One or more `message_delta`: top-level changes such as `stop_reason` and cumulative `usage`.
4. A final `message_stop`.

The stream can also contain `ping` events at any point, which you ignore. It can also contain `error` events, for example:

```
event: error
data: {"type": "error", "error": {"type": "overloaded_error", "message": "Overloaded"}}
```

An `error` event mid-stream means the HTTP status was already 200. Our parser has to surface it as a failure; it is not a normal end.

## Delta types

| `delta.type` | Block | Field |
|---|---|---|
| `text_delta` | text | `text` |
| `input_json_delta` | tool_use | `partial_json`, a *fragment* of a JSON string. Concatenate the fragments and parse only at `content_block_stop`. |
| `thinking_delta` | thinking | `thinking` |
| `signature_delta` | thinking | `signature` |

By default the API buffers each tool-input key and value until it is complete, then emits it as several `input_json_delta` chunks. Expect pauses between events while a value is generated.

## Example raw stream (from the docs)

```
event: message_start
data: {"type": "message_start", "message": {"id": "msg_…", "type": "message", "role": "assistant", "content": [], "model": "claude-opus-5-5", "stop_reason": null, "usage": {"input_tokens": 25, "output_tokens": 1}}}

event: content_block_start
data: {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}}

event: ping
data: {"type": "ping"}

event: content_block_delta
data: {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": "Hello"}}

event: content_block_stop
data: {"type": "content_block_stop", "index": 0}

event: message_delta
data: {"type": "message_delta", "delta": {"stop_reason": "end_turn", "stop_sequence": null}, "usage": {"output_tokens": 15}}

event: message_stop
data: {"type": "message_stop"}
```

## Console rules that follow from this

- Proxy the stream through a Netlify **streaming** function (60 s limit; see the netlify-engineer knowledge). If `stop_reason` is `max_tokens`, or the function nears its limit, end with a "Continue" affordance; don't drop the text.
- SSE frames are separated by a blank line, and a network chunk can end mid-frame. Buffer until `\n\n` (see `examples/01-sse-parser`).
- The SDK's `stream.get_final_message()` gives the assembled `Message` if you don't need per-token updates.
