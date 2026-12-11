# OWASP: session management (Console sessions)

Source: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html (read 2026-12-11)

## Session IDs

- At least **64 bits of entropy** from a CSPRNG (16+ hex characters at minimum).
- For tokens stored server-side, generate the secret with **≥ 128 bits, preferably ≥ 160 bits**.
- **Store a one-way verifier, not the raw token**, if read access to the store is in the threat model. The "identifier and secret verifier split" works like this: the cookie carries `id.secret`, the store holds `id` plus SHA-256(secret), each request hashes the supplied secret and compares in constant time, and the id alone is never proof.

## The cookie

```
Set-Cookie: __Host-SessionID=<value>; Secure; HttpOnly; SameSite=Strict; Path=/
```

- `Secure`: HTTPS only.
- `HttpOnly`: scripts can't read it. OWASP calls this mandatory against XSS theft.
- `SameSite=Strict`: not sent on cross-site requests. It is **defence in depth**, not the only CSRF control.
- `__Host-` prefix: requires `Secure`, **no `Domain`**, and `Path=/`. "Recommended for session IDs."
- **Never put session tokens in `localStorage` or `sessionStorage`**: any XSS reads them.

## Lifecycle

- **Renew the session ID after any privilege change** (that is, issue a fresh one at login).
- Every session needs an **idle timeout** and an **absolute timeout**. Common idle timeouts are 2–5 min for high-value apps and 15–30 min for low-risk apps. NIST levels: AAL2 is ≤ 24 h overall and ≤ 1 h idle; AAL3 is ≤ 12 h overall and ≤ 15 min idle.
- Logout must invalidate the session **server-side** (delete it from the store), not just clear the cookie.
- Document the chosen timeouts.

## Fanm Console choice

The Console can commit to the repo, so it is a high-value app: **idle 15 min, absolute 8 h**. Sessions live in a Netlify Blobs store `console-sessions`, keyed by id, holding `{ verifierHash, createdAt, lastSeenAt }`. Implemented in `examples/02-session-tokens/`.
