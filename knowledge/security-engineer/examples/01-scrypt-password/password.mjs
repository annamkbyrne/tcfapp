// scrypt password hashing at OWASP's first scrypt setting: N=2^17, r=8, p=1.
// Stored format (PHC-like): scrypt$ln=17,r=8,p=1$<salt b64>$<hash b64>
import { scrypt, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
export const PARAMS = { ln: 17, r: 8, p: 1 };
const KEYLEN = 32;
const maxmemFor = ({ ln, r, p }) => 128 * r * (2 ** ln + p + 2) * 2; // Node default 32 MiB is too small for N=2^17

export async function hashPassword(password, params = PARAMS) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password.normalize("NFKC"), salt, KEYLEN,
    { N: 2 ** params.ln, r: params.r, p: params.p, maxmem: maxmemFor(params) });
  return `scrypt$ln=${params.ln},r=${params.r},p=${params.p}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password, stored) {
  const m = /^scrypt\$ln=(\d+),r=(\d+),p=(\d+)\$([A-Za-z0-9+/=]+)\$([A-Za-z0-9+/=]+)$/.exec(stored ?? "");
  if (!m) return { ok: false };
  const params = { ln: +m[1], r: +m[2], p: +m[3] };
  const expected = Buffer.from(m[5], "base64");
  const actual = await scryptAsync(password.normalize("NFKC"), Buffer.from(m[4], "base64"), expected.length,
    { N: 2 ** params.ln, r: params.r, p: params.p, maxmem: maxmemFor(params) });
  const ok = actual.length === expected.length && timingSafeEqual(actual, expected);
  const needsRehash = ok && (params.ln < PARAMS.ln || params.r !== PARAMS.r || params.p !== PARAMS.p);
  return { ok, needsRehash };
}
