---
name: console-auth-sessions
description: "The Agent Console password gate and sessions: scrypt hash, __Host- HttpOnly cookie, Blobs sessions, Origin check, lockout, accessible login. Use when building or reviewing Console auth."
user-invocable: false
metadata:
  roster-skill: "Authentication and sessions"
  lead: security-engineer
  shared-by: "agent-console-engineer, ux-designer-apple-hig"
---
# Authentication and sessions

- Password: only its scrypt (or Argon2id) hash in `CONSOLE_PASSWORD_HASH`; compare with `crypto.timingSafeEqual`.
- Session: random 32-byte ID in a strongly consistent Blobs store `sessions/[id]` `{ createdAt, expiresAt, ipHash }`; 2 h idle and 12 h absolute timeout; logout deletes it.
- Cookie: `__Host-console_session`; `HttpOnly; Secure; SameSite=Strict; Path=/`, set with `context.cookies`.
- CSRF: `SameSite=Strict` plus an `Origin` check equal to `process.env.URL` on every non-GET request.
- Lockout: 5 failures per IP → 15 min lock (Blobs counter), plus the Netlify login rate-limit rule.
- **Every** Console function checks the session first. Hiding the UI is not security.
- Accessibility (WCAG 2.2 SC 3.3.8): allow paste and password managers (`autocomplete="current-password"`), no CAPTCHA, clear error text.
- Netlify's own password protection is not used (Pro-only, whole site).
- Member sign-in, if added, is a separate decision owned by `software-architect`.
