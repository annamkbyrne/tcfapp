# Agent-architect worked examples

Run on 2026-12-11 with Node 22 and the `claude` CLI in this session.

| Example | What good looks like | Run | Result |
|---|---|---|---|
| `01-valid-agent-and-skill/` | A small read-only expert (`agents/deadline-checker.md`). It has a "Use proactively" description, a narrow tool list, `disallowedTools: Agent, SendMessage`, `maxTurns`, a preloaded skill, a "Before you answer" section and the Handoff ending. Its skill (`skills/grant-deadline-check/SKILL.md`) is `user-invocable: false` with `metadata` | `claude plugin validate agents` and `claude plugin validate skills` | Both **passed** |
| `02-team-lint/` | `lint-team.mjs` checks the real team against the docs' load rules and the Fanm conventions | `node --test` and `node lint-team.mjs ../../../..` | 5/5 pass. On the real repo it first reported 15 problems (no "Before you answer" section); after the section was added it reports 0. It also checks each agent's brain (`docs/agent-brains.md`): a valid `model:`, a `## Who you are` section and a `personality:` field. The real repo reports 0 |
| `03-eval-case/` | Eval prompts for the orchestrator with checkable assertions: parallel spawn in one message, gates, no push without a go-ahead, refusing a hard-rule breach. `grade.mjs` grades transcript events | `node --test` | 2/2 pass. A recorded bad run failed exactly the 3 assertions it should |

The sample agent and skill sit in `agents/` and `skills/`, not in `.claude/`, so Claude Code never loads them as real team members.

## Why the linter exists
A negative test showed that `claude plugin validate` only **warns** about an agent with no description, and it **accepts** a name containing `:`. The docs say Claude Code skips both files at load time. So the validator alone is not enough, and `lint-team.mjs` makes both of them errors.
