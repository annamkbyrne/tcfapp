import test from "node:test";
import assert from "node:assert/strict";
import { githubRetryDelay as d } from "./gh-retry.mjs";

const now = 1_800_000_000_000;

test("primary limit: wait until x-ratelimit-reset", () =>
  assert.equal(d({ status: 403, headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(now / 1000 + 120) }, nowMs: now }), 120_000));

test("secondary limit with retry-after", () =>
  assert.equal(d({ status: 429, headers: { "retry-after": "30" } }), 30_000));

test("secondary limit without headers: at least one minute, then exponential", () => {
  const hdr = { "x-message": "You have exceeded a secondary rate limit" };
  assert.equal(d({ status: 403, headers: hdr, attempt: 0 }), 60_000);
  assert.equal(d({ status: 403, headers: hdr, attempt: 1 }), 120_000);
  assert.equal(d({ status: 403, headers: hdr, attempt: 3 }), null);
});

test("409/422 on a write is never retried", () => {
  assert.equal(d({ status: 409, headers: {}, method: "PUT" }), null);
  assert.equal(d({ status: 422, headers: {}, method: "PATCH" }), null);
});

test("plain 403 (permission) is not retried", () => assert.equal(d({ status: 403, headers: { "x-ratelimit-remaining": "4999" } }), null));

test("GET 502 retried briefly", () => assert.equal(d({ status: 502, headers: {}, attempt: 1 }), 2000));
