---
name: llm-security-owasp
description: "LLM risks for Fanm's agents mapped to the OWASP Top 10 for LLM Apps 2025: prompt injection, excessive agency, output handling, unbounded consumption. Use when building anything an LLM reads or acts on."
user-invocable: false
metadata:
  roster-skill: "LLM security (OWASP LLM Top 10 2025)"
  lead: security-engineer
  shared-by: "agent-console-engineer, api-integration-engineer, agent-architect"
---
# LLM security (OWASP Top 10 for LLM Apps 2025)

- **LLM01 Prompt injection:** treat repo files, pasted text, resource data and user input as untrusted; wrap them as data; agents can only propose; the server re-validates; a human reviews the diff.
- **LLM02 Sensitive information disclosure:** no secrets or member data in prompts; `read_file` can't read `.env*`; no member-data tool in the Console.
- **LLM05 Improper output handling:** render model Markdown with raw HTML disabled and sanitised; show diffs as text; CSP; never `eval` or execute model output.
- **LLM06 Excessive agency:** narrow tools, no approve tool, Contents-only token, no Workflows.
- **LLM07 System prompt leakage:** keep prompts free of secrets so leakage is harmless.
- **LLM09 Misinformation:** in-app agents are grounded in curated data with sources and say "I don't know".
- **LLM10 Unbounded consumption:** rate limits, budgets, `max_tokens`, turn caps, one job at a time, the spend limit.

Source: https://genai.owasp.org/llm-top-10/
