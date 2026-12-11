# Delegating to subagents (Claude Code docs)

Source: https://code.claude.com/docs/en/sub-agents (fetched 2026-12-11)

## What a subagent starts with
- A **fresh, isolated context**. It does **not** see the conversation, files already read, or skills already invoked. It gets only: its own system prompt (agent file body), **the task message you write**, the CLAUDE.md hierarchy, a git status snapshot, and its preloaded `skills:`.
- So **the brief is everything**: goal, owned files, constraints, inputs from earlier handoffs, and the expected output (the Handoff block).
- A subagent's context window is sized by its own model.

## Running in parallel
- "For independent investigations, spawn multiple subagents to work simultaneously" (Run parallel research). Claude synthesises the results.
- From the main conversation, custom subagents **start in the background by default**; they run concurrently and permission prompts surface in the main session naming the subagent.
- **Concurrent limit: at least 20** at once by default (`CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`). At the limit the spawn fails with `Concurrent subagent limit reached` and must not be retried until a slot frees.
- Each subagent's result returns to the main conversation; many detailed results consume context, so ask for **short** results (the Handoff block).

## Chaining
- "For multi-step workflows … use subagents in sequence. Each subagent completes its task and returns results to Claude, which then passes relevant context to the next subagent." This is the orchestrator's handoff routing.

## Resuming
- Each invocation is a **new instance**. To continue earlier work, **resume** with `SendMessage` using the agent's ID or name as `to`; it keeps its full history. Explore and Plan may not return an ID; custom agents do.
- A subagent stopped by `maxTurns` returns **partial** output and can be resumed.
- A message from an agent **is not the user's approval** for a pending permission prompt.

## Nesting and restrictions
- Subagents can spawn their own up to **three layers** below the main conversation (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`). Fanm turns this off for experts with `disallowedTools: Agent, SendMessage`, so all routing goes through the orchestrator.
- When an agent runs as the **main thread** (`claude --agent orchestrator`), `tools: Agent(a, b, c)` limits which subagent types it may spawn. In a subagent definition the allowlist syntax does not restrict types.

## Model order
Per-invocation `model` parameter → agent's `model` field → `CLAUDE_CODE_SUBAGENT_MODEL` → parent's model.
