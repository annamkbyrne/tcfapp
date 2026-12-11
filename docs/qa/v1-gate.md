# v1 release gate

Owner: `qa-engineer` (Tess). Run date: 2026-12-11. Branch `claude/bold-curie-flc7js`, working tree after the wave-3 security review (`docs/security/v1-review.md`).
Scope: the local gate. A Deploy Preview and `main` were not available (see "What was not run").

## GATE verdict: BLOCKED

Three Medium defects break WCAG 2.2 AA or an acceptance criterion in ways a visitor can hit. Nothing has been weakened, skipped or loosened to hide them. The suite runs 294 checks: 271 pass, 22 fail, 1 is not applicable. The 22 failures are 12 distinct problems, each listed below with its owner.

| Blocking (Medium) | Owner |
|---|---|
| F1. The mobile menu sends focus back to the Menu button instead of the section she chose (AC-LAND-1, WCAG 2.4.3) | frontend-builder |
| F2. A bad calculator entry gets no error text, only `aria-invalid` (AC-LAND-15, WCAG 3.3.1) | frontend-builder |
| F3. With text at 200% on a 390 px phone, the Menu button goes off screen and the page scrolls sideways (AC-V3-4, WCAG 1.4.4 and 1.4.10) | frontend-builder |

What unblocks it: fix F1 to F3 and re-run. The Low items (F4 to F9) do not block by themselves, but each needs a fix or a written waiver from `product-lead`. F4 is also security condition C2.

What passes, so the yes can be trusted too: the critical journey on both sizes, scoring (every worked example from the AC), keyboard-only use, every failed-save path, the demo dialog from all 12 openers, CSP (0 violations, with a control that proves the detector works), no PII in URLs or browser storage, the exact POST body, offline after one visit, the service-worker update flow, glass fallbacks, the PRD hard rules on the rendered page, and axe at 0 violations on every key state.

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
| `npm test` | 3 files, **51 passed** (the plan said 50; the security review added a function test) |
| `npm run build` | OK. `build-sw`: 17 files precached. `scan-bundle-secrets`: 30 files, no secrets. Initial JS 117 KB gzipped (budget 170 KB) |
| `npx playwright test --trace off` | **294 checks (147 per project): 271 passed, 22 failed, 1 not applicable** (5.2 min). This is the last full run, made after the final edits to the tests |
| Flaky | none in the last full run. Two of my own tests were racy while I wrote them (the desktop swipe-card check, and two checks that read the shared in-memory store while other tests were saving); both were fixed in the tests, not loosened, and re-run with `--repeat-each 3` |

| Spec file | Covers |
|---|---|
| `tests/e2e/landing.spec.js` | AC-LAND-0 to 20, AC-GLASS-1/3/4/6, AC-V3-1/4/5/6/7/8, AC-HARD-1/2/4/5/6/7/9/10 |
| `tests/e2e/scorecard.spec.js` | AC-SC-1 to 6, AC-SC-5 worked examples, AC-A11Y-12, AC-FN (stored record, logs) |
| `tests/e2e/keyboard.spec.js` | AC-A11Y-2, AC-SC-2.3 as ruled |
| `tests/e2e/failures.spec.js` | AC-SC-6, AC-PWA-6 (503, 500, 429, abort, real offline, 10 s timeout, 400, 403, 413, 415) |
| `tests/e2e/demo-dialog.spec.js` | AC-PAY-1 to 6, Ruling 1 |
| `tests/e2e/demo-mode.spec.js` | AC-HARD-2 with the flag off |
| `tests/e2e/pwa.spec.js` | AC-PWA-1 to 8 |
| `tests/e2e/security.spec.js` | AC-SEC-3/4, AC-FN over the wire, AC-V3-8, threat model section 5, review R-1 |
| `tests/a11y/axe.spec.js` | AC-A11Y-1, AC-A11Y-10 |
| `tests/a11y/reflow.spec.js` | AC-A11Y-3/4/8/11, AC-V3-4 |

The one "not applicable" check is the axe scan of the open mobile menu on the desktop project: there is no menu button at 1440 px. The same state is scanned on the mobile project and passes.

## Failures (each one reproducible with `npx playwright test <file> -g "<test name>" --trace off`)

### Medium (block)

