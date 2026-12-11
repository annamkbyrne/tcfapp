---
name: agent-definition-authoring
description: "How to write and edit Claude Code project subagents (.claude/agents) and skills (.claude/skills) for this team. Use when creating or changing an agent or skill."
user-invocable: false
metadata:
  roster-skill: "Agent definition authoring"
  lead: agent-architect
  shared-by: "orchestrator"
---
# Agent definition authoring

Sources: https://code.claude.com/docs/en/sub-agents and https://code.claude.com/docs/en/skills

**Subagent file** `.claude/agents/[name].md`: YAML frontmatter on line 1, then the system prompt.
- Required: `name` (lowercase-hyphen, no `:`) and `description` (when to delegate; keep it short).
- Used here: `model` (`opus`, `sonnet`, `haiku`, `fable`, `inherit` or a full ID), `tools` / `disallowedTools`, `skills` (preloaded in full at startup, max 32), `color`.
- `personality`: our own field for the Agent Console list. Claude Code ignores unknown fields silently, so spell real fields exactly (camelCase: `disallowedTools`, `maxTurns`).
- Experts get `disallowedTools: Agent, SendMessage` so all handoffs go through the orchestrator.

**Skill** `.claude/skills/[skill-name]/SKILL.md`: frontmatter `name`, `description` (key use first; description plus `when_to_use` is truncated at 1,536 chars), `user-invocable: false` for background knowledge, and `metadata` (lead, shared-by). Keep the body short: preloaded skills cost context on every run. Put long material in sibling files and link them.

Keep `docs/expert-roster.md`, the agents' `skills:` lists and `CLAUDE.md` in sync. Check with `claude plugin validate .claude/agents` and `claude plugin validate .claude/skills`. Changes to `.claude/**` go through a normal commit or PR, never the Agent Console.
