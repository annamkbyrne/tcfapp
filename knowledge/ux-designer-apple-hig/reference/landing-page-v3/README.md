# Landing page V3 (reference design)

**What this is:** the V3 Fanm landing page that the user added on 2026-12-11. It is the page PRD Part VII calls the source of truth ("V3 Website, Scorecard Screen & Current Design"): its 20 sections, palette, fonts and copy match PRD Part VII §1–2. Treat it as **the current design to start from**. Part VII still wins on any conflict, and the open issues below are not yet fixed.

| File | What it is |
|---|---|
| `landing-page-v3.html` | The original file, unchanged (714 KB). It is a self-unpacking bundle: most of its size is embedded fonts, and the page is built by its script at load time. Don't read it as text; open it in a browser |
| `screenshots/desktop-01.jpg` … `desktop-07.jpg` | The full desktop page at 1440px wide (scaled to 50%), top to bottom |
| `screenshots/mobile-first-screen.jpg`, `mobile-scrolled.jpg` | 390 × 844, first screen and after scrolling (sticky header plus the sticky "Join free" bar) |
| This README | What's on the page, the tokens it uses, and what the checks found |

The screenshots were taken with `reducedMotion: 'reduce'`. Without it, sections fade in only when scrolled into view, so a full-page capture taken without scrolling shows blank areas. With reduced motion on, every heading and paragraph is visible (0 hidden text blocks).

To view it:
```bash
npx playwright open knowledge/<agent>/reference/landing-page-v3/landing-page-v3.html
```
Opening it straight in a browser also works.

## Sections, in order (as rendered)
1. Sticky header
2. Hero on Cocoa: FANM wordmark, "Everything you need to get funded. *in one place. period.*", email field and **Get my free matches →**
3. At a glance (Blush): 27 opportunities (SAMPLE count), next clinic, Scorecard
4. Ticker (Forest)
5. "Forty-one tabs. Zero next steps." (Ink), with stats 1/6, $1.5–5K and 3.1%
6. How it works, steps 01–03
7. Scorecard band (Terracotta)
8. Which one are you? Builder, Giver, Sponsor
9. What you get: six swipe cards I–VI
10. The Fanm Path: tappable stages I–V
11. Founding Giver spotlight (Oxblood, SAMPLE)
12. Results (SAMPLE, illustrative) with a 4-story slider
13. Partners: fictional SAMPLE logos
14. Pricing: Free $0 / Member $29 / Circle $149, the "Funding-Ready in 90 Days" founding offer, and Gift a seat
15. Calculator
16. Why we built Fanm: the letter
17. FAQ: 9 questions, built with `<details>`
18. Partners & investors, with sponsor packages
19. Closing CTA (Forest)
20. Footer and newsletter

## Tokens measured from the rendered page
- **Colours:** exactly the Part VII palette. Paper `#F4EEE4`, Ink `#161412`, Terracotta `#B5552F`, Forest `#1E3A2B`, Bone `#E8DFD0`, Blush `#E9C6B1`, Oxblood `#7A2E2A`, Cocoa `#4A2C22`, Taupe `#5E574F`, Tonal green `#2D5641`, Ochre `#C8913A`. Text also uses `#4A4540`, `#BDB2A4` (on Ink, 8.81:1) and `#3A332E`.
- **Fonts:** Jost (269 text elements), DM Mono (69), Playfair Display (45) and Bodoni Moda (30: wordmark, numerals, drop cap). This matches Part VII. Bodoni Moda is never used for headings or body.
- **Style:** square corners, 1px rules, no shadows, and **no `backdrop-filter` anywhere**. V3 is flat, not glass.
- `<html lang="en">`. Headings run H1 → H2/H3 in order. Every `<img>` has `alt`. FAQ answers use native `<details>`.

## What the checks found (run 2026-12-11)
- **axe-core 4.14.1, WCAG 2.0/2.1/2.2 A and AA, at 1440px and 390px:** the same 3 rules fail at both widths.
  1. `color-contrast`: the label "GRANTS, LOANS & PROGRAMS · VERIFIED · SAMPLE COUNT" is Taupe on Blush at 10px, **4.46:1**, and needs 4.5. Part VII says Taupe passes on Paper and Bone, which is true (6.16 and 5.38), but not on Blush. Oxblood on Blush (5.85:1) or Ink on Blush (11.53:1) both pass. axe also flags the footer FANM watermark (Tonal green on Forest, 1.48:1), but it is `aria-hidden` decoration, which WCAG exempts.
  2. `scrollable-region-focusable`: the "What you get" swipe row (`.snap`) can't be reached or scrolled by keyboard. It needs `tabindex="0"`, an accessible name, and visible focus, or previous and next buttons.
  3. `target-size` (WCAG 2.5.8): the results slider dots are **12 × 12 px**. They need at least 24 × 24, or enough spacing.
- **Small text:** at 390px, about 180 text elements are under 17px, down to 9–11px DM Mono and Jost labels. Part VII says body text is 17px. Labels at 9–10px are below even the PRD's 12px "Body XSmall" and are hard to read on a phone.
- **Fonts offline:** the bundle is missing two Playfair Display files, which it fetches from fonts.gstatic.com at runtime. Offline, those italics fall back. The PRD says fonts are self-hosted.
- **Motion:** honours `prefers-reduced-motion`.
- **Mobile:** no horizontal overflow at 390px.

## Copy and PRD hard-rule notes (for the copywriter and product-lead, via the orchestrator)
- The results section heading "Real founders. *real money moved.*" sits over figures labelled "SAMPLE stories & figures · illustrative". The SAMPLE label is there, but the heading says "real". Under the FTC's "net impression" test (`knowledge/copywriter/docs/03-ftc-advertising-claims.md`), the heading should not claim what the figures don't show.
- The "Most chosen" badge on Member is a factual claim. It needs data before launch, or a SAMPLE label in the demo.
- The stats in section 5 show "SOURCE — BROOKINGS" and "SOURCE — MARKET RATES" but no link and no verified date. "Market rates" is not a citable source. PRD: every stat has a source and a verified date (see `knowledge/content-curator/examples/02-stat-record`).
- The rest is in line with the PRD: no first/only claims; the FAQ says plainly that Fanm doesn't guarantee funding; "No program here is restricted by race"; and fictional logos and people are labelled.

## How Wren should use this
- **Decision (user, 2026-12-11): glass where it makes sense.** That means controls that float over scrolling content: the sticky header and "Join free" bar, the tab bar, sheets and dialogs, menus and toasts. Sections and cards stay solid. Glass never changes the flow: same order, focus and targets, and the sticky bars must never cover the focused element (WCAG 2.4.11).
- This is the funnel the app has to continue: hero email → **Get my free matches**, Scorecard band → **Get my free score** (`/scorecard`), and the Builder, Giver and Sponsor paths. Keep CTA wording consistent with these first-person labels (Part VII copy rules).
- Interaction fixes to specify:
  - a keyboard path for the swipe cards (see `../../docs/05-hig-accessibility-for-flows.md`)
  - 24 × 24 minimum targets for the slider dots (44 × 44 for primary touch targets)
  - keep what already works: the Path stages (`role="group"` of `<button aria-pressed>`) and the monthly/annual switch (two `<button aria-pressed>`) are already accessible toggle buttons; reuse that pattern in the app
  - check that the sticky "Join free" bar never covers the focused element (WCAG 2.4.11)
- The in-app tabs proposed in `../../docs/01-hig-tab-bars.md` (Matches, Funding, Path, Ask, Profile) use the same plain words as V3 ("Monday Matches", "Fanm Path", "Ask & Give").
