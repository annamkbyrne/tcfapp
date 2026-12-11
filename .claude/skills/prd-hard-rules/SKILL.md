---
name: prd-hard-rules
description: "The Fanm Collective PRD rules every agent must enforce: SAMPLE labels, no guaranteed funding, no first/only claims, eligibility never by race, no payments in the demo. Use whenever writing copy, data, UI or prompts."
user-invocable: false
metadata:
  roster-skill: "PRD interpretation and hard rules"
  lead: product-lead
  shared-by: "orchestrator, copywriter, content-curator, qa-engineer, ui-designer-apple-liquid-glass, ux-designer-apple-hig"
---
# PRD interpretation and hard rules

Source of truth: `PRD.md`. **Part VII wins on any conflict.** The architecture decision in `CLAUDE.md` (static PWA on Netlify, Functions only, no other servers) overrides the PRD's Supabase stack.

Hard rules (block any work that breaks one):
- Demo and placeholder data is labelled **SAMPLE** wherever it appears (`VITE_DEMO_MODE=true`).
- Never promise or imply guaranteed funding, approval or amounts.
- No "first", "only" or "#1" claims about Fanm.
- Eligibility is **never determined by race**. Describe who the community serves; never gate resources, scores or matches on race.
- No real payments in the demo. Paid CTAs open the **Reserve** form.
- Every statistic has a source link and a verified date. No source, no stat.
- No Solopreneur Studio or SMAKK material.

When the PRD is ambiguous: quote the passage, state your reading, and flag it in your Handoff for `product-lead`.
