---
name: security-headers-csp
description: "HTTP security headers and Content Security Policy for the Fanm site and Console on Netlify. Use when changing headers, adding a third-party asset or embedding anything."
user-invocable: false
metadata:
  roster-skill: "Web security headers and CSP"
  lead: security-engineer
  shared-by: "netlify-engineer, pwa-engineer"
---
# Web security headers and CSP

Set in `netlify.toml` `[[headers]]` for `/*`:
- `Content-Security-Policy`: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`. Fonts are self-hosted. Add a host only with a reason, and never `'unsafe-eval'`.
- `Strict-Transport-Security: max-age=63072000; includeSubDomains`
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` denying camera, microphone and geolocation.
- `/console/*` and `/api/*`: `X-Robots-Tag: noindex`, `Cache-Control: no-store`.
- `sw.js`: `Cache-Control: no-cache`.

Glass effects need no CSP changes. Test headers on every Deploy Preview and check the console for CSP violations.
