# v1 threat model: The Fanm Collective

Owner: `security-engineer` (Odile). Written 2026-12-11. Status: **v1 design reviewed; implementation review is wave 3 (`docs/security/v1-review.md`).**
Inputs: `SPEC.md` (§5 Function, §7 Blobs, §9 CSP, §10 rulings), `docs/plan/v1-plan.md` (Decisions), `docs/plan/v1-acceptance.md`, `knowledge/security-engineer/` (OWASP CSRF, sessions, LLM Top 10), and the skills `threat-modelling`, `privacy-data-minimisation`, `security-headers-csp`, `secrets-management`, `netlify-rate-limiting`.

**v1.1 update (2026-12-11):** adds T-UI-6 (the `/resources` query string, entry point E6), §5.7 T-CONTENT-1 (`content/resources.json`) and two residual-risk rows. T-DATA-6 (`localStorage`) is **not** needed: product-lead chose the query string only, and SPEC §5.7 forbids browser storage. Review: `docs/security/v1.1-review.md`.

Re-review this file when v1 gains a new entry point, a new store, a token, a third-party API, accounts, email, the Agent Console or Claude calls. Each of those is out of v1 and would add assets that this model does not cover.

---

## 1. Scope

In scope: the static site (`/`, `/scorecard`), the one Function `POST /api/scorecard`, the Blobs store `scorecards`, headers and CSP, the service worker, the built bundle (`dist/`), the build environment, and demo (SAMPLE) data.

Out of scope for v1 (none of these exist yet): the Agent Console, sessions, the GitHub token, Claude calls, email, accounts, payments, a stored Reserve form, analytics. **No secret is needed to build or run v1.** That is the strongest control in this model, and it has to stay true.

## 2. Assets

