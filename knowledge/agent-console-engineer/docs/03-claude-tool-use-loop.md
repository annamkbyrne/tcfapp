# Claude tool use: the client-tool loop

Sources (read 2026-12-11):
- Tool use overview: https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview
- Handle tool calls: https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls
- Define tools: https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools
- Strict tool use: https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use

## How it works

- Client tools run in **our** code (for the Console: `read_file`, `propose_change`). Server tools such as web search run on Anthropic's side and need no `tool_result` from us.
- Define a tool with `name`, `description` and an `input_schema` (JSON Schema). Better descriptions give better calls.
- With the default `tool_choice: {"type": "auto"}`, Claude decides whether to call a tool. `{"type": "auto", "disable_parallel_tool_use": true}` limits a turn to at most one tool call. **Forced tool use (`tool_choice` `any` or `tool`) returns a 400 on Claude Fable 5.2, Opus 5.5 and Sonnet 5.5** (see https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools). Use `auto` with `strict: true` on the tool to guarantee schema-valid input, and prompt for the tool you want.

## The loop (verbatim steps from "Handle tool calls")

When the response has `stop_reason: "tool_use"`:

1. For each `tool_use` block, run the tool it names, passing in its `input`.
2. In a new request, keep the earlier messages and add the response's `content` **unchanged** as an `assistant` message.
3. Add a `user` message with **one `tool_result` block for each `tool_use` block**, even if the tool failed.
4. Send the request with the same `tools` as the first request.
5. If the next `stop_reason` is also `tool_use`, repeat. Otherwise stop.

A `tool_use` block has `id`, `name` and `input`. A `tool_result` block has `type: "tool_result"`, `tool_use_id` (the matching id), an optional `content` (a string or a list of text, image, document or search_result blocks) and an optional `is_error`.

**Ordering rule:** in the user message, `tool_result` blocks come first, and any text goes *after* them. Text before a `tool_result` gives a 400.

## Errors

- If a tool throws, send `{"type":"tool_result","tool_use_id":"…","content":"<message>","is_error":true}`. Claude can retry or explain.
- If the input is invalid (missing params), send `is_error: true` with a clear message such as `"Error: Missing required 'path' parameter"`.
- Claude may call the tool again after an error, so **cap the number of loop iterations**.

## Console-specific rules

- `propose_change` never writes to GitHub. It only stores a proposal in Blobs. The write happens only after the user clicks Approve (see the approval flow skill).
- Validate every `path` in tool input against the allow-list **inside the tool**. A denied path goes back as `is_error: true`. Treat tool input as untrusted: the model can be prompt-injected.
