# v1 release gate

Owner: `qa-engineer` (Tess). Run date: 2026-12-11. Branch `claude/bold-curie-flc7js`, working tree after the wave-4 fixes (re-run of the wave-3 gate).
Scope: the local gate. A Deploy Preview and `main` were not available (see "What was not run").

## GATE verdict: PASS for the local gate. Not yet cleared for production.

The local gate is green: no failing check, no open defect. F10 is fixed and its two tests pass unchanged. Two full runs of the suite gave 321 passed, 0 failed, 1 not applicable (322 checks), with no flakes. Nothing was skipped, disabled or weakened to get there.

This is not a production sign-off. The items below can only be proved on a Deploy Preview or a device, and I will not call them passed until they are run.

### Must happen before production

| # | What | Who | How |
|---|---|---|---|
| 1 | Deploy Preview run: `BASE_URL=<preview> npx playwright test --trace off`. Proves Netlify's real header injection (CSP, HSTS), the `Origin` check against `req.url`, and the SPA fallback not shadowing `/api/*` | netlify-engineer, then qa-engineer | After the first preview |
| 2 | Rate limit: the 31st POST to `/api/scorecard` in 60 s returns 429 (security condition C1 and O8) | qa-engineer on the preview | Preview only |
| 3 | Run the same suite on `main` after each deploy (Console commits skip PRs) | qa-engineer | After every deploy |
| 4 | Real WebKit: the `iphone-webkit` project (`CI=1`) has never run | qa-engineer in CI | First CI run |
| 5 | Lighthouse mobile 90+ in every category, LCP under 2.5 s, FCP under 1.5 s, landing under 3 s on venue Wi-Fi (AC-LAND-0.5). Local initial JS is 121 KB gzipped against a 170 KB budget | qa-engineer on the preview | Throttled mobile run |
| 6 | Real iPhone and Android: install, Add to Home Screen, safe areas, airplane-mode offline, update prompt, 200% text, reduced motion and reduced transparency. Record in `docs/qa/devices-<date>.md` | qa-engineer with a person holding the phones | Manual |
| 7 | VoiceOver (iOS Safari, macOS) and NVDA through the Scorecard, the dialogs, the status region and the drop-cap reading order. AC-A11Y-6 stays open until then | qa-engineer | Manual |
| 8 | Glass worst-case contrast table over Terracotta, Ink, Blush, Paper and Forest (AC-GLASS-5), and AC-GLASS-2 with `backdrop-filter` unsupported | qa-engineer with ui-designer | Manual, `glass-contrast` method |
| 9 | Look at the Path tab strip at 320 px by eye | qa-engineer | Manual |

If any of these fails I will block the release and say why.

What passes locally: the critical journey on both sizes, scoring (every worked example), keyboard-only use, every failed-save path, the demo dialog from all 12 openers, CSP (0 violations, with a control that proves the detector works), no PII in URLs or browser storage, the exact POST body, offline after one visit (including `/?source=pwa`), the service-worker update flow, glass fallbacks, the PRD hard rules on the rendered page, 200% text and 320 px reflow, and axe at 0 violations on every key state, including the leave and retake dialogs, the status region and the HelpLine.

## How to run

```
npm test                          # Vitest: 51/51
npm run build                     # vite build, build-sw, bundle secret scan
npx playwright test --trace off   # builds, starts tests/e2e/server.mjs, runs everything
```

`playwright.config.js` serves the built `dist/` through `tests/e2e/server.mjs`. That server rewrites `/scorecard` to `/index.html` like `netlify.toml`, sends the `netlify.toml` headers (parsed from the file, so the CSP under test is the real one), and answers `POST /api/scorecard` with the real handler from `netlify/lib/scorecard-handler.mjs` and an in-memory store. A second build with `VITE_DEMO_MODE=false` is served on port 4174 for `tests/e2e/demo-mode.spec.js`. In the sandbox the config points Chromium at `/opt/pw-browsers/chromium_headless_shell-1243/...` when that file exists; CI uses the default browser. With `CI=1` an `iphone-webkit` project (real WebKit) is added. `BASE_URL=<preview>` skips the local servers.

