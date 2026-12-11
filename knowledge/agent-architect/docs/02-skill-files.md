# Writing skills (Claude Code docs)

Source: https://code.claude.com/docs/en/skills (fetched 2026-12-11)

- A skill is a folder with **`SKILL.md`**; project skills live in `.claude/skills/<name>/SKILL.md`.
- Frontmatter (all optional, lowercase hyphenated keys):
  - `name` (defaults to directory name), **`description`** (recommended; what it does and when to use it, key use case first), `when_to_use`.
  - **`description` + `when_to_use` are truncated at 1,536 characters** in the listing.
  - `disable-model-invocation: true` = manual `/name` only (also **prevents preloading into subagents**).
  - `user-invocable: false` = hidden from the `/` menu; for background knowledge Claude applies itself.
  - `allowed-tools`, `disallowed-tools`, `model`, `effort`, `context: fork` + `agent` (run in a subagent), `background`, `hooks`, `paths` (globs that activate it), `shell`, `metadata` (free-form map Claude Code ignores), `license`, `compatibility`, `arguments`, `argument-hint`.
- **Keep `SKILL.md` under 500 lines**; move detail to sibling files and link them.
- Angle brackets in descriptions show as `&lt;`/`&gt;`; use `[placeholder]`.
- When there are many skills, the listing drops descriptions to fit a budget (about 1% of the context window), least-used first, so **front-load keywords**.
- Substitutions: `$ARGUMENTS`, named `$arg`, `${CLAUDE_EFFORT}`.
- `skills:` in an agent preloads full content; `context: fork` in a skill is the inverse (skill content injected into a chosen agent).

## Fanm conventions
- Every team skill: `user-invocable: false`, `metadata.lead` and `metadata.shared-by`, a description that says "Use when …".
- Don't set `disable-model-invocation` on a skill an agent preloads; it would stop the preload.
