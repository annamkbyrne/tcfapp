---
name: console-approval-flow
description: "The Agent Console propose → review diff → Approve → atomic commit → redeploy flow, with stale-proposal and double-approval handling. Use when building or changing the Console."
user-invocable: false
metadata:
  roster-skill: "Propose → Approve → commit flow"
  lead: agent-console-engineer
  shared-by: "security-engineer, ux-designer-apple-hig, qa-engineer"
---
# Propose → Approve → commit flow

1. An agent calls `propose_change` → the server validates paths and limits and stores `proposals/[id]` = `{ status: "pending", agent, model, baseSha, files, createdAt }`.
2. The UI shows the proposal as a text unified diff against `baseSha`, with file list, title and summary. Markdown is rendered with raw HTML off.
3. **Approve** (human button only; POST with a valid session and Origin check):
   - conditional write `pending → approving` (`onlyIfMatch`): a second click gets 409;
   - re-validate the allow-list and limits (never trust the stored proposal);
   - atomic GitHub commit (see `github-rest-commits`); stale `baseSha` with overlapping files → `stale`;
   - status `committed { commitSha }`, audit log entry; the push to `main` triggers the Netlify deploy.
4. **Reject** sets `rejected`. **Revert** creates a new proposal that needs approval.
5. Show the commit SHA, the deploy status and the QA run for that commit.

No agent tool can approve. Allow-list: `src/**`, `public/**`, `docs/**`, `content/**`; deny-list wins (see `least-privilege-allowlists`).
