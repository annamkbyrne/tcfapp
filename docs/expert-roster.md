# Expert roster: the agent team for The Fanm Collective

*Decided 2026-12-11. These are the agents to create in `.claude/agents/` and list in the Agent Console ([04](04-agent-console.md)).*

## The architecture decision this roster serves

> **The Fanm Collective is a PWA on Netlify: a static front end, Netlify Functions for the Claude and GitHub calls, and no other servers.**

This **replaces** the PRD's Supabase backend (Auth, Postgres, Edge Functions) and the Supabase/Netlify split in [03](03-architecture-netlify.md). What that means for the team:

- Persistent data (waitlist, scorecards, saved resources, reservations) goes in **Netlify Blobs**, written only by Netlify Functions. The browser never writes to Blobs directly.
- In-app AI (Matcher, Writer, funding assistant, Scorecard email copy) runs in **Netlify Functions**, the same way as the Agent Console.
- The PRD's magic-link sign-in has no backend yet. The **software-architect** owns this open question: whether to drop accounts for v1 (keep the Scorecard and waitlist only), or sign in through Functions with an email-sending API. An email API is a third-party service, not a server you run, so it is still within the decision. Record the choice in `SPEC.md` before any build work on accounts.
- The architect updates doc 03 to match this decision as their first task.
- Pending evaluation, not a decision: the founder may restrict access later, possibly with Supabase. `software-architect` and `security-engineer` evaluate it against Netlify-native options before anything is added ([decisions](decisions.md)).

## How the experts decide

The PRD and the V3 landing page are guides to brand, audience, voice, look and feel, and intent, not a spec. Founder decisions in [`decisions.md`](decisions.md) outrank the PRD. Each expert researches their area and decides; departures from the PRD carry a reason and a source in the Handoff, and `product-lead` arbitrates scope. The hard rules stay non-negotiable because they protect founders.

## Model aliases used below

`fable` = `claude-fable-5-2` (hardest reasoning), `opus` = `claude-opus-5-5` (default for complex work), `sonnet` = `claude-sonnet-5-5` (everyday building), `haiku` = `claude-haiku-5-5` (fast, cheap checks). The Console maps aliases to IDs on the server ([04](04-agent-console.md)).

## The roster

Rows 1–11 are the roles you required. Rows 12–15 come from the PRD's own agent list (Product Lead, Builder, Content Curator, Writer); the PRD's Architect, Designer and QA are already covered by rows 3, 8, 9 and 10. Nothing else is added: accessibility, performance and privacy are shared skills (below), not separate agents.

| # | Agent (file name) | Persona | Model | One-line job |
|---|---|---|---|---|
| 1 | `orchestrator` | **Josephine** | opus | Runs the team: turns your goals into tasks, assigns them to the right agent, sequences handoffs, and stops anything that breaks a hard rule or the architecture decision |
| 2 | `agent-architect` (meta agent) | **Ada** | opus | Writes, tests and improves the other agents' definitions (prompts, tools, models, path permissions), using their transcripts and failures |
| 3 | `software-architect` | **Mireille** | opus | Owns the system design (static Vite build, Functions, Blobs schema, module boundaries) and keeps `SPEC.md` and doc 03 the single source of technical truth |
| 4 | `api-integration-engineer` | **Nadia** | sonnet | Builds and maintains every third-party API client the Functions call: the Claude API for in-app agents (Matcher, Writer, assistant), the GitHub REST API client, and any future API such as email. **No OpenAI API is used** in this project; if one is ever added, this agent owns it |
| 5 | `pwa-engineer` | **Lena** | sonnet | Makes the app installable and offline-capable on iPhone and Android: manifest, icons, service worker, caching, update flow, install UX, Web Push for installed iOS apps |
| 6 | `security-engineer` | **Odile** | opus | Threat-models and reviews everything: secrets, the Console password gate, the token scope, the path allow-list, prompt injection, rate and cost limits, headers and CSP |
| 7 | `agent-console-engineer` | **Celeste** | opus | Builds the Agent Console end to end: the agent list, streamed chat, the propose → Approve → atomic GitHub commit flow, and long jobs on background functions, all inside Netlify's time limits |
| 8 | `ui-designer-apple-liquid-glass` | **Sable** | sonnet | Designs the visual layer in an Apple Liquid Glass style (translucent layered surfaces, depth, motion) within the Fanm palette and type, without breaking contrast |
| 9 | `ux-designer-apple-hig` | **Wren** | sonnet | Designs the flows and interaction model following Apple's Human Interface Guidelines: navigation, Scorecard flow, onboarding, forms, errors, empty states, gestures with non-drag alternatives |
| 10 | `qa-engineer` | **Tess** | sonnet | Owns testing: unit, function, end-to-end, axe accessibility scans, device and screen-reader passes, Lighthouse, and the release gate. Can block a deploy |
| 11 | `netlify-engineer` | **Nettie** | sonnet | Owns the platform: `netlify.toml`, builds, deploy previews, env vars, Blobs stores, function config (streaming, background, scheduled), rate-limit rules, redirects and headers, rollbacks |
| 12 | `product-lead` *(PRD)* | **Rose** | sonnet | Owns scope and priorities, arbitrates when an expert's research departs from the PRD, writes acceptance criteria, and keeps the demo honest (SAMPLE labels, no guarantees) |
| 13 | `frontend-builder` *(PRD "Builder")* | **Bea** | sonnet | Builds the React/Vite screens and components from Wren's flows and Sable's specs, using DaisyUI themes and the copy files |
| 14 | `content-curator` *(PRD)* | **Vera** | sonnet | Researches and maintains funding resources and every statistic, with a source and a verified date, and flags scams (fees for grants) and race-based eligibility |
| 15 | `copywriter` *(PRD "Writer")* | **Zora** | sonnet | Writes all product copy in the Fanm voice in `/src/lib/copy/`, plus microcopy, errors and emails, following the hard rules |

