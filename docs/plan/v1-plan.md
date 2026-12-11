# v1 build plan (orchestrator)

Owner: `orchestrator` (Josephine). Written 2026-12-11. Machine-checked wave plan: `docs/plan/v1-plan.json`
(`node knowledge/orchestrator/examples/01-parallel-plan/check-plan.mjs docs/plan/v1-plan.json .claude/agents` gives `ok: true`).

**Goal:** ship v1 of The Fanm Collective. That means the V3 landing page at `/`, the Scorecard at `/scorecard` saved by a Netlify Function to Netlify Blobs, PWA basics, glass only on floating controls, Netlify config, and a passing QA gate. Nothing is deployed, nothing is committed, and no secrets or paid APIs are used.

## Status

The plan is ready, but **no expert has been launched.** This orchestrator run had no Agent tool (it ran as a subagent without one), so it could not start experts. To run the plan, do one of the following:
- **A.** Start `claude --agent orchestrator` as the main thread (its `tools: Agent(...)` allowlist then applies) and say "run docs/plan/v1-plan.md".
- **B.** From the main session, launch each brief below as one Agent call (`subagent_type` = the owner). Launch all the briefs in a wave in the same message, and route the Handoffs back through the orchestrator.

## Waves (each wave's files are disjoint)

| Wave | Task | Owner | Files they may change | Needs |
|---|---|---|---|---|
| 1 | ac | product-lead | `docs/plan/v1-acceptance.md` | none |
| 1 | spec | software-architect | `SPEC.md`, `docs/03-architecture-netlify.md` | none |
| 1 | copy | copywriter | `src/lib/copy/**` | none |
| 1 | flow | ux-designer-apple-hig | `docs/design/flows/**` | none |
| 1 | visual | ui-designer-apple-liquid-glass | `docs/design/visual/**`, `src/styles/**` | none |
| 1 | stats | content-curator | `content/**` | none |
| 1 | scaffold | frontend-builder | `package.json`, `package-lock.json`, `vite.config.js`, `index.html`, `src/lib/scorecard/**`, `tests/unit/**` | none |
| 2 | threat | security-engineer | `docs/security/v1-threat-model.md`, `scripts/scan-bundle-secrets.mjs` | spec |
| 2 | fn | api-integration-engineer | `netlify/functions/**`, `netlify/lib/**`, `tests/function/**` | spec, scaffold |
| 2 | platform | netlify-engineer | `netlify.toml`, `.env.example`, `.gitignore` | spec |
| 2 | pwa | pwa-engineer | `public/manifest.webmanifest`, `public/icons/**`, `public/sw.js`, `scripts/build-sw.mjs`, `src/pwa/**` | spec, scaffold |
| 2 | ui | frontend-builder | `src/main.jsx`, `src/App.jsx`, `src/routes/**`, `src/components/**`, `src/features/**` | ac, spec, copy, flow, visual, stats, scaffold |
| 3 | secreview | security-engineer | `docs/security/v1-review.md` | threat, fn, platform, pwa, ui |
| 3 | gate | qa-engineer | `playwright.config.js`, `tests/e2e/**`, `tests/a11y/**`, `docs/qa/v1-gate.md` | ac, fn, platform, pwa, ui |
| 4 | fixes | routed by the orchestrator to each file's owner, then the gate runs again | that owner's files only | secreview, gate |

Protected paths (`netlify/**`, `netlify.toml`, `scripts/**`, `public/sw.js`) are changed only in the working tree here, never through the Agent Console. Nobody commits or pushes. The main session reviews and commits.

## Decisions already made (put them in every brief)

1. **Architecture:** a static React/Vite PWA on Netlify. Netlify Functions are the only backend, and Netlify Blobs is the only data store. No Supabase. In v1 there are no Claude API calls, no email and no other third-party APIs.
2. **Source of truth:** PRD Part VII (§1 brand, §2 the 20 sections in order, §3 the Scorecard), plus Part V Decision #13 for the questions and scoring. The visual reference is `knowledge/ui-designer-apple-liquid-glass/reference/landing-page-v3/README.md` and its `screenshots/`. Re-implement it, don't copy the HTML.
3. **Known V3 issues that v1 must fix:**
   - Taupe-on-Blush label contrast (use Oxblood or Ink on Blush).
   - Keyboard access to the swipe cards (focusable region with a name, plus previous and next buttons).
   - Slider dots at least 24×24px.
   - A 12px floor for labels, with body text at 17px.
   - Self-hosted fonts, including both Playfair Display italic files, with the OFL notices kept.
   - Copy fixes:
     - No "Real founders. real money moved." over SAMPLE figures.
     - The "Most chosen" badge is removed, or labelled SAMPLE.
     - Every stat shows a source link and a verified date.
