# SPEC: The Fanm Collective v1

Owner: `software-architect` (Mireille). Written 2026-12-11. Status: **v1 design, ready to build.**
Sources: `PRD.md` Part VII §1–3 and Part V Decision #13, `docs/plan/v1-plan.md` ("Decisions already made"), `docs/03-architecture-netlify.md`, `knowledge/software-architect/`.

This file is the technical source for builders. If it disagrees with the PRD on **product** behaviour, PRD Part VII wins: raise it with `product-lead`. If it disagrees with the PRD on **stack**, this file and `CLAUDE.md` win, because the architecture decision replaced Supabase.

---

## 1. What v1 is

- A static React/Vite PWA served by Netlify's CDN, with two routes: the landing page at `/` and the Scorecard at `/scorecard`.
- One Netlify Function, `POST /api/scorecard`, re-computes the Scorecard result and saves an **anonymous** record to Netlify Blobs.
- PWA basics: a manifest, icons, a service worker and an offline shell.

**Not in v1:** accounts and sign-in, email of any kind, Claude or any other third-party API, the Agent Console, the feed, payments, analytics, and stored forms (Reserve, Giver, Sponsor, newsletter, waitlist). Section 10 lists the decisions behind this.

## 2. Architecture in one picture

```
Browser (installed PWA)                     Netlify
┌─────────────────────────────┐   HTTPS   ┌─────────────────────────────────────────────┐
│ React app (dist/)           │─────────▶ │ CDN: index.html, /assets/*, sw.js, manifest │
│ src/lib/scorecard (scoring) │           ├─────────────────────────────────────────────┤
│ Service worker              │  POST     │ Function netlify/functions/scorecard.mjs    │
│  network-only for /api/*    │─────────▶ │  path /api/scorecard                        │
└─────────────────────────────┘ same      │  imports src/lib/scorecard (same code)      │
                                 origin   │        │ setJSON(onlyIfNew)                 │
                                          │        ▼                                    │
                                          │ Netlify Blobs store "scorecards"            │
                                          └─────────────────────────────────────────────┘
```

No other servers, no database, no third-party origins. The browser holds no secrets and never gets a Blobs token.

## 3. Folder structure and owners

This matches the ownership table in `docs/plan/v1-plan.md`. Only the owner edits a path.

```
/                                   repo root
├── PRD.md                          product (user)
├── SPEC.md                         software-architect
├── CLAUDE.md                       user
├── package.json, package-lock.json frontend-builder
├── vite.config.js, index.html      frontend-builder
├── netlify.toml                    netlify-engineer
├── .env.example, .gitignore        netlify-engineer
├── playwright.config.js            qa-engineer
├── public/
│   ├── manifest.webmanifest        pwa-engineer
│   ├── icons/**                    pwa-engineer
│   └── sw.js                       pwa-engineer (template; the build writes dist/sw.js)
├── scripts/
│   ├── build-sw.mjs                pwa-engineer
│   └── scan-bundle-secrets.mjs     security-engineer
├── src/
│   ├── main.jsx, App.jsx           frontend-builder
│   ├── routes/**                   frontend-builder (Landing.jsx, Scorecard.jsx)
│   ├── components/**               frontend-builder (shared UI: SampleLabel, Dialog, StatSource…)
│   ├── features/**                 frontend-builder (landing sections 01–20, scorecard steps, submit client)
│   ├── lib/scorecard/**            frontend-builder (shared scoring, pure ESM, see §6)
│   ├── lib/copy/**                 copywriter (landing.js, scorecard.js, common.js)
│   ├── styles/**                   ui-designer-apple-liquid-glass (tokens, fonts, glass, base, app)
│   └── pwa/**                      pwa-engineer (register.js exports registerSW())
├── content/                        content-curator (stats.json, README.md)
├── netlify/
│   ├── functions/scorecard.mjs     api-integration-engineer
│   └── lib/**                      api-integration-engineer (handler, validation, keys, http helpers)
├── tests/
│   ├── unit/**                     frontend-builder
│   ├── function/**                 api-integration-engineer
│   ├── e2e/**, a11y/**             qa-engineer
└── docs/
    ├── 03-architecture-netlify.md  software-architect
    ├── plan/v1-acceptance.md       product-lead
    ├── design/flows/**             ux-designer-apple-hig
    ├── design/visual/**            ui-designer-apple-liquid-glass
    ├── security/v1-*.md            security-engineer
    └── qa/v1-gate.md               qa-engineer
```