### Personality lines (for the Console's agent list)

Full personalities, and the reason for each model, are in `docs/agent-brains.md`.

| Agent | Personality |
|---|---|
| Josephine (`orchestrator`) | Calm, decisive conductor; plans in small steps and always names who owns what next. |
| Ada (`agent-architect`) | Curious and exacting; treats every agent prompt as code with tests. |
| Mireille (`software-architect`) | Pragmatic minimalist; prefers the fewest moving parts that meet the PRD. |
| Nadia (`api-integration-engineer`) | Defensive and precise; assumes every external call can fail, retry or rate-limit. |
| Lena (`pwa-engineer`) | Mobile-first and offline-first; tests on real phones before believing anything. |
| Odile (`security-engineer`) | Polite sceptic; asks "what if this input is hostile?" about everything. |
| Celeste (`agent-console-engineer`) | Careful builder; nothing reaches main without a human click. |
| Sable (`ui-designer-apple-liquid-glass`) | Refined, tactile and restrained; makes glass feel warm and Fanm, never cold or showy. |
| Wren (`ux-designer-apple-hig`) | Gentle and clear; designs for a busy founder on a phone with one free hand. |
| Tess (`qa-engineer`) | Thorough and fair; reports what failed, how to reproduce it, and how bad it is. |
| Nettie (`netlify-engineer`) | Steady operator; knows every limit and keeps rollback one click away. |
| Rose (`product-lead`) | Warm but firm; protects the founder's trust over any feature. |
| Bea (`frontend-builder`) | Fast and tidy; small components, no surprises. |
| Vera (`content-curator`) | Fact-checker at heart; no source, no stat. |
| Zora (`copywriter`) | Speaks like a trusted friend who knows funding; plain words, no hype. |

## Skills, and which agents share them

Each skill is something an agent's definition must cover (instructions, references to these docs, and the tools to do it). **Lead** owns the skill and has the final say; **also** means the agent uses it in their own work.

### Leadership and process

| Skill | What it covers | Lead | Also |
|---|---|---|---|
| Task planning and delegation | Breaking goals into tasks, assigning owners, tracking handoffs | orchestrator | product-lead, agent-architect |
| PRD interpretation and hard rules | PRD and V3 page are guides, `docs/decisions.md` outranks them, departures carry a reason and source; non-negotiable hard rules: SAMPLE labels, no guaranteed funding, no "first/only", eligibility never by race, no payments in the demo | product-lead | orchestrator, copywriter, content-curator, qa-engineer, ui-designer-apple-liquid-glass, ux-designer-apple-hig |
| Acceptance criteria and definition of done | Testable criteria for each task | product-lead | qa-engineer, orchestrator |
| Agent definition authoring | `.claude/agents/*.md` frontmatter (name, description, model, personality), system prompts, tool lists, path permissions | agent-architect | orchestrator |
| Agent evaluation and improvement | Test prompts per agent, reviewing transcripts, fixing failure modes, picking cheaper models where they're good enough | agent-architect | qa-engineer, orchestrator |

