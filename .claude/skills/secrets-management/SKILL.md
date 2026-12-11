---
name: secrets-management
description: "Where Fanm secrets live and how they are kept out of the browser and git: Functions-scoped env vars, no VITE_ secrets, rotation, leak response. Use when handling any key or token."
user-invocable: false
metadata:
  roster-skill: "Secrets management"
  lead: security-engineer
  shared-by: "netlify-engineer, agent-console-engineer, api-integration-engineer"
---
# Secrets management

- Secrets: `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `CONSOLE_PASSWORD_HASH` (and any future API key). Netlify env vars, scope **Functions**, marked secret where offered.
- **Never** prefix a secret with `VITE_` (Vite inlines those into the bundle). Never put secrets in `netlify.toml`, code, prompts, logs, error messages or commits.
- `.env` is git-ignored; `.env.example` holds names only.
- Check the built bundle in CI: grep `dist/` for key patterns (`sk-ant`, `github_pat_`) and fail if found. Add a secret scanner and GitHub push protection.
- Rotate the Anthropic key and the GitHub token at least every 90 days; a change needs a redeploy.
- Leak response: **revoke first**, rotate, redeploy, then clean history. Assume a pushed secret was copied.
- Setup steps: `docs/06-apis-and-api-keys.md`.
