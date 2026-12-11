---
name: llm-cost-control
description: "Keeping Claude costs predictable: prompt caching, model choice, token budgets, Batches API, the spend limit. Use when adding any Claude call or job."
user-invocable: false
metadata:
  roster-skill: "Cost control"
  lead: api-integration-engineer
  shared-by: "agent-console-engineer, security-engineer"
---
# Cost control

- Prices per million tokens in/out: Fable 5.2 $8/$40, Opus 5.5 $4/$20, Sonnet 5.5 $2/$10, Haiku 5.5 from $0.10/$0.50.
- Pick the cheapest model that passes the evals. The Console default is `claude-sonnet-5-5`.
- **Prompt caching:** stable system prompt and tools first, then a `cache_control` breakpoint (5 min or 1 h TTL). Cached reads are much cheaper and don't count toward ITPM.
- Set `max_tokens` per use; trim chat history to the last N turns; cap input length.
- Daily message and output-token budgets in Blobs (`CONSOLE_DAILY_MESSAGE_LIMIT`, `CONSOLE_DAILY_TOKEN_BUDGET`).
- **Message Batches** for bulk, non-urgent work: 50% off, mostly done within 1 h, at most 24 h.
- A monthly **spend limit** in the Claude Console is the hard stop.
- Report the usage of every job in its result.