Projects: `mobile` (iPhone 13 profile, 390 px, Chromium engine) and `desktop` (1440 px). Every spec runs on both.

## Results

| Run | Result |
|---|---|
| `npm test` | 3 files, **51 passed** |
| `npm run build` | OK. `build-sw`: 17 files precached. `scan-bundle-secrets`: 30 files, no secrets. Initial JS 121 KB gzipped (budget 170 KB) |
| `npx playwright test --trace off`, final run 1 | **322 checks: 321 passed, 0 failed, 1 not applicable** (5.1 min) |
| `npx playwright test --trace off`, final run 2 | **322 checks: 321 passed, 0 failed, 1 not applicable** (5.1 min) |
| Earlier wave-4 run, before the F10 fix | 317 passed, 4 failed (F10), 1 not applicable |
| Flaky | none: two identical full runs after the fix |

**The AC-SC-5 flake was in the test, not the app.** The test read `allTextContents()` of `ol.fixes li`, which does not wait. Under load it ran before the three fixes rendered and returned `[]`. The fix is an explicit `await expect(page.locator('ol.fixes li')).toHaveCount(3)` first (no sleep). Verified with 30 repeats on mobile at 4 workers, and it passed in all three full runs. There is no app race.

| Spec file | Covers |
|---|---|
| `tests/e2e/landing.spec.js` | AC-LAND-0 to 20, AC-GLASS-1/3/4/6, AC-V3-1/4/5/6/7/8, AC-HARD-1/2/4/5/6/7/9/10 |
| `tests/e2e/scorecard.spec.js` | AC-SC-1 to 6, AC-SC-5 worked examples, AC-A11Y-12, AC-FN (stored record, logs) |
| `tests/e2e/keyboard.spec.js` | AC-A11Y-2, AC-SC-2.3 as ruled |
| `tests/e2e/failures.spec.js` | AC-SC-6, AC-PWA-6 (503, 500, 429, abort, real offline, 10 s timeout, 400, 403, 413, 415) |
| `tests/e2e/demo-dialog.spec.js` | AC-PAY-1 to 6, Ruling 1 |
| `tests/e2e/demo-mode.spec.js` | AC-HARD-2 with the flag off |
| `tests/e2e/pwa.spec.js` | AC-PWA-1 to 8 (start_url per the revised AC, offline `/?source=pwa`) |
| `tests/e2e/ui-wave4.spec.js` | Leave and Retake confirms, status region, email-without-@ message, HelpLine on both routes, duplicate ids (F10) |
| `tests/e2e/security.spec.js` | AC-SEC-3/4, AC-FN over the wire, AC-V3-8, threat model section 5, review R-1 |
| `tests/a11y/axe.spec.js` | AC-A11Y-1, AC-A11Y-10 (now includes the wave-4 states) |
| `tests/a11y/reflow.spec.js` | AC-A11Y-3/4/8/11, AC-V3-4 |

The one "not applicable" check is the axe scan of the open mobile menu on the desktop project: there is no menu button at 1440 px. The same state is scanned on the mobile project and passes.

## Findings and status (reproduce with `npx playwright test <file> -g "<test name>" --trace off`)

