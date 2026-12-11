---
name: prd-hard-rules
description: "Fanm's non-negotiable hard rules (legal and ethical guardrails: SAMPLE labels, no guaranteed funding, no first/only claims, eligibility never by race, no payments in the demo, sourced stats) and how to use the PRD as a guide. Use whenever writing copy, data, UI or prompts."
user-invocable: false
metadata:
  roster-skill: "PRD interpretation and hard rules"
  lead: product-lead
  shared-by: "orchestrator, copywriter, content-curator, qa-engineer, ui-designer-apple-liquid-glass, ux-designer-apple-hig"
---
# PRD as a guide, and the hard rules

What decides:
1. **Hard rules** (below) and the **architecture decision** in `CLAUDE.md` are fixed. Changing the architecture needs `software-architect` and `security-engineer` sign-off.
2. **Founder decisions** in `docs/decisions.md` outrank the PRD.
3. **Your research** decides the rest: official docs, comparable products, user research, accessibility and security standards, judged by what makes sense for Black women founders in South Florida.
4. **`PRD.md` and the V3 landing page are guides**: brand, audience, voice, look and feel, intent. Use them for inspiration, not as a spec to copy.

Hard rules (block any work that breaks one). They hold because they protect founders, not because the PRD says so:
- Demo and placeholder data is labelled **SAMPLE** wherever it appears (`VITE_DEMO_MODE=true`), so no one mistakes demo numbers for real results.
- Never promise or imply guaranteed funding, approval or amounts. Founders make money decisions on what we say, and an outcome promise is a deceptive claim.
- No "first", "only" or "#1" claims about Fanm. Claims must be provable.
- Eligibility is **never determined by race**. Describe who the community serves; never gate resources, scores or matches on race. This protects founders and Fanm from discrimination and legal risk.
- No real payments in the demo. Paid CTAs open the **Reserve** form, so no one pays for something that doesn't exist yet.
- Every statistic has a source link and a verified date. No source, no stat: founders deserve numbers they can check.
- No Solopreneur Studio or SMAKK material.

When you depart from the PRD: say what it says, what you did instead, why, and the source, under `Decisions:` in your Handoff. Scope changes go to `product-lead`, who arbitrates; anything that changes the product's promise goes to the user through the orchestrator.
