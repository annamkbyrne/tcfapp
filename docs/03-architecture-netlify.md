# 03 · Architecture: static Netlify site + Netlify Functions + Netlify Blobs

*Researched 2026-12-11 from Netlify's docs (docs.netlify.com, current "build/…" paths). Updated 2026-12-11 by `software-architect` to the architecture decision: **Supabase is removed.** The build-level detail for v1 is in [`SPEC.md`](../SPEC.md).*

## Decision

**A PWA on Netlify: a static front end, Netlify Functions for the Claude and GitHub calls and all other server logic, and no other servers.** Data lives in **Netlify Blobs** and is written only by Functions. Secrets live only in Functions-scoped Netlify env vars.

This replaces the PRD's stack (Part IV "Stack (from SPEC.md)": Supabase Auth, Postgres, RLS and Edge Functions). The PRD is still the source for **product** behaviour; this decision overrides only the **stack**.

| Concern | Lives in |
|---|---|
| Landing page, Scorecard screen, PWA shell, service worker, icons | Netlify CDN (the Vite build in `dist/`) |
| Scoring logic | `src/lib/scorecard/`: one pure module, imported by the browser **and** the Function |
| Member-facing server logic (Scorecard save; later the Scorecard email, Matcher, forms) | Netlify Functions, one function family per feature |
| Member data (scorecards; later contacts, reservations, waitlist) | Netlify Blobs, written only by Functions |
| Agent Console (Claude calls, proposals, GitHub commits), later | Netlify Functions plus Blobs (`console-sessions`, `proposals`, `jobs`, `budgets`, `audit`) |
| Third-party APIs (email and others), later | Called only from Functions, after `software-architect` and `security-engineer` sign-off |

Not allowed: our own server, a database, Supabase, or any secret in the browser or a `VITE_*` variable.

### What went away with Supabase, and what replaces it

