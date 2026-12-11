# security-engineer: worked examples

Node 22 built-ins only (`node:crypto`, `node:test`, global `Request`). No npm install and no network.

| Example | Shows | Run | Result (2026-12-11) |
|---|---|---|---|
| `01-scrypt-password/` | OWASP scrypt N=2^17, r=8, p=1 with a raised `maxmem`, a unique salt, PHC-style storage, constant-time compare, rehash on weaker params, and failing closed on bad input | `cd 01-scrypt-password && node --test` | 3/3 pass; one hash took about 380 ms on this container, under OWASP's "< 1 s" |
| `02-session-tokens/` | OWASP id/secret split with a SHA-256 verifier (the raw secret is never stored), a 160-bit secret, `__Host-` + Secure + HttpOnly + SameSite=Strict + Path=/, 15 min idle and 8 h absolute timeouts, and server-side logout | `cd 02-session-tokens && node --test` | 5/5 pass |
| `03-request-guard/` | OWASP CSRF layering: `Sec-Fetch-Site` must be `same-origin`, exact `Origin` fallback, JSON-only, POST-only | `cd 03-request-guard && node --test` | 4/4 pass |

The path allow-list and deny-list matcher is tested in `knowledge/agent-console-engineer/examples/02-tool-loop/` (it covers `..` traversal, absolute paths, `.env`, `netlify/**`, `.claude/**`, `.github/**` and `public/sw.js`).