Rules:
- `src/` code imports `content/stats.json` with a relative import, so Vite bundles it. Nothing fetches it at run time.
- `netlify/lib/` may import `src/lib/scorecard/`, and only that from `src/`. Netlify's esbuild bundler includes it in the function bundle, so `included_files` isn't needed.
- No file in `src/` imports from `netlify/`.
- **No owner yet:** `public/fonts-LICENSE` and `public/robots.txt`. v1 keeps the OFL notice as a comment in `src/styles/fonts.css`, and `@fontsource` ships the licence in `node_modules`. If a separate file is wanted, the orchestrator assigns it.

## 4. Routes

| Path | Served by | Notes |
|---|---|---|
| `/` | `dist/index.html` (static) | Landing, the 20 sections in Part VII §2 order |
| `/scorecard` | rewrite to `/index.html`, status 200 | React Router renders the Scorecard |
| `/api/scorecard` | Function (`config.path`) | POST only |
| `/assets/*`, `/sw.js`, `/manifest.webmanifest`, `/icons/*` | static | |
| anything else | Netlify's 404 | |

**SPA fallback: one explicit rewrite, no catch-all.**

```toml
[[redirects]]
  from = "/scorecard"
  to = "/index.html"
  status = 200
```

Why there's no `/*` rule: with only an explicit rule, a fallback can never shadow `/api/*` or `/.netlify/*`, whatever order Netlify applies to function paths and redirects. I couldn't re-check that order against docs.netlify.com in this session (the host wasn't reachable), and this design doesn't depend on it. When a new route is added, it gets its own rule.

The service worker serves `/index.html` for navigations to `/` and `/scorecard` when offline (see §9).

## 5. Function contract: `POST /api/scorecard`

### 5.1 Files and config

- `netlify/functions/scorecard.mjs` is a thin entry point:
  ```js
  import { getStore } from '@netlify/blobs';
  import { createScorecardHandler } from '../lib/scorecard-handler.mjs';
  export default createScorecardHandler({ getStore: () => getStore('scorecards') });
  export const config = {
    path: '/api/scorecard',
    rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
  };
  ```
- `netlify/lib/scorecard-handler.mjs` exports `createScorecardHandler({ getStore, now = () => new Date(), newId = randomUUID })`. It returns `async (req, context) => Response`. `getStore` is called **inside** the request, not at module load, so tests can import the module without Netlify env.
- `netlify/lib/` also holds `validate.mjs` (request validation), `keys.mjs` (key builder, copied from `knowledge/software-architect/examples/02-blobs-keys/keys.mjs` and cut down to the `scorecards` store) and `http.mjs` (the JSON response helper with the headers in §5.5).
- **Don't set `config.method`.** The handler checks the method itself, so the 405 response, and its test, behave the same locally and on Netlify.
- **Rate limit: set.** `config.rateLimit = { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] }`. Netlify counts the IPs itself, so we never see or store one. **Unverified until the first Deploy Preview** (`netlify-engineer` confirms the shape and that the site's plan enforces it). If it isn't enforced, the residual risk is Blobs write spam (see §11).

### 5.2 Request

```http
POST /api/scorecard
Content-Type: application/json
Origin: https://<same origin as the page>

{
  "answers": { "1": "llc-ein", "2": "business-only", "3": "monthly", "4": "one",
               "5": "2k-10k", "6": "rough", "7": "in-head", "8": "prefer-not" },
  "county": "broward"
}
```

| Field | Rule |
|---|---|
| `answers` | Required object with **exactly** keys `"1"`–`"8"`. Each value is a string that is an option id in `QUESTIONS[q].options` (`src/lib/scorecard/index.js`). Use `points()`/`isValidAnswers()` from that module; don't copy the option lists. Missing, extra or unknown keys or values give 400. |
| `county` | Optional. One of `"miami-dade"`, `"broward"`, `"palm-beach"`, `"elsewhere"`, or `null`/absent (stored as `null`). Anything else gives 400. These four values match the email-step select (Part VII §3). The copywriter owns the labels. |
| anything else | **Ignored and never stored**: `score`, `stage`, `topFixes`, `firstName`, `email`, or any other field. A client-sent score is never trusted or echoed. |

**First name and email are not sent.** The email step still collects them in the browser, enables the button only with a name and a valid email (Part VII §3), and uses the name and county for the results greeting. But they stay in React state, and the submit client sends only `answers` and `county`. If an older or tampered client sends them, the server drops them (see the rule above). Section 7 gives the reasoning.

### 5.3 Processing order (first failure wins)

| # | Check | Failure |
|---|---|---|
| 1 | `req.method === 'POST'` | **405**, `Allow: POST` |
| 2 | `Origin` header is present and equals `new URL(req.url).origin` | **403** `forbidden_origin` |
| 3 | `Content-Type` starts with `application/json` | **415** `unsupported_media_type` |
| 4 | `Content-Length`, if sent and numeric, is ≤ **2048** (a non-numeric `Content-Length` is ignored); then the real body size is enforced: the handler reads the stream through a capped reader (`readCapped`) and stops as soon as the body passes **2048** bytes | **413** `payload_too_large` |
| 5 | `JSON.parse` succeeds and the result is a plain object | **400** `invalid_json` |
| 6 | `answers` and `county` are valid (§5.2) | **400** `invalid_request`, plus `fields: ["answers.3", "county"]` (field names only, never values) |
| 7 | Compute `score(answers)` from `src/lib/scorecard/` | (can't fail after step 6) |
| 8 | `store.setJSON(key, record, { onlyIfNew: true })` | Throws, or `modified === false`, gives **503** `save_failed` |
| 9 | Success | **201** with the result |

Notes:
- The Origin rule makes production, every Deploy Preview and `netlify dev` work with no env var and no allow-list to maintain. It assumes Netlify passes the public host in `req.url`. **Check once on the first Deploy Preview** (`netlify-engineer`). If it doesn't hold, the fallback is an explicit allow-list of the production origin plus `*--<site>.netlify.app` previews, kept in `netlify/lib/http.mjs`.
- A missing `Origin` gives 403. Browsers always send `Origin` on a `fetch` POST, so only non-browser callers are refused, which is what we want.
- 2048 bytes is about four times a real request (about 300 bytes).
- No preflight happens, because the request is same-origin. `OPTIONS` gets 405 like any other method.

### 5.4 Responses

| Status | Body |
|---|---|
| 201 | `{ "id": "<uuid>", "score": 58, "stage": "loan-ready", "stageLabel": "III. Loan-ready", "recommendedPlan": "member-founding-90-days", "topFixes": [2, 3, 8] }` |
| 400 | `{ "error": "invalid_json" }` or `{ "error": "invalid_request", "fields": [...] }` |
| 403 | `{ "error": "forbidden_origin" }` |
| 405 | `{ "error": "method_not_allowed" }` with `Allow: POST` |
| 413 | `{ "error": "payload_too_large" }` |
| 415 | `{ "error": "unsupported_media_type" }` |
| 429 | Sent by Netlify if the rate limit is on. The client treats it like 503 |
| 503 | `{ "error": "save_failed" }`. No stack trace, no store error text |

`score`, `stage`, `stageLabel`, `recommendedPlan` and `topFixes` are exactly what `score()` returns (minus `total`). Headlines, fix lines and plan names are copy: the client looks them up by id in `src/lib/copy/scorecard.js`. The server never sends copy.

### 5.5 Response headers (every response, including errors)

Headers from `netlify.toml` don't apply to function responses (`knowledge/software-architect/docs/01-netlify-functions-as-the-backend.md`), so the function sets its own:

```
Content-Type: application/json; charset=utf-8
Cache-Control: no-store
X-Content-Type-Options: nosniff
```

### 5.6 Logging

Each request writes one line: `{"fn":"scorecard","requestId":"<context.requestId>","status":201}`. Never log the body, the answers, the county, the Origin value, the IP or the user agent. If a Blobs write fails, log `{"fn":"scorecard","requestId":…,"status":503,"cause":"blobs_write"}`, with the error's `name` only.

### 5.7 Client behaviour (`src/features/scorecard/`)

- On submit, `fetch('/api/scorecard', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })`, with a 10-second `AbortController` timeout.
- **201:** show the server's result. (It always equals the local result. If it ever differs, show the server's.)
- **Network error, timeout, 429 or 503:** show the result computed locally by the same `score()`, plus the offline or save-failed message from `src/lib/copy/`, plus a **Try again** button that re-sends the same body. The pending body lives in React state only.
- **400, 403, 413 or 415:** these are bugs, not user errors. Show the local result and the generic save-failed message, with no retry loop.
- Nothing from the Scorecard is written to `localStorage`, `sessionStorage`, IndexedDB or the Cache API in v1.

## 6. Shared scoring: `src/lib/scorecard/index.js`

This is already scaffolded by `frontend-builder`, ported from `knowledge/frontend-builder/examples/01-scorecard-logic`. It's the **one** implementation of the scoring, used by both the client and the Function.

- Pure ESM, with no DOM, no I/O and no dependencies, so it runs in the browser, Node and Vitest.
- Exports used by the Function: `QUESTIONS`, `points(answers)` (throws on a missing or unknown answer), `isValidAnswers(answers)` and `score(answers)` → `{ total, score, stage, stageLabel, recommendedPlan, topFixes }`.
- Rules (Decision 4): score = `round(points / 24 × 100)`. Stages: 0–24 `idea`, 25–49 `launch`, 50–74 `loan-ready`, 75–89 `funded`, 90–100 `scale`. `topFixes` are the three lowest-scoring questions, ties broken by `TIE_ORDER = [2, 3, 1, 4, 6, 7, 8, 5]`, skipping questions already at full points, so the list can be shorter than 3 (and empty at 24/24). Q8 `prefer-not` = 1.
- Answer ids (keys of `QUESTIONS[q].options`) are the wire format. The copywriter maps ids to labels. **Renaming an id is a breaking API change**: it needs a SPEC update, and stored records don't hold answers, so no migration is needed.

## 7. Data: Netlify Blobs

### 7.1 Decisions

| Question | v1 decision | Why |
|---|---|---|
| Is the email stored? | **No.** Neither the email nor the first name is sent to the server or stored. | v1 sends no email and has no onboarding or accounts, so a stored email would have no use. Under data minimisation we don't keep it "for later". Storing it would also need a privacy page, consent copy, an index keyed by email hash and a deletion procedure, none of which v1 has. **This departs from Part VII §3** ("Save … name, email and county to `scorecards`"), so it's flagged for the user in §12. When email is added, a `contacts` store is added following `knowledge/software-architect/examples/01-spec-data-model`. |
| Are the answers stored? | **No.** Only the computed result. | Q5 (revenue) and Q8 (credit band) are financial details. The PRD asks only for score, stage, recommended plan and top fixes. |
| Is the IP stored? | **No**, not in records and not in logs. Not even hashed. | Nothing in v1 needs it. Rate limiting, if on, is done by Netlify. |
| Retention | **12 months** from `createdAt`, then deleted. | Long enough to compare a year of demo and launch cohorts. The records are anonymous, so there's little privacy cost. |
| Deletion on request | **Nothing to delete per person.** Records hold no identifier and can't be linked to anyone. Say so on the privacy page when it exists. | |

### 7.2 Store

| Store | Key | Value | Consistency | Written by | Write rule | Retention |
|---|---|---|---|---|---|---|
| `scorecards` | `v1/{yyyy-mm}/{uuid}` | record below | default (eventual). v1 has no reader | `scorecard` function | `setJSON(key, record, { onlyIfNew: true })` | 12 months |

- Open it with `getStore('scorecards')`, a site-wide store. Production, Deploy Previews and `netlify dev` all share it. (`netlify dev` uses a local sandbox store, so local runs don't touch production.)
- Key: `v1/` (schema version) + UTC `yyyy-mm` of `createdAt` + `crypto.randomUUID()` from the server. Example: `v1/2026-12/0f8c2d1e-7b7a-4c55-9a0e-2a3f5d9c1b44`. Build it only through `netlify/lib/keys.mjs`, which enforces no leading `/`, ≤ 600 bytes, no `@` and an id of `^[a-z0-9-]{8,64}$`. No client value ever goes into a key.
- The month prefix allows `list({ prefix: 'v1/2026-12/' })` for counts and for retention.

### 7.3 Record shape (`scorecards`, schema 1)

```json
{
  "schema": 1,
  "id": "0f8c2d1e-7b7a-4c55-9a0e-2a3f5d9c1b44",
  "createdAt": "2026-12-14T18:03:11.000Z",
  "score": 58,
  "stage": "loan-ready",
  "recommendedPlan": "member-founding-90-days",
  "topFixes": [2, 3, 8],
  "county": "broward"
}
```

| Field | Type | Source |
|---|---|---|
| `schema` | `1` | constant |
| `id` | uuid string | server `randomUUID()`; same as the key's last segment |
| `createdAt` | ISO 8601 UTC string | server clock (`now()`), never the client |
| `score` | integer 0–100 | server `score()` |
| `stage` | `idea \| launch \| loan-ready \| funded \| scale` | server `score()` |
| `recommendedPlan` | plan id string | server `score()` |
| `topFixes` | array of 0–3 integers 1–8 | server `score()` |
| `county` | `miami-dade \| broward \| palm-beach \| elsewhere \| null` | validated client value |

Nothing else goes in the record: no name, email, IP, user agent, answers or Origin. Blobs metadata isn't used.

### 7.4 Retention and deletion procedure

- **v1 ships no scheduled function.** The first records expire in December 2027. A scheduled `scorecards-retention` function (daily: `list` prefixes older than 12 months and `delete` them; it fits the 30-second limit easily at this volume) is a **v1.x task owned by `api-integration-engineer`**, and has to be live before 2027-12-01. It is tracked in §12.
- Purging test data (for example, after the Dec 14 demo): an operator runs `netlify blobs:list scorecards --prefix v1/2026-12/`, then `netlify blobs:delete scorecards <key>` for each key. This is done by the user, not an agent, because it needs a Netlify login.

### 7.5 Test double (for `tests/function/`)

```js
function fakeStore() {
  const m = new Map();
  return {
    data: m,
    async get(key, { type } = {}) { const v = m.get(key); return v === undefined ? null : type === 'json' ? JSON.parse(v) : v; },
    async setJSON(key, value, { onlyIfNew } = {}) {
      if (onlyIfNew && m.has(key)) return { modified: false };
      m.set(key, JSON.stringify(value)); return { modified: true, etag: String(m.size) };
    },
  };
}
// createScorecardHandler({ getStore: () => store, now: () => new Date('2026-12-14T18:03:11Z'), newId: () => '<fixed uuid>' })
```

Required function tests (Decision 10, no Netlify login): a valid save (201, record shape exactly as §7.3, key format), a tampered `score`/`stage` in the body that is ignored and re-computed, `firstName`/`email` in the body that are **not** stored, unknown or missing answers (400), a bad county (400), invalid JSON (400), GET (405), the wrong or missing Origin (403), a non-JSON content type (415), a body over 2048 bytes (413), a store that throws (503, body without error text), and no PII in `console.log` output (spy on it).

## 8. Front end

- React 19, React Router 7 (`createBrowserRouter`, routes `/` and `/scorecard`) and Vite 8, as in `package.json`.
- Copy comes only from `src/lib/copy/`, with no inline strings. Stats come only from `content/stats.json`, each with its source link and verified date. Records with `status: "drop"` aren't rendered.
- `VITE_DEMO_MODE` is the only `VITE_` variable. It's read as `import.meta.env.VITE_DEMO_MODE === 'true'` and controls SAMPLE labels and demo notices. Nothing secret is ever behind a `VITE_` name.
- Paid buttons show the demo message (§10.2). Join free, newsletter and Giver/Sponsor CTAs store nothing in v1: they route to `/scorecard` or show the same demo-style message the copywriter supplies.
- **Fonts:** self-hosted through `@fontsource/*` imports in `src/styles/fonts.css`, so Vite emits them to `/assets/`. **`vite.config.js` must set `build.assetsInlineLimit: 0`** (`frontend-builder`). Otherwise Vite inlines small font files as `data:` URIs, which `font-src 'self'` blocks.

## 9. Security headers and CSP (for `netlify-engineer`; reviewed by `security-engineer`)

v1 loads nothing from another origin: fonts, scripts, styles, images and the API are all `'self'`.

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
```

- **No `'unsafe-inline'`** for scripts or styles. `index.html` has no inline `<script>` or `<style>`. React `style={{…}}` props are set through the DOM, which `style-src` doesn't block. Inline `style="…"` attributes in `index.html` are not allowed.
- `img-src data:` is allowed for small inlined SVGs. Nothing else needs `data:`.
- Cache headers: `/sw.js` `no-cache`; `/manifest.webmanifest` `no-cache`; `/assets/*` `public, max-age=31536000, immutable`; `/index.html` is left at Netlify's default (must-revalidate).
- The service worker never caches `/api/*` or `/.netlify/*` (network-only), and caches only same-origin GETs.

## 10. Rulings

### 10.1 Accounts and magic-link sign-in (open decision owned by software-architect)

| Option | What it takes | Cost |
|---|---|---|
| **A. Drop for v1** (recommended) | Nothing. "Join free" goes to the Scorecard. Accounts come in v2 | None now. Members can't come back to saved results. That's acceptable for a demo where no data is kept |
| B. Magic link through a third-party email API (such as Postmark or Resend) | An email API key (Functions scope), a sending domain with SPF/DKIM DNS, `send-link` and `verify` functions, a `sessions` store (strong) and a `login-tokens` store (`onlyIfNew`, 15-minute TTL), a `contacts` store, `__Host-` session cookies, rate limits, a privacy page, plus `security-engineer` review and `.env.example`/`docs/06` entries | About 2 to 3 functions, 3 stores, 1 vendor, DNS setup and email deliverability risk. Can't be done safely before Dec 14 |
| C. A hosted auth service | A new vendor for identity | Outside the "no other servers" decision. Rejected |

**Recommendation: A**, and revisit B for v2 together with the Scorecard results email (both need the same email API, so one vendor review covers both). **Needs the user's confirmation** (§12).

### 10.2 Reserve form (Decision 6)

**Ruling: no stored Reserve form in v1.** Every paid button (Member, Circle, Funding-Ready in 90 Days, Gift a seat, grant-writing add-on, sponsor packages) opens the demo message: *"Demo: reservations open soon. Nothing is charged or stored."* The copywriter owns the final wording. It makes no network request.

Why: a stored form needs name and email (personal data with no v1 use), a new store, consent copy, a privacy page and a deletion procedure, the same reasons as §7.1. Part VII §5's build prompt says "paid buttons open a Reserve form". The plan's default departs from that, so it's flagged for the user in §12. If the user wants it, the minimal design is a `reservations` store, key `v1/{yyyy-mm}/{uuid}`, with `{ firstName, email, county, plan, consentAt, createdAt }`, 6-month retention and a per-email-hash index for deletion. That needs sign-off from both `software-architect` and `security-engineer` (Decision 6).

### 10.3 Native wrapper

v1 stays a PWA. No requirement in v1 needs App Store presence or a native-only API.

## 11. Risks

| Risk | Impact | Mitigation | Residual |
|---|---|---|---|
| Write spam to `/api/scorecard` | Blobs storage and invocation cost, polluted counts | Origin check, 2 KB cap, strict validation, Netlify rate limit if available | A scripted attacker can set Origin. Records are small and anonymous, and can be purged by month prefix. Accepted for v1 |
| Score tampering | Wrong stored results | Server re-computes. The client score is ignored | none |
| PII leak through logs or records | Privacy harm | No PII sent, stored or logged. Tests spy on logs | none known |
| Deploy Preview and demo data mixed with production | Skewed counts | e2e mocks `/api/scorecard`. Purge `v1/2026-12/` after the demo if wanted | low |
| Unverified Netlify details (redirect and function-path order, `rateLimit` plan availability, `req.url` host) | A route or check behaves differently in production | The design doesn't rely on route order. `netlify-engineer` checks the rest on the first Deploy Preview | low |
| Blobs outage | Save fails | The client shows the local result plus retry. Nothing is lost that matters | low |
| Retention job not built in time | Records kept longer than 12 months | Tracked in §12 with a date | low |

## 12. Open items for the user and other owners

1. **User:** confirm no email or name is stored in v1 (a departure from Part VII §3).
2. **User:** confirm accounts and magic link are dropped for v1 (§10.1, option A).
3. **User and `product-lead`:** confirm paid buttons show a demo message instead of a Reserve form (a departure from Part VII §5's build prompt).
4. **`netlify-engineer`:** confirm the `config.rateLimit` shape and plan availability; on the first Deploy Preview, confirm that `new URL(req.url).origin` equals the browser's `Origin`.
5. **`security-engineer`:** review §5 and §9 in the v1 threat model.
6. **`api-integration-engineer`:** the `scorecards-retention` scheduled function before 2027-12-01.

## 13. Build script contract (Decision 9)

`package.json` (owned by `frontend-builder`):

```json
"build": "vite build && node scripts/build-sw.mjs && node scripts/scan-bundle-secrets.mjs",
"test": "vitest run",
"test:e2e": "playwright test",
"preview": "vite preview --port 4173"
```

1. `vite build` writes `dist/`: `index.html`, hashed `assets/*`, and everything in `public/` copied as is (including the `sw.js` template, `manifest.webmanifest` and `icons/`).
2. `scripts/build-sw.mjs` (`pwa-engineer`) reads `dist/`, injects the precache list and cache version into `dist/sw.js`, and exits non-zero if `dist/index.html` is missing.
3. `scripts/scan-bundle-secrets.mjs` (`security-engineer`) scans `dist/` and exits 1 on any hit, which fails the build.

Netlify runs `npm run build`, publishes `dist`, and bundles functions from `netlify/functions` (`netlify.toml`). Vitest runs `tests/unit/**` and `tests/function/**` (already in `vite.config.js`). Playwright uses `npm run build && npm run preview` as its web server and mocks `/api/scorecard` with `page.route`, because `vite preview` doesn't serve Functions.

## 14. Later (not v1, for context only)

These stores and functions follow the same rules (versioned keys, no PII in keys, conditional writes, strong reads for auth, jobs and money). They're listed so v1 names don't collide with them: `contacts`, `reservations`, `console-sessions`, `proposals`, `jobs`, `budgets` and `audit`. Their designs are in `docs/03-architecture-netlify.md` §"Future stores" and `docs/04-agent-console.md`.
