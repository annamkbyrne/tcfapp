# v1 security review: The Fanm Collective

Reviewer: `security-engineer` (Odile). Date: 2026-12-11. Branch `claude/bold-curie-flc7js` at `38861f6`.
Reviewed against: `docs/security/v1-threat-model.md` §6 (the required controls), SPEC.md §5, §7 and §9.

## Verdict

**Release sign-off: YES, WITH CONDITIONS.** No blocking findings. Every Function, header, CSP, service-worker and bundle control passed, mostly by direct test rather than by reading the code. Two conditions apply before the Dec 14 demo, and three items need the user.

| # | Condition | Owner | Blocking? |
|---|---|---|---|
| C1 | Add the Netlify rate-limit rule to the Function's `config` (R-2), **or** the user accepts quota exhaustion in writing | api-integration-engineer, confirmed by netlify-engineer | Yes, unless the user accepts the risk |
| C2 | Stop the hero email persisting in `history.state` (R-1) | frontend-builder | No. Low; fix before the demo if it's cheap, otherwise by v1.1 |
| U1 | Confirm the two PRD departures: no name or email stored (Part VII §3), message-only Reserve dialog (Part VII §5) | user | Product, not security |
| U2 | Turn on GitHub secret scanning and push protection; set a Netlify usage notification; make sure Deploy Previews from forks are off or approval-gated | user / netlify-engineer | No |
| U3 | Accept the residual risks in threat model §7 (forged-Origin junk writes, dependency compromise) | user | No |

## What I ran

| Check | Result |
|---|---|
| `npm test` (Vitest: unit + 22 function tests) | **50/50 pass** |
| `node --test scripts/scan-bundle-secrets.test.mjs` | **24/24 pass** |
| `npm run build` (vite → build-sw → secret scan) | OK. build-sw precached 17 files; **scan: 30 files, no secrets, exit 0** |
| Positive control: fake GitHub-format key appended to a scratch copy of the real `dist/assets/index-*.js`, scanned with an empty env | **Caught**: `assets/index-….js:13 github-classic-token ghp_… (41 chars)`, exit 1, value redacted |
| `find dist -name '*.map'` | 0 |
| `url(data:font` in `dist/assets/*.css` | 0 (18 font files emitted to `/assets/`) |
| Inline `<script>`, `<style>`, `style=` in `dist/index.html` | 0 |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Greps of `src/` (see T-UI rows) | No risky sinks, no browser storage, no server imports |
| **Live CSP run.** `dist/` served from the scratchpad with the `netlify.toml` `/*` headers copied verbatim (CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy) and the `/scorecard` rewrite; `/api/scorecard` routed to the **real handler** (`createScorecardHandler`) with an in-memory store. Playwright with headless Chromium, 390×844 | See below |

Live run, step by step: load `/` → scroll the whole page → open the "Reserve" dialog and a plan dialog → hero email → `/scorecard` → intro → 8 answers by pointer → details (name, county) → submit → results → then a direct load of `/scorecard`.

| Live-run assertion | Result |
|---|---|
| `securitypolicyviolation` events, on `/` and `/scorecard` | **0** |
| Console errors and page errors | **0** |
| Requests to any other origin | **0** (43 requests, all same-origin) |
| `/api/scorecard` requests | 1 POST, body exactly `{"answers":{…8…},"county":"broward"}` |
| Typed email or name in any request URL or body | **0** |
| Paid dialogs ("Reserve", plan) | open, **0** `input`/`form`/`select`/`textarea`, **0** requests when opened |
| Stored record | exactly `schema, id, createdAt, score, stage, recommendedPlan, topFixes, county` |
| `location.search`, `localStorage`, `sessionStorage`, IndexedDB, `document.cookie` | empty, 0, 0, 0, empty |
| Cache Storage | one `fanm-shell-<build>` cache, 17 entries, none under `/api/` and none with a query string |
| Service worker | controlling the page |
| Hero email prefilled at the details step | yes (router state) |
| `history.state` | **contains `usr.email`**, also after a reload of `/scorecard`: finding R-1 |

Limits of this run: it's local, not a Deploy Preview, so Netlify's real header injection, the `req.url` origin and the 429 still have to be checked on the first preview (netlify-engineer, threat model §6 Platform item 7). `upgrade-insecure-requests` was active over `http://127.0.0.1` and caused no violation.

## Findings