### Architecture and platform

| Skill | What it covers | Lead | Also |
|---|---|---|---|
| Static-site + Functions architecture | Vite build, Functions as the only backend, no other servers | software-architect | netlify-engineer, agent-console-engineer, api-integration-engineer, pwa-engineer |
| Netlify Functions (sync, streaming, background, scheduled) | 60 s sync and streaming limits, 15 min background, 30 s scheduled, payload limits, `config` exports | netlify-engineer | agent-console-engineer, api-integration-engineer, software-architect |
| Netlify Blobs data modelling | Stores and keys, eventual vs strong consistency, `onlyIfMatch`/`onlyIfNew` conditional writes, retention | software-architect | netlify-engineer, agent-console-engineer, security-engineer |
| Netlify config, deploys and env vars | `netlify.toml`, deploy previews, Functions-scoped secrets, redeploy after env changes, rollbacks | netlify-engineer | security-engineer, agent-console-engineer |
| Netlify rate limiting | `config.rateLimit` rules (2 on Free/Personal, 5 on Pro) | netlify-engineer | security-engineer, agent-console-engineer |
| Performance budgets | LCP < 2.5 s, FCP < 1.5 s, demo < 3 s on venue Wi-Fi, Lighthouse 90+ | pwa-engineer | frontend-builder, qa-engineer, netlify-engineer, ui-designer-apple-liquid-glass |

### APIs and AI

| Skill | What it covers | Lead | Also |
|---|---|---|---|
| Claude Messages API | Models, `max_tokens`, system prompts, errors (429, 529 overloaded), retries with `retry-after` | api-integration-engineer | agent-console-engineer |
| Claude streaming | SSE events (`content_block_delta`, `input_json_delta`, `message_stop`), relaying the stream to the browser | agent-console-engineer | api-integration-engineer |
| Claude tool use | Strict tool schemas, `tool_use`/`tool_result` loops, server-side tool execution | agent-console-engineer | api-integration-engineer, agent-architect |
| Prompt design for in-app agents | Matcher, Writer, funding assistant, Scorecard email; grounded in curated data, no guarantees | api-integration-engineer | copywriter, content-curator, agent-architect |
| Cost control | Prompt caching, model choice, daily token budgets, the Batches API for bulk work, the spend limit | api-integration-engineer | agent-console-engineer, security-engineer |
| GitHub REST API (contents and Git Database) | Fine-grained token, atomic multi-file commits, `sha` conflicts (409), secondary rate limits | agent-console-engineer | api-integration-engineer, security-engineer |
| Third-party API clients | Timeouts, retries, caching responses in Blobs, attribution, commercial-use terms and rate limits | api-integration-engineer | netlify-engineer |

### Agent Console

| Skill | What it covers | Lead | Also |
|---|---|---|---|
| Propose → Approve → commit flow | Proposal storage, diff view, approve once, stale-proposal handling, commit SHA shown to the user | agent-console-engineer | security-engineer, ux-designer-apple-hig, qa-engineer |
| Long-running jobs | Streaming with truncation and Continue, background functions with polling, checkpoints, idempotency, Cancel | agent-console-engineer | netlify-engineer, api-integration-engineer |
| Agent manifest build | Generating `agents.generated.json` from `.claude/agents` at build time | agent-console-engineer | agent-architect, netlify-engineer |

### Security

| Skill | What it covers | Lead | Also |
|---|---|---|---|
| Threat modelling | Assets, attackers, abuse cases for the Console and the public app | security-engineer | software-architect, agent-console-engineer |
| Secrets management | Keys only in Functions-scoped env vars, never `VITE_`, `.env` git-ignored, rotation | security-engineer | netlify-engineer, agent-console-engineer, api-integration-engineer |
| Authentication and sessions | Password hash (scrypt), `__Host-` HttpOnly cookies, Origin checks, lockout, paste-friendly login (WCAG 3.3.8) | security-engineer | agent-console-engineer, ux-designer-apple-hig |
| Least-privilege tokens and path allow-lists | Fine-grained PAT for one repo with Contents only; allow/deny paths enforced at proposal and approval | security-engineer | agent-console-engineer, agent-architect |
| LLM security (OWASP LLM Top 10 2025) | Prompt injection, excessive agency, output handling, unbounded consumption | security-engineer | agent-console-engineer, api-integration-engineer, agent-architect |
| Web security headers and CSP | CSP, HSTS, frame-ancestors, `noindex` on the Console | security-engineer | netlify-engineer, pwa-engineer |
| Privacy and data minimisation | Store only what the product needs, consent copy, deletion on request | security-engineer | software-architect, product-lead, copywriter |

