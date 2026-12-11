// netlify/functions/console-job.mjs (example background function).
// Netlify returns 202 at once, runs up to 15 min, and RETRIES on error after
// 1 min and again 2 min later, so the job must be idempotent:
//  - claim the job with onlyIfMatch so two runs can't both work on it
//  - checkpoint after each step so a retry resumes, not restarts
//  - write the result once (onlyIfNew)

export const config = { background: true, path: "/api/console/job" };

export function makeJob({ jobs, results, steps, now = Date.now, runId = crypto.randomUUID() }) {
  return async (req) => {
    const { jobId } = await req.json();
    const got = await jobs.getWithMetadata(jobId, { type: "json", consistency: "strong" });
    if (!got) return;                                   // unknown job: nothing to do
    let { data: job, etag } = got;
    if (job.status === "done") return;                  // retry after success: no-op

    const claimed = await jobs.setJSON(jobId, { ...job, status: "running", runId, heartbeat: now() }, { onlyIfMatch: etag });
    if (!claimed.modified) return;                      // someone else claimed it
    etag = claimed.etag;
    job = { ...job, status: "running", runId };

    for (let i = job.checkpoint ?? 0; i < steps.length; i++) {
      job.partial = await steps[i](job.partial);        // a step may throw -> Netlify retries
      job.checkpoint = i + 1;
      const w = await jobs.setJSON(jobId, job, { onlyIfMatch: etag });
      if (!w.modified) return;                          // lost ownership: stop
      etag = w.etag;
    }
    await results.setJSON(jobId, { output: job.partial, finishedAt: now() }, { onlyIfNew: true });
    await jobs.setJSON(jobId, { ...job, status: "done" }, { onlyIfMatch: etag });
  };
}
