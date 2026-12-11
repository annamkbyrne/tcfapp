# GitHub fine-grained personal access tokens (the Console's commit token)

Sources (read 2026-12-11):
- Managing personal access tokens: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- Permissions required for fine-grained PATs: https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens
- Endpoint pages (contents, trees, commits, refs), each listing its fine-grained permission.

## What the docs say

- Fine-grained tokens are "more secure and controllable" than classic tokens. Each is limited to **one resource owner** and to **all or selected repositories**, with per-permission levels (`read`, `write`, `admin`).
- Creating one: Settings → Developer settings → Fine-grained tokens. Set **Expiration**, the **Resource owner**, **Repository access → Only select repositories**, then **Permissions**: "choose the minimal permissions necessary".
- A pre-filled creation URL is supported, for example `...personal-access-tokens/new?name=...&contents=write&expires_in=90`. `expires_in` is 1–366 days or `none`, and the default is 30.
- GitHub deletes tokens unused for a year and "highly recommends" setting an expiration.
- Organisation owners can require approval for fine-grained tokens, which then stay `pending` until reviewed.
- **Metadata: read** is always included. The repository permission table lists `contents` (read, write) and `metadata` (read).

## Permissions the Console needs, from each endpoint's page

| Endpoint | Permission |
|---|---|
| GET contents, GET ref, GET commit, GET tree | Contents: read |
| POST trees, POST commits, PATCH refs | Contents: write |
| Editing `.github/workflows/**` | Contents: write **and Workflows: write**. We deliberately **don't** grant Workflows. |

## Fanm token spec (the security sign-off)

- Resource owner: the repo owner's account. Repository access: **only `tcfapp`**.
- Permissions: **Contents: Read and write**, plus Metadata: Read (automatic). **Nothing else**: no Workflows, Actions, Administration, Secrets or Pull requests.
- Expiration: **90 days**, with a calendar reminder to rotate.
- Stored only as `GITHUB_TOKEN_CONSOLE` in Netlify env vars **scoped to Functions**. It never goes in `VITE_*`, `netlify.toml`, prompts or logs.
- Even with Contents: write, the **path allow-list in code** is what stops writes to `netlify/**` and similar. The token alone is not enough, because Contents: write covers every path. Add a GitHub branch ruleset if more protection is wanted.
- Leak response: revoke in GitHub settings, create a new token, update the env var, redeploy, and review recent commits.