| PRD (Supabase) | Now |
|---|---|
| Postgres tables `scorecards`, `waitlist` | Blobs stores with versioned, date-prefixed keys (below) |
| Row Level Security, "insert-only for anon" | The browser has **no** data access at all. Only Functions read or write Blobs, so the function's validation is the access control |
| Supabase Auth magic link | **Dropped for v1** (recommended; awaiting the user's confirmation). For v2: an email API plus `sessions`/`login-tokens` stores. See SPEC §10.1 |
| Edge Function sends the Scorecard email | No email in v1. Later: a Netlify Function plus an email API, after vendor review |
| Admin counts through security-definer functions | Later: a Console-only function that `list`s a month prefix and returns counts |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Not used. `.env.example` marks them unused (`netlify-engineer`) |

## Diagram

```
  Phone (installed PWA)                         Netlify
 ┌──────────────────────┐   HTTPS    ┌──────────────────────────────────────────────┐
 │ React/Vite app       │──────────▶ │ CDN: dist/ (HTML, JS, CSS, fonts, SW, icons)  │
 │ src/lib/scorecard    │            ├──────────────────────────────────────────────┤
 │ Service worker       │  /api/*    │ Functions (netlify/functions/)                │
 │  (network-only /api) │──────────▶ │  v1:    /api/scorecard   save a result        │
 └──────────────────────┘ same origin│  later: /api/auth/*      Console login        │
                                     │         /api/agent-chat  streaming chat       │──▶ Claude API
                                     │         /api/jobs/*      background jobs      │    (ANTHROPIC_API_KEY)
                                     │         /api/proposals/* approve / reject     │──▶ GitHub REST
                                     │                  │                            │    (GITHUB_TOKEN)
                                     │                  ▼                            │
                                     │ Netlify Blobs (site-wide stores)              │
                                     │  v1: scorecards                               │
                                     │  later: contacts, reservations,               │
                                     │   console-sessions, proposals, jobs,          │
                                     │   budgets, audit                              │
                                     └──────────────────────────────────────────────┘
                                                      ▲ push to main = new deploy
                                                      │
                                                  GitHub repo
```

## v1 in one paragraph

Two static routes (`/` and `/scorecard`, the latter through an explicit rewrite to `/index.html`), and one Function, `POST /api/scorecard` (`netlify/functions/scorecard.mjs`). The Function checks the method, Origin, content type and size; validates the eight answers and the optional county; re-computes the result with `src/lib/scorecard/`; and writes an **anonymous** record to the `scorecards` store at `v1/{yyyy-mm}/{uuid}` with `onlyIfNew`. No name, email, answers or IP is stored, and nothing is emailed. Full contract: SPEC §5–7.

## Netlify Functions facts that shape the design

From **Configuration for functions → Default values** (https://docs.netlify.com/build/functions/configuration/):

| Setting | Default | Configurable? |
|---|---|---|
| Region | `cmh` (US East, Ohio) | Yes |
| Memory | 1024 MB (range 1024–4096, or `vcpu` 0.5–2) | Yes |
| **Synchronous execution limit** | **60 seconds** | No |
| **Scheduled execution limit** | **30 seconds** | No |
| **Background execution limit** | **15 minutes** | No |
| Buffered request/response payload | 6 MB (binary is Base64-encoded, so effectively ~4.5 MB) | No |
| **Streamed response payload** | **20 MB** | No |
| **Background request/response payload** | **256 KB** | No |

From the **Functions API reference** (https://docs.netlify.com/build/functions/api/):

- Modern syntax: `export default async (req: Request, context: Context) => Response` plus `export const config = { path: "/api/..." }`. A `method` can restrict HTTP verbs. (v1 doesn't set it: the handler returns its own 405, so local tests and production behave the same.)
- **Streaming:** return a `Response` whose body is a `ReadableStream`. "Streaming functions have a 60-second execution limit and a 20 MB response size limit."
- **Background mode:** `config.background = true` (or the legacy `-background` filename suffix). "The platform sends a `202` response to the client immediately", and the return value is discarded. Background functions "don't support response streaming". A failed run is retried after 1 minute, then after 2 more minutes (https://docs.netlify.com/build/functions/background-functions/), so background work must be idempotent.
- **Scheduled functions** (`config.schedule`, cron in UTC) run only on **published** deploys, with a 30 s limit. Used later for retention clean-up.
- `context.waitUntil(promise)` finishes work after the response is sent, but it still counts toward the function's time limit.
- `context.ip`, `context.cookies.get/set/delete`, `context.geo`, `context.deploy`, `context.requestId`. Note: `netlify.app` is on the Public Suffix List, so cross-subdomain cookies need a custom domain.
- **Custom headers from `netlify.toml` / `_headers` don't apply to function responses.** Every function sets its own `Content-Type`, `Cache-Control: no-store` and `X-Content-Type-Options`.
- `config.rateLimit` gives per-function rate limits in code (see [04](04-agent-console.md)). Plan availability for v1 is to be confirmed by `netlify-engineer`.

From **Environment variables and functions** (https://docs.netlify.com/build/functions/environment-variables/):

- Read secrets with `process.env.NAME` (or `Netlify.env.get`) **inside functions only**.
- "Environment variables declared in a Netlify configuration file (`netlify.toml`) are **not available** to serverless functions." Set secrets in the Netlify UI, CLI or API.
- On Pro and above you can scope variables. The scope must include **Functions**.
- "To apply updated environment variable values, create a new deploy." Rotating a key requires a redeploy.
- **v1 needs no secrets.** The only variable is the public build flag `VITE_DEMO_MODE=true`. Blobs needs no token inside Functions.
- Credit-based plans set **AI Gateway** variables automatically for common AI providers. Whether the Console uses that or its own key is decided when the Console is built (see [06](06-apis-and-api-keys.md)).

## Netlify Blobs: the data layer

From **Netlify Blobs** (https://docs.netlify.com/build/data-and-storage/netlify-blobs/):

- `getStore(name)` or `getStore({ name, consistency: "strong" })` opens a **site-wide** store, shared by all deploy contexts and kept across deploys. `getDeployStore(name)` is per deploy. `siteID` and the token are set automatically inside functions; the browser never gets them.
- `set`, `setJSON(key, value, { onlyIfNew, onlyIfMatch })`, `get(key, { type: "json" })`, `getWithMetadata`, `list({ prefix })`, `delete`.
- "By default… **eventual consistency**… Updates and deletions are guaranteed to be propagated to all edge locations **within 60 seconds**." New blobs are visible at once. Opt into `strong` per store or per read.
- If several writes hit the same key, the last one wins, unless you use `onlyIfNew` (create once) or `onlyIfMatch` with an ETag (compare-and-swap).
- Limits: store names ≤ 64 bytes, with no `/` or `:`. Keys ≤ 600 bytes and no leading `/`. Objects up to 5 GB, metadata up to 2 KB. `netlify dev` uses a local sandbox store.

### Fanm rules for Blobs

1. **Only Functions read or write.** All keys are built by one module (`netlify/lib/keys.mjs`; pattern in `knowledge/software-architect/examples/02-blobs-keys`).
2. **Versioned, date-prefixed keys:** `v1/{yyyy-mm}/{uuid}`. A migration writes `v2/` alongside, and `list({ prefix })` pages one month.
3. **No personal data in keys** (keys show up in listings and logs). Anything per-person is keyed by the SHA-256 of the lower-cased email.
4. **Conditional writes for anything that can race:** `onlyIfNew` to create, `onlyIfMatch` for state changes. Never read-modify-write without a condition.
5. **Strong consistency** for auth, money and job state (`console-sessions`, `proposals`, `jobs`, `budgets`). Eventual for write-once records nobody reads in the request path (`scorecards`).
6. **Store the minimum.** No IPs (not even hashed) unless a feature proves it needs one. Every record has `createdAt` and a retention period, and a scheduled function deletes expired keys.

### Stores

| Store | Key | Value | Consistency | Writer | Retention | Status |
|---|---|---|---|---|---|---|
| `scorecards` | `v1/{yyyy-mm}/{uuid}` | `{ schema, id, createdAt, score, stage, recommendedPlan, topFixes, county }`, with no PII | eventual | `scorecard` fn, `onlyIfNew` | 12 months | **v1** |
| `contacts` | `v1/{sha256(email)}` | `{ firstName, email, county, consentAt, scorecardIds[] }` | strong | email-capture fn, `onlyIfMatch` | until unsubscribe + 30 days | later, with an email API |
| `reservations` | `v1/{yyyy-mm}/{uuid}` | `{ firstName, email, county, plan, consentAt, createdAt }` | eventual | reserve fn, `onlyIfNew` | 6 months | later, if the user wants it (SPEC §10.2) |
| `console-sessions` | `v1/{sessionId}` | `{ verifierSha256, createdAt, lastSeen }` | strong | console-login fn | absolute 8 h, idle 15 min | later |
| `proposals` | `v1/{proposalId}` | `{ agent, baseSha, files[], diff, status }` | strong | console fns, ETag transitions | 90 days | later |
| `jobs` | `v1/{jobId}` | `{ state, checkpoint, resultKey }` | strong | background fn, ETag claim | 14 days | later |
| `budgets` | `v1/{yyyy-mm-dd}` | `{ claudeUsdCents, calls }` | strong | every Claude call, `onlyIfMatch` | 400 days | later |
| `audit` | `v1/{yyyy-mm}/{ts}-{id}` | `{ actor, action, target, result }` | eventual | console fns, `onlyIfNew` | 400 days | later |

## Repository layout (v1)

The authoritative tree, with owners, is in SPEC §3. In short:

```
/                         Vite project root (package.json, vite.config.js, index.html)
  public/                 manifest.webmanifest, icons/, sw.js (template)
  src/
    main.jsx, App.jsx
    routes/               Landing.jsx, Scorecard.jsx
    features/             landing sections 01–20, scorecard steps + submit client
    components/           shared UI (SampleLabel, Dialog, StatSource …)
    lib/scorecard/        pure scoring module (client + Function)
    lib/copy/             all user-facing strings
    styles/               tokens, fonts, glass, base
    pwa/                  registerSW()
  content/stats.json      sourced statistics
  netlify/
    functions/            scorecard.mjs (later: console functions)
    lib/                  scorecard-handler, validate, keys, http
  scripts/                build-sw.mjs, scan-bundle-secrets.mjs
  tests/                  unit/, function/, e2e/, a11y/
  netlify.toml
  .env.example            variable names only, never values
```

## `netlify.toml` (v1 shape; `netlify-engineer` owns the real file)

```toml
[build]
  command = "npm run build"
  publish = "dist"

[functions]
  directory = "netlify/functions"
  node_bundler = "esbuild"

# One explicit SPA rewrite. No "/*" catch-all, so nothing can shadow /api/* or /.netlify/*.
[[redirects]]
  from = "/scorecard"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    Content-Security-Policy = "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests"
    Strict-Transport-Security = "max-age=31536000; includeSubDomains"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(), microphone=(), geolocation=(), payment=()"

[[headers]]
  for = "/sw.js"
  [headers.values]
    Cache-Control = "no-cache"

[[headers]]
  for = "/manifest.webmanifest"
  [headers.values]
    Cache-Control = "no-cache"

[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

Fonts are self-hosted (`@fontsource/*`, emitted to `/assets/`), so the CSP lists no third-party origin. Vite must not inline fonts as `data:` URIs (`build.assetsInlineLimit: 0`). When the Console arrives it adds `included_files = [".claude/agents/**"]` and a `/console/*` `X-Robots-Tag: noindex` header. Don't put secrets in this file; functions can't read env vars from it anyway.

## Deploy flow

1. GitHub repo `annamkbyrne/tcfapp` is linked to a Netlify site (continuous deployment). **Every push to `main` builds and publishes production.** Pushes to other branches and PRs get Deploy Previews.
2. Functions are "version-controlled, built, and deployed along with the rest of your Netlify site" and are immutable per deploy, so you can roll back (https://docs.netlify.com/build/functions/overview/). **Blobs data isn't rolled back**: site-wide stores outlive deploys, which is why keys are versioned.
3. Later, the Agent Console's **Approve** creates a commit on `main` through the GitHub API, which starts step 1. No build hook is needed. A build hook is only useful for redeploying **without** a code change, for example after rotating an env var.

## Accounts and sign-in

Open decision owned by `software-architect`. Recommendation: **drop accounts and magic links for v1**. Revisit in v2 with one email API vendor, which would also send the Scorecard results email. The options and their costs are in SPEC §10.1. **Awaiting the user's confirmation.**

## Performance budget (from the PRD)

Lighthouse 90+ on mobile in all categories. LCP under 2.5 s on 4G. FCP under 1.5 s. Self-hosted subset WOFF2 fonts. Code-split the calculator, the video dialog and the pricing table. The landing page must load in **under 3 s on venue Wi-Fi** for the Dec 14 demo.
