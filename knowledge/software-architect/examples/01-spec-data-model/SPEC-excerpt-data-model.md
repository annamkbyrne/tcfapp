# SPEC.md excerpt: data model (Netlify Blobs)

Sources: `../../docs/02-netlify-blobs.md` (limits and consistency), PRD Part VII #13 (Scorecard fields), privacy-data-minimisation skill.

All stores are site-wide (`getStore`). Only Functions write. Keys are built by `netlify/lib/keys.mjs` (see example 02), never by hand.

| Store | Key | Value (JSON) | Consistency | Written by | Retention |
|---|---|---|---|---|---|
| `scorecards` | `v1/{yyyy-mm}/{scorecardId}` | `{ score, stage, recommended_plan, top_fixes[3], county, created_at }` | eventual | `scorecard` fn, `onlyIfNew` | 24 months |
| `contacts` | `v1/{sha256(lowercased email)}` | `{ first_name, email, county, consent_at, scorecard_ids[] }` | strong | `scorecard` fn, `onlyIfMatch` on update | until unsubscribe + 30 days |
| `resources` | `v1/{resourceId}` | resource record (content-curator schema) | eventual | build-time import | while active |
| `console-sessions` | `v1/{sessionId}` | `{ verifier_sha256, created_at, last_seen, ip_hash }` | strong | `console-login` fn | absolute 8 h, idle 15 min |
| `proposals` | `v1/{proposalId}` | `{ agent, base_sha, files[], diff, status }` | strong | `console-propose`, ETag updates | 90 days |
| `jobs` | `v1/{jobId}` | `{ state, checkpoint, result_key }` | strong | background fn, ETag claim | 14 days |
| `budgets` | `v1/{yyyy-mm-dd}` | `{ claude_usd_cents, calls }` | strong | every Claude call, `onlyIfMatch` | 400 days |

Rules
- **No email or name in any key** (keys show up in listings and logs): the email is hashed.
- Every key starts with a schema version (`v1/`) so a migration can write `v2/` alongside.
- Date-prefixed keys let `list({ prefix: 'v1/2026-12/' })` page one month without scanning all.
- Anything a second request could race on uses `onlyIfNew` / `onlyIfMatch`; last-write-wins is accepted only for `resources` (single writer).
- Strong reads for auth, money and job state; eventual (≤ 60 s staleness) only for public content.
- Store names ≤ 64 bytes, no `/` or `:`; keys ≤ 600 bytes, no leading `/`.