### R-1 (Low, non-blocking): hero email persists in `history.state`. Owner: frontend-builder

- **Risk:** the email typed in the hero is kept in the tab's session history, not only in React memory, so it outlives the page. That contradicts SPEC §5.7, threat model T-DATA-5 and the privacy line ("her name and email stay on her device"; the intent is memory only).
- **How it happens:** `Hero` calls `nav('/scorecard', { state: { email } })`. React Router stores that as `history.state.usr`. `Scorecard.jsx` then spreads `...(history.state || {})` into every `replaceState`/`pushState`, so `usr.email` is copied into each step entry. Observed: `{"usr":{"email":"sample.founder@example.com"},…,"step":"results"}`, still there after reloading `/scorecard`. Browsers persist session history for tab restore, so on a shared or borrowed phone (a venue demo device) the email can come back after the tab is closed and restored. It never leaves the device and is not in any request, URL or cache. Hence Low.
- **Smallest fix** (`src/features/scorecard/Scorecard.jsx`, in the mount effect, after `useState` has read `location.state?.email`):
  ```js
  const { usr, ...rest } = history.state || {};
  history.replaceState({ ...rest, step: 'intro' }, '');
  ```
  That drops `usr` once the email is in React state; the later spreads then carry nothing personal.
- **Test** (qa-engineer, e2e): after the hero → `/scorecard` hand-off, `JSON.stringify(history.state)` does not contain the typed email, before and after `page.reload()`.

### R-2 (Medium until fixed or accepted): no rate limit on `/api/scorecard`. Owner: api-integration-engineer (config), netlify-engineer (plan confirmation)

- **Risk:** threat model T-FN-7. The Function is public and anonymous, and `Origin` is forgeable by non-browser clients. A bot loop can spend the month's function invocations and Blobs operations, and on a free plan that can throttle or pause the site during the demo.
- **Exploit:** `while true; do curl -s -X POST -H 'Origin: https://<site>' -H 'Content-Type: application/json' -d '<valid body>' https://<site>/api/scorecard; done` from a few hosts.
- **State:** `netlify/functions/scorecard.mjs` exports `config = { path: '/api/scorecard' }` with no `rateLimit`. `netlify.toml` notes, correctly, that Function rate limits live in code.
- **Fix:**
  ```js
  export const config = {
    path: '/api/scorecard',
    rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
  };
  ```
  Source for the shape and plan limits: the team skill `netlify-rate-limiting` ("Free/Personal plans allow 2 rules per project, Pro 5"; `windowSize` ≤ 180 s). I couldn't re-check docs.netlify.com from this session (the host doesn't resolve here), so netlify-engineer confirms against the live docs and the site's plan. v1 has no Console, so this rule is the best use of the plan's allowance. The client already treats 429 like 503 (`src/lib/api.js`), so no UI change is needed.
- **Test:** on a Deploy Preview, 31 POSTs in 60 s from one IP → at least one 429 (allow for the documented ~10 s enforcement lag). Plus a unit assertion that `config.rateLimit` exists with those values.
- **If not possible on the plan:** the user accepts the risk in writing, and netlify-engineer sets a usage notification so a spike is seen quickly.

### Ruling requested: `Content-Length: abc` is ignored and the real size is enforced. **ACCEPTED.**

The handler checks a declared `Content-Length` only when it's a number over 2048 (`Number('abc')` is `NaN`, so that check doesn't fire), then always enforces the **actual** byte count with `readCapped`. That is the safe choice. The real body is the thing that costs memory, so capping it is what matters, and a bad header can't bypass that cap. Returning 400 for a malformed header would add nothing: Netlify's front end rejects or normalises malformed framing before the Function runs anyway. The test `Content-Length that is not a number is ignored; the real body size is still enforced` pins the behaviour. Negative values (`-5`) fall through the same way, which is also fine. Please add one line to SPEC §5.3 step 4 so the behaviour is documented (software-architect).

### Re-check: `readCapped` (the streamed-body fix). **PASS.**

It reads chunk by chunk, adds each chunk's `byteLength`, and on the first chunk that crosses 2048 it calls `reader.cancel()` and returns `null` → 413. No `req.text()` or `arrayBuffer()` remains before the cap. The decoder is non-fatal (invalid UTF-8 becomes U+FFFD), which is harmless because the parsed values then have to match fixed option ids exactly. A single chunk can be larger than 2048 bytes before it is counted. That chunk is bounded by Netlify's request payload limit, so memory stays bounded. Covered by the test `413 for a streamed oversize body with no Content-Length, without reading it all`.

