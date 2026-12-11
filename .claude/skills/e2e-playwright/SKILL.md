---
name: e2e-playwright
description: "End-to-end tests for Fanm with Playwright: mobile emulation, offline, the critical journey, PWA checks and the Console flow. Use when testing user journeys."
user-invocable: false
metadata:
  roster-skill: "End-to-end tests (Playwright)"
  lead: qa-engineer
  shared-by: "pwa-engineer, frontend-builder"
---
# End-to-end tests (Playwright)

- Projects: an iPhone profile (WebKit), an Android profile (Chromium), and desktop. Run against the **Deploy Preview** URL; on `main` after every deploy. Use `--trace off` by default.
- Critical path: landing → Get my free score → 8 answers → email step (disabled until valid) → results (score, stage, 3 fixes, plan) → Get my free matches → onboarding with answers carried over.
- Every CTA routes correctly; paid CTAs open Reserve. SAMPLE labels present with demo mode on.
- PWA: the manifest loads with required members; the service worker registers; after one visit, `context.setOffline(true)` and reload still shows the shell, current issue and Path checklist.
- Console (mocked Claude and GitHub): log in, open an agent, send a message, see the proposal diff, approve, see the commit SHA.
- Keep tests independent; use role-based locators (`getByRole`) so tests also check accessible names.
