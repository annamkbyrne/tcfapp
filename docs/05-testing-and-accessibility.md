# 05 · Testing and accessibility

*Researched 2026-12-11 from W3C WAI, Playwright docs and the PRD's own checklist. Items marked **(verify)** weren't checked against a page in this session.*

## Target

- The PRD sets **WCAG 2.1 AA**. **We recommend WCAG 2.2 AA.** It was published as a W3C Recommendation on 5 Oct 2023 and adds 9 success criteria to 2.1, six of them at levels A or AA, several of which this app hits directly (below). Source: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- Lighthouse 90+ on mobile in every category (PRD). The landing page must load on a phone in under 3 s on venue Wi-Fi (PRD demo criterion).

## WCAG 2.2 additions that matter for Fanm

| SC (level) | Requirement (W3C wording, shortened) | Where it applies in Fanm |
|---|---|---|
| **2.4.11 Focus Not Obscured (Minimum) (AA)** | A focused component "is not entirely hidden due to author-created content" | The **sticky header** and the **mobile sticky "Join free" bar** can hide focused links. Add `scroll-padding-top` / `scroll-padding-bottom` equal to the bar heights. Test by tabbing the whole landing page on a 375 px viewport |
| **2.5.7 Dragging Movements (AA)** | Anything done by dragging also works with a single pointer without dragging | The **cost calculator** sliders (give each a number input or +/− buttons), the story slider and the swipe cards (add prev/next buttons) |
| **2.5.8 Target Size (Minimum) (AA)** | Targets are at least **24×24 CSS px** or have enough spacing | The PRD already asks for 44×44, which exceeds this. Watch small "×" close icons, footer links and Scorecard answer chips |
| **3.2.6 Consistent Help (A)** | Help mechanisms stay in the same relative place across pages | FAQ and contact links: keep their order the same in the footer of `/`, `/scorecard` and the app |
| **3.3.7 Redundant Entry (A)** | Don't make users re-enter information in the same process | Matches the PRD rule "results carry into onboarding so she never answers twice" (name, email, county from the Scorecard) |
| **3.3.8 Accessible Authentication (Minimum) (AA)** | No cognitive test to log in unless there is an alternative or mechanism (e.g. password managers, paste) | The **magic link** login meets it. The **Agent Console password** field must allow paste and autofill. No CAPTCHA |

The PRD's existing commitments stay: semantic landmarks, one H1, contrast of 4.5:1 for text and 3:1 for large text, a visible 2 px focus ring with a 3 px offset, WAI-ARIA patterns for toggles, accordions and dialogs, `aria-live="polite"` for calculator results, support for `prefers-reduced-motion`, a 17 px minimum body size, 200% text resize, and status never shown by color alone.

**Contrast rules in the palette** (PRD Part VII): Terracotta buttons use **white** text, because cream on Terracotta fails. No Ochre text on Forest. No Forest headings on Blush. Taupe `#5E574F` is the secondary text color that passes AA on Paper and Bone. The QA agent should compute every text/background pair used in components, not only the documented ones.

## Test pyramid

### 1. Unit tests (Vitest, **(verify)** current Vitest setup docs)

Pure logic first, because these rules must never drift:

- **Scorecard scoring** (`src/lib/scorecard.js`): points to score (`round(points/24*100)`), score to stage boundaries (24/25, 49/50, 74/75, 89/90), recommended plan, and **top-3 fixes**: lowest scores first, questions at full points skipped, ties broken in the order **2, 3, 1, 4, 6, 7, 8, 5**. "Prefer not to say" on Q8 = 1 point. Use table-driven tests with hand-checked cases, including all-max (no fixes) and all-zero.
- Calculator math (`GRANT_ADDON_FEE = 750`).
- Form validation messages ("That email is missing an @ — mind checking it?").
- **Agent Console server helpers:** the allow-list matcher (traversal `../`, `%2e%2e`, absolute paths, backslashes, case tricks like `NETLIFY.toml`, `.env.local`, deny-wins-over-allow), the model-ID allow-list, session expiry, the password-hash verify, and the budget counters.

### 2. Function tests (Node, with mocked fetch)

- Mock the Claude API and GitHub with recorded fixtures. **No real keys in CI.**
- Streaming: feed an SSE fixture (`message_start` … `content_block_delta` (text and `input_json_delta`) … `message_stop`, plus a `ping` and an `error`/`overloaded_error`) and assert the browser stream and the stored proposal.
- Approval: `pending → approving → committed`. Double approval returns 409 (conditional write). A stale `baseSha` returns `stale`. GitHub 409/422/403/429 are mapped to friendly errors. A denied path is rejected **at approval time even if it got into a stored proposal**.
- Auth: every console endpoint returns 401 without a session. POST with the wrong `Origin` returns 403. Login lockout works after 5 failures.
- Background job idempotency: invoking the runner twice for the same `jobId` processes it once.
- Run functions locally with the Netlify CLI (`netlify dev`) **(verify)** the current CLI command and flags.