4. **Scoring:**
   - Score = round(points/24×100).
   - Stages: 0–24 Idea, 25–49 Launch, 50–74 Loan-ready, 75–89 Funded, 90–100 Scale.
   - Top 3 fixes are the lowest scores, ties broken 2,3,1,4,6,7,8,5, skipping questions already at full points.
   - Q8 "Prefer not to say" = 1.
   - Start from `knowledge/frontend-builder/examples/01-scorecard-logic` (7/7 tests pass, re-run 2026-12-11).
   - The server re-computes the score and never trusts a client score.
5. **Glass:**
   - Only on the sticky header, the mobile sticky "Join free" bar, and sheets or dialogs.
   - Each has a solid fallback, turns solid under `prefers-contrast: more` and `data-surfaces="solid"`, and keeps text at least 4.5:1 over worst-case content.
   - Square corners and 1px rules. Everything else stays solid.
6. **Paid buttons:** the orchestrator's default is a demo message ("Demo: reservations open soon. Nothing is charged or stored."), so nothing is stored. A stored "Reserve" form only if `software-architect` and `security-engineer` both approve the fields in SPEC.md.
7. **Fonts:** `@fontsource/jost`, `@fontsource/dm-mono`, `@fontsource/bodoni-moda`, `@fontsource/playfair-display` (italic 400 and the second weight V3 uses).
8. **Hard rules:**
   - SAMPLE labels on every invented person, number, quote or logo.
   - Never promise funding.
   - No first/only claims.
   - Eligibility is never decided by race.
   - No real payments.
   - Every stat has a source and a verified date.
   - WCAG 2.2 AA.
   - No secrets anywhere.
   - No `VITE_*` secrets (`VITE_DEMO_MODE=true` is the only `VITE_` flag).
9. **Shared build script contract**, so the scaffold, pwa and threat tasks fit together without editing each other's files. `package.json` (owned by frontend-builder) has these scripts:
   - `"build": "vite build && node scripts/build-sw.mjs && node scripts/scan-bundle-secrets.mjs"`
   - `"test": "vitest run"`
   - `"test:e2e": "playwright test"`
   - `"preview": "vite preview --port 4173"`

   `scripts/build-sw.mjs` (pwa-engineer) reads `dist/` and writes the precache list into `dist/sw.js`. `scripts/scan-bundle-secrets.mjs` (security-engineer) scans `dist/` and exits 1 on a hit.
10. **Local Function testing only:** call the handler directly with an injected in-memory store that implements the Blobs `get` and `setJSON` subset. No `netlify deploy`, no Netlify login, no tokens.

## Briefs

Every brief ends with: *"Read CLAUDE.md, your agent file and your `knowledge/<agent>/` folder first. Touch only the files listed. Do not commit or push. Do not deploy, call paid APIs or use any key or token. End with the Handoff block from CLAUDE.md."* Paste the "Decisions already made" section above into each brief. The expert can't see this file unless told to read it, so tell it: "Read docs/plan/v1-plan.md, Decisions."

### Wave 1

**ac → product-lead**
- **Goal:** write v1 acceptance criteria in `docs/plan/v1-acceptance.md` as Given/When/Then, each tied to a PRD section.
- **Coverage:**
  - all 20 landing sections, in order;
  - the Scorecard intro, 8 questions, email step and results;
  - the exact scoring and tie rules, with worked examples (all-zero, all-max, a tie case, Q8 "Prefer not to say");
  - the Function contract (valid save, invalid input rejected, server re-computes);
  - offline (landing and Scorecard load with no network after the first visit; submit offline shows a clear retry message);
  - install (manifest valid; iOS Add to Home Screen meta);
  - glass fallbacks;
  - the V3 fixes listed in Decision 3;
  - the hard rules;
  - WCAG 2.2 AA;
  - the bundle secret scan.
