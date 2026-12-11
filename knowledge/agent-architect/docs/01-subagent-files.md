# Writing subagent files (Claude Code docs)

Source: https://code.claude.com/docs/en/sub-agents (fetched 2026-12-11)

## Location and scope (priority order)
Managed → `--agents` CLI JSON (session) → **`.claude/agents/` (project; check into git)** → `~/.claude/agents/` (user) → plugin agents. Project agents are discovered by walking up from the working directory.

## Frontmatter
| Field | Req. | Notes |
|---|---|---|
| `name` | **Yes** | ≤ 256 chars, no `:`, can't start with `-`. Filename needn't match |
| `description` | **Yes** | When Claude should delegate. "Use proactively" encourages automatic delegation |
| `tools` | No | Comma list or YAML list; omitted = inherit all. `Agent(x, y)` restricts spawnable types only when run as main thread |
| `disallowedTools` | No | Removed from the inherited/listed set. `Bash(git push *)` still removes the whole tool |
| `model` | No | `sonnet`, `opus`, `haiku`, `fable`, full ID (`claude-opus-5-5`) or `inherit` |
| `permissionMode` | No | `default`, `acceptEdits`, `auto`, `dontAsk`, `bypassPermissions`, `plan` |
| `maxTurns` | No | Stops with partial output; resumable |
| `skills` | No | **Full content injected at startup**, first 32 names. Doesn't limit which skills can be invoked later |
| `mcpServers`, `hooks` | No | Ignored for plugin agents |
| `memory` | No | `user`, `project` or `local` persistent memory |
| `background` | No | `true` keeps it in the background |
| `isolation` | No | `worktree` for an isolated git worktree |
| `effort`, `color`, `initialPrompt`, `omitClaudeMd`, `autoCompactWindow` | No | |

Body = the system prompt. Subagents get that prompt plus environment details, **not** the Claude Code system prompt.

## Files Claude Code silently skips
- No `name` → treated as documentation.
- Opening `---` not on line 1 → no frontmatter.
- `name` starting with `-`, containing `:`, or > 256 chars → skipped, error in debug log.
- `name` but no `description` → skipped.
- YAML that doesn't parse → skipped. Run `claude --debug` to see why.

## Prompts that work
- One clear role; when to act; what files it owns; how it ends (the Fanm Handoff block).
- Keep heavy reference in skills or `knowledge/`; tell the agent to read them ("Before you answer").