### 3. End-to-end (Playwright)

- Projects for mobile emulation (an iPhone profile with WebKit and an Android profile with Chromium) plus desktop. Run against **Netlify Deploy Previews** for each PR.
- Critical path from the PRD: landing → **Get my free score** → 8 answers (tap auto-advances) → email step (button disabled until name and a valid email) → results (score, stage, 3 fixes, plan) → **Get my free matches** → onboarding.
- Every CTA routes correctly. Paid CTAs open the **Reserve** form. SAMPLE labels are visible with `VITE_DEMO_MODE=true` and absent when false.
- PWA: `manifest.webmanifest` loads and has the required members (name/short_name, 192 and 512 icons, start_url, display, no `prefer_related_applications: true`). The service worker registers. **Offline:** after one visit, `context.setOffline(true)` → reload → the cached shell, the current issue and the Path checklist still render **(verify)** Playwright's current service-worker and offline APIs.
- Console: log in, open an agent, send a message (mocked Claude), see the proposal diff, approve (mocked GitHub), see the commit SHA.

### 4. Automated accessibility (axe in Playwright)

From https://playwright.dev/docs/accessibility-testing:

```ts
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('landing has no detectable WCAG A/AA violations', async ({ page }) => {
  await page.goto('/');
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});
```

- Scan **each state**, not just the first paint: the open mobile menu, the FAQ expanded, the calculator changed, each Scorecard step, the results page, the Reserve dialog open, the Console chat and the proposal view. "Use Locators to interact with the page before invoking `analyze()`."
- Run in Day **and** Night editions (`prefers-color-scheme`) and with reduced motion on.
- Use a shared fixture (`makeAxeBuilder`) so the tags are the same everywhere. Use `exclude()`/`disableRules()` only with a linked issue, and prefer fingerprint snapshots over snapshotting the whole violations array.
- `wcag22aa` is an axe tag **(verify)** that the installed axe-core version supports it.
- Playwright says: "Automated accessibility tests can detect some common accessibility problems… many accessibility problems can only be discovered through manual testing."

### 5. Manual testing (required before the demo and before launch)

| Check | How |
|---|---|
| **Install on iPhone** | Safari → Share → Add to Home Screen. Launches standalone, the icon is correct, safe areas are right, and the install hint sheet appears only when not installed |
| **Install on Android** | Chrome on a Play-services phone: the install prompt or our Install button (after a tap and about 30 s), launches as a WebAPK |
| Offline | Airplane mode after one visit: the shell, the current issue and the Path checklist work, and live data shows "last updated" |
| Update | Deploy a change → the installed app shows "New version available" → refresh works |
| Screen readers | **VoiceOver on iOS and macOS, NVDA on Windows** (PRD). Landmarks, headings, Scorecard question and answer announcements, the progress bar, and results announced via a live region |
| Keyboard only | Desktop: full landing page, Scorecard, Reserve dialog (focus trapped and restored), Console approve flow |
| Zoom/resize | 200% text and 320 px reflow with no loss of content |
| Reduced motion | The ticker, reveals and transitions are off or replaced with fades |
| Lighthouse | Mobile, throttled: 90+ for Performance, Accessibility, Best Practices and SEO. Lighthouse's PWA audits changed in recent versions **(verify)** which install checks it still runs. Rely on the manual install tests above |
| Content | Every stat has a working source link and a verified date. No Solopreneur Studio or SMAKK material. Every sample item is labeled |

### 6. CI gate (GitHub Actions, suggested)

On every PR: lint → unit (Vitest) → build → Playwright and axe against the **Deploy Preview URL** → secret scan. The Agent Console's direct commits to `main` skip PR review, so **also run the same suite on `main`**. A red run should be visible in the Console next to the deployed commit. Agents can't edit `.github/workflows/` (deny-list, and the token has no Workflows permission), so they can't weaken the gate.

## Accessibility checklist the QA agent can own

- [ ] One H1 per page, no skipped heading levels, landmarks present
- [ ] All text and background pairs ≥ 4.5:1 (large text ≥ 3:1), checked in both themes
- [ ] Focus is visible and **not obscured by sticky bars** (2.4.11)
- [ ] Targets ≥ 24×24 px (2.5.8). The design system aims for 44×44
- [ ] No drag-only interactions (2.5.7)
- [ ] Help links stay in a consistent order (3.2.6)
- [ ] No re-entry of Scorecard data in onboarding (3.3.7)
- [ ] Login allows paste and password managers, with no puzzles (3.3.8)
- [ ] Live regions: calculator results, Scorecard results, chat messages and job progress (polite)
- [ ] Reduced motion and dark mode verified
- [ ] axe: 0 violations on all scanned states. Manual VoiceOver and NVDA passes recorded in `docs/qa/`
