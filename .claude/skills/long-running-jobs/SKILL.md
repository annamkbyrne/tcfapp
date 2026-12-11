---
name: long-running-jobs
description: "Running agent work longer than 60 s on Netlify: streaming with Continue, background functions with polling and checkpoints, Batches for bulk work. Use when a task may exceed a function's time limit."
user-invocable: false
metadata:
  roster-skill: "Long-running jobs"
  lead: agent-console-engineer
  shared-by: "netlify-engineer, api-integration-engineer"
---
# Long-running jobs

| Pattern | Limit | Use for |
|---|---|---|
| A. Streaming function | 60 s | One chat turn, 1–2 quick read tools |
| B. Background function + polling | 15 min, 256 KB payload, retried on error | Multi-step tool loops |
| C. Message Batches + scheduled poller | Scheduled fn 30 s/run; batch up to 24 h | Bulk, non-urgent work |

Pattern B:
1. `POST /api/jobs` writes `jobs/[id]` `{status: "queued"}` with `onlyIfNew` and invokes the background function with **only `{ jobId }`**.
2. The runner exits unless the status is `queued` (idempotent under retries), sets `running` conditionally, checkpoints messages, usage and step to Blobs after every Claude turn, checks `cancelRequested` between turns, and stops by ~13 min or at the turn or budget cap.
3. It ends as `proposal_ready`, `needs_input` or `failed { reason }`.
4. The UI polls `GET /api/jobs/:id` every 2–3 s (network-only in the service worker), shows steps in an `aria-live="polite"` list and offers **Cancel**.

One running job at a time. Use strongly consistent Blobs for `jobs/*`.
