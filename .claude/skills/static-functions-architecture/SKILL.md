---
name: static-functions-architecture
description: "The decided Fanm architecture: a static React/Vite PWA on Netlify, Netlify Functions as the only backend, Netlify Blobs for data, no other servers. Use when designing or reviewing any feature."
user-invocable: false
metadata:
  roster-skill: "Static-site + Functions architecture"
  lead: software-architect
  shared-by: "netlify-engineer, agent-console-engineer, api-integration-engineer, pwa-engineer"
---
# Static site + Functions architecture

**Decision (2026-12-11):** static front end on Netlify; Netlify Functions for the Claude and GitHub calls and all other server logic; **no other servers**. This replaces the PRD's Supabase backend.

- Browser: React + Vite build in `dist/`, served by Netlify's CDN. Talks only to `/api/*` (Functions). Holds no secrets.
- Functions: `netlify/functions/*.mts`, shared code in `netlify/lib/`. Claude API, GitHub API, form handling, Scorecard email, in-app agents, the Agent Console.
- Data: Netlify Blobs, written only by Functions (waitlist, scorecards, reservations, sessions, jobs, proposals, audit).
- Third-party APIs (email, etc.) are allowed; running our own server or database is not.
- Pending evaluation, not a decision: the founder may restrict access later, possibly with Supabase. Before anything is added, `software-architect` and `security-engineer` evaluate it against Netlify-native options (`docs/decisions.md`).
- Open question owned by `software-architect`: accounts and magic-link sign-in (drop for v1, or send links through an email API). Record decisions in `SPEC.md`.

Prefer the fewest moving parts. Each feature lives in exactly one function family. Details: `docs/03-architecture-netlify.md` (update its Supabase sections to this decision).
