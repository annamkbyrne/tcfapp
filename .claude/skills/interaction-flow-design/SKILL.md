---
name: interaction-flow-design
description: "Designing Fanm flows: landing to Scorecard to results to onboarding, forms, errors, empty states and the Console approve flow. Use when designing or changing any user journey."
user-invocable: false
metadata:
  roster-skill: "Interaction and flow design"
  lead: ux-designer-apple-hig
  shared-by: "product-lead, frontend-builder, copywriter"
---
# Interaction and flow design

Core journey (the PRD's starting point; change it when research or `docs/decisions.md` says so): landing → **Get my free score** → 8 Scorecard questions (one per screen, tap auto-advances, progress shown, back allowed) → email step (button disabled until name and valid email) → results (score, stage, 3 fixes, plan) → **Get my free matches** → onboarding that reuses her answers (never asks twice, WCAG 3.3.7).

For every flow, specify in `docs/design/flows/[flow].md`: the steps, each screen's single primary action, the states (empty, loading, error, success, offline), the copy keys, the focus order and live-region announcements, and the non-drag alternative for any slider or swipe.

Console flows: agent list → chat → proposal diff → Approve or Reject → commit and deploy status. Approve is deliberate: a clear button, the file list visible, never the default focus.

Error messages say what happened and how to fix it, warmly, next to the problem.
