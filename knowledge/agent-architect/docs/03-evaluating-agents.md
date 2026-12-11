# Evaluating and fixing agents

Sources (fetched 2026-12-11):
- https://code.claude.com/docs/en/sub-agents (resume, maxTurns, model order, transcripts)
- https://code.claude.com/docs/en/skills (description budget, preload rules)

- **Transcripts** live at `~/.claude/projects/{project}/{sessionId}/subagents/agent-{agentId}.jsonl`; read them to see what the agent did, which tools and skills it used. Kept 30 days by default (`cleanupPeriodDays`).
- **Not delegating?** The description doesn't match the request: put the trigger words first; check the listing budget hasn't dropped it.
- **Agent missing?** Check the skip rules (doc 01), run `claude --debug`, and validate with `claude plugin validate`.
- **Wrong model?** `/tasks` shows the model each subagent runs on. Order: invocation param → `model` field → `CLAUDE_CODE_SUBAGENT_MODEL` → parent.
- **Stopped early?** `maxTurns` returns partial output; resume with `SendMessage`.
- **Eval loop**: write 3–5 test prompts per agent (one typical, one edge, one that must be refused or rerouted), record expected behaviours as checkable assertions, run, read transcripts, change one thing, rerun.