| # | Finding | Severity | Status |
|---|---|---|---|
| F1 | Mobile menu link left focus on the Menu button (AC-LAND-1, 2.4.3) | Medium | **Fixed.** The menu closes first, then focuses the heading. Landing menu test passes on mobile |
| F2 | Calculator bad entry had no error text (AC-LAND-15, 3.3.1) | Medium | **Fixed.** Both calculator error tests pass |
| F3 | 200% text on a 390 px phone overflowed (AC-V3-4, 1.4.4, 1.4.10) | Medium | **Fixed.** Landing and Scorecard text-only 200% tests pass |
| F4 | Hero email stayed in `history.state.usr` (R-1, C2) | Low | **Fixed.** The Scorecard mount effect drops it; the R-1 test passes |
| F5 | Desktop swipe cards never reached "Card 6 of 6" | Low | **Fixed.** Desktop carousel test passes |
| F6 | Dialog title "Reservations open soon" vs "Reserve your spot" | Low | **Fixed** by copywriter. Title test passes |
| F7 | Scorecard band lacked "Demo: no email is actually sent." | Low | **Waived by product-lead (Rose)** in `docs/plan/v1-acceptance.md`: AC-LAND-7 now needs the note only where email or sending is mentioned. Test rewritten: the band either never mentions email, or carries the note. Passes |
| F8 | Manifest `start_url` is `/?source=pwa`, not `/` | Low | **Waived by product-lead (Rose)**: AC-PWA-1 allows `/` or `/?source=pwa`, with only a fixed `source` parameter. Test rewritten (value must be exactly `pwa`, no other parameter). New check: the `start_url` and `/?source=pwa` load offline after one visit (AC-PWA-4). Both pass |
| F9 | Flag off dropped the SAMPLE and Illustrative labels on the Monday card and sponsor table | Low | **Fixed.** Both `demo-mode.spec.js` tests pass |
| F10 | Duplicate ids `confirm-title` and `confirm-body` in the two Confirm dialogs | Medium | **Fixed.** `Confirm` uses `useId()`. Both F10 tests pass unchanged on both projects |

### F10 detail (fixed, kept for the record)

AC-A11Y-7 and WCAG 4.1.2 (a dialog needs the right accessible name), 1.3.1. Owner: **frontend-builder** (`src/features/scorecard/Scorecard.jsx`, component `Confirm`).
- Tests: `tests/e2e/ui-wave4.spec.js` "no duplicate ids on /scorecard" and "Retake dialog is named 'Retake the scorecard?' and described by its own text". Both fail on both projects.
- Steps: at `/scorecard`, the Scorecard renders both confirm dialogs in the DOM (closed). Run `document.querySelectorAll('#confirm-title').length`.
- Expected: 1 per id; the Retake dialog named "Retake the scorecard?" and described by its own body.
- Actual: 2. `aria-labelledby` resolves to the first element in the document, "Leave the scorecard?", so a screen reader announces the Retake dialog with the wrong name and the Leave text.
- Fix idea: `const id = useId()` inside `Confirm`, and `${id}-title` and `${id}-body`.
- Axe does not flag it in the states scanned (the duplicate-id rule for ARIA references is not reached while both are closed), which is why a dedicated test exists.

### New wave-4 UI reviewed and covered

| UI | Tests |
|---|---|
| Leave confirm (Close mid-quiz) | `ui-wave4.spec.js`: Close with nothing answered leaves at once; with answers it opens the confirm; focus starts on Stay; Escape stays; Leave goes home. Axe scan with it open |
| Retake confirm (while a save is pending) | `ui-wave4.spec.js`: Wait and Retake anyway both work; axe scan with it open. Name and description: F10, fixed |
| Status region (`role=status`, polite) | `ui-wave4.spec.js`: says "Saving your results", then "Your results are ready." |
| Email without "@" | `ui-wave4.spec.js`: shows the "missing an @" message (this closes O4). Axe scan of the error state |
| HelpLine on both routes | `ui-wave4.spec.js`: same text and trigger on `/` and `/scorecard`, near the end of the page (WCAG 3.2.6 consistent help), labelled complementary landmark, opens the message-only dialog, button at least 24 x 24. Axe on the landing help line and the dialog |

## Observations (not failures, for the owners named)

