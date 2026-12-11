import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "./password.mjs";

test("hash uses OWASP scrypt params, unique salt, and verifies", async () => {
  const pw = "correct horse 🐎 battery";
  const t0 = performance.now();
  const a = await hashPassword(pw);
  const ms = performance.now() - t0;
  const b = await hashPassword(pw);
  assert.match(a, /^scrypt\$ln=17,r=8,p=1\$/);
  assert.notEqual(a, b, "salts differ");
  assert.equal((await verifyPassword(pw, a)).ok, true);
  assert.equal((await verifyPassword("wrong", a)).ok, false);
  assert.ok(ms < 1000, `OWASP: under one second (took ${ms.toFixed(0)} ms)`);
  console.log(`# scrypt N=2^17 hash took ${ms.toFixed(0)} ms`);
});

test("weaker legacy hash still verifies but asks for a rehash", async () => {
  const old = await hashPassword("pw", { ln: 14, r: 8, p: 1 });
  assert.deepEqual(await verifyPassword("pw", old), { ok: true, needsRehash: true });
});

test("garbage stored value fails closed", async () => {
  assert.equal((await verifyPassword("pw", "plaintext-password")).ok, false);
  assert.equal((await verifyPassword("pw", undefined)).ok, false);
});