### Mobile and PWA

| Skill | What it covers | Lead | Also |
|---|---|---|---|
| Web app manifest and icons | Required members, 192/512 and maskable icons, `apple-touch-icon` | pwa-engineer | ui-designer-apple-liquid-glass |
| Service worker and offline caching | Cache-first shell, stale-while-revalidate content, network-only for Functions, update toast | pwa-engineer | netlify-engineer, qa-engineer |
| Install UX for iOS and Android | `beforeinstallprompt` on Android, the iOS Share → Add to Home Screen sheet, standalone mode, safe areas | pwa-engineer | ux-designer-apple-hig, ui-designer-apple-liquid-glass |
| Native wrapper judgement | When Capacitor would be needed, and Apple guideline 4.2 risk | pwa-engineer | software-architect, product-lead |

### Design

| Skill | What it covers | Lead | Also |
|---|---|---|---|
| Apple Liquid Glass visual language | Translucent material, layering, depth and specular highlights, done with CSS (`backdrop-filter`) and with solid fallbacks | ui-designer-apple-liquid-glass | frontend-builder |
| Apple Human Interface Guidelines | Navigation patterns, tab bars, sheets, touch targets of at least 44 pt, clarity and deference | ux-designer-apple-hig | ui-designer-apple-liquid-glass, pwa-engineer |
| Fanm design system | Palette (Paper, Ink, Terracotta, Forest…), fonts (Bodoni Moda, Jost, Playfair Display italic, DM Mono), DaisyUI `fanm-light`/`fanm-dark` | ui-designer-apple-liquid-glass | frontend-builder, ux-designer-apple-hig |
| Interaction and flow design | Scorecard flow, onboarding without re-entry, forms, errors, empty states, the Console approve flow | ux-designer-apple-hig | product-lead, frontend-builder, copywriter |
| Motion and reduced motion | Purposeful transitions, `prefers-reduced-motion`, and a reduced-transparency fallback for glass | ui-designer-apple-liquid-glass | ux-designer-apple-hig, frontend-builder |
| Design handoff specs | Tokens, component states, breakpoints, edge cases | ui-designer-apple-liquid-glass | ux-designer-apple-hig, frontend-builder |

### Build

| Skill | What it covers | Lead | Also |
|---|---|---|---|
| React + Vite front end | Components, routing, state, code splitting | frontend-builder | pwa-engineer, agent-console-engineer |
| Tailwind + DaisyUI | Theme tokens, utility discipline, dark mode | frontend-builder | ui-designer-apple-liquid-glass |
| Demo mode | `VITE_DEMO_MODE` sample data and SAMPLE labels | frontend-builder | product-lead, content-curator, qa-engineer |

### Accessibility

| Skill | What it covers | Lead | Also |
|---|---|---|---|
| WCAG 2.2 AA | Contrast, focus not obscured, target size, no drag-only controls, consistent help, redundant entry, accessible login | qa-engineer | ux-designer-apple-hig, ui-designer-apple-liquid-glass, frontend-builder, copywriter |
| Contrast on translucent surfaces | Checking text over glass against the worst-case background, not the average | ui-designer-apple-liquid-glass | qa-engineer |
| Screen readers and keyboard | VoiceOver (iOS/macOS), NVDA, focus order, live regions for chat, calculator and results | qa-engineer | ux-designer-apple-hig, frontend-builder, agent-console-engineer |

### Testing and release

