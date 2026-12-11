---
name: react-vite-frontend
description: "Building the Fanm front end with React and Vite: structure, routing, state, code splitting and conventions. Use when writing components or screens."
user-invocable: false
metadata:
  roster-skill: "React + Vite front end"
  lead: frontend-builder
  shared-by: "pwa-engineer, agent-console-engineer"
---
# React + Vite front end

- Structure: `src/routes/` (one folder per route), `src/components/` (shared, presentational), `src/lib/` (pure logic such as `scorecard.js`, API client, copy in `src/lib/copy/`).
- Routing with lazy-loaded routes; `/console` is its own chunk and never loads on public pages.
- State: local state first; a small context for session and theme. No global store unless needed.
- Talk to the backend only through `src/lib/api.js` (fetch to `/api/*`, typed results, friendly errors).
- Pure logic (Scorecard scoring, calculator) has no React imports and full unit tests.
- Semantic HTML first; ARIA only to fill gaps. One H1 per page.
- No secrets in client code; only `VITE_DEMO_MODE` and other public flags.
- Keep components small; props documented by usage in the design spec.
