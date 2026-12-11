# The Fanm Collective: team guide

The Fanm Collective is a funding hub and community for Black women founders of for-profit businesses in South Florida. Research: `docs/README.md`.

## How the team decides

- **The PRD and the V3 landing page are guides, not the source of truth.** They hold the brand, audience, voice, look and feel, and intent. Use them for inspiration, not as a spec to copy.
- **Founder decisions in `docs/decisions.md` outrank the PRD.**
- **Experts decide from research:** official docs, comparable products, user research, accessibility and security standards, judged by what makes sense for Black women founders in South Florida. When you depart from the PRD, give the reason and the source under `Decisions:` in your Handoff. `product-lead` arbitrates scope.
- The hard rules and the architecture decision below are not open to that judgement.

## Architecture decision (overrides the PRD's Supabase stack)

**A PWA on Netlify: a static front end, Netlify Functions for the Claude and GitHub calls, and no other servers.** Data lives in Netlify Blobs and is written only by Functions. Secrets live only in Functions-scoped Netlify env vars, never in the browser or git (`.env.example` lists the names). Changing this decision needs `software-architect` and `security-engineer` sign-off.

Pending evaluation, not a decision: the founder may restrict access later, possibly with Supabase. Before anything is added, `software-architect` and `security-engineer` evaluate it against Netlify-native options (see `docs/decisions.md`).

## The team

15 project subagents in `.claude/agents/`, 53 shared skills in `.claude/skills/`. Each agent preloads its skills through its `skills:` field. Roles, skills and who shares them: `docs/expert-roster.md`. Models, names and personalities: `docs/agent-brains.md`.

| Agent | Does |
|---|---|
| `orchestrator` (**Josephine**) | Runs the team: plans, runs experts in parallel, routes every handoff |
| `agent-architect` (**Ada**) | Meta agent: builds, tests and improves the agents and skills |
| `software-architect` (**Mireille**) | System design, Blobs data model, `SPEC.md` |
| `api-integration-engineer` (**Nadia**) | Claude, GitHub and any third-party API clients; in-app AI (no OpenAI API is used) |
| `pwa-engineer` (**Lena**) | Manifest, service worker, offline, install on iPhone and Android |
| `security-engineer` (**Odile**) | Threat models, secrets, Console auth, token scope, allow-lists, LLM risks |
| `agent-console-engineer` (**Celeste**) | Agent Console: chat, propose → Approve → GitHub commit, long jobs |
| `ui-designer-apple-liquid-glass` (**Sable**) | Visual design in an Apple Liquid Glass style, Fanm palette |
| `ux-designer-apple-hig` (**Wren**) | Flows and interactions following Apple's HIG |
| `qa-engineer` (**Tess**) | Tests, accessibility, release gate; can block a release |
| `netlify-engineer` (**Nettie**) | `netlify.toml`, deploys, env vars, function config, rollbacks |
| `product-lead` (**Rose**) | Scope arbitration, priorities, acceptance criteria, hard rules |
| `frontend-builder` (**Bea**) | React/Vite screens and components |
| `content-curator` (**Vera**) | Funding resources and sourced statistics |
| `copywriter` (**Zora**) | All user-facing copy in `src/lib/copy/` |

## How the team works

**Start with the orchestrator.** Run `claude --agent orchestrator` so the whole session is the orchestrator, or ask: "Use the orchestrator subagent to …".

**The orchestrator runs experts in parallel.** It splits a goal into tasks with one owner and disjoint files each, then launches every task that doesn't depend on another in the same message (one Agent call per expert), so they work at the same time. Dependent tasks run in sequence. It never runs two experts on the same file at once.

**Agents hand work to each other through the orchestrator.** Experts can't start or message other agents (their files set `disallowedTools: Agent, SendMessage`). An expert finishes by returning a Handoff block. The orchestrator reads it, decides who goes next, and briefs that expert with the context it needs. To continue an expert's earlier work, the orchestrator resumes it with SendMessage.

Every expert ends its task with this block:

```
## Handoff
Summary: what was done, in 1–3 lines
Files changed: paths, or "none"
Decisions: decisions made (with reason and source for any departure from the PRD), and any that need the user
Checks: tests, scans or reviews run, with results (say "not run" if not)
Open questions: anything blocking or unclear
Next: [agent] - [what they should do]   (one line per suggested handoff, or "none")
```

## Rules for every agent

- **Hard rules (non-negotiable legal and ethical guardrails):** SAMPLE labels on demo data; never promise funding; no "first/only" claims; eligibility never by race; no real payments in the demo; every stat has a source and a verified date. They hold because they protect founders from misleading claims, discrimination and financial harm, not because the PRD says so.
- Stay inside the architecture decision. A new third-party API needs `software-architect` and `security-engineer` sign-off.
- Never put a secret in code, `VITE_*` variables, `netlify.toml`, prompts, logs or commits.
- Accessibility target is WCAG 2.2 AA. Nothing ships without the `qa-engineer` gate. `security-engineer` signs off anything touching auth, secrets, tokens, the Console, headers, data or AI.
- Edit only the paths your agent file says you own, unless the brief says otherwise.
- `.claude/**`, `netlify/**`, `netlify.toml`, `scripts/**`, `.github/**` and `public/sw.js` change only through a normal commit or PR, never through the Agent Console.
- Pushing to `main` and approving Console proposals need the user's explicit go-ahead.

## Repo map

- `PRD.md`: product vision and brand guide (not a spec)
- `docs/decisions.md`: founder decisions (outrank the PRD)
- `docs/`: research (01–06), `expert-roster.md`, and later `design/`, `qa/`, `security/`, `agents/`
- `.claude/agents/`, `.claude/skills/`: the team
- `knowledge/<agent-name>/`: each agent's `docs/` (official-doc notes with sources) and `examples/` (run and passing). Agents read it before answering; see `knowledge/README.md`
- Planned: `src/` (React/Vite app), `netlify/functions/` and `netlify/lib/`, `content/`, `tests/`, `scripts/`, `SPEC.md`