## Control-by-control verdicts (threat model §6)

### Function (api-integration-engineer)

| # | Control | Verdict | Evidence |
|---|---|---|---|
| F1 | Order 405 → 403 → 415 → 413 → 400 → 503 → 201; `Allow: POST`; no `config.method` | **PASS** | Code read; test "check order…"; "405 for GET and OPTIONS, with Allow: POST" |
| F2 | Origin exact match; null, missing, suffix and prefix tricks → 403; no CORS headers | **PASS** | Tests "403 for wrong or missing Origin", "403 for Origin "null" and suffix or prefix tricks"; no `Access-Control-*` anywhere in `netlify/` |
| F3 | JSON content type, case-insensitive, or 415 | **PASS** | Test "415 for a non-JSON content type" |
| F4 | 2048-byte cap: declared and actual, including streamed | **PASS** | `readCapped` re-check above; tests for actual, declared and streamed |
| F5 | Plain object; exactly `"1"`–`"8"`; own-property lookups; fixed county list | **PASS** | `validate.mjs` uses `hasOwnProperty.call`; test "400 for prototype-chain names…" |
| F6 | Score re-computed on the server; client fields ignored, not stored, not echoed | **PASS** | Test "re-computes a tampered client score"; the live run stored a server-computed record |
| F7 | Whitelist record (8 fields); key from `keys.mjs` with a server UUID; `onlyIfNew` | **PASS** | Test "stored record has exactly the 8 documented keys"; "503 when the write is not applied"; live record |
| F8 | `Content-Type`, `no-store`, `nosniff` on every status | **PASS** | `http.mjs`; test "no-store and nosniff on every status code" |
| F9 | Fixed error bodies; logs hold `fn`, `requestId`, `status`, `cause` only | **PASS** | Tests "503 when the store throws, with no error text", "logs only request id and status", "does not store firstName or email, nor log them" |
| F10 | No outbound `fetch`; no env reads | **PASS** | Test "makes no outbound call"; no `process.env` in `netlify/` |
| F11 | `config.rateLimit` | **FAIL → R-2** (or ACCEPTED-RISK if the user accepts) | Not present in `netlify/functions/scorecard.mjs` |
| F12 | The extra tests from the threat model | **PASS** | All 7 present (22 function tests in total) |

### Platform (netlify-engineer)

| # | Control | Verdict | Evidence |
|---|---|---|---|
| P1 | `/*` headers exactly as SPEC §9; no third-party hosts; no `'unsafe-*'` | **PASS** | `netlify.toml` string matches SPEC §9; live run gave 0 violations with it |
| P2 | `/sw.js` and `/manifest.webmanifest` `no-cache`; `/assets/*` immutable | **PASS** | `netlify.toml` |
| P3 | One explicit `/scorecard` rewrite, no `/*` catch-all | **PASS** | `netlify.toml` |
| P4 | `[build.environment]` holds only `NODE_VERSION`, `VITE_DEMO_MODE` | **PASS** | `netlify.toml` |
| P5 | `.gitignore` covers `.env`, `.env.*` except `.env.example`, `node_modules`, `dist`, `.netlify`, `test-results` | **PASS** | `.gitignore`; `git check-ignore` confirmed for `.env`, `.env.local`, `.env.production` |
| P6 | `.env.example`: names only, v1 needs no secrets, Supabase marked unused | **PASS** | `.env.example` (no values except public config and `VITE_DEMO_MODE=true`) |
| P7 | First Deploy Preview: `req.url` origin equals the browser `Origin`, 429 works, headers recorded | **OPEN**: can't be done locally | netlify-engineer, on the first preview |
| P8 | Usage notification; fork previews gated; push protection on | **OPEN** → U2 | Settings; not verifiable from the repo |

### PWA (pwa-engineer)

