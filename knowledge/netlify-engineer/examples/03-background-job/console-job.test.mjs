import test from "node:test";
import assert from "node:assert/strict";
import { makeJob, config } from "./console-job.mjs";
import { fakeStore } from "./fake-blobs.mjs";

const req = (jobId) => new Request("https://fanm.test/api/console/job", { method: "POST", body: JSON.stringify({ jobId }) });

test("config marks it as a background function", () => assert.equal(config.background, true));

test("a failure mid-job, then Netlify's retry, resumes from the checkpoint", async () => {
  const jobs = fakeStore(), results = fakeStore();
  await jobs.setJSON("j1", { status: "queued" });
  const calls = [];
  let failOnce = true;
  const steps = [
    async (p) => { calls.push("plan"); return ["plan"]; },
    async (p) => { calls.push("draft"); if (failOnce) { failOnce = false; throw new Error("529 overloaded"); } return [...p, "draft"]; },
    async (p) => { calls.push("review"); return [...p, "review"]; },
  ];
  await assert.rejects(makeJob({ jobs, results, steps, runId: "run-1" })(req("j1")));
  // Retry: a new invocation. The job is still "running" by run-1; the retry re-claims via ETag.
  await makeJob({ jobs, results, steps, runId: "run-2" })(req("j1"));
  assert.deepEqual(calls, ["plan", "draft", "draft", "review"], "plan was not repeated");
  assert.deepEqual((await results.get("j1", { type: "json" })).output, ["plan", "draft", "review"]);
  assert.equal((await jobs.get("j1", { type: "json" })).status, "done");
});

test("a retry after success is a no-op and the result is written once", async () => {
  const jobs = fakeStore(), results = fakeStore();
  await jobs.setJSON("j2", { status: "queued" });
  let runs = 0;
  const steps = [async () => { runs++; return "ok"; }];
  await makeJob({ jobs, results, steps })(req("j2"));
  await makeJob({ jobs, results, steps })(req("j2"));
  assert.equal(runs, 1);
});

test("two concurrent invocations: only one does the work", async () => {
  const jobs = fakeStore(), results = fakeStore();
  await jobs.setJSON("j3", { status: "queued" });
  let runs = 0;
  const steps = [async () => { runs++; await new Promise((r) => setTimeout(r, 5)); return "ok"; }];
  await Promise.all([makeJob({ jobs, results, steps })(req("j3")), makeJob({ jobs, results, steps })(req("j3"))]);
  assert.equal(runs, 1);
});
