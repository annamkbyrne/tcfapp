# 06 · APIs and API keys: what is needed

*Researched 2026-12-11. **No real key or secret is committed to this repository.** `.env.example` at the repo root lists variable names only.*

## Short answer

| Service | Key needed? | Where it lives | Who creates it |
|---|---|---|---|
| **Claude API** (Agent Console and the in-app Matcher/Writer/assistant) | **Yes**: `ANTHROPIC_API_KEY` | Netlify env var, Functions scope (Supabase Edge Function secret for in-app agents) | You, in the Claude Console |
| **GitHub REST API** (commit approved agent changes) | **Yes**: `GITHUB_TOKEN` (fine-grained PAT) | Netlify env var, Functions scope | You, in GitHub settings |
| **Agent Console password** | **Yes**: `CONSOLE_PASSWORD_HASH` (a hash, not the password) | Netlify env var | You, with the command below |
| **Supabase** | URL plus **publishable (anon) key** in the browser (public by design, protected by RLS). The **service-role key** is a server-only secret | `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are public build vars. The service role goes only to Supabase Edge Functions or Netlify Functions | You, in the Supabase dashboard |

Never put a secret in a `VITE_`-prefixed variable. Vite inlines those into the browser bundle.

## 1. `ANTHROPIC_API_KEY`

1. Sign in to the **Claude Console** (platform.claude.com) → API keys → create a key named `tcfapp-netlify`.
2. **Set a monthly spend limit** in the Console. This is the hard stop behind the app's own budgets ([04](04-agent-console.md) §5).
3. Netlify → Site configuration → Environment variables → add `ANTHROPIC_API_KEY`, **scope: Functions** (available on Pro and above; on other plans keep it as a non-`VITE_` variable). Mark it **secret** if your plan offers that option.
4. **Redeploy.** Netlify env var changes apply only to new deploys.
5. Don't define it in `netlify.toml`. Variables set there are **not available to Functions**, and the file is committed.

Netlify also offers an **AI Gateway** that can inject Anthropic credentials automatically on credit-based plans **(verify)** the current plan, pricing and model support before relying on it. A direct key is simpler and fits the design in doc 04.

## 2. `GITHUB_TOKEN` (fine-grained personal access token)

1. GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.
2. **Resource owner:** `annamkbyrne`. **Repository access:** *Only select repositories* → `annamkbyrne/tcfapp`.
3. **Repository permissions:** **Contents: Read and write**. Metadata: Read is added automatically. **Do not grant Workflows** (needed only to change `.github/workflows/*`, which agents must never do), Administration, Secrets or Actions.
4. **Expiration:** 30–90 days. Put a calendar reminder to rotate it.
5. Add it as `GITHUB_TOKEN` (Functions scope) in Netlify, and also set `GITHUB_REPO=annamkbyrne/tcfapp` and `GITHUB_BRANCH=main`. Redeploy.
6. Requests send `Authorization: Bearer …` and `X-GitHub-Api-Version: 2026-03-10`.

`main` currently has **no branch protection** (checked via the API). If you later add protection that requires PRs, the Console must open a PR instead of committing directly, and the token then needs **Pull requests: Read and write** as well.

## 3. `CONSOLE_PASSWORD_HASH`

Pick a long passphrase (four or more random words). Store only its hash. Example using Node's built-in scrypt (run it locally, and don't paste the passphrase anywhere else):

```bash
node -e 'const c=require("crypto");const s=c.randomBytes(16);const p=process.argv[1];const h=c.scryptSync(p,s,64,{N:16384,r:8,p:1});console.log(`scrypt$16384$8$1$${s.toString("base64")}$${h.toString("base64")}`)' 'your long passphrase here'
```

Set the output as `CONSOLE_PASSWORD_HASH` in Netlify. The login function recomputes the hash and compares it with `crypto.timingSafeEqual`. To rotate, generate a new hash, update the variable, redeploy, and clear the sessions in the Blobs store.

Shell history keeps the passphrase. Run the command with a leading space (if `HISTCONTROL=ignorespace`) or clear the history afterwards.

## 4. Supabase

- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`: these are fine in the browser. **Row Level Security must be enabled on every table** (PRD), because the anon key is public.
- `SUPABASE_SERVICE_ROLE_KEY`: bypasses RLS, so it is **server-only**. Prefer keeping it inside Supabase Edge Functions as a function secret. Add it to Netlify only if a Netlify Function truly needs it.

## Full variable list

See [`.env.example`](../.env.example). Copy it to `.env` for `netlify dev`. `.env` is git-ignored.

| Variable | Secret? | Used by |
|---|---|---|
| `ANTHROPIC_API_KEY` | **yes** | Netlify Functions (console), Supabase Edge (in-app agents) |
| `GITHUB_TOKEN` | **yes** | `console-approve` function |
| `GITHUB_REPO`, `GITHUB_BRANCH` | no | console functions |
| `CONSOLE_PASSWORD_HASH` | **yes** (treat as secret) | `console-login` |
| `CONSOLE_DAILY_MESSAGE_LIMIT`, `CONSOLE_DAILY_TOKEN_BUDGET` | no | console budgets |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | no (public) | browser |
| `SUPABASE_SERVICE_ROLE_KEY` | **yes** | server only |
| `VITE_DEMO_MODE` | no | browser (SAMPLE labels, demo data) |

## Rotation and leaks

- Rotate the Anthropic key and the GitHub token at least every 90 days, and immediately if one shows up in a log, screenshot or commit.
- After rotating any variable, **trigger a redeploy**. A build hook or "Clear cache and deploy" works.
- If a secret is ever committed, **revoke it first**, then clean the history. Assume it was copied the moment it was pushed. Turn on GitHub secret scanning and push protection for the repo.
