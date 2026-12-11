---
name: least-privilege-allowlists
description: "Least privilege for the Agent Console: the single-repo Contents-only token and the path allow-list and deny-list enforced at proposal and approval. Use when changing what agents can touch."
user-invocable: false
metadata:
  roster-skill: "Least-privilege tokens and path allow-lists"
  lead: security-engineer
  shared-by: "agent-console-engineer, agent-architect"
---
# Least-privilege tokens and path allow-lists

Token: fine-grained PAT, only `annamkbyrne/tcfapp`, **Contents: Read and write** only, **no Workflows**, 30–90 day expiry.

`netlify/lib/allowlist.mjs` (itself on the deny-list):
- `WRITE_ALLOW`: `src/**`, `public/**`, `docs/**`, `content/**`
- `DENY` (wins): `.env*`, `**/.env*`, `**/*.pem`, `**/*.key`, `.github/**`, `.claude/**`, `netlify/**`, `netlify.toml`, `scripts/**`, `package.json`, lockfiles, `vite.config.*`, `public/_headers`, `public/_redirects`, `src/sw.js`, `public/sw.js`
- `LIMITS`: 10 files, 200 KB each, text extensions only (no SVG)

Validation order: reject absolute paths, `..`, backslashes, null bytes and empty segments → `path.posix.normalize` → must match an allow pattern and no deny pattern (case-insensitive) → extension and size checks → valid UTF-8. Run it at **proposal and again at approval**. A separate read allow-list excludes secrets.

Widening any list is a security change: PR only, reviewed by `security-engineer`.
