---
name: netlify-config-deploys-env
description: "netlify.toml, builds, Deploy Previews, environment variables and rollbacks for Fanm. Use when changing build or deploy settings or rotating a variable."
user-invocable: false
metadata:
  roster-skill: "Netlify config, deploys and env vars"
  lead: netlify-engineer
  shared-by: "security-engineer, agent-console-engineer"
---
# Netlify config, deploys and env vars

- `netlify.toml`: build command `node scripts/build-agents-manifest.mjs && npm run build`, publish `dist`, functions `netlify/functions`, `included_files = [".claude/agents/**"]`, SPA fallback redirect that does not catch `/api/*`, security headers, `Cache-Control: no-cache` for `sw.js`, `X-Robots-Tag: noindex` on `/console/*`.
- A push to `main` deploys production. Every PR gets a Deploy Preview, where QA runs.
- Env vars: set in the UI or CLI, scope **Functions** for secrets (Pro+), never in `netlify.toml`, never `VITE_` for a secret. **A change needs a redeploy** (build hook or "Clear cache and deploy").
- Variable list: `.env.example`, explained in `docs/06-apis-and-api-keys.md`.
- Rollback: "Publish deploy" on the previous production deploy (instant), then a revert commit.
- `netlify.toml`, `netlify/**` and `scripts/**` change only through a PR, never through the Agent Console.
