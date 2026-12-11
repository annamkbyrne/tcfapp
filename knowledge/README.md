# Agent knowledge

Each agent in `.claude/agents/` has a folder here, and its "Before you answer" section tells it to read that folder first and to prefer it over memory.

```
knowledge/<agent-name>/
  docs/       reference notes from the official documentation, each with its source link and fetch date
  examples/   small worked examples that were run and passed; examples/README.md says how and what happened
  reference/  (designers only) the V3 landing page from PRD Part VII, with screenshots and review notes
```

| Agent | Docs from | Examples (all run on 2026-12-11) |
|---|---|---|
| `pwa-engineer` | MDN and web.dev: manifest, installability, service workers and caching, install prompts on iOS and Android | manifest, offline service worker, install button |
| `agent-console-engineer` | Claude API (Messages, models, streaming, tool use); GitHub REST (contents, Git Database commits) | SSE parser, tool loop, atomic commit (against fakes) |
| `api-integration-engineer` | Claude API errors and strict tools; GitHub REST basics and rate limits | retrying Claude client, strict Matcher tool, GitHub rate limits |
| `security-engineer` | OWASP (password storage, sessions, CSRF, LLM Top 10); GitHub fine-grained tokens | scrypt password, session tokens, request guard |
| `netlify-engineer` | Netlify: functions and limits, environment variables, Blobs, headers | `netlify.toml`, streaming function, background job |
| `ui-designer-apple-liquid-glass` | Apple HIG (materials, colour, typography, accessibility); MDN backdrop-filter | palette contrast, glass CSS fallbacks, worst-case glass contrast |
| `ux-designer-apple-hig` | Apple HIG (tab bars, sheets, buttons, text fields, accessibility) | Scorecard flow spec, accessible question, sheet dialog |
| `qa-engineer` | Playwright (accessibility, emulation, service workers, config) | `fanm-gate` Playwright + axe suite with offline tests |
| `orchestrator` | Claude Code subagents; Fanm routing rules | parallel plan checker, handoff router |
| `agent-architect` | Claude Code subagent and skill files; evaluation | valid agent and skill, team lint, eval grader |
| `software-architect` | Netlify Functions, Blobs, Vite env and build | data-model spec, Blobs keys, bundle secret scan |
| `product-lead` | Gherkin; FTC advertising claims; FTC grant scams | Scorecard `.feature` parsed by `@cucumber/gherkin`, backlog slice |
| `frontend-builder` | React lazy and Suspense; Vite env; daisyUI themes | Scorecard logic, compiled daisyUI themes with contrast, lazy route in Chromium |
| `content-curator` | FTC grant scams; SBA grants and loans; Fed Small Business (SBCS) | resource scam and eligibility screen, verified stat record |
| `copywriter` | Apple HIG Writing; W3C WAI writing tips; digital.gov plain language; FTC claims | copy lint, error-message rewrites |

Examples run offline with fakes: no real keys or tokens are used. Any `sk-ant-FAKE…` or `github_pat_FAKE…` string is a test fixture.
