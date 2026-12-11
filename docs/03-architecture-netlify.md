# 03 · Architecture: static Netlify site + Netlify Functions

*Researched 2026-12-11 from Netlify's docs (docs.netlify.com, current "build/…" paths) and the PRD's stack.*

## Stack (from PRD Part IV, "Stack (from SPEC.md)")

- **React + Vite PWA**: the landing page at `/` (logged out) and app screens behind auth
- **Tailwind CSS + DaisyUI** (`fanm-light` / `fanm-dark`), with brand tokens in one file
- **Supabase**: Auth (magic link), Postgres, Row Level Security. The PRD names **Supabase Edge Functions** for app server logic such as the Scorecard email
- **Netlify**: deploys from GitHub
- Framer Motion and Tailwind animations

This research adds **Netlify Functions** for server code that must hold **Netlify-side secrets**: the Claude API key and the GitHub token for the Agent Console. Rule of thumb:

| Concern | Lives in |
|---|---|
| Member data, auth, RLS, scorecards, waitlist | **Supabase** (as in the PRD) |
| Member-facing server logic (Scorecard email, Matcher) | Supabase Edge Functions *or* Netlify Functions. Pick one per feature and record the decision in `SPEC.md`. Don't split a feature across both |
| Agent Console (Claude calls, proposals, GitHub commits) | **Netlify Functions only**, never Supabase or the browser |
| Static assets, PWA shell, service worker | Netlify CDN (the Vite build output) |

## Diagram

```
  Phone (installed PWA)                         Netlify
 ┌──────────────────────┐   HTTPS    ┌──────────────────────────────────────┐
 │ React/Vite app       │──────────▶ │ CDN: dist/ (HTML, JS, CSS, SW, icons) │
 │ Service worker cache │            ├──────────────────────────────────────┤
 │ Supabase JS (anon)   │──┐         │ Functions (netlify/functions/*.mts)   │
 └──────────────────────┘  │         │  /api/auth/*        login/logout     │
                           │  /api/* │  /api/agents        list agents      │──▶ Claude API
                           │────────▶│  /api/agent-chat    streaming chat   │    (ANTHROPIC_API_KEY)
                           │         │  /api/jobs/*        background jobs  │
                           │         │  /api/proposals/*   approve/reject   │──▶ GitHub REST
                           │         │ Netlify Blobs: sessions, proposals,  │    (GITHUB_TOKEN)
                           │         │   job state, audit log               │
                           │         └──────────────────────────────────────┘
                           │                       ▲  push to main = new deploy
                           ▼                       │
                     Supabase (Auth, Postgres+RLS, Edge Functions)   GitHub repo
```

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

