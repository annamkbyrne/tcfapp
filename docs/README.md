# tcfapp research docs: The Fanm Collective PWA

Context for the team of build agents. Research date: **2026-12-11**. Source of product truth: the Fanm Collective Master PRD, [`../PRD.md`](../PRD.md) (Part VII wins on any conflict).

## Index

| # | Doc | Answers |
|---|---|---|
| 01 | [Use case: The Fanm Collective](01-use-case-fanm-collective.md) | Who it serves, the data model ("fields"), exact Scorecard rules, hard content rules, external evidence with sources |
| 02 | [PWA installability](02-pwa-installability.md) | What makes it installable on iPhone and Android, manifest draft, caching plan, install UX, when Capacitor is needed |
| 03 | [Architecture: Netlify static + Functions](03-architecture-netlify.md) | Stack split (Supabase vs Netlify Functions), limits, Blobs, repo layout, `netlify.toml`, deploy flow |
| 04 | [Agent Console](04-agent-console.md) | Agent list and chat, propose → Approve → commit → redeploy, security design, long jobs |
| 05 | [Testing and accessibility](05-testing-and-accessibility.md) | Vitest, Playwright, axe, manual device and screen-reader matrix, WCAG 2.2 AA items |
| 06 | [APIs and API keys](06-apis-and-api-keys.md) | Which keys are needed, how to create them, the Open-Meteo assessment |
| — | [Expert roster](expert-roster.md) | The 15 agents to design, build, test, deploy and run the Console; their skills and who shares each |

## Key decisions

1. **Ship a PWA, not a native app.** The core flows (landing, Scorecard, Path, matches) need no native APIs. iOS 16.4+ supports Home Screen install and Web Push for installed apps. Use Capacitor only if App Store presence or native-only APIs become a requirement, and note that Apple guideline 4.2 rejects apps that are a "repackaged website".
2. **Decided 2026-12-11: a PWA on Netlify with a static front end, Netlify Functions for the Claude and GitHub calls, and no other servers.** This replaces the PRD's Supabase backend; data goes in Netlify Blobs through Functions. Doc 03 still describes the Supabase split and is to be updated by the software-architect (see [expert-roster](expert-roster.md)).
3. **The Agent Console is server-mediated:** the Claude API and GitHub are called only from Netlify Functions, and keys live in Netlify env vars (Functions scope). The browser holds only an HttpOnly session cookie.
4. **The password gate is app-level** (scrypt hash in an env var, sessions in Netlify Blobs), because Netlify's own password protection requires Pro and protects the whole site.
5. **Agents can only *propose* changes.** A path allow-list and deny-list is enforced at proposal **and** approval time. One atomic commit happens through the Git Database API after **Approve**, and the push to `main` triggers the Netlify redeploy.
6. **Long jobs:** streaming within 60 s for chat, background functions (15 min) plus polling for multi-step jobs, and the Batches API for bulk, non-urgent work.
7. **Accessibility target: WCAG 2.2 AA** (the PRD says 2.1 AA, and 2.2 is a superset). Watch sticky bars (2.4.11) and sliders (2.5.7).

## Do we need an API key?

- **Yes, two secrets, and you create them** (nothing secret is committed): `ANTHROPIC_API_KEY` (Claude Console) and `GITHUB_TOKEN` (a fine-grained PAT, only `annamkbyrne/tcfapp`, Contents read/write). Add `CONSOLE_PASSWORD_HASH` for the gate. Set them in Netlify → Environment variables and redeploy. Names are in [`../.env.example`](../.env.example).
- **Open-Meteo:** no key for non-commercial use. Fanm has paid tiers (commercial), and the PRD has no weather feature, so **we recommend not integrating it**. Details in [06](06-apis-and-api-keys.md).

## Research method and confidence

- Primary sources read: Open-Meteo marine docs; MDN PWA guides (installable, manifest, caching) and web.dev install criteria; Netlify docs (functions overview/config, background, streaming, env vars, Blobs, rate limiting, password protection); Claude API docs (Messages, models, streaming, tool use, rate limits); GitHub REST docs (repository contents, fine-grained PAT permissions, rate limits); W3C "What's new in WCAG 2.2"; Playwright accessibility testing; OWASP Top 10 for LLM Apps 2025; Capacitor docs; Apple App Review Guidelines 4.2.
- Pages were fetched with Firecrawl, because the session's sandbox network blocked direct fetches of most documentation sites.
- **Verified** (quoted or paraphrased from the page, with a URL in the doc): Netlify time and payload limits, env var scoping, Blobs consistency, rate-limit config; Claude model IDs, streaming events, tool-use rules; GitHub contents API `sha` and 409 behavior, PAT permissions, secondary limits; WCAG 2.2 criteria; Open-Meteo parameters and the commercial-use rule; Crunchbase 0.32% (2025) Black-founder VC share; Fed SBCS 2023 51% full approval; FTC grant-scam guidance.
- **Not verified, marked "(verify)" in the docs:** the race-specific SBCS approval figures; the grant-writer fee range in the PRD; the Grant Professionals Association no-commission rule; Lighthouse's current PWA audits; `vite-plugin-pwa` options; the axe `wcag22aa` tag in the installed version; Netlify AI Gateway plan details.

## For the build agents

- The team itself is in `.claude/agents/` (15 subagents) and `.claude/skills/` (53 skills). Start with `CLAUDE.md` at the repo root.

- Read [`PRD.md`](../PRD.md) first (Part VII is the source of truth), then 01 before writing any copy, 03 before scaffolding, 04 before touching `netlify/functions/console-*`, and 05 before merging.
- The PRD hard rules apply to every agent: SAMPLE labels in demo mode, no guaranteed funding, no "first/only" claims, eligibility never determined by race, no real payments in the demo, and every statistic needs a source and a date.
