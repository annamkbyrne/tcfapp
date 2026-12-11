import test from "node:test";
import assert from "node:assert/strict";
import { createSession, checkSession, destroySession, IDLE_MS, ABSOLUTE_MS } from "./session.mjs";

const memStore = () => { const m = new Map(); return { m, get: async (k) => m.get(k), set: async (k, v) => void m.set(k, v), delete: async (k) => void m.delete(k) }; };

test("cookie has the OWASP-recommended attributes and no Domain", async () => {
  const { cookie } = await createSession(memStore());
  for (const part of ["__Host-", "Secure", "HttpOnly", "SameSite=Strict", "Path=/"]) assert.ok(cookie.includes(part), part);
  assert.ok(!/domain=/i.test(cookie));
});

test("store never holds the raw secret", async () => {
  const s = memStore();
  const { token } = await createSession(s);
  const secret = token.split(".")[1];
  assert.ok(!JSON.stringify([...s.m.values()]).includes(secret));
});

test("valid token passes; tampered secret and id-only fail", async () => {
  const s = memStore();
  const { token } = await createSession(s, 0);
  assert.ok(await checkSession(s, token, 1000));
  const [id] = token.split(".");
  assert.equal(await checkSession(s, `${id}.AAAAAAAAAAAAAAAAAAAAAAAAAAA`, 1000), null);
  assert.equal(await checkSession(s, id, 1000), null);
});

test("idle and absolute timeouts", async () => {
  const s = memStore();
  const a = await createSession(s, 0);
  assert.equal(await checkSession(s, a.token, IDLE_MS + 1), null, "idle expired");
  const b = await createSession(s, 0);
  let t = 0;
  while (t + IDLE_MS / 2 < ABSOLUTE_MS) { t += IDLE_MS / 2; assert.ok(await checkSession(s, b.token, t)); }
  assert.equal(await checkSession(s, b.token, ABSOLUTE_MS + 1), null, "absolute expired even while active");
});

test("logout deletes server-side", async () => {
  const s = memStore();
  const { token } = await createSession(s);
  assert.match(await destroySession(s, token), /Max-Age=0/);
  assert.equal(await checkSession(s, token), null);
});