- **O1, product-lead / copywriter:** the Letter heading "The money moved. We went and found it." reads as a past-results claim. AC-V3-5 only bans "real money moved", and B10 says the founder must approve the Letter, so the test passes; please confirm she has.
- **O2, copywriter:** the Member feature "In the full app: all your Monday matches, first" reads as cut off. The `first/only` check allow-lists it; the list also allow-lists "invited to new Circles first". Both are benefits, not claims that Fanm is first or only. Product-lead to confirm.
- **O3, copywriter / product-lead:** AC-LAND-6 quotes "built for nonprofits"; the copy says "serve nonprofits". The test checks the substance, so it passes.
- **O4 (closed):** the email step now shows the "missing an @" message (`errors.emailMissingAt`); covered in `ui-wave4.spec.js`.
- **O5, frontend-builder (still open, optional):** `register.js` throws `Cannot read properties of undefined (reading 'waiting')` when `navigator.serviceWorker.register` resolves to nothing. That only happens under Playwright's `serviceWorkers: 'block'`, never in a real browser, so it is not a defect; a one-line guard would keep the console clean.
- **O6:** AC-LAND-11 asks for a "Made by Pixels / Pexels" photo credit. v1 uses an initials portrait and no photo, so there is no credit to show. The test asserts the section has no image (also satisfies AC-SEC-6).
- **O7:** only one theme ships (`fanm-light`); the dark theme is deferred and not AA-checked (`src/styles/tokens.css`). The axe pass with a dark-OS preference confirms the page stays light and passes.
- **O9 (closed):** the HelpLine copy is now "Questions? Bring them to a funding clinic." The SAMPLE wording that read oddly with the flag off is gone.
- **O8, api-integration-engineer / netlify-engineer:** `config.rateLimit` is now in `netlify/functions/scorecard.mjs` (security condition C1). It cannot be tested locally: the 31st request in a minute returning 429 is a Deploy Preview check.

## AC coverage

Result key: P = passes on mobile and desktop, F = fails (see the finding), M = manual or Deploy Preview only (see "What was not run").