| ID | Asset | Why it matters | v1 exposure |
|---|---|---|---|
| A1 | Future secrets (`ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `CONSOLE_PASSWORD_HASH`, `SUPABASE_SERVICE_ROLE_KEY`) | Cost, repo takeover, Console takeover | v1 uses none. Risk: one gets set as a `VITE_` var or imported into client code "for later" |
| A2 | Founder answers (Q5 revenue, Q8 credit band) and the name and email typed at the email step | Personal and financial data of Black women founders: a privacy harm and a trust harm | Typed in the browser only. Answers are sent, then discarded after scoring. Name and email never leave the browser |
| A3 | `scorecards` records | Anonymous aggregate data | Written only by the Function. No reader endpoint |
| A4 | Site integrity (HTML, JS, SW, content and stats) | XSS, defacement, false funding claims | Static deploy from `main` |
| A5 | Netlify quota and bill (function invocations, Blobs operations) | A bot loop can use up a month's allowance | `/api/scorecard` is public |
| A6 | Installed PWAs' caches | A bad SW or a poisoned cache persists on phones | `sw.js` and the cache |

## 3. Entry points and trust boundaries

| ID | Entry point | Trust |
|---|---|---|
| E1 | `POST /api/scorecard` body, headers and method | **Hostile.** Anyone with curl can send anything, including a forged `Origin` |
| E2 | Browser form fields: hero email, Scorecard steps, email step (name, email, county), footer newsletter | Hostile to the server (E1), private to her |
| E3 | Static files from `dist/` (built from `src/`, `public/`, `content/`, `node_modules/`) | Trusted only as much as the repo and the npm deps |
| E4 | Build environment: Netlify env vars, `netlify.toml [build.environment]`, local `.env*` files Vite reads | Must hold no secret with a `VITE_` name |
| E5 | `content/stats.json` and `src/lib/copy/` | Repo content. In v2 the Agent Console can write `content/**` and `src/**`, so treat it as **future-untrusted** (prompt-injected agent output) |
| E6 | Service worker `message` events (`SKIP_WAITING`) | Same-origin pages only |

Boundary: browser ↔ Netlify edge ↔ Function ↔ Blobs. Only the Function holds Blobs access (the platform injects `NETLIFY_BLOBS_CONTEXT` into Functions only).

## 4. Attackers

- **T-anon:** anonymous internet users and bots, scripted, forge any header.
- **T-xsite:** a malicious website a founder visits, which tries cross-site requests from her browser.
- **T-supply:** a compromised npm package (React, Vite plugins, Tailwind, DaisyUI, `@fontsource/*`, `@netlify/blobs`).
- **T-insider-mistake:** a teammate or agent who adds a key "temporarily", a `VITE_` secret, a server import in client code, `dangerouslySetInnerHTML`, or an `href` from data.
- **T-future-agent:** v2 Console agents that write `content/**` or `src/**` under prompt injection (OWASP LLM01/LLM05). Planned for now because v1 code will be the code they edit.

## 5. Abuse cases, mitigations and tests (STRIDE as the prompt)

Each row: risk → exploit → control → the test that proves it. Owner = who builds the control.

### 5.1 The Function `POST /api/scorecard` (E1)

| ID | STRIDE | Exploit scenario | Required control | Test (owner) |
|---|---|---|---|---|
| T-FN-1 | Tampering | Attacker POSTs `{"answers":…, "score":100, "stage":"scale"}` to plant fake results | Server re-computes with `src/lib/scorecard/`; client `score`, `stage`, `topFixes` ignored and never echoed | `tests/function`: tampered score re-computed (api-integration-engineer) |
| T-FN-2 | Tampering | Inherited property names as answers: `{"1":"toString"}`, `"__proto__"` keys, county `"constructor"`, so that `options[a]` lookups pass | Own-property checks (`Object.prototype.hasOwnProperty.call`) on option ids; exactly keys `"1"`–`"8"`; county from a fixed list | `tests/function`: add `toString`, `__proto__` and `constructor` cases (api-integration-engineer). **Pre-checked 2026-12-11 against the in-progress handler: all three give 400** |
| T-FN-3 | Info disclosure | Attacker or a tampered client sends `firstName`, `email`, extra fields; they end up stored or logged | Whitelist build of the record (§7.3 fields only); logs hold `fn`, `requestId`, `status`, and on failure an error `name` only | `tests/function`: PII not stored; `console.log` spy shows no email, name, county, Origin or IP (api-integration-engineer). Pre-checked: PASS |
| T-FN-4 | DoS / cost | Large bodies to burn memory and time | `Content-Length` > 2048 → 413 before reading; after reading, UTF-8 byte length > 2048 → 413 | `tests/function`: oversize 413, including a **streamed body with no `Content-Length`** (pre-checked: 413) and `Content-Length: abc` (pre-checked: 400) |
| T-FN-5 | Spoofing / CSRF | A malicious site makes her browser POST to `/api/scorecard` (T-xsite) | `Origin` must exist and equal `new URL(req.url).origin`; JSON content type required (a cross-site HTML form can't send it without a preflight, and no CORS headers are ever set). No cookies or ambient credentials exist, so CSRF impact is only junk writes | `tests/function`: wrong Origin, `Origin: null`, suffix trick `https://site.evil.example`, missing Origin → 403; `text/plain` → 415. Pre-checked: PASS |
| T-FN-6 | Spoofing | T-anon forges `Origin` with curl | **Not preventable by Origin checks** (it only stops browsers). Bounded by T-FN-7 and the tiny anonymous record | Accepted residual, §7 |
| T-FN-7 | DoS / cost (A5) | Bot loop of valid requests: Blobs writes and invocations until the plan's monthly allowance runs out and the site is throttled or suspended | **Netlify code-based rate limit on the Function**: `rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] }` (SPEC §5.1). v1 has no Console, so this is the best use of the free plan's 2 rules. Plus a **usage alert or notification** in Netlify for function invocations | Deploy Preview: 31 requests in 60 s from one IP → 429 (qa-engineer, manual or scripted, on the preview only). Config presence checked in wave 3 |
| T-FN-8 | Info disclosure | Error paths leak stack traces, store errors, file paths or env names | Fixed error bodies (`{ "error": "<code>" }`, `fields` names only); 503 body without error text | `tests/function`: store throws → 503 body equals `{"error":"save_failed"}` (api-integration-engineer) |
| T-FN-9 | Tampering | Client value reaches a Blobs key (key injection, overwrite) | Key = `v1/{yyyy-mm}/{server uuid}` from `keys.mjs` only; `setJSON(..., { onlyIfNew: true })`; `modified === false` → 503 | `tests/function`: key format and `onlyIfNew` (api-integration-engineer) |
| T-FN-10 | Info disclosure | Response cached by a browser, proxy or the SW, or MIME-sniffed | Every response sets `Content-Type: application/json; charset=utf-8`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff` (netlify.toml headers do not apply to Functions). SW never touches `/api/*` | `tests/function`: headers on **every** status, including 405/403/413/503. Pre-checked: PASS |
| T-FN-11 | Elevation | A future GET or list endpoint returns records by id (IDOR) | v1 has **no reader endpoint**. Any future reader needs auth and a threat-model update | Review gate (security-engineer) |
| T-FN-12 | Info disclosure | Function makes an outbound call (email, analytics) with data | No outbound network calls in v1 (AC-FN-12) | `tests/function`: `fetch` spy never called (api-integration-engineer) |

### 5.2 Blobs records and privacy (A2, A3)

| ID | Risk | Exploit or failure | Control | Test |
|---|---|---|---|---|
| T-DATA-1 | Over-collection | Name, email, answers, IP or UA stored "for later" | Record is exactly `{ schema, id, createdAt, score, stage, recommendedPlan, topFixes, county }` | `tests/function`: `Object.keys(record)` deep-equals that list (api-integration-engineer) |
| T-DATA-2 | Re-identification | `createdAt` to the millisecond could be joined with platform access logs (which hold IP and time) to tie a score to an IP | Low impact: the record has no answers, only a derived score and county. **Optional hardening:** truncate `createdAt` to the minute | Non-blocking (api-integration-engineer, if accepted) |
| T-DATA-3 | Retention | Records kept beyond 12 months | `scorecards-retention` scheduled function before **2027-12-01** (SPEC §7.4) | Tracked in SPEC §12. Not a v1 blocker |
| T-DATA-4 | Cross-environment writes | Deploy Previews (and, if enabled, PRs from forks) write to the production `scorecards` store, because the store is site-wide | e2e mocks `/api/scorecard`; purge `v1/2026-12/` after the demo. **netlify-engineer:** confirm the repo is private, or that fork PRs don't get Deploy Previews without approval | Manual check on Netlify settings (netlify-engineer) |
| T-DATA-5 | Leak through the browser | Email or name put in a URL (`/scorecard?email=…`), so it lands in history, `Referer`, server logs or the SW cache; or persisted in `localStorage` | Hero email is carried in **router state or React state, never a query string**. Nothing from the Scorecard is written to `localStorage`, `sessionStorage`, IndexedDB or the Cache API (SPEC §5.7). Forms call `preventDefault` and never submit natively | e2e: after the journey, `location.search` is empty; `localStorage`/`sessionStorage` lengths are 0; the network log has no request containing the typed email (qa-engineer). Grep: no `localStorage`/`sessionStorage` in `src/` (security-engineer, wave 3) |

### 5.3 Headers and CSP (A4)

| ID | Risk | Exploit | Control | Test |
|---|---|---|---|---|
| T-HDR-1 | XSS | Injected script runs in the page | CSP from SPEC §9 exactly: `default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`. **Never** `'unsafe-inline'`, `'unsafe-eval'` or a third-party host | Deploy Preview: `curl -sI` header equals the string; Playwright collects `securitypolicyviolation` events and console CSP errors = 0 on every page state (qa-engineer) |
| T-HDR-2 | CSP breaks fonts, forcing a weaker CSP | Vite inlines small fonts as `data:` URIs, which `font-src 'self'` blocks; someone "fixes" it by adding `data:` | `vite.config.js` sets `build.assetsInlineLimit: 0` (SPEC §8). **Not set yet in the scaffold** (frontend-builder) | Grep `dist/assets/*.css` for `url(data:font` = 0 (qa-engineer / wave 3) |
| T-HDR-3 | Clickjacking | Page framed by another site | `frame-ancestors 'none'` | header check |
| T-HDR-4 | Downgrade | HTTP or SSL stripping | HSTS `max-age=31536000; includeSubDomains` (SPEC). The skill suggests 63072000; either is acceptable, and preload isn't needed for v1 | header check |
| T-HDR-5 | Referrer leak | Outbound stat source links leak full URLs | `Referrer-Policy: strict-origin-when-cross-origin`; external links get `rel="noopener noreferrer"` | e2e: every `a[target=_blank]` has `noopener` (qa-engineer) |
| T-HDR-6 | Powerful features | Camera, mic, location, payment requested by an injected script | `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()` | header check |

### 5.4 Rendering and content (A4, E5)

| ID | Risk | Exploit | Control | Test |
|---|---|---|---|---|
| T-UI-1 | XSS via HTML strings | Copy with italic accent words is rendered with `dangerouslySetInnerHTML`; one bad edit (or, in v2, an agent edit to `src/lib/copy/`) becomes script | **No `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval` or `new Function` in `src/`.** Accents come from structured copy (segments or a small component), not HTML strings | Grep `src/` = 0 hits (security-engineer, wave 3; qa-engineer adds to the gate) |
| T-UI-2 | Script URL injection | `content/stats.json` `source_url` set to `javascript:…` or `data:…` (typo, or a v2 prompt-injected agent edit to `content/**`) and rendered as `href` | Render a source link only if `new URL(u).protocol === "https:"`; otherwise render no link. CSP also blocks `javascript:` URLs (no `'unsafe-inline'`) | Unit test of the link helper with `javascript:`, `data:`, `http:` and `https:` (frontend-builder) |
| T-UI-3 | Misleading claims (OWASP LLM09 class, PRD hard rules) | Invented figures look like real outcomes; funding is promised | SAMPLE labels; every stat has a source and a verified date; no "first/only"; no funding promise | AC-HARD-* in the QA gate (qa-engineer, product-lead) |
| T-UI-4 | Fake payment surface | A paid button collects card or contact data or calls a payment origin | The "Reserve your spot" dialog has **no input fields** and makes **no network request**; CSP has no payment origin | e2e: open each paid dialog with request interception on; zero requests; dialog has no `input`/`form` (qa-engineer) |
| T-UI-5 | Real people in demo data | SAMPLE stories use a real founder's name or photo | All demo people are invented and labelled SAMPLE; no real personal data in `content/` or `src/` | Content review (content-curator, product-lead) |
| T-UI-6 **(v1.1)** | Reflected injection, open redirect, prototype keys and data leakage through the `/resources` query string (E6) | A crafted link such as `/resources?stage=<img src=x onerror=alert(1)>` or `?county="><svg/onload=…>` is shared with a founder, hoping the value is echoed into the DOM, `document.title`, an `href`, a `className` or a `key`. A variant, `?type=__proto__`/`constructor`/`toString`, uses inherited property names so that a plain-object lookup returns a non-string. A `?next=https://evil.example` hopes for a redirect. Or the Results link carries score, answers or other personal data into history, `Referer`, CDN logs or the SW cache | `parseQuery()` (`src/lib/resources/index.js`) reads only `county`, `stage` and `type` with `URLSearchParams`, keeps a value only if it is in its fixed list (exact, case-sensitive, first value wins) and returns `''` otherwise; `buildQuery()`/`resultsLink()` write only those three keys from those lists; labels come from `src/lib/copy/`; no redirect parameter is read; nothing is stored. `Referrer-Policy: strict-origin-when-cross-origin` plus `rel="noopener noreferrer"` keep the query from program sites; the SW matches navigations by pathname and caches under `/index.html` only. **Gap found in the v1.1 review (F-1):** `type` is looked up as `GROUP_OF[t]` on a plain object, so `?type=__proto__`/`constructor` returns an object or function, not `''`. It is not rendered and not exploitable (it only shows a Reset button), but it breaks the "enum or empty" invariant: fix with `Object.hasOwn` | Unit (`tests/unit/resources.test.js`): hostile, repeated, case-changed and junk queries give `''`; **add** `?type=__proto__`, `constructor`, `toString` → `type === ''` (frontend-builder). e2e (qa-engineer): `/resources?stage=%3Cimg…%3E` → no image, no echoed text, 0 CSP violations; every external link has `noopener noreferrer`, `target=_blank` and `https:`; Cache Storage holds no key with `?`. **Probed live on the v1.1 build (2026-12-11): all pass** (`docs/security/v1.1-review.md` §3) |

### 5.5 Service worker and PWA (A6)

| ID | Risk | Exploit | Control | Test |
|---|---|---|---|---|
| T-SW-1 | Data in cache | API responses or URLs with personal data cached on the phone | SW returns early (network-only) for `/api/*` and `/.netlify/*`; ignores non-GET and cross-origin; navigations are stored under one shell key so no query string is kept | e2e: after a Scorecard submit, `caches` holds no `/api/` entry and no URL with `?` (qa-engineer). Pre-read of `public/sw.js`: matches |
| T-SW-2 | Cache poisoning | Error pages or opaque responses cached and served forever | Cache only `res.ok && res.type === "basic"`; shell only for `text/html` | Review (security-engineer, wave 3) |
| T-SW-3 | Stuck bad release | A broken or compromised `sw.js` persists on installed phones | `sw.js` served `Cache-Control: no-cache`; versioned caches cleaned on activate; a **kill-switch worker** exists (`src/pwa/kill-switch-sw.js`) and is deployed through a PR | Header check on `/sw.js`; the kill switch tested once on a Deploy Preview (pwa-engineer) |
| T-SW-4 | Rogue worker | XSS registers its own worker | `script-src 'self'`, `worker-src 'self'`; registration only of `/sw.js` with scope `/`; no `importScripts` of remote code | Grep `public/sw.js` for `importScripts`/`eval` = 0 |

### 5.6 Bundle, build and secrets (A1, E3, E4)

| ID | Risk | Exploit | Control | Test |
|---|---|---|---|---|
| T-BUNDLE-1 | Secret in the browser | `VITE_ANTHROPIC_API_KEY` set "for later", or a key pasted into code; Vite inlines it and the world can read it | `VITE_DEMO_MODE` is the only `VITE_` variable. `scripts/scan-bundle-secrets.mjs` runs last in `npm run build` and **fails the build** on: known key formats (Anthropic, GitHub classic and fine-grained, PEM, Netlify, AWS, Stripe, Slack, JWT, the scrypt hash format); server-only names (`ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `GITHUB_TOKEN_CONSOLE`, `SUPABASE_SERVICE_ROLE_KEY`, `CONSOLE_PASSWORD_HASH`, `NETLIFY_AUTH_TOKEN`, `NETLIFY_BLOBS_CONTEXT`); `VITE_` entries with a secret-like name or a high-entropy value; secret-looking assignments with high-entropy values; **any `VITE_` variable in the build env or in `.env`/`.env.local`/`.env.production`/`.env.production.local` with a secret-like name or high-entropy value**; and the literal value of any secret-named env var found in `dist/`. Matches are reported as file, line, rule and a 4-character redacted hint, never the value | `node --test scripts/scan-bundle-secrets.test.mjs`: **24/24 pass (2026-12-11)**, including no false positives on React and React Router production code, and a clean scan of a real `vite build` |
| T-BUNDLE-2 | Server code in the client | `src/` imports `netlify/lib/*` or `@netlify/blobs` | SPEC §3: no file in `src/` imports from `netlify/`. The scanner flags `NETLIFY_BLOBS_CONTEXT`, a string inside `@netlify/blobs` | Scanner + grep `src/` for `netlify/` and `@netlify/blobs` = 0 (wave 3) |
| T-BUNDLE-3 | Source exposure | Source maps publish the source | `build.sourcemap: false` (set) | `dist/**/*.map` count = 0 (wave 3) |
| T-BUNDLE-4 | Secrets in git | A real `.env` committed | `.gitignore` covers `.env`, `.env.*` but **not** `.env.example`; `.env.example` holds names only; enable GitHub secret scanning and push protection | `git check-ignore .env .env.local` succeeds (netlify-engineer); push protection setting (user) |
| T-BUNDLE-5 | Secrets in `netlify.toml` | A key put in `[build.environment]` | Only `VITE_DEMO_MODE = "true"` and `NODE_VERSION` there (current file: OK) | Wave 3 review; the scanner's env check also sees build env on Netlify |
| T-SUPPLY-1 | Compromised dependency | A malicious version runs in the build or ships in the bundle | Committed lockfile; Netlify installs with `npm ci` semantics from the lockfile; few deps; no CDN scripts; `npm audit --omit=dev` in the gate | `npm audit` result recorded in the QA gate (qa-engineer). Residual, §7 |

### 5.7 Curated program data (v1.1, E5)

New entry point **E6**: the `/resources` query string (T-UI-6). New untrusted input: **`content/resources.json`**, bundled at build time and adapted only by `src/lib/resources/index.js` (`adapt()`/`cleanRecord()`), imported only by `src/lib/resources/data.js`. `content/**` is on the future Agent Console write allow-list, so this file is treated as **future prompt-injected input** (OWASP LLM01 indirect, LLM04 poisoning, LLM05 output handling, LLM09 misinformation). No Function, store, header or third-party host was added.

| ID | Risk | Exploit | Control | Test |
|---|---|---|---|---|
| T-CONTENT-1 **(v1.1)** | Tampering, XSS, misinformation and availability through `content/resources.json` | A typo today, or later a prompt-injected agent proposal that slips past review, edits a record: (a) `url: "javascript:…"`, `http:`, an IP host, a shortener or `https://user:pw@…` to send founders to a phishing or fee-scam page; (b) markup or Markdown links in `name`/`eligibility` in the hope of HTML rendering; (c) a guarantee, an SBA "start-up grant" claim or a race condition in the eligibility text; (d) a fee-charging program kept `live`, or a failed fee screen worded so that it doesn't start with "FAILED"; (e) `type: "__proto__"`, which makes `copy.types[r.type]` an object that React refuses to render, so **one record takes down `/resources`, the Scorecard results and the HelpLine** and the router's default error page shows a stack trace; (f) internal notes, dropped leads and drop reasons shipped to every visitor because the raw JSON is bundled | One adapter, drop-don't-throw: `status === "live"`; `id` `^[a-z0-9-]{3,64}$`, unique, not `test-`; `name`/`org`/`eligibility`/`amount`/`cost`/`fee_screen` plain text, capped, no `<`/`>`; `url` via `isSafeUrl()` (`https:`, no credentials, no IP literal, no shortener); `verified`/`fee_screened` real dates not in the future; `reverify_by` a real date, staleness after it; `counties`/`stages` from fixed lists; output is a fresh object with only UI fields. Rendering is text only (no `dangerouslySetInnerHTML` in `src/`); the single outward link is `target=_blank rel="noopener noreferrer"`; CSP blocks inline script either way. Build-time real-file tests: https, no SAMPLE/`test-`, race and scam phrases, no SBA start-up grant. Scam screen per record (`fee_screen`, `fee_screened`). **Gaps from the v1.1 review:** (e) `type` is not checked against a list (F-2) and there's no route `errorElement` (F-2); (d) the fee check is a "starts with FAILED" prefix match, the card shows "No fee to apply" for any other `fee_screen` text, and the `fee_to_apply` test is vacuous because the field doesn't exist (F-3); (f) raw file bundled in the landing chunk (F-4); shortener check bypassed by a trailing dot (F-5); the race test uses a narrower regex than the file's own `race_screen_keywords` and `verifier` is unchecked (F-7) | Unit (`tests/unit/resources.test.js`): one negative fixture per forbidden value (25 cases today); **add** `type` `__proto__`/`constructor`/unknown/`<b>` → dropped; `fee_screen` `"FAIL: $25 fee"`/`"Fee screen: failed"`/`"not screened"` → dropped; `https://bit.ly./x` → rejected; real-file race check driven by `file.race_screen_keywords`; `verifier` non-empty (frontend-builder). e2e (qa-engineer): a render error on `/resources` shows the app's short error message, never a stack. Review gate: every PR touching `content/resources.json` is read by content-curator and, for new link hosts, by security-engineer |

Residual (v1.1): a well-formed but false record (a real-looking https page that later turns into a scam) cannot be caught by code. It is bounded by the scam screen, the 60-day `reverify_by`, the stale notice and human review of every content change. Rating Low; **user to accept** (see §7).

## 6. Required controls by task (the checklist for wave 3)

**Function (`api-integration-engineer`: `netlify/functions/scorecard.mjs`, `netlify/lib/**`, `tests/function/**`)**
1. Check order 405 → 403 → 415 → 413 → 400 → 503 → 201, first failure wins. `Allow: POST` on 405. No `config.method`.
2. Origin present and exactly equal to `new URL(req.url).origin`; `null`, missing and suffix tricks get 403. Never send CORS headers.
3. `Content-Type` starts with `application/json` (case-insensitive) or 415.
4. Body cap of 2048 bytes: by `Content-Length` before reading, and by UTF-8 byte length after reading (also when `Content-Length` is absent).
5. Parsed body must be a plain object. `answers` has exactly keys `"1"`–`"8"`, values checked with **own-property** lookups; county from the fixed list or null.
6. Score re-computed on the server; every other client field is ignored, never stored, never echoed.
7. Record built from a whitelist: exactly the eight §7.3 fields. Key from `keys.mjs` with a server UUID. `setJSON` with `onlyIfNew`.
8. Every response: `Content-Type: application/json; charset=utf-8`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`.
9. Fixed error bodies; no stack, store message, path or env name. Logs: `fn`, `requestId`, `status`, optional `cause` = error name.
10. No outbound `fetch`. No env var read except what the Netlify runtime injects for Blobs.
11. `config.rateLimit` `{ windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] }`, if netlify-engineer confirms the plan supports it.
12. Tests to add beyond SPEC §7.5: `toString`/`__proto__`/`constructor` inputs, `Origin: null`, the Origin suffix trick, a streamed body over 2048 bytes with no `Content-Length`, the headers on every status, the exact record key set, and a `fetch` spy.

**Platform (`netlify-engineer`: `netlify.toml`, `.env.example`, `.gitignore`)**
1. Headers on `/*` exactly as SPEC §9 (the current draft matches). Nothing third-party in the CSP; no `'unsafe-*'`.
2. `/sw.js` and `/manifest.webmanifest` `no-cache`; `/assets/*` immutable (the current draft matches).
3. One explicit `/scorecard` rewrite, no `/*` catch-all (the current draft matches).
4. `[build.environment]` holds only `VITE_DEMO_MODE` and `NODE_VERSION`. No secret in the file, ever.
5. `.gitignore` covers `.env`, `.env.*` (except `.env.example`), `node_modules`, `dist`, `.netlify`, `test-results`.
6. `.env.example`: mark every secret as "not used in v1". The Supabase `VITE_SUPABASE_ANON_KEY` line is out of the architecture; the scanner **will fail the build** if any `VITE_*KEY*` is set, which is intended.
7. On the first Deploy Preview: confirm `new URL(req.url).origin` equals the browser `Origin`; confirm the rate-limit rule returns 429; record the response headers.
8. Netlify settings: a usage notification for function invocations; Deploy Previews from forks off or approval-gated; GitHub secret scanning and push protection on (the user does this in GitHub).

**PWA (`pwa-engineer`: `public/sw.js`, `scripts/build-sw.mjs`, `src/pwa/**`)**
1. Network-only (return without `respondWith`) for `/api/*` and `/.netlify/*`; ignore non-GET and cross-origin requests.
2. Cache only `ok` + `basic` responses; navigations stored under one shell key (no URLs or query strings).
3. No `skipWaiting` on install (the user confirms the update); versioned caches with cleanup on activate; the kill switch kept and documented.
4. No `importScripts`, `eval` or remote code. Register `/sw.js` with scope `/` only.
5. `build-sw.mjs` runs before the scanner, so the generated `dist/sw.js` is scanned too. Keep that order in `package.json`.

**UI (`frontend-builder`: `src/**`, `vite.config.js`, `index.html`)**
1. Submit sends only `{ answers, county }`. Name and email stay in React state; nothing goes to `localStorage`, `sessionStorage`, IndexedDB or the Cache API.
2. **No personal data in URLs**: the hero email goes to `/scorecard` through router state, not a query string. Forms `preventDefault`; none submits natively.
3. No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function` or `document.write`. Accent words are built from structured copy.
4. External links: `https:` only (validated in code), `target="_blank"` with `rel="noopener noreferrer"`.
5. `index.html`: no inline `<script>`, `<style>` or `style="…"`. `vite.config.js`: `build.assetsInlineLimit: 0` (missing today) and `sourcemap: false` (set).
6. Paid buttons, newsletter and "Save my seat" open the message-only dialog: no fields, no `fetch`, nothing stored.
7. `VITE_DEMO_MODE` is the only `import.meta.env.VITE_*` read. No import of `netlify/**` or `@netlify/blobs` from `src/`.
8. Show server error codes as friendly copy, never as raw response text.

**QA (`qa-engineer`)**: run the scanner via `npm run build`; collect CSP violations on every state; network-log assertions (only same-origin requests; the typed email never in any request); paid-dialog zero-request check; header checks on the Deploy Preview.

## 7. Residual risk

| Risk | Why it remains | Rating | Accepted by |
|---|---|---|---|
| Scripted junk writes with a forged `Origin` (T-FN-6) | Anonymous endpoint by design; Origin only stops browsers | Low: records are about 200 bytes, anonymous, purgeable by month prefix | Proposed by security-engineer. **User to accept** (SPEC §11) |
| Quota exhaustion if the rate limit isn't available on the plan (T-FN-7) | The free plan has 2 rules; enforcement lags up to 10 s | Medium without a rule, low with one | **User to accept** if no rule is possible; netlify-engineer confirms |
| Retention job not live until v1.x (T-DATA-3) | Built before 2027-12-01 | Low | software-architect (SPEC §12) |
| Dependency compromise (T-SUPPLY-1) | Can't be removed, only reduced | Low to medium | Proposed by security-engineer; reviewed again on each dependency change |
| `createdAt` precision linkability (T-DATA-2) | Optional hardening | Low | security-engineer (non-blocking) |
| The scanner misses a secret in a format it doesn't know | Pattern scanners aren't complete | Low in v1 (no secrets exist) | security-engineer; GitHub push protection is the second net |
| **(v1.1)** Stage and county in Netlify request logs when a filtered `/resources` URL is loaded directly (T-UI-6) | Platform logs pair a URL with an IP; client-side navigation sends no request | Low: enums shared by thousands of founders, nothing financial | Proposed by security-engineer (`v1.1-notes.md` Q2). **User to accept** |
| **(v1.1)** A well-formed but false or later-compromised program record (T-CONTENT-1) | Code can check the shape, not the truth | Low with the scam screen, 60-day re-verify and human review | Proposed by security-engineer. **User to accept** |

## 8. Sign-offs (security-engineer, 2026-12-11)

**S1. The no-PII Scorecard record: APPROVED.**
The request carries only `{ answers, county }`; the stored record is `{ schema, id, createdAt, score, stage, recommendedPlan, topFixes, county }`, with no name, email, answers, IP or user agent; 12-month retention. This is the data-minimisation outcome I would have asked for: nothing in v1 uses an email, the answers include financial details (Q5 revenue, Q8 credit band), and an anonymous record needs no deletion procedure, consent store or email index. Conditions: T-FN-3, T-DATA-1 and T-DATA-5 tests pass; the email-step privacy line says exactly this (AC-SC-3.1); the retention job ships before 2027-12-01. The departure from PRD Part VII §3 is still **the user's to confirm** (SPEC §12 item 1). I recommend she confirms it.

**S2. No Reserve form in v1: APPROVED.**
A message-only "Reserve your spot" dialog with no fields and no network call removes an entire class of risk (PII collection, a new store, spam and abuse of a write endpoint, deletion duties) for no v1 loss. Conditions: T-UI-4 passes (no `input`/`form` in the dialog, zero requests when it is opened). A stored Reserve form later needs a new entry in this file and joint sign-off with software-architect on fields, consent copy, retention, a per-email deletion procedure, a rate limit and a per-email daily cap. The departure from Part VII §5 is **the user's to confirm** (SPEC §12 item 3).

**S3. The bundle secret scan: in place** (`scripts/scan-bundle-secrets.mjs`, self-test 24/24).

Release sign-off for v1 is **not** given here. It is given or withheld in `docs/security/v1-review.md` (wave 3), after the controls in §6 are checked against the built code.

## 9. Leak response (if the scanner ever fires on a real key)

1. **Revoke first** at the provider (Anthropic Console, GitHub token settings). Assume it was copied the moment it was built or pushed.
2. Create a new key; set it only as a Functions-scoped Netlify env var (never `VITE_`); redeploy.
3. Remove it from code; if it was pushed, clean the history and tell the repo owner.
4. Check usage and the audit trail for misuse; record the incident in `docs/security/`.
