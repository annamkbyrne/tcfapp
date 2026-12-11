---
name: agent-manifest-build
description: "Generating agents.generated.json from .claude/agents at build time for the Agent Console list. Use when changing agent frontmatter or the manifest script."
user-invocable: false
metadata:
  roster-skill: "Agent manifest build"
  lead: agent-console-engineer
  shared-by: "agent-architect, netlify-engineer"
---
# Agent manifest build

- `scripts/build-agents-manifest.mjs` runs before `vite build`. It reads every `.claude/agents/*.md`, parses the YAML frontmatter and body, and writes `netlify/lib/agents.generated.json` with `{ name, description, personality, model, modelId, prompt }`.
- Map `model` aliases to IDs with the same table as `netlify/lib/models.mjs`; an unknown model fails the build.
- Fail the build on: missing `name` or `description`, duplicate names, YAML that doesn't parse.
- The JSON is bundled into Functions only (`included_files`). **Never publish it as a static file**: prompts are internal.
- `GET /api/agents` (password-gated) returns name, description, personality and model for the list; the Console shows `personality`, falling back to `description`.
- `personality` is our own frontmatter field; Claude Code ignores it.