- Modern syntax: `export default async (req: Request, context: Context) => Response` plus `export const config: Config = { path: "/api/..." }`. A `method` can restrict HTTP verbs.
- **Streaming:** return a `Response` whose body is a `ReadableStream`. "Streaming functions have a 60-second execution limit and a 20 MB response size limit."
- **Background mode:** `config.background = true` (or the legacy `-background` filename suffix). "The platform sends a `202` response to the client immediately", and the return value is discarded. Background functions "don't support response streaming". A failed run is retried after 1 minute, then after 2 more minutes (https://docs.netlify.com/build/functions/background-functions/). Available on credit-based Free, Personal and Pro plans and on Enterprise.
- `context.waitUntil(promise)` finishes work after the response is sent, but it still counts toward the function's time limit.
- `context.ip`, `context.cookies.get/set/delete`, `context.geo`, `context.deploy`. Note: `netlify.app` is on the Public Suffix List, so cross-subdomain cookies need a custom domain.
- `config.rateLimit` gives per-function rate limits in code (see [04](04-agent-console.md)).

From **Environment variables and functions** (https://docs.netlify.com/build/functions/environment-variables/):

- Read secrets with `process.env.NAME` (or `Netlify.env.get`) **inside functions only**.
- "Environment variables declared in a Netlify configuration file (`netlify.toml`) are **not available** to serverless functions." Set secrets in the Netlify UI, CLI or API.
- On Pro and above you can scope variables. The scope must include **Functions**.
- "To apply updated environment variable values, create a new deploy." Rotating a key requires a redeploy.
- Credit-based plans set **AI Gateway** variables automatically for common AI providers. If Anthropic is covered, the Console might not need its own key. We didn't verify that, so decide explicitly (see [06](06-apis-and-api-keys.md)).

From **Netlify Blobs** (https://docs.netlify.com/build/data-and-storage/netlify-blobs/):

- `getStore(name)` / `getStore({ name, consistency: "strong" })`, `set`, `get`, `setJSON(key, value, { onlyIfMatch, onlyIfNew })`, `getJSON`, `getWithMetadata`, `list({ prefix })`, `delete`. `siteID` and the token are set automatically inside functions.
- "By default… **eventual consistency**… Updates and deletions are guaranteed to be propagated to all edge locations **within 60 seconds**." Opt into `strong` per store or per read. **Use `strong` for sessions, proposals and job status.** The `onlyIfMatch`/`onlyIfNew` conditional writes prevent double approval.
- If several writes hit the same key, the last one wins.

## Suggested repository layout

```
/                       Vite project root
  index.html
  public/               manifest.webmanifest, icons/, robots.txt
  src/
    pages/              Landing.jsx, Scorecard.jsx, console/
    components/         landing/, editorial/, ui/
    lib/copy/landing.js all landing copy (Writer agent edits this)
    lib/scorecard.js    pure scoring function (unit-tested)
    sw.js               service worker (or generated by vite-plugin-pwa)
  netlify/
    functions/          *.mts, server-only code
    lib/                shared server helpers (auth, allowlist, github, claude)
  .claude/agents/       agent definitions (the Console reads these)
  scripts/build-agents-manifest.mjs  → writes the agent list at build time
  docs/                 this folder
  netlify.toml
  .env.example          variable names only, never values
```

## `netlify.toml` (starting point)

```toml
[build]
  command = "node scripts/build-agents-manifest.mjs && npm run build"
  publish = "dist"

[functions]
  directory = "netlify/functions"
  node_bundler = "esbuild"
  # Ship the agent definitions with the functions so the server can read the system prompts
  included_files = [".claude/agents/**"]

# SPA fallback for client-side routes; functions use config.path so /api/* is not caught
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(), microphone=(), geolocation=()"
    # Tighten once the asset hosts are known (Supabase URL, fonts self-hosted)
    Content-Security-Policy = "default-src 'self'; connect-src 'self' https://*.supabase.co; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"

[[headers]]
  for = "/sw.js"
  [headers.values]
    Cache-Control = "no-cache"

[[headers]]
  for = "/console/*"
  [headers.values]
    X-Robots-Tag = "noindex"
```

Don't put secrets here. Function env vars from this file aren't readable by functions anyway.

## Deploy flow

1. GitHub repo `annamkbyrne/tcfapp` is linked to a Netlify site (continuous deployment). **Every push to `main` builds and publishes production.** Pushes to other branches and PRs get Deploy Previews.
2. Functions are "version-controlled, built, and deployed along with the rest of your Netlify site" and are immutable per deploy, so you can roll back (https://docs.netlify.com/build/functions/overview/).
3. The Agent Console's **Approve** creates a commit on `main` through the GitHub API, which starts step 1. No build hook is needed. A build hook is only useful for redeploying **without** a code change, for example after rotating an env var.

## Supabase notes for the agents

- The browser uses only the Supabase **anon/publishable** key (safe to expose; RLS protects data). The **service-role** key must never reach the browser or a `VITE_*` variable. Vite exposes every `VITE_`-prefixed variable to client code.
- The PRD's RLS rules: `waitlist` and `scorecards` are insert-only for anonymous users. Admin reads go through security-definer functions that return counts only.

## Performance budget (from the PRD)

Lighthouse 90+ on mobile in all categories. LCP under 2.5 s on 4G. FCP under 1.5 s. Self-hosted subset WOFF2 fonts. Code-split the calculator, the video dialog and the pricing table. The landing page must load in **under 3 s on venue Wi-Fi** for the Dec 14 demo.