| AC | Test (file: name) | Result |
|---|---|---|
| AC-LAND-0.1 order | landing: "20 sections in PRD order" | P |
| AC-LAND-0.2, 0.3 | landing: "one h1, no skipped levels, landmarks, skip link first" | P |
| AC-LAND-0.4 | landing: "no dead or missing-route links" (every link resolves; external links `noopener noreferrer`) | P |
| AC-LAND-0.5 performance | none: needs a throttled run on a preview | M |
| AC-LAND-0.6, AC-A11Y-8 | landing: "no horizontal scroll and every control 24x24"; reflow: 320 px and 640 px landing, menu, dialog, Scorecard | P (F3 fixed) |
| AC-LAND-1 | landing: "header: links, Join free, sticky; menu is a dialog" | P (F1 fixed) |
| AC-LAND-2 | landing: "hero: validation announced, router state only"; "hero text" | P |
| AC-LAND-3 | landing: "CTAs go where they say"; "clinic date has no weekday and a SAMPLE label" | P |
| AC-LAND-4 | landing: "ticker read once, pause control"; "reduced motion: ticker static" | P |
| AC-LAND-5 | landing: "Make it make sense toggles with aria-expanded" | P |
| AC-LAND-6 | landing: "how it works: 3 ordered steps" | P (O3) |
| AC-LAND-7 | landing: "no inbox claim" (in the CTA test) and "carries the note" | P (F7 waived, test revised) |
| AC-LAND-8 | landing: "CTAs go where they say" (partner packages scroll); demo-dialog (Giver) | P |
| AC-LAND-9, AC-V3-2 | landing: "swipe cards: named region, Previous/Next, arrows, position" | P (F5 fixed) |
| AC-LAND-10 | landing: "Path: tabs with arrow keys, aria-selected" | P |
| AC-LAND-11, 12, 13 | landing: "SAMPLE labels sit in the same card" (person, quote, figures, 4 stories, 6 logos) | P |
| AC-LAND-14 | landing: "pricing: switch announces, prices change, no popularity badge" | P |
| AC-LAND-15 | landing: "calculator labelled inputs, total updates"; "invalid entry flagged invalid" | P (F2 fixed) |
| AC-LAND-16 | landing: heading order and axe; drop cap not separately tested | P (axe) |
| AC-LAND-17 | landing: "FAQ: nine details, funding question starts with No, never-pay line" | P |
| AC-LAND-18 | landing: "partners: packages labelled illustrative" | P (F9 fixed) |
| AC-LAND-19, 20 | landing: "Join bar", "footer newsletter"; demo-dialog: "footer links open the dialog" | P |
| AC-SC-1 | scorecard: "intro" | P |
| AC-SC-2.1, 2.2 | scorecard: "critical journey" (progressbar value), "tap advances ONCE", "timing 250 ms and reduced motion", "touch tap" | P |
| AC-SC-2.3 (as ruled) | keyboard: "Space and arrows select WITHOUT advancing; Enter advances"; "Next with no answer" | P |
| AC-SC-2.4, 2.5 | scorecard: "Back keeps the earlier answer" | P |
| AC-SC-2.7, 2.8 | scorecard: "answers and order", "no race question" | P |
| AC-SC-3 | scorecard: "email step", "empty name and email", "county optional" | P (O4 closed) |
| AC-SC-4 | scorecard: "critical journey" (greeting, score, stage, 3 fixes, plan, demo note, Retake, focus on h1), "Retake", "free matches opens the dialog" | P |
| AC-SC-5 | scorecard: worked examples all-zero, all-max, tie, "Prefer not to say" (plus Vitest 51/51 for the formula, boundaries, all rows) | P |
| AC-SC-6 | failures: 503, 500, 429, abort, real offline, auto-retry once, 403/413/415 no loop, 400, timeout, server score wins | P |
| AC-SC-6.5 | scorecard: "reload mid-quiz restarts"; security: "nothing in storage" | P |
| AC-SC-7 | landing: "reduced motion"; scorecard: "reduced motion advances at once" | P |
| AC-FN-1 to 9 | security: "real handler through the wire" (403, 400, 415, 413, tampered score, name and email ignored); scorecard: stored record has exactly 8 fields; "logged only function name, request ID, status"; plus Vitest `tests/function` 22 | P |
| AC-FN-10, 11, 12 | Vitest (`tests/function`, `tests/unit`) | P |
| AC-PWA-1 | pwa: "manifest has the required members"; "start_url is /" | P (F8 waived, test revised) |
| AC-PWA-2 | pwa: "iOS install meta" (viewport-fit, 180 px icon, safe-area CSS) | P |
| AC-PWA-3 | pwa: "a worker registers for scope / and reaches activated" | P |
| AC-PWA-4 | pwa: "offline after one visit: / and /scorecard" (fonts load from cache), "/?source=pwa and the start_url load offline", "deep link" | P |
| AC-PWA-5 | pwa: "worker never answers /api/*"; security: "never in a cache" | P |
| AC-PWA-6 | failures: "really offline" and "route abort"; pwa: offline quiz ends in the offline message | P |
| AC-PWA-7 | pwa: "a new deploy waits, toast, no interruption, Refresh swaps, old caches removed" | P |
| AC-PWA-8 | security: "headers", "SPA fallback does not shadow /api/* or /.netlify/*" | P |
| AC-GLASS-1, 3, 4, 6 | landing: backdrop-filter only on header, bar, dialogs; `prefers-contrast: more`; `data-surfaces="solid"`; square corners, no shadow | P |
| AC-GLASS-2 (no `backdrop-filter`) | not tested: Chromium supports it; the solid fallback is exercised through the two solid modes above | M |
| AC-GLASS-5 worst-case contrast | axe contrast on the surfaces in each state passes; the full over-content table is a manual pass | M |
| AC-V3-1 | landing: "no Taupe label on Blush sections" (plus axe contrast) | P |
| AC-V3-3 | landing: "stories slider: dots 24x24 with names, no auto-advance in 4.5 s, dot click works, position announced"; reflow: target size; axe on story 4 | P |
| AC-V3-4 | landing: "type size: body 17 px, labels at least 12 px" | P (F3 fixed) |
| AC-V3-5, 6 | landing: "banned phrases absent" ("real money moved", Most chosen, Most popular, Best value) | P |
| AC-V3-7 | landing: "every stat shows a source link (new tab) and a verified date" and dropped records never render | P |
| AC-V3-8 | landing: "fonts self-hosted, same-origin only, Playfair italic loaded"; security: "every request same-origin" | P |
| AC-HARD-1 | landing: "no promised funding" | P |
| AC-HARD-2 | landing: "SAMPLE labels in the same card"; "not hidden from screen readers"; demo-mode (flag off) | P on and off (F9 fixed) |
| AC-HARD-3 | no counter rendered (checked by the same SAMPLE test and the banned-phrase scan) | P |
| AC-HARD-4 | landing and scorecard: no race field, option or copy; FAQ says no program is restricted by race | P |
| AC-HARD-5 | landing: stats test | P |
| AC-HARD-6, 6b | landing: banned phrases, first/only allow-list, false-urgency and removed claims | P (O1, O2) |
| AC-HARD-7 | demo-dialog: no payment origin, no card field; landing: "charged" only as "Nothing is charged" | P |
| AC-HARD-8 | landing: no "SMAKK" or "Solopreneur Studio" | P |
| AC-HARD-9 | landing: no pay-to-apply, no SBA start-up grant claim, FAQ "never pay to apply" | P |
| AC-HARD-10 | landing: no link to a missing route; scorecard: inline privacy line; no race, DOB or account field | P |
| AC-PAY-1 | demo-dialog: all 12 openers | P (F6 fixed) |
| AC-PAY-2 | demo-dialog: no input, select, textarea, form or iframe; 0 requests on open and close; no storage | P |
| AC-PAY-3 | demo-dialog: focus to Close, trapped, Escape and scrim close, focus returns to the opener | P |
| AC-PAY-4 | landing glass tests (dialog is `glass-sheet`) | P |
| AC-PAY-5 | axe: paid dialog open, results plus dialog | P |
| AC-PAY-6 | demo-dialog: "nothing calls any Function" | P |
| AC-A11Y-1 axe | `tests/a11y/axe.spec.js` (below) | P |
| AC-A11Y-2 | keyboard: "whole journey with the keyboard only" | P |
| AC-A11Y-3 | reflow: "tabbing the whole landing page: nothing hidden behind header or bar"; "scroll-padding"; landing: Join bar | P |
| AC-A11Y-4 | reflow: "every visible interactive control is at least 24x24" | P |
| AC-A11Y-5 | axe contrast in every state, in light, reduced motion and `contrast: more` | P (manual glass table: M) |
| AC-A11Y-6 screen reader | none: VoiceOver and NVDA are manual | M |
| AC-A11Y-7 | failures and ui-wave4: status region polite, says Saving then ready; calculator and pricing live regions | P (F10 fixed) |
| AC-A11Y-8, 11 | reflow: 320 px, 200% zoom, text spacing 1.4.12 | P (F3 fixed) |
| AC-A11Y-9 | ui-wave4: HelpLine same place and text on `/` and `/scorecard` | P |
| AC-A11Y-10 | axe with reduced motion, `contrast: more`, dark OS; forced-colors structural check | P |
| AC-A11Y-12 | scorecard: "document title updates on each step"; `lang="en"` | P |
| AC-SEC-1, 2, 3 | `npm run build` runs the scan (OK); `node --test scripts/scan-bundle-secrets.test.mjs` is security's; security: "dist/ holds no secret patterns and no VITE_ variable other than VITE_DEMO_MODE" | P |
| AC-SEC-4 | security: header test (CSP directives, HSTS, nosniff, `/sw.js` no-cache, `/assets/*` immutable, no inline script or style); "0 CSP violations" with a detector self-test | P |
| AC-SEC-5, 6 | `.gitignore` covered by security review; landing: no `img` in the Giver section | P |

