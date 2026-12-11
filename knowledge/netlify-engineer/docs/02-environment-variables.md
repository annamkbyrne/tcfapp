# Netlify environment variables: scopes, contexts, limits

Source: https://docs.netlify.com/build/environment-variables/overview/ (read 2026-12-11)

- Each variable has a **key**, a **scope** and one or more **contextual values** (per deploy context). By default it applies to all scopes and all contexts.
- **Scopes** (Pro and Enterprise plans): **Builds**, **Functions** (Functions, Edge Functions, Netlify Server, On-demand Builders), **Runtime** (forms, signed proxy redirects) and **Post processing** (snippet injection). The docs' own example is a `Functions`-only `API_KEY` with separate Production and Deploy Preview values. That is exactly the Fanm pattern.
- Mark secrets as **"Contains secret values"** (Secrets Controller) for tighter access.
- **Contexts:** Production, Deploy Previews, Branch deploys (with per-branch values and `release/*` wildcards), Preview server and Local development.
- Set them through the **UI, CLI or API**. The docs "recommend using the Netlify UI, CLI, or API, where possible, to avoid storing sensitive values in your repository." Values set in `netlify.toml` **can't be scoped** and **aren't available to Functions** at runtime. They also **override** UI values with the same key.
- Limits: keys are alphanumeric or `_` and must start with a letter, up to 255 characters. Values are up to 5,000 characters. Function values must fit AWS Lambda's env size limits. Read-only Netlify variables are reserved.
- Every change is recorded in the **team audit log**.
- For public repos, review the **untrusted deploys policy** for forks.

## Fanm rules

| Variable | Scope | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | Functions | Secret. A different key for Deploy Previews, with a low spend limit. |
| `GITHUB_TOKEN_CONSOLE` | Functions | Secret. Fine-grained, `tcfapp` only, Contents read and write. |
| `CONSOLE_PASSWORD_HASH` | Functions | The scrypt hash string, not the password. |
| `CONSOLE_ORIGIN` | Functions | Used by the Origin check. |
| `VITE_DEMO_MODE` | Builds | Not secret. `VITE_*` values are compiled into the browser bundle, so **never** put a secret in a `VITE_*` variable. |

Nothing secret goes in `netlify.toml`.