| # | Control | Verdict | Evidence |
|---|---|---|---|
| W1 | Network-only for `/api/*` and `/.netlify/*`; ignore non-GET and cross-origin | **PASS** | `public/sw.js` fetch handler returns early; live caches had no `/api/` entry |
| W2 | Cache only `ok` + `basic`; navigations under one shell key | **PASS** | `staleWhileRevalidate` and `handleNavigation`; live caches had no query strings |
| W3 | No `skipWaiting` on install; versioned caches cleaned on activate; kill switch kept | **PASS** | `sw.js`; `src/pwa/kill-switch-sw.js`; `build-sw.mjs --kill` |
| W4 | No `importScripts`, `eval` or remote code; register `/sw.js` scope `/` only | **PASS** | Grep; `src/pwa/register.js` |
| W5 | `build-sw` runs before the scanner, so `dist/sw.js` is scanned | **PASS** | `package.json` build script; scan counted 30 files including `sw.js`; no template placeholders left in `dist/sw.js` |

### UI (frontend-builder)

| # | Control | Verdict | Evidence |
|---|---|---|---|
| U1 | Submit sends only `{ answers, county }`; no browser storage | **PASS** | `Scorecard.jsx` `finish` builds exactly that; `src/lib/api.js`; grep found no `localStorage`/`sessionStorage`/`indexedDB`/`document.cookie`; live run confirms |
| U2 | No personal data in URLs; forms `preventDefault` | **PASS**, with **R-1** on `history.state` | Every `<form>` has an `onSubmit` with `preventDefault`; `location.search` empty in the live run; the email travels in router state (not a URL), but it persists: R-1 |
| U3 | No `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function` | **PASS** | Grep of `src/`: 0 hits |
| U4 | External links `https:` only, `noopener noreferrer` | **PASS** | `isHttps()` in `src/lib/stats.js` (`new URL(u).protocol === 'https:'`) guards both `StatFigure.jsx` and `sections-d.jsx`; both use `rel="noopener noreferrer"`; other links are `#` anchors |
| U5 | No inline script, style or `style=` in `index.html`; `assetsInlineLimit: 0`; no source maps | **PASS** | `index.html`, `vite.config.js`, `dist/` checks |
| U6 | Paid, newsletter and "Save my seat" open the message-only dialog | **PASS** | `openDemo(...)` everywhere; live run: 0 inputs, 0 requests |
| U7 | `VITE_DEMO_MODE` is the only `VITE_` read; no `netlify/` or `@netlify/blobs` import in `src/` | **PASS** | Grep: only `src/lib/demo.js` reads `VITE_DEMO_MODE` (plus `import.meta.env.PROD` in `register.js`, which is a Vite built-in, not a variable); 0 server imports; the scanner's `NETLIFY_BLOBS_CONTEXT` rule did not fire |
| U8 | Server errors shown as copy, never raw text | **PASS** | `api.js` maps statuses to kinds; only `fields` names are read from a 400 |

`VITE_DEMO_MODE` "on unless exactly `false`": **PASS from a security view.** It fails safe, so a missing variable can't hide SAMPLE labels.

### Bundle and supply chain

| # | Control | Verdict | Evidence |
|---|---|---|---|
| B1 | Secret scan in the build, fails on a hit | **PASS** | Build output; positive control caught the planted key |
| B2 | No server code in the client | **PASS** | Grep and scanner |
| B3 | No source maps | **PASS** | 0 `.map` files |
| B4 | Secrets not in git | **PASS** (repo) / **OPEN** U2 (push protection) | `.gitignore`, `.env.example` |
| S1 | Dependencies | **ACCEPTED-RISK** (threat model §7) | Lockfile committed; `npm audit --omit=dev`: 0 vulnerabilities on 2026-12-11 |

### Data and privacy

| # | Control | Verdict | Evidence |
|---|---|---|---|
| D1 | Record has no PII (sign-off S1 conditions) | **PASS** | Tests and live record |
| D2 | `createdAt` precision (optional hardening) | **ACCEPTED-RISK** (Low) | Unchanged; non-blocking |
| D3 | Retention job before 2027-12-01 | **ACCEPTED-RISK** (tracked) | SPEC §12, api-integration-engineer |
| D4 | Preview and demo writes share the production store | **ACCEPTED-RISK** (Low) | Purge `v1/2026-12/` after the demo if wanted |

## Sign-offs carried forward

- S1 (no-PII record) and S2 (no Reserve form): **conditions met.** The live run showed no PII in requests or records, and zero fields and zero requests in the paid dialogs. R-1 is browser-local and doesn't change S1.
- This review is valid for commit `38861f6` plus the R-1 and R-2 fixes. Any change to `netlify/**`, `netlify.toml`, `public/sw.js`, `scripts/**`, the CSP or the data the Scorecard sends needs a re-review.