- Mark what is out of scope (the Console, logins, AI, email, the feed, payments).
- Rule on the paid-button default (Decision 6) and on the "Most chosen" badge.
- **Done when:** every v1 item in the goal has at least one testable criterion.

**spec → software-architect**
- **Goal:** write `SPEC.md` for v1 and bring `docs/03-architecture-netlify.md` in line with the decision.
- **SPEC.md covers:**
  - the folder structure (it must match the file ownership in the plan table);
  - routes (`/`, `/scorecard`, with an SPA fallback);
  - the Function contract for `POST /api/scorecard` (or the `/.netlify/functions/...` path): request JSON, validation rules, responses and status codes, size limit, and the Origin check;
  - shared scoring imported from `src/lib/scorecard/` by both the client and the Function;
  - the Blobs store name, key scheme and record shape, with minimal personal data. Apply the `privacy-data-minimisation` skill:
    - Should the email be stored in v1 at all, since no email is sent? Decide.
    - Retention and deletion.
    - No IP addresses in records or logs.
  - the CSP needs (self-hosted fonts, no third-party origins);
  - the build script contract (Decision 9);
  - a ruling on the Reserve form (Decision 6).
- **Done when:** a builder can work from SPEC.md alone.

**copy → copywriter**
- **Goal:** write every user-facing string for v1 in `src/lib/copy/` as ES modules: `landing.js` with one export per section, numbered 1–20, `scorecard.js`, `common.js`.
- **Source:**
  - PRD Part VII §1–3 and Part V Decision #13: questions, answers, points, fix lines, stage headlines and recommended plans, exactly as written.
  - Part IV for the FAQ answers, pricing lines and the Letter.
- **Apply the V3 copy fixes:**
  - Rename the "Real founders, real money moved" heading so it doesn't claim what SAMPLE figures can't show.
  - Remove "Most chosen", or label it SAMPLE.
  - Add a SAMPLE / illustrative / fictional label on every invented item.
  - "Demo: no email is actually sent."
  - Error messages for the email step and the save failure, plus an offline message.
  - The paid-button demo message.
- Don't hard-code stat values. Reference stat ids that `content-curator` will supply in `content/stats.json`: `founders-one-in-six`, `grant-size-range`, `black-women-vc-share`. Flag the ids you used.
- **Done when:** there is no hype, no guarantees and no first/only claims, and the CTAs are first-person.

**flow → ux-designer-apple-hig**
- **Goal:** write interaction specs in `docs/design/flows/` as `landing.md` and `scorecard.md`.
- **Landing:**
  - Header and mobile menu: focus trap, Escape, return focus.
  - Mobile sticky "Join free" bar: when it appears, and that it never hides focused content (WCAG 2.4.11).
  - The "Make it make sense" toggle (`aria-expanded`).
  - The swipe cards, with a keyboard and button alternative.
  - The Path stages as tabs or a disclosure.
  - The stories slider: dots at least 24px, no auto-advance or a pause control.
  - The pricing monthly/annual switch, the calculator inputs, the FAQ `<details>`, and the paid-button demo message (dialog or inline).
- **Scorecard:**
  - Intro, one question per screen, auto-advance on tap with a keyboard equivalent, the Back button, the progress bar (with an accessible value).
  - The email step: validation, the disabled-button rule plus an announced error, county select.
  - Results, Retake, and focus moving to each new screen's heading.
  - The offline and submit-error states.
  - Reduced motion.
- **Done when:** each control has states, keyboard behaviour, focus and announcements defined.

**visual → ui-designer-apple-liquid-glass**
- **Goal:** write the visual spec and the CSS for it.
- **Files:**
  - `docs/design/visual/v1.md`: tokens, type scale (body 17px, labels at least 12px), section backgrounds per Part VII §2, contrast pairs (re-run `knowledge/ui-designer-apple-liquid-glass/examples/01-palette-contrast/contrast.mjs`, fix Taupe on Blush), and the glass spec for the header, mobile bar and dialogs (examples `02-glass-css`, `03-glass-worst-case`).
  - `src/styles/`: `tokens.css`, `fonts.css` (`@fontsource` imports, including both Playfair italic files, with the OFL notice in a comment or `public/fonts-LICENSE` via the builder), `glass.css` (solid fallback first; solid under `prefers-contrast: more` and `[data-surfaces="solid"]`), `base.css`. If using Tailwind v4 and DaisyUI 5, add a `fanm-light` theme in `src/styles/app.css` (and `fanm-dark` only if it is AA-checked).
