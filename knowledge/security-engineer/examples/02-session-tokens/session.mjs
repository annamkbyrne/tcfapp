// Console sessions: id + secret split (OWASP), SHA-256 verifier stored,
// __Host- cookie, idle 15 min and absolute 8 h timeouts. `store` is any
// get/set/delete map; in production it is a Netlify Blobs store.
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";

export const IDLE_MS = 15 * 60 * 1000;
export const ABSOLUTE_MS = 8 * 60 * 60 * 1000;
const sha256 = (s) => createHash("sha256").update(s).digest();

export async function createSession(store, now = Date.now()) {
  const id = randomBytes(16).toString("base64url");       // public lookup id
  const secret = randomBytes(20).toString("base64url");   // 160 bits, OWASP "prefer 160"
  await store.set(id, { verifier: sha256(secret).toString("base64"), createdAt: now, lastSeenAt: now });
  return { token: `${id}.${secret}`, cookie: sessionCookie(`${id}.${secret}`) };
}

export function sessionCookie(value, maxAgeSec = ABSOLUTE_MS / 1000) {
  return `__Host-fanm_console=${value}; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAgeSec}`;
}
export const clearCookie = () => "__Host-fanm_console=; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=0";

export async function checkSession(store, token, now = Date.now()) {
  const [id, secret, extra] = String(token ?? "").split(".");
  if (!id || !secret || extra !== undefined) return null;
  const rec = await store.get(id);
  if (!rec) return null;
  const ok = timingSafeEqual(sha256(secret), Buffer.from(rec.verifier, "base64"));
  if (!ok) return null;                                    // id alone is never proof
  if (now - rec.lastSeenAt > IDLE_MS || now - rec.createdAt > ABSOLUTE_MS) {
    await store.delete(id);
    return null;
  }
  await store.set(id, { ...rec, lastSeenAt: now });
  return { id };
}

export async function destroySession(store, token) {
  const [id] = String(token ?? "").split(".");
  if (id) await store.delete(id);                          // server-side logout
  return clearCookie();
}
