---
name: netlify-blobs-data-modelling
description: "Designing Netlify Blobs stores and keys for Fanm data: consistency modes, conditional writes, retention. Use when adding or changing stored data."
user-invocable: false
metadata:
  roster-skill: "Netlify Blobs data modelling"
  lead: software-architect
  shared-by: "netlify-engineer, agent-console-engineer, security-engineer"
---
# Netlify Blobs data modelling

- Store per domain: `waitlist`, `scorecards`, `reservations`, `sessions`, `jobs`, `proposals`, `audit`, `budgets`. Keys are path-like (`scorecards/2026-12/<id>`).
- Default consistency is **eventual** (propagates within about 60 s). Use **strong** consistency for `sessions`, `jobs`, `proposals` and `budgets`.
- Use `setJSON` with `onlyIfNew` (create once) and `onlyIfMatch` with the ETag (state transitions such as `pending → approving`). Never read-modify-write without a condition.
- Blobs has no queries: design keys for the lists you need (date prefixes, per-email index keys), or keep a small index blob updated with conditional writes.
- Store the minimum (see `privacy-data-minimisation`). Hash IPs. Record `createdAt` and delete expired records with a scheduled function.
- Only Functions touch Blobs. The browser never gets a Blobs token.
- Document every store, key pattern and record shape in `SPEC.md`.