- Tell `frontend-builder` which npm packages you need (in your Handoff). You don't own `package.json`.
- **Done when:** every text/background pair used is listed with its ratio of at least 4.5:1 (3:1 for large text or UI parts).

**stats → content-curator**
- **Goal:** create `content/stats.json` (and `content/README.md`) with every statistic on the landing page:
  - section 5: 1/6, $1.5–5K, 3.1%;
  - the section 18 market stats.
- Each record has `id`, `value`, `claim`, `source_name`, `source_url`, `verified_date` (YYYY-MM-DD) and `notes`. Follow `knowledge/content-curator/examples/02-stat-record`.
- Use ids `founders-one-in-six`, `grant-size-range` and `black-women-vc-share` for section 5.
- "Market rates" is not a source. Find a citable one, or mark the stat `"status": "drop"` with a reason.
- Also check the at-a-glance "27" and the section 12 figures are labelled SAMPLE, not stats.
- No race-based eligibility claims, and no scam resources.
- **Done when:** every stat has a working link and a verified date, or is marked drop.

**scaffold → frontend-builder**
- **Goal:** set up the React/Vite project and the shared scoring module.
- **Files:**
  - `package.json` (with the scripts from Decision 9), the lockfile from `npm install`, `vite.config.js` (React, Vitest config with `test.include` covering `tests/unit` and `tests/function`), and `index.html` (with `lang="en"`, viewport-fit=cover, theme-color, and the manifest link `/manifest.webmanifest`).
  - Dependencies: react, react-dom, react-router-dom, vite, @vitejs/plugin-react, vitest, @playwright/test, @axe-core/playwright, @netlify/blobs, the four @fontsource packages, plus Tailwind v4 and DaisyUI 5 if used.
  - Port `knowledge/frontend-builder/examples/01-scorecard-logic` to `src/lib/scorecard/` (pure ESM, no DOM, importable from Node by the Function) with `tests/unit/scorecard.test.js`. Cover every stage boundary (24/25, 49/50, 74/75, 89/90), the tie order, skipping full-point questions, Q8 "Prefer not to say" = 1, and invalid answers rejected.
- Don't create `src/main.jsx`/`App.jsx` yet (wave 2). A placeholder `src/main.jsx` is fine only if Vite needs it to build; say so in your Handoff.
- **Done when:** `npm test` passes and `npx vite build` runs.

### Wave 2 (paste the wave-1 Handoffs into these briefs)

**threat → security-engineer**
- **Goal:** threat-model v1 in `docs/security/v1-threat-model.md`: the Scorecard Function, Blobs records, headers/CSP, the service worker, the bundle and demo data.
- Inputs: SPEC.md.
- Write `scripts/scan-bundle-secrets.mjs`: scan `dist/` for key patterns (`sk-ant-`, `ghp_`, `github_pat_`, `-----BEGIN`, `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`, `CONSOLE_PASSWORD_HASH`, and long high-entropy strings in `VITE_` values). Exit 1 on a hit. Add a self-test using a temp folder.
- List the required controls for the fn and platform tasks in your Handoff.

**fn → api-integration-engineer**
- **Goal:** build the Scorecard Function per SPEC.md.
  - `netlify/functions/scorecard.mjs`: a modern `export default async (req, context)` with `export const config = { path: ... }`.
  - `netlify/lib/` holds validation and a store adapter (`getStore` from `@netlify/blobs`, injectable for tests).
- **Behaviour:**
  - POST only; check JSON content-type; size limit; Origin allow-list.
  - Validate the 8 answers against the question set; validate name, email and county.
  - Re-compute the score with `src/lib/scorecard/`; reject or ignore any client score.
  - Write the minimal record per SPEC.
  - Return the computed result.
  - No PII in logs; no stack traces in responses; `Cache-Control: no-store`.
- No email and no Claude calls.
- **Tests:** `tests/function/scorecard.test.js` calls the handler directly with a fake in-memory store. Cover a valid save, a tampered score being re-computed, bad answers, a missing name or invalid email (400), the wrong method (405), the wrong Origin (403), and an oversize body (413).
- **Done when:** `npx vitest run tests/function` passes.

