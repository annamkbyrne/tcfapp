import test from "node:test";
import assert from "node:assert/strict";
import { guardRequest } from "./guard.mjs";

const ORIGIN = "https://fanm-collective.netlify.app";
const req = (method, headers) => new Request(`${ORIGIN}/api/console/approve`, { method, headers, body: method === "POST" ? "{}" : undefined });
const g = (r) => guardRequest(r, { origin: ORIGIN });

test("same-origin JSON POST from a modern browser is allowed", () =>
  assert.equal(g(req("POST", { "sec-fetch-site": "same-origin", "content-type": "application/json", origin: ORIGIN })).ok, true));

test("cross-site and same-site POSTs are blocked", () => {
  assert.equal(g(req("POST", { "sec-fetch-site": "cross-site", "content-type": "application/json" })).status, 403);
  assert.equal(g(req("POST", { "sec-fetch-site": "same-site", "content-type": "application/json" })).status, 403);
});

test("old browser without Fetch Metadata: Origin must match exactly", () => {
  assert.equal(g(req("POST", { origin: ORIGIN, "content-type": "application/json" })).ok, true);
  assert.equal(g(req("POST", { origin: "https://evil.example", "content-type": "application/json" })).status, 403);
  assert.equal(g(req("POST", { origin: ORIGIN + ".evil.example", "content-type": "application/json" })).status, 403);
  assert.equal(g(req("POST", { "content-type": "application/json" })).status, 403, "neither header -> reject");
});

test("HTML-form content types and GET are refused", () => {
  assert.equal(g(req("POST", { "sec-fetch-site": "same-origin", "content-type": "application/x-www-form-urlencoded" })).status, 415);
  assert.equal(g(req("GET", { "sec-fetch-site": "same-origin" })).status, 405);
});
