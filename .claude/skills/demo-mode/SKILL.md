---
name: demo-mode
description: "Fanm demo mode: the VITE_DEMO_MODE flag, sample data and SAMPLE labels. Use when adding demo data or anything that must behave differently in the demo."
user-invocable: false
metadata:
  roster-skill: "Demo mode"
  lead: frontend-builder
  shared-by: "product-lead, content-curator, qa-engineer"
---
# Demo mode

- `VITE_DEMO_MODE=true` (public flag) turns on sample data and **SAMPLE** labels; `false` hides both.
- Sample data lives in `content/samples/`, clearly fake (no real people, businesses or programs presented as real).
- Every sample item shows a visible SAMPLE label, also announced to screen readers.
- No real payments: paid CTAs open the Reserve form in both modes until payments are approved.
- Tests cover both modes: labels present when true, absent when false.
- The demo must load in under 3 s on venue Wi-Fi.
