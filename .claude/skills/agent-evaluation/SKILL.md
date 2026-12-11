---
name: agent-evaluation
description: "Testing and improving the team's agents: test prompts, transcript review, failure fixes and model choice. Use when an agent misbehaves or before changing an agent's prompt or model."
user-invocable: false
metadata:
  roster-skill: "Agent evaluation and improvement"
  lead: agent-architect
  shared-by: "qa-engineer, orchestrator"
---
# Agent evaluation and improvement

1. Keep a small set of realistic test prompts per agent in `docs/agents/evals/[agent].md`, each with the expected behaviour (e.g. "copywriter refuses to write 'guaranteed grant'").
2. Run them before and after every change to the agent or its skills. Record pass/fail.
3. Review transcripts of real runs (subagent transcripts are kept per session) for: ignored hard rules, edits outside owned paths, missing Handoff blocks, calls to other experts, and wasted turns.
4. Fix the cause in the smallest place: the description (wrong delegation), the system prompt (wrong behaviour) or a skill (missing knowledge). A rule that must hold every time belongs in a hook or server check, not only a prompt.
5. Model choice: try the cheaper model on the eval set; downgrade only if it passes everything.
6. Log each change and its eval result in `docs/agents/changelog.md`.
