# Defining tools for in-app AI: descriptions, strict mode and tool_choice

Sources (read 2026-12-11):
- Define tools: https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools
- Strict tool use: https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use
- Handle tool calls: https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls

## A tool definition

| Field | Rule |
|---|---|
| `name` | Must match `^[a-zA-Z0-9_-]{1,128}$` |
| `description` | "By far the most important factor in tool performance." Aim for **3–4+ sentences**: what it does, when to use it (and when not), what each parameter means, and its limits. |
| `input_schema` | A JSON Schema object |
| `input_examples` | Optional. Each example must validate against the schema (else a 400). Each adds about 100–200 input tokens. |
| `strict` | Optional. `true` turns on grammar-constrained sampling, so `input` always matches the schema and `name` is always valid. |

Other best practices from the docs: consolidate related actions into one tool with an `action` parameter, namespace names (`fanm_match_resources`), return only high-signal fields, and ask for a short *explanation* parameter rather than "reasoning" (which can trigger a `reasoning_extraction` refusal).

## tool_choice

- `auto` is the default with tools, `none` is the default without them, `any` means some tool must be used, and `tool` means a named tool must be used.
- **On Claude Fable 5.2, Opus 5.5 and Sonnet 5.5, `any` and `tool` return a 400.** The docs say to use `auto` with **strict tool use** for schema-valid inputs, or **structured outputs** for a fixed JSON response shape. Prompting still steers which tool `auto` picks.
- Forcing a tool (on the models that allow it) skips thinking.

## Strict mode

- Set `"strict": true` next to `name`, `description` and `input_schema`, and use `"additionalProperties": false`.
- It guarantees types (for example `passengers: 2`, never `"2"` or `"two"`) and required fields. Only a subset of JSON Schema is supported: check "JSON Schema limitations" in the structured-outputs docs before using unusual keywords.
- Compiled schemas are cached for up to 24 hours. **Put no personal data in schema names, enums, consts or patterns.**

## How Fanm uses this

- **Matcher:** the model returns ranked resource IDs through a strict `fanm_return_matches` tool whose `resource_id` values come from an `enum` of IDs in the curated list. It **cannot invent a resource**. We still re-check every ID server-side (defence in depth), plus the PRD rules: no promises of funding, and eligibility never by race.
- **Writer, assistant and Scorecard email:** plain text output, checked by our output filters before display.
- Treat tool input as untrusted data even in strict mode: strict guarantees *shape*, not *truth*.