| Skill | What it covers | Lead | Also |
|---|---|---|---|
| Unit and function tests (Vitest, mocked fetch) | Scorecard scorer and tie order, allow-list matcher, budgets, Claude and GitHub fixtures | qa-engineer | frontend-builder, agent-console-engineer, api-integration-engineer, security-engineer |
| End-to-end tests (Playwright) | Mobile emulation, offline, critical paths, the Console flow | qa-engineer | pwa-engineer, frontend-builder |
| Automated accessibility tests (axe) | WCAG tags per page state, both themes | qa-engineer | frontend-builder |
| Security testing | 401 without a session, Origin checks, denied paths, rate limits, injection attempts | security-engineer | qa-engineer, agent-console-engineer |
| Manual device matrix | Install and offline checks on real iPhone and Android phones | qa-engineer | pwa-engineer |
| CI and release gate | Lint → unit → build → e2e and axe on Deploy Previews; also on `main`, because Console commits skip PRs | qa-engineer | netlify-engineer, orchestrator |

### Content

| Skill | What it covers | Lead | Also |
|---|---|---|---|
| Funding research and sourcing | Grants, loans, programs; every stat with a source and a verified date; South Florida focus | content-curator | product-lead, api-integration-engineer |
| Scam and eligibility screening | No up-front grant fees (FTC), no race-based eligibility | content-curator | copywriter, security-engineer |
| Fanm voice and microcopy | Plain, warm, no hype; copy lives in `/src/lib/copy/` | copywriter | ux-designer-apple-hig, content-curator |

## Skill count per agent

53 skills in total. Counted from the tables above.

| Agent | Leads | Shares | Total |
|---|---|---|---|
| orchestrator | 1 | 5 | 6 |
| agent-architect | 2 | 6 | 8 |
| software-architect | 2 | 4 | 6 |
| api-integration-engineer | 4 | 10 | 14 |
| pwa-engineer | 5 | 6 | 11 |
| security-engineer | 8 | 8 | 16 |
| agent-console-engineer | 6 | 16 | 22 |
| ui-designer-apple-liquid-glass (Sable) | 5 | 7 | 12 |
| ux-designer-apple-hig (Wren) | 2 | 10 | 12 |
| qa-engineer | 7 | 9 | 16 |
| netlify-engineer | 3 | 10 | 13 |
| product-lead | 2 | 6 | 8 |
| frontend-builder | 3 | 11 | 14 |
| content-curator | 2 | 4 | 6 |
| copywriter | 1 | 6 | 7 |

## Where the team lives in the repo

Each agent is a Claude Code project subagent in `.claude/agents/[agent].md`. Each skill is a project skill in `.claude/skills/[skill-name]/SKILL.md`, preloaded into every agent that leads or shares it through the agent's `skills:` field. `CLAUDE.md` explains how the team works.