**F1. Mobile menu link leaves focus on the Menu button.** AC-LAND-1 (each link moves focus to that section's heading), WCAG 2.4.3. Owner: **frontend-builder** (`src/features/landing/chrome.jsx`).
- Test: `tests/e2e/landing.spec.js` "AC-LAND-1 header: ... menu is a dialog on mobile with focus return", project `mobile`.
- Steps: open `/` at 390 px, tap Menu, tap "Pricing".
- Expected: the page scrolls to Pricing and `#pricing-h` has focus.
- Actual: it scrolls (correct), but focus ends on the Menu button. `jumpTo` focuses the heading while the modal `<dialog>` is still open; closing the dialog then returns focus to its opener. A keyboard or screen-reader user lands on "Menu" at the top of a long page.
- Fix idea: close the dialog first, then call `jumpTo` after it has closed (for example in the `close` event or `requestAnimationFrame`).

**F2. Calculator shows no error text for a bad entry.** AC-LAND-15 (an inline error appears), WCAG 3.3.1. Owner: **frontend-builder** (`src/features/landing/sections-c.jsx`).
- Tests: "AC-LAND-15 invalid entry "abc" / "-5" shows an inline error message in text", both projects. The sibling tests (flagged `aria-invalid`, total keeps its last valid value) pass.
- Steps: at `/`, type `abc` or `-5` into "Applications this year", press Tab.
- Expected: visible text such as "Numbers only. Enter digits, like 5 or 25." linked to the field.
- Actual: only `aria-invalid="true"`, and the field snaps back to the old value. No text, so the error is invisible and silent. The copy exists (`landing.s15Calculator.errors.numbersOnly` and `.clamp`) but nothing renders it.

**F3. At 200% text size on a 390 px phone the landing header and some panels overflow; the Scorecard question overflows by 11 px.** AC-V3-4, AC-A11Y-8, WCAG 1.4.4 and 1.4.10. Owner: **frontend-builder** (`src/features/landing/landing.css`, the header row and `.glance-panel`).
- Tests: `tests/a11y/reflow.spec.js` "AC-V3-4 / 1.4.4 landing with root text scaled to 200% ..." and "... Scorecard with root text scaled to 200% ...", both projects.
- Steps: viewport 390 px, set the root font size to 200% (the same as a larger text setting), open `/` and then `/scorecard`, press Start.
- Expected: no sideways scroll and the Menu button on screen.
- Actual (landing): the page is 616 px wide in a 390 px viewport. The Menu button's right edge is at 616 px, so it is off screen. The two "At a glance" panels are 401 px wide. Actual (Scorecard question 1): 11 px of sideways scroll (the form, progress bar and answer rows are 401 px).
- What passes: reflow at 320 px and at 200% browser zoom (640 CSS px) works on every page and state tested; the failure is specific to enlarged text on a phone-width screen.

### Low (fix or waive)

| # | What | AC | Owner | Test |
|---|---|---|---|---|
| F4 | The hero email stays in `history.state.usr.email`, also after a reload. The privacy line says it stays "on this device"; this is browser history, not memory. Same as security finding R-1 / condition C2 | SPEC 5.7, T-DATA-5, AC-LAND-2 | frontend-builder (`Scorecard.jsx` mount effect; the fix is in `v1-review.md` R-1) | `security.spec.js` "R-1 ..." |
| F5 | On desktop (three swipe cards visible at once) "What you get" can never reach "Card 6 of 6": after End the indicator settles on "Card 4 of 6" and Next stays enabled but does nothing. Mobile is fine | AC-V3-2 | frontend-builder (`Carousel.jsx` scroll-sync) | `landing.spec.js` "AC-LAND-9 / AC-V3-2 swipe cards", desktop |
| F6 | The dialog is titled "Reservations open soon"; AC-PAY-1 and Ruling 1 say "Reserve your spot". Behaviour (no fields, 0 requests, focus) all passes | AC-PAY-1 | copywriter (`common.reserve.title`); product-lead may instead update the AC | `demo-dialog.spec.js` "AC-PAY-1 the dialog title" |
| F7 | The Scorecard band (section 7) does not carry "Demo: no email is actually sent." It makes no email promise, so the substance holds; the AC asks for the note | AC-LAND-7, Ruling B4 | copywriter, or product-lead waives because the band no longer mentions email | `landing.spec.js` "AC-LAND-7 the Scorecard band carries the note" |
| F8 | Manifest `start_url` is `/?source=pwa`; the AC and plan say `/`. The query string holds no personal data and the offline route still works | AC-PWA-1 | pwa-engineer, or product-lead waives | `pwa.spec.js` "AC-PWA-1 start_url is "/" exactly" |
| F9 | With `VITE_DEMO_MODE=false` the invented Monday Matches card and the sponsor price table lose their SAMPLE and Illustrative labels (`SampleLabel` renders nothing when the flag is off). v1 ships with the flag on, so nobody sees this today. Sections 11, 12, 13, the "27" and the clinic date do hide correctly | AC-HARD-2 (second half), AC-LAND-18 | frontend-builder | `demo-mode.spec.js` (two tests) |

## Observations (not failures, for the owners named)

- **O1, product-lead / copywriter:** the Letter heading "The money moved. We went and found it." reads as a past-results claim. AC-V3-5 only bans "real money moved", and B10 says the founder must approve the Letter, so the test passes; please confirm she has.
- **O2, copywriter:** the Member feature "In the full app: all your Monday matches, first" reads as cut off. The `first/only` check allow-lists it; the list also allow-lists "invited to new Circles first". Both are benefits, not claims that Fanm is first or only. Product-lead to confirm.
- **O3, copywriter / product-lead:** AC-LAND-6 quotes "built for nonprofits"; the copy says "serve nonprofits". The test checks the substance, so it passes.
- **O4, frontend-builder:** AC-SC-3.3 asks for "missing an @" wording. The email step shows the general "doesn't look right" message for an address with no @. `errors.emailMissingAt` exists but is not used. The criterion allows the copy-module equivalent, so no failure is raised.
- **O5, frontend-builder:** `register.js` throws `Cannot read properties of undefined (reading 'waiting')` when `navigator.serviceWorker.register` resolves to nothing. That only happens under Playwright's `serviceWorkers: 'block'`, never in a real browser, so it is not a defect; a one-line guard would keep the console clean.
- **O6:** AC-LAND-11 asks for a "Made by Pixels / Pexels" photo credit. v1 uses an initials portrait and no photo, so there is no credit to show. The test asserts the section has no image (also satisfies AC-SEC-6).
- **O7:** only one theme ships (`fanm-light`); the dark theme is deferred and not AA-checked (`src/styles/tokens.css`). The axe pass with a dark-OS preference confirms the page stays light and passes.
- **O8, api-integration-engineer / netlify-engineer:** `config.rateLimit` is now in `netlify/functions/scorecard.mjs` (security condition C1). It cannot be tested locally: the 31st request in a minute returning 429 is a Deploy Preview check.

## AC coverage

Result key: P = passes on mobile and desktop, F = fails (see the finding), M = manual or Deploy Preview only (see "What was not run").

| AC | Test (file: name) | Result |
|---|---|---|
| AC-LAND-0.1 order | landing: "20 sections in PRD order" | P |
| AC-LAND-0.2, 0.3 | landing: "one h1, no skipped levels, landmarks, skip link first" | P |
| AC-LAND-0.4 | landing: "no dead or missing-route links" (every link resolves; external links `noopener noreferrer`) | P |
| AC-LAND-0.5 performance | none: needs a throttled run on a preview | M |
| AC-LAND-0.6, AC-A11Y-8 | landing: "no horizontal scroll and every control 24x24"; reflow: 320 px and 640 px landing, menu, dialog, Scorecard | P (F3 for enlarged text only) |
| AC-LAND-1 | landing: "header: links, Join free, sticky; menu is a dialog" | P desktop, **F1 mobile** |
| AC-LAND-2 | landing: "hero: validation announced, router state only"; "hero text" | P |
| AC-LAND-3 | landing: "CTAs go where they say"; "clinic date has no weekday and a SAMPLE label" | P |
| AC-LAND-4 | landing: "ticker read once, pause control"; "reduced motion: ticker static" | P |
| AC-LAND-5 | landing: "Make it make sense toggles with aria-expanded" | P |
| AC-LAND-6 | landing: "how it works: 3 ordered steps" | P (O3) |
| AC-LAND-7 | landing: "no inbox claim" (in the CTA test) and "carries the note" | P, **F7** |
| AC-LAND-8 | landing: "CTAs go where they say" (partner packages scroll); demo-dialog (Giver) | P |
| AC-LAND-9, AC-V3-2 | landing: "swipe cards: named region, Previous/Next, arrows, position" | P mobile, **F5 desktop** |
| AC-LAND-10 | landing: "Path: tabs with arrow keys, aria-selected" | P |
| AC-LAND-11, 12, 13 | landing: "SAMPLE labels sit in the same card" (person, quote, figures, 4 stories, 6 logos) | P |
| AC-LAND-14 | landing: "pricing: switch announces, prices change, no popularity badge" | P |
| AC-LAND-15 | landing: "calculator labelled inputs, total updates"; "invalid entry flagged invalid" | P; **F2** (error text) |
| AC-LAND-16 | landing: heading order and axe; drop cap not separately tested | P (axe) |
| AC-LAND-17 | landing: "FAQ: nine details, funding question starts with No, never-pay line" | P |
| AC-LAND-18 | landing: "partners: packages labelled illustrative" | P (**F9** with flag off) |
| AC-LAND-19, 20 | landing: "Join bar", "footer newsletter"; demo-dialog: "footer links open the dialog" | P |
| AC-SC-1 | scorecard: "intro" | P |
| AC-SC-2.1, 2.2 | scorecard: "critical journey" (progressbar value), "tap advances ONCE", "timing 250 ms and reduced motion", "touch tap" | P |
| AC-SC-2.3 (as ruled) | keyboard: "Space and arrows select WITHOUT advancing; Enter advances"; "Next with no answer" | P |
| AC-SC-2.4, 2.5 | scorecard: "Back keeps the earlier answer" | P |
| AC-SC-2.7, 2.8 | scorecard: "answers and order", "no race question" | P |
| AC-SC-3 | scorecard: "email step", "empty name and email", "county optional" | P (O4) |
| AC-SC-4 | scorecard: "critical journey" (greeting, score, stage, 3 fixes, plan, demo note, Retake, focus on h1), "Retake", "free matches opens the dialog" | P |
| AC-SC-5 | scorecard: worked examples all-zero, all-max, tie, "Prefer not to say" (plus Vitest 51/51 for the formula, boundaries, all rows) | P |
| AC-SC-6 | failures: 503, 500, 429, abort, real offline, auto-retry once, 403/413/415 no loop, 400, timeout, server score wins | P |
| AC-SC-6.5 | scorecard: "reload mid-quiz restarts"; security: "nothing in storage" | P |
| AC-SC-7 | landing: "reduced motion"; scorecard: "reduced motion advances at once" | P |
| AC-FN-1 to 9 | security: "real handler through the wire" (403, 400, 415, 413, tampered score, name and email ignored); scorecard: stored record has exactly 8 fields; "logged only function name, request ID, status"; plus Vitest `tests/function` 22 | P |
| AC-FN-10, 11, 12 | Vitest (`tests/function`, `tests/unit`) | P |
| AC-PWA-1 | pwa: "manifest has the required members"; "start_url is /" | P, **F8** |
| AC-PWA-2 | pwa: "iOS install meta" (viewport-fit, 180 px icon, safe-area CSS) | P |
| AC-PWA-3 | pwa: "a worker registers for scope / and reaches activated" | P |
| AC-PWA-4 | pwa: "offline after one visit: / and /scorecard" (fonts load from cache), "deep link" | P |
| AC-PWA-5 | pwa: "worker never answers /api/*"; security: "never in a cache" | P |
| AC-PWA-6 | failures: "really offline" and "route abort"; pwa: offline quiz ends in the offline message | P |
| AC-PWA-7 | pwa: "a new deploy waits, toast, no interruption, Refresh swaps, old caches removed" | P |
| AC-PWA-8 | security: "headers", "SPA fallback does not shadow /api/* or /.netlify/*" | P |
| AC-GLASS-1, 3, 4, 6 | landing: backdrop-filter only on header, bar, dialogs; `prefers-contrast: more`; `data-surfaces="solid"`; square corners, no shadow | P |
| AC-GLASS-2 (no `backdrop-filter`) | not tested: Chromium supports it; the solid fallback is exercised through the two solid modes above | M |
| AC-GLASS-5 worst-case contrast | axe contrast on the surfaces in each state passes; the full over-content table is a manual pass | M |
| AC-V3-1 | landing: "no Taupe label on Blush sections" (plus axe contrast) | P |
| AC-V3-3 | landing: "stories slider: dots 24x24 with names, no auto-advance in 4.5 s, dot click works, position announced"; reflow: target size; axe on story 4 | P |
| AC-V3-4 | landing: "type size: body 17 px, labels at least 12 px" | P (**F3** at 200% on a phone) |
| AC-V3-5, 6 | landing: "banned phrases absent" ("real money moved", Most chosen, Most popular, Best value) | P |
| AC-V3-7 | landing: "every stat shows a source link (new tab) and a verified date" and dropped records never render | P |
| AC-V3-8 | landing: "fonts self-hosted, same-origin only, Playfair italic loaded"; security: "every request same-origin" | P |
| AC-HARD-1 | landing: "no promised funding" | P |
| AC-HARD-2 | landing: "SAMPLE labels in the same card"; "not hidden from screen readers"; demo-mode (flag off) | P on; **F9** off |
| AC-HARD-3 | no counter rendered (checked by the same SAMPLE test and the banned-phrase scan) | P |
| AC-HARD-4 | landing and scorecard: no race field, option or copy; FAQ says no program is restricted by race | P |
| AC-HARD-5 | landing: stats test | P |
| AC-HARD-6, 6b | landing: banned phrases, first/only allow-list, false-urgency and removed claims | P (O1, O2) |
| AC-HARD-7 | demo-dialog: no payment origin, no card field; landing: "charged" only as "Nothing is charged" | P |
| AC-HARD-8 | landing: no "SMAKK" or "Solopreneur Studio" | P |
| AC-HARD-9 | landing: no pay-to-apply, no SBA start-up grant claim, FAQ "never pay to apply" | P |
| AC-HARD-10 | landing: no link to a missing route; scorecard: inline privacy line; no race, DOB or account field | P |
| AC-PAY-1 | demo-dialog: all 12 openers | P; **F6** (title) |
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
| AC-A11Y-7 | failures: save-status is `role=status` polite; calculator and pricing live regions asserted | P |
| AC-A11Y-8, 11 | reflow: 320 px, 200% zoom, text spacing 1.4.12 | P (**F3** text-only) |
| AC-A11Y-9 | no help or contact link exists in v1 | n/a |
| AC-A11Y-10 | axe with reduced motion, `contrast: more`, dark OS; forced-colors structural check | P |
| AC-A11Y-12 | scorecard: "document title updates on each step"; `lang="en"` | P |
| AC-SEC-1, 2, 3 | `npm run build` runs the scan (OK); `node --test scripts/scan-bundle-secrets.test.mjs` is security's; security: "dist/ holds no secret patterns and no VITE_ variable other than VITE_DEMO_MODE" | P |
| AC-SEC-4 | security: header test (CSP directives, HSTS, nosniff, `/sw.js` no-cache, `/assets/*` immutable, no inline script or style); "0 CSP violations" with a detector self-test | P |
| AC-SEC-5, 6 | `.gitignore` covered by security review; landing: no `img` in the Giver section | P |

### axe states (AC-A11Y-1), mobile and desktop, 0 violations each

Tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`; no `exclude()` and no `disableRules()`. Each scan waits for fonts and finite animations first, because axe measures colour at that instant (a half-faded dialog gave false contrast results in an early draft).

Landing at rest, mobile menu open (mobile only), paid dialog open, FAQ expanded, "Make it make sense" expanded, Path stage 4, pricing annual, calculator changed with assumptions open, swipe cards on card 3, stories on story 4, ticker paused, hero email error, newsletter email error, Join bar showing. Scorecard intro, all 8 questions, the "choose an answer" error, email step at rest, email step with errors, results (known answers), results for all-max and all-zero, results plus the dialog, results with the offline message and after recovery, results after a 503. Variants: landing, dialog and Scorecard intro under reduced motion, `prefers-contrast: more` and a dark OS preference.

The calculator's invalid state (F2) is not an axe finding: axe cannot know an error should have text.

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
