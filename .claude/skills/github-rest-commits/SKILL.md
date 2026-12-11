---
name: github-rest-commits
description: "Committing approved changes with the GitHub REST API from a Netlify Function: fine-grained token, Git Database atomic commits, sha conflicts, rate limits. Use when building or touching the approve flow."
user-invocable: false
metadata:
  roster-skill: "GitHub REST API (contents and Git Database)"
  lead: agent-console-engineer
  shared-by: "api-integration-engineer, security-engineer"
---
# GitHub REST API: contents and Git Database

- Token: `GITHUB_TOKEN`, a fine-grained PAT for **only `annamkbyrne/tcfapp`**, **Contents: Read and write**, no Workflows. Headers: `Authorization: Bearer`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2026-03-10`.
- Atomic multi-file commit: `GET /git/ref/heads/main` → `POST /git/blobs` → `POST /git/trees` with `base_tree` → `POST /git/commits` with `parents: [baseSha]` → `PATCH /git/refs/heads/main` with `force: false`.
- If `main` moved since the proposal's `baseSha`: rebase only if none of its files changed, else mark the proposal **stale**.
- Single-file `PUT /contents/{path}` needs the current blob `sha` when updating; a stale `sha` returns **409**. Never run contents update and delete calls in parallel.
- Limits: 5,000 requests/hour; secondary limits of 80 content-generating requests per minute, 500 per hour, 100 concurrent. Mutating calls cost 5 points.
- Map 401/403/404/409/422/429 to plain messages. Never log the token.
- Commit message: `[title]` plus `Proposed-by: [agent] ([model id])`, `Proposal: [id]`, `Approved-in: Agent Console`.
