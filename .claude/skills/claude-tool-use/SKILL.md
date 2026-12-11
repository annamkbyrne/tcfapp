---
name: claude-tool-use
description: "Claude tool use for Fanm agents: strict tool schemas, the tool_use/tool_result loop, server-side execution, tool_choice limits. Use when giving an in-app or Console agent tools."
user-invocable: false
metadata:
  roster-skill: "Claude tool use"
  lead: agent-console-engineer
  shared-by: "api-integration-engineer, agent-architect"
---
# Claude tool use

- Define tools with `name`, `description`, `input_schema` (JSON Schema) and **`strict: true`** so inputs match the schema.
- Loop: Claude returns `stop_reason: "tool_use"` with `tool_use` blocks (`id`, `name`, `input`). Run the tool **on the server**, reply with a `tool_result` block carrying the same `tool_use_id`. Cap the loop (8 turns per job).
- On Opus 5.5, Sonnet 5.5 and Fable 5.x, `tool_choice` `any` or `tool` returns **400**. Use `auto` (or `none`) and design the prompt so the model chooses the tool.
- Console tools: `list_files`, `read_file` (read allow-list, wrapped as **untrusted data**), `propose_change` (creates a pending proposal, never commits). No shell, network or approve tool.
- Validate every tool input again on the server, as if it came from an attacker.
- Put tool definitions and the system prompt before a `cache_control` breakpoint so they are cached.