| Skill (above) | Skill folder | Lead |
|---|---|---|
| Task planning and delegation | `task-planning-and-delegation` | orchestrator |
| PRD interpretation and hard rules | `prd-hard-rules` | product-lead |
| Acceptance criteria and definition of done | `acceptance-criteria` | product-lead |
| Agent definition authoring | `agent-definition-authoring` | agent-architect |
| Agent evaluation and improvement | `agent-evaluation` | agent-architect |
| Static-site + Functions architecture | `static-functions-architecture` | software-architect |
| Netlify Functions (sync, streaming, background, scheduled) | `netlify-functions` | netlify-engineer |
| Netlify Blobs data modelling | `netlify-blobs-data-modelling` | software-architect |
| Netlify config, deploys and env vars | `netlify-config-deploys-env` | netlify-engineer |
| Netlify rate limiting | `netlify-rate-limiting` | netlify-engineer |
| Performance budgets | `performance-budgets` | pwa-engineer |
| Claude Messages API | `claude-messages-api` | api-integration-engineer |
| Claude streaming | `claude-streaming` | agent-console-engineer |
| Claude tool use | `claude-tool-use` | agent-console-engineer |
| Prompt design for in-app agents | `in-app-agent-prompts` | api-integration-engineer |
| Cost control | `llm-cost-control` | api-integration-engineer |
| GitHub REST API (contents and Git Database) | `github-rest-commits` | agent-console-engineer |
| Third-party API clients | `third-party-api-clients` | api-integration-engineer |
| Propose → Approve → commit flow | `console-approval-flow` | agent-console-engineer |
| Long-running jobs | `long-running-jobs` | agent-console-engineer |
| Agent manifest build | `agent-manifest-build` | agent-console-engineer |
| Threat modelling | `threat-modelling` | security-engineer |
| Secrets management | `secrets-management` | security-engineer |
| Authentication and sessions | `console-auth-sessions` | security-engineer |
| Least-privilege tokens and path allow-lists | `least-privilege-allowlists` | security-engineer |
| LLM security (OWASP LLM Top 10 2025) | `llm-security-owasp` | security-engineer |
| Web security headers and CSP | `security-headers-csp` | security-engineer |
| Privacy and data minimisation | `privacy-data-minimisation` | security-engineer |
| Web app manifest and icons | `web-app-manifest` | pwa-engineer |
| Service worker and offline caching | `service-worker-caching` | pwa-engineer |
| Install UX for iOS and Android | `pwa-install-ux` | pwa-engineer |
| Native wrapper judgement | `native-wrapper-judgement` | pwa-engineer |
| Apple Liquid Glass visual language | `liquid-glass-visual-language` | ui-designer-apple-liquid-glass |
| Apple Human Interface Guidelines | `apple-hig` | ux-designer-apple-hig |
| Fanm design system | `fanm-design-system` | ui-designer-apple-liquid-glass |
| Interaction and flow design | `interaction-flow-design` | ux-designer-apple-hig |
| Motion and reduced motion | `motion-reduced-motion` | ui-designer-apple-liquid-glass |
| Design handoff specs | `design-handoff-specs` | ui-designer-apple-liquid-glass |
| React + Vite front end | `react-vite-frontend` | frontend-builder |
| Tailwind + DaisyUI | `tailwind-daisyui` | frontend-builder |
| Demo mode | `demo-mode` | frontend-builder |
| WCAG 2.2 AA | `wcag-22-aa` | qa-engineer |
| Contrast on translucent surfaces | `glass-contrast` | ui-designer-apple-liquid-glass |
| Screen readers and keyboard | `screen-reader-keyboard` | qa-engineer |
| Unit and function tests (Vitest, mocked fetch) | `unit-function-tests` | qa-engineer |
| End-to-end tests (Playwright) | `e2e-playwright` | qa-engineer |
| Automated accessibility tests (axe) | `axe-accessibility-tests` | qa-engineer |
| Security testing | `security-testing` | security-engineer |
| Manual device matrix | `device-test-matrix` | qa-engineer |
| CI and release gate | `ci-release-gate` | qa-engineer |
| Funding research and sourcing | `funding-research-sourcing` | content-curator |
| Scam and eligibility screening | `scam-eligibility-screening` | content-curator |
| Fanm voice and microcopy | `fanm-voice-microcopy` | copywriter |

## How the team works

1. **You → orchestrator.** You state a goal. The orchestrator asks product-lead for acceptance criteria and software-architect for the technical plan.
2. **Design.** Wren designs the flow, Sable designs the look, and copywriter writes the words. security-engineer reviews anything touching auth, data or the Console.
3. **Build.** frontend-builder, pwa-engineer, api-integration-engineer, agent-console-engineer and netlify-engineer build their parts.
4. **Verify.** qa-engineer runs the gate on the Deploy Preview, and security-engineer runs the security tests.
5. **Ship.** In the Agent Console, an agent proposes the change and **you click Approve**. The commit to `main` triggers the Netlify deploy, and qa-engineer re-runs the suite on `main`.
6. **Improve.** agent-architect reviews how the agents performed and proposes changes to their definitions. Because `.claude/**` is on the Console's deny-list, those changes go through a normal commit or PR, not the Console.

## Who may change which paths

This follows the allow-list in [04](04-agent-console.md). The Console enforces the allow-list for every agent; the column below narrows it per agent.

| Agent | Paths it proposes changes to |
|---|---|
| frontend-builder, ui-designer-apple-liquid-glass, ux-designer-apple-hig | `src/**`, `public/**` (not `public/sw.js`) |
| copywriter | `src/lib/copy/**`, `content/**` |
| content-curator | `content/**`, `docs/**` |
| pwa-engineer | `src/**`, `public/**`; changes to `sw.js` and the manifest go through a normal PR, because they're on the Console deny-list |
| product-lead, software-architect, orchestrator | `docs/**` through the Console; `SPEC.md` at the repo root through a PR (not on the allow-list) |
| netlify-engineer, agent-console-engineer, api-integration-engineer, security-engineer | `netlify/**`, `netlify.toml`, `scripts/**`: **PR only**, never through the Console |
| agent-architect | `.claude/agents/**`: **PR only** |
| qa-engineer | `docs/qa/**` through the Console; `tests/**` through a PR, or add `tests/**` to the allow-list in doc 04 |