### axe states (AC-A11Y-1), mobile and desktop, 0 violations each

Tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`; no `exclude()` and no `disableRules()`. Each scan waits for fonts and finite animations first, because axe measures colour at that instant (a half-faded dialog gave false contrast results in an early draft).

Landing at rest, mobile menu open (mobile only), paid dialog open, FAQ expanded, "Make it make sense" expanded, Path stage 4, pricing annual, calculator changed with assumptions open, swipe cards on card 3, stories on story 4, ticker paused, hero email error, newsletter email error, Join bar showing. Scorecard intro, all 8 questions, the "choose an answer" error, email step at rest, email step with errors, results (known answers), results for all-max and all-zero, results plus the dialog, results with the offline message and after recovery, results after a 503. Variants: landing, dialog and Scorecard intro under reduced motion, `prefers-contrast: more` and a dark OS preference.

Wave 4 adds: leave confirm open, help dialog open, retake confirm open with a save pending, landing help line, email-without-@ error. All 0 violations on both projects. Axe cannot see F10 (duplicate ids across two closed dialogs), so `ui-wave4.spec.js` checks it directly.

## Hard rules checked on the rendered page

SAMPLE labels in the same card as each invented item (27, clinic date, Monday card, Giver and quote, 4 figures, 4 stories, 6 logos, sponsor table); no promised funding ("guarantee" only in a denial; the hero headline is the one allowed "get funded" sentence, per Ruling B1); no "Most chosen", "Most popular", "Best value", "real money moved", first/only/#1/leading/best claims, false urgency or removed claims; eligibility never by race; no real payment; every stat has an https source link (new tab, `noopener noreferrer`) and a verified date from `content/stats.json`, dropped records never render; no link to a missing route.

## What was not run

| Not run | Why | Who or when |
|---|---|---|
| Real iPhone and Android phones: install, Add to Home Screen, safe areas, offline in airplane mode, update prompt | No device available. Service workers cannot run in Playwright's WebKit. Record in `docs/qa/devices-<date>.md` | Manual, before the demo |
| VoiceOver (iOS Safari, macOS) and NVDA | Manual. AC-A11Y-6 stays open | Manual, before the demo |
| Real WebKit (Safari engine) | No WebKit in the sandbox. The `iphone-webkit` project is configured for `CI=1`; it has never been run (it lists the whole suite) | First CI run |
| Lighthouse (mobile 90+, LCP, FCP) and the "under 3 s on venue Wi-Fi" check (AC-LAND-0.5) | No Lighthouse here; needs a Deploy Preview with throttling | Deploy Preview |
| Deploy Preview and `main` runs | Nothing is deployed. Netlify's real header injection, the `req.url` origin vs `Origin` match, and the rate-limit rule (31 POSTs in 60 s gives a 429) can only be proved there. Run `BASE_URL=<preview> npx playwright test --trace off` | After the first preview (netlify-engineer, security P7) |
| Glass worst-case contrast table over Terracotta, Ink, Blush, Paper and Forest (AC-GLASS-5), and AC-GLASS-2 with `backdrop-filter` unsupported | Axe passes in every state, but the worst-case table is a manual method (`glass-contrast`) | Manual |
| Reduced transparency (iOS setting) | Playwright cannot emulate `prefers-reduced-transparency`; the two solid modes it can emulate pass | Manual on a device |
| Drop cap reading order (AC-LAND-16) with a screen reader | Manual | With the VoiceOver pass |
| `VITE_DEMO_MODE` set to values other than unset or `false` | Only unset (on) and `"false"` (off) were built. The source is `!== 'false'` | n/a |
| Whether Chromium's 200% zoom equals real browser zoom | Emulated with a 640 px viewport at device pixel ratio 2, and root font size 200% for text-only | Manual spot check |
| The Path tab strip at narrow widths | It is a horizontally scrolling region (5 tabs, arrow keys work). It is excluded from the overflow check and needs a manual look at 320 px | Manual |

## Test-environment notes

- Playwright's `click()` waits for "enabled", and the Next and "Show my results" buttons are `aria-disabled` (not `disabled`) on purpose. The tests use `click({ force: true })` only where the aim is to press a button that is meant to refuse.
- Specs run with service workers blocked, except `pwa.spec.js` and the CSP and storage tests in `security.spec.js`, which allow them.
- The AC-PWA-7 update test uses a cookie, `e2e_sw_build`, that the test server turns into a different `BUILD_ID` in `sw.js`. That simulates a new deploy for one browser context only. It exists only in `tests/e2e/server.mjs`.
- The demo-OFF build is written to the OS temp folder (`fanm-e2e-demo-off`), not into the repo.
- `dist/`, `test-results/` and the temp build are removed after a run and are git-ignored.