**platform → netlify-engineer**
- **Goal:** write `netlify.toml`:
  - build `npm run build`, publish `dist`, functions `netlify/functions`;
  - an SPA fallback for `/scorecard` that doesn't shadow `/api/*` or `/.netlify/*`;
  - security headers on `/*`: CSP with `default-src 'self'`, no inline scripts, `connect-src 'self'`, `font-src 'self'`, `img-src 'self' data:`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`; HSTS; `X-Content-Type-Options`; `Referrer-Policy`; `Permissions-Policy`;
  - `Cache-Control` for `/sw.js` (no-cache), `/manifest.webmanifest`, hashed `/assets/*` (immutable).
- Update `.env.example`: v1 needs no variables except `VITE_DEMO_MODE=true`. Mark the Supabase lines as unused under the architecture decision; do not delete other teams' entries.
- Confirm `.gitignore` covers `node_modules`, `dist`, `.netlify` and `test-results`.
- No deploy, no login.

**pwa → pwa-engineer**
- **Files:**
  - `public/manifest.webmanifest`: name, short_name, start_url `/`, scope `/`, display standalone, theme and background colours from the palette, icons.
  - `public/icons/`: 192, 512, maskable 512 and apple-touch-icon 180, generated as PNG from an SVG FANM mark with no external tools that need keys.
  - `public/sw.js`, with `scripts/build-sw.mjs` injecting the hashed precache list after `vite build`:
    - precache the shell, including fonts;
    - navigation fallback to `/index.html` for `/` and `/scorecard`;
    - **network-only** for `/api/*` and `/.netlify/functions/*`;
    - versioned cache with cleanup on activate;
    - a safe update flow.
  - `src/pwa/register.js` (exported `registerSW()`; `frontend-builder` calls it from `main.jsx`).
- iOS meta tags belong in `index.html`. That file is owned by frontend-builder, so list exactly what you need in your Handoff.

**ui → frontend-builder** (resume the scaffold agent with SendMessage)
- **Goal:** build `/` (the 20 sections in order) and `/scorecard`, from the wave-1 outputs:
  - `docs/plan/v1-acceptance.md`, `SPEC.md`;
  - `src/lib/copy/` (import only; no inline strings);
  - `docs/design/flows/`, `docs/design/visual/v1.md` and `src/styles/`;
  - `content/stats.json` (render source link and verified date by each stat; skip any stat with `status: drop`).
- **Files:** `src/main.jsx`, `src/App.jsx`, `src/routes/**`, `src/components/**`, `src/features/**`.
- Call `registerSW()` from `src/pwa/register.js` (pwa-engineer builds it in parallel; import that path).
- Submit to the Function path in SPEC.md and show the server's result. If the network fails, show the computed result locally, with the offline message and a retry.
- **Done when:** `npm run build` succeeds, every section renders at 390px and 1440px, and keyboard-only use works.

### Wave 3

**secreview → security-engineer** (resume): review the fn, platform, pwa and ui changes against the v1 threat model. Run `npm run build` (which includes the secret scan) and the function tests. Write `docs/security/v1-review.md` with a sign-off or blocking findings. Each finding names the file and its owner.

**gate → qa-engineer**
- **Files:** `playwright.config.js` (webServer is `npm run build && npm run preview`; projects for iPhone-class mobile and desktop Chromium), `tests/e2e/`, `tests/a11y/`.
- **Tests:**
  - the landing order and content checks;
  - the Scorecard journey, with the score asserted for known answers;
  - the email validation;
  - offline (load, `context.setOffline(true)`, reload `/` and `/scorecard`);
  - the manifest and SW registration;
  - axe (WCAG 2.0/2.1/2.2 A+AA) on every page state: landing, mobile menu open, dialog open, each Scorecard step, email error, results, offline submit;
  - the glass solid fallback under `prefers-contrast: more`.
- Run: `npm test`, `npm run build` (with the secret scan), `npx playwright test`. Record the real results in `docs/qa/v1-gate.md`.
- **The function test needs:** the Function isn't served by `vite preview`. Mock `/api/scorecard` with `page.route` in e2e, and rely on the `tests/function` handler tests for the server.
- **Done when:** a gate verdict of PASS or BLOCK, with reproduction steps for each failure.

### Wave 4
Route each failure from secreview and gate to the owner of that file. Resume that expert with SendMessage; never edit another owner's files. Then resume `qa-engineer` to run the gate again. v1 is done only when the gate passes and security has signed off.
