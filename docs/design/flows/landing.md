# Landing page (`/`): interaction spec

Owner: Wren (`ux-designer-apple-hig`). Written 2026-12-11. Source: PRD Part VII §2 (20 sections, in order), V3 reference (`knowledge/ux-designer-apple-hig/reference/landing-page-v3/`), `docs/plan/v1-plan.md` Decisions 3, 5, 6 and 8.
Targets: WCAG 2.2 AA, 44x44 CSS px touch targets (never under 24x24), 200% text, 320 px reflow, reduced motion, one hand on a phone.

**Words and looks.** Copy keys below are proposed names under `landing.*`, `common.*` in `src/lib/copy/`. `copywriter` owns the final strings and keys, so `frontend-builder` should reference whatever keys exist and tell the orchestrator about any mismatch. Colours, glass and type come from Sable's `docs/design/visual/v1.md`. This file defines behaviour only.

## 0. Rules that apply to the whole page

| Topic | Rule |
|---|---|
| Landmarks | `<header>`, `<nav aria-label="Main">`, `<main id="main">` (sections 2 to 19), `<footer>` (section 20). One `<h1>` (the hero headline). Each later section has an `<h2>` and is `aria-labelledby` its heading. |
| Skip link | First focusable element: "Skip to main content" (`common.skipToMain`), visible on focus, targets `#main`. |
| Scroll padding | `html { scroll-padding-top: calc(var(--header-h) + 8px); scroll-padding-bottom: calc(var(--join-bar-h) + env(safe-area-inset-bottom) + 8px); }`. This is the WCAG 2.4.11 guarantee for every sticky bar. Builder sets `--header-h` and `--join-bar-h` from the real bar heights (use a `ResizeObserver`, so 200% text still works). |
| Targets | Every button, link-as-button, tab, dot and toggle is at least 44x44 CSS px (the dots are the one exception, see 4.6). 8 px minimum gap between neighbours. |
| Focus ring | 2 px Terracotta, 3 px offset (design system). On Terracotta, Forest, Ink and Oxblood sections the ring flips to Paper so it keeps 3:1. Sable confirms the pair. |
| Hover | Hover never reveals anything that focus does not. No hover-only content. |
| In-page links | "See how it works" and the nav links scroll to a section, move focus to that section's `<h2>` (`tabindex="-1"`) and update the URL hash. Reduced motion: jump, no smooth scroll. |
| Standalone mode | When `display-mode: standalone`, there is no browser back. `/scorecard` has its own Close control (see `scorecard.md`). Links that leave the app (Pexels credit, sources) open in the system browser with `target="_blank" rel="noopener"` and the label ends with "(opens in browser)" for screen readers via visually hidden text. |
| Offline | The page is precached. Nothing on `/` needs the network except the newsletter and the hero email (4.1), which are demo-only in v1 (no network call). So nothing on `/` can fail on a lost connection. |
| SAMPLE | Every invented person, number, quote, logo, date or count carries a visible text "SAMPLE" label next to it. The label is real text (not an image, not `aria-hidden`), so screen readers read it. |
| Stats | Every stat renders its source as a link plus "Verified 11 December 2026" style date, from `content/stats.json`. Stats marked `status: drop` are not rendered. See 4.5. |
| Reduced motion | `prefers-reduced-motion: reduce` means: ticker stopped, reveal-on-scroll fades removed (content is visible from the start), count-ups show the final number, slider transitions are instant, no parallax. No flash over 3 per second anywhere. |
| Live regions | One polite region (`<div role="status" aria-live="polite" class="sr-only" id="live">`) at the end of `<body>`, shared by the page. One assertive use only: none. Never move focus into a live region. |

## 1. Sticky header and mobile menu (section 1)

**Job:** let her reach any part of the page and the one primary action ("Join free").

### Anatomy
- Left: FANM wordmark link to `/` (accessible name "The Fanm Collective, home").
- Desktop (at or above 1024 px): links How it works, What you get, Pricing, FAQ, Partners, then **Join free**.
- Below 1024 px: the links collapse into a **Menu** button (visible text "Menu", not an icon alone) at the trailing edge. **Join free** stays visible in the header only at 768 px and above. Under 768 px it lives in the sticky bar (section 2 below) and in the menu.
- Glass: header floats over content (Decision 5). All text meets 4.5:1 over the worst case, solid fallback applies (Sable).

### Menu button and panel
| Aspect | Behaviour |
|---|---|
| Button | `<button aria-expanded="false" aria-controls="menu-panel">Menu</button>`. On open it becomes `aria-expanded="true"` and its text changes to "Close". |
| Panel | A native `<dialog id="menu-panel" aria-label="Main menu">` opened with `showModal()`, full width below the header, so focus trap, Escape, inert background and top layer come for free. It is a nav, not a form, so it has no Cancel/Done pair; it has one visible **Close** button as the first control. |
| Contents, in focus order | Close, How it works, What you get, Pricing, FAQ, Partners, **Join free** (the one prominent button, last). |
| Open | Focus moves to the Close button. Background page is inert. Body scroll locked. Live region says nothing (the dialog name is announced). |
| Close paths | Close button; Escape; tapping the scrim; tapping any nav link (scrolls to the section and closes); resizing to at or above 1024 px (closes quietly). Swiping down is not required, nothing depends on a gesture. |
| Return focus | After Close, Escape or scrim: focus returns to the Menu button. After choosing a link: focus goes to that section's `<h2>`, not back to the button. |
| Focus trap | Tab from last control wraps to Close; Shift+Tab from Close wraps to Join free. |
| 200% text | Panel scrolls inside itself (`max-height: calc(100dvh - var(--header-h))`, `overflow: auto`). Nothing is clipped. |
| Reduced motion | No slide; a 100 ms fade or none. |
| States | Default, focus, pressed, open. No loading/error/empty/offline states exist for this control. |

## 2. Mobile sticky "Join free" bar (section 20, shown on mobile)

**Job:** one thumb-reachable way to join from anywhere. Visible under 768 px only.

| Aspect | Behaviour |
|---|---|
| When it appears | After the hero's own email button has scrolled out of view (IntersectionObserver on the hero form). Not on first paint. It hides again when the hero form or the closing CTA (section 19) is in view, so two copies of the same button are never on screen together. |
| Where | Fixed to the bottom, above `env(safe-area-inset-bottom)`, full width with 16 px side padding, one button: **Join free** (`landing.joinBar.cta`). Glass with solid fallback (Decision 5). |
| What it does | Same as every "Join free": scrolls to and focuses the hero email field (see 4.1). It does not open a new page. |
| Never hides focus (WCAG 2.4.11) | Three layers. (1) `scroll-padding-bottom` as in section 0, so keyboard focus scrolls clear of the bar. (2) `main` gets `padding-bottom: calc(var(--join-bar-h) + env(safe-area-inset-bottom))` so the footer's last link can scroll above the bar. (3) When the on-screen keyboard is open (`visualViewport` shrinks by more than 150 px) the bar hides, so it never sits on top of a field being typed in. |
| Dialogs | While any dialog is open the bar is inert and hidden behind the scrim (top layer handles it). |
| Reduced motion | Appears by fading (100 ms) or just appears. No slide-up. |
| Focus order | The bar is last in the DOM, after the footer, so Tab reaches it after all page content. It is not first. A screen-reader user finds it as a `<aside aria-label="Join free">` landmark, or by Tab at the end. |
| Install prompts | Never show an install sheet over this bar. Install UX is outside v1's page scope (`pwa-install-ux` flow comes with the PWA task). |
| 200% text | Bar height grows with text; `--join-bar-h` follows via `ResizeObserver`. |

## 3. Hero email field (section 2) and "Join free" destinations

**Job:** one field, one button, **Get my free matches →**.

v1 has no sign-up backend and no email is sent (plan Decision 1). So the hero form must not pretend to subscribe someone.

| Step | Behaviour |
|---|---|
| Default | Label "Your email" (visible, `<label for>`), `type="email" autocomplete="email" inputmode="email"`, button **Get my free matches →**. The button is **always enabled** (an enabled button that explains is kinder than a dead one). |
| Submit with a bad or empty email | Inline error under the field, text first, icon second: "That email is missing an @. Mind checking it?" (`landing.hero.errorEmail`). `aria-invalid="true"`, `aria-describedby` points at the error. Focus stays in (or returns to) the field. Error is announced because focus is on the field and the description is read. Validate on blur and on submit, never per keystroke. |
| Submit with a valid email | v1 demo: open the **demo dialog** (section 4.8) with the demo message. Nothing is stored or sent, so the email is not kept. Do not carry the email anywhere. |
| Offline | Same as above. No network call exists. |

All other "Join free" and "Get my free matches" buttons (header, bar, section 8 Builder, section 9, section 16, section 19) scroll to and focus the hero field. Each says in its accessible name where it goes only when that is not obvious from the label. For the Giver and Sponsor buttons ("Become a founding Giver", "See partner packages") open the demo dialog with its own line (`landing.demo.giver`, `landing.demo.sponsor`). They are not links to pages that do not exist.

**Scorecard entry points** ("Get my free score", "Take the free Funding-Ready Scorecard") are real links to `/scorecard` (`<a href="/scorecard">` styled as a button, so they work with no JavaScript and open in a new tab if she wants).

## 4. Interactive parts, in page order

### 4.1 At a glance (section 3)
- Three panels. The "27" is labelled **SAMPLE count** in text. The clinic date is labelled **SAMPLE date**. "Save my seat" opens the demo dialog (4.8).
- Focus order: panel 1 text (not focusable), "Save my seat", "Take the free Funding-Ready Scorecard", "See how it works".
- **Take the free Funding-Ready Scorecard** is the single prominent button of this section; the other two are plain.
- Label contrast fix from V3: use Oxblood or Ink on Blush, never Taupe. Builder follows Sable's pairs.

### 4.2 Ticker (section 4)
- Decorative marquee of counties and funding types. The same words exist as a real list elsewhere (sections 2 and 6), so the ticker is `aria-hidden="true"`.
- It moves for more than 5 s, so it needs a pause control (WCAG 2.2.2). Provide a **Pause** button (`aria-pressed`, text "Pause" / "Play", 44x44) at the start of the band. It is the only focusable thing in the band.
- Reduced motion: no animation. The ticker shows as a static, wrapped line. The Pause button is not rendered in that case.
- Pause state is kept in memory only, not stored.

### 4.3 "Make it make sense" toggle (section 5)
- A disclosure: `<button aria-expanded="false" aria-controls="monday-card">Make it make sense</button>` that reveals the Monday Matches card (`id="monday-card"`).
- **One main job:** show the calm "after" picture. Toggle label stays the same; state is conveyed by `aria-expanded` and by a chevron that rotates (decorative `aria-hidden`).
- Keyboard: Enter or Space toggles. Focus stays on the button. The revealed card is not focus-moved into; it follows the button in DOM order, so the next Tab enters it.
- Announcement: none extra. `aria-expanded` is announced by the screen reader. (Do not add a live region; it would double-speak.)
- The card is hidden with `hidden` (not just visually) when collapsed, so it is not read or tabbed to while closed.
- Reduced motion: height animation replaced with an instant show. Nothing else moves.
- Pile of dead links (the "41 tabs" art) is `aria-hidden` decoration with one text alternative sentence next to it (`landing.sound.pileAlt`).

### 4.4 Section 5 stats
- Each stat is a `<figure>`: big number, claim sentence, then a `<figcaption>` with "Source: [name]" as a link and "Verified [date]". Rendered from `content/stats.json` by id (`founders-one-in-six`, `grant-size-range`, `black-women-vc-share`). A stat with `status: drop` is not rendered and leaves no empty gap.
- Link opens in a new tab, `rel="noopener"`, with the hidden "(opens in a new tab)" text. In standalone mode it opens in the system browser.
- Never show a stat with no link or no date. If the data file is missing a field, the builder skips that stat and logs a build-time warning. It never shows a placeholder.

### 4.5 Swipe cards, "What you get" (section 9)
**Job:** let her browse six benefits. Swiping is a convenience, never the only way.

| Aspect | Behaviour |
|---|---|
| Structure | A region: `<section aria-roledescription="carousel" aria-label="What you get">` containing a scroll track `<ul role="list" tabindex="0" aria-label="What you get, six cards. Use the Previous and Next buttons or the arrow keys.">`. Each card is an `<li>` with `aria-label="Card 3 of 6: The Fanm Path"` (via heading + visually hidden position text). |
| Buttons | **Previous** and **Next** buttons (text with a chevron, visible, 44x44 minimum) sit **below** the track (thumb zone) and are in the DOM after it. Previous is `aria-disabled="true"` on card 1 and Next on card 6, never removed, never `disabled` (so focus is not lost when the user reaches an end). |
| Position | Visible "3 of 6" text between the buttons. It is a polite live region (`role="status"`) so the screen reader hears "3 of 6" after each press. |
| Keyboard | The track is focusable (`tabindex="0"`, visible focus ring). Left and Right arrows move one card. Home and End go to card 1 and card 6. Tab leaves the track to the Previous button. Swiping with a finger, trackpad or mouse drag also works (CSS `scroll-snap`), but nothing requires it (WCAG 2.5.7). |
| Focus visibility | When a card scrolls into view by button or arrow key, the track uses `scroll-padding-inline` so the card is fully visible, and the sticky bars are never over it. |
| Cards with links | If a card contains a link or button, only the visible card's controls are tabbable; off-screen cards get `inert`. Whichever card is current is not `inert`. This avoids tabbing to something that is out of sight. |
| Empty / error | None. Static content. |
| Reduced motion | Scrolling between cards is instant (`scroll-behavior: auto`). No parallax or tilt. |
| 200% text | Cards grow in height; the track never clips text (`align-items: stretch`). At 320 px a card is 85% of the width so the next card peeks. |
| Primary action | **Get my free matches →** follows the carousel; Previous and Next are plain buttons. |

### 4.6 The Fanm Path stages (section 10)
V3 already uses a `role="group"` of `<button aria-pressed>`; v1 changes to **tabs** because exactly one stage's checklist shows at a time and arrow keys help.

| Aspect | Behaviour |
|---|---|
| Pattern | WAI-ARIA tabs: `<div role="tablist" aria-label="The Fanm Path, five stages">` with five `role="tab"` buttons labelled "I. Idea", "II. Launch", "III. Loan-ready", "IV. Funded", "V. Scale", and one `role="tabpanel"` below. |
| Selection | Selecting a tab shows its panel. Automatic activation on arrow keys is fine because panels are static text (no network). Tap and Enter or Space also select. |
| Keyboard | Roving tabindex: only the selected tab is in the Tab order. Left and Right move and select; Home and End jump to the first and last. Tab from the tablist moves to the panel (the panel has `tabindex="0"` if it has no focusable content). |
| Default | Stage I selected on load. (Not the Scorecard result: `/` does not know her score.) |
| Targets | Each tab 44 px tall; at 320 px the list scrolls sideways inside a labelled, focusable tab strip, and the selected tab scrolls into view. The five tabs never wrap into an unreadable stack. |
| Announcement | The screen reader announces "tab, 2 of 5, selected" natively. No extra live region. |
| Content rules | The Funded panel includes the crowdfunding line from PRD. No guarantee words anywhere ("will get funded"). |
| Contrast | Black headings on Blush, as the PRD says. Label text on Blush uses Oxblood or Ink (V3 fix). |
| Reduced motion | Panel swap is instant or a 100 ms fade. |

### 4.7 Stories slider (section 12)
SAMPLE content: four invented stories (Keisha, Marisol, Dominique, Ayana) plus the figures row. Everything is labelled SAMPLE in text. The heading must not say "real" (plan Decision 3): the copywriter's replacement heading is `landing.results.heading`.

| Aspect | Behaviour |
|---|---|
| Structure | `<section aria-roledescription="carousel" aria-label="Sample stories">`. A visible line "SAMPLE stories & figures · illustrative" is part of the heading group and is not hidden. Each slide is `role="group" aria-roledescription="slide" aria-label="2 of 4"`. |
| Auto-advance | **None.** No auto-play at all, so no pause control is needed for the slides. (A pause control for something that never moves would be noise.) |
| Controls | **Previous** and **Next** text buttons (44x44) and dots. Previous and Next use `aria-disabled` at the ends, as in 4.5. |
| Dots | A row of buttons in `role="group" aria-label="Choose a story"`. Each dot is a `<button aria-label="Story 2, Dominique, SAMPLE" aria-current="true|false">`. **The tappable area is 44x44 CSS px**; the visible dot may be smaller and centred inside it. At the very least, every dot's hit box is 24x24 with 8 px spacing (WCAG 2.5.8). V3's 12x12 dots were the failure. The current dot is shown with a filled shape and a ring (shape, not colour alone). |
| Position text | Visible "Story 2 of 4" and a polite live region sentence: "Story 2 of 4: Dominique, SAMPLE". Announce after the change, once, only when the change came from a control (not on first load). |
| Keyboard | Left and Right arrows on the slider track (focusable, named) move one slide. Tab order: track, Previous, dots (each a separate tab stop; they are few), Next. |
| Touch | Swipe works but is optional. |
| Off-screen slides | `inert`, as 4.5. |
| Reduced motion | Slides cross-fade (150 ms) or switch instantly; no slide. |

### 4.8 Demo dialog (every paid or "not built yet" button)
Used by: **Save my seat**, **Become a founding Giver**, **See partner packages**, every pricing button (4.9), **Gift a seat**, the newsletter form, the hero email form, partner "Get in touch".

Why a dialog and not inline text: the button is often far from where inline text would land, and a toast would vanish before she can read it. A small modal keeps her place and returns focus. It is also one component for all.

| Aspect | Behaviour |
|---|---|
| Element | Native `<dialog aria-labelledby="demo-title" aria-describedby="demo-body">` with `showModal()`. Pattern copied from `knowledge/ux-designer-apple-hig/examples/03-sheet-dialog/`, but as a centred panel on tablet and desktop and a bottom sheet on a phone. |
| Content | Title "This is a demo" (`common.demo.title`). Body: "Demo: reservations open soon. Nothing is charged or stored." (`common.demo.reserve`) or the variant keyed to the opener (`landing.demo.giver`, `landing.demo.sponsor`, `landing.demo.newsletter`, `landing.demo.clinic`). Hero email: "Demo: we don't keep your email or send anything." Exactly one **Got it** button. There is no Cancel/Done pair because there is nothing to cancel or save (one acknowledgement is enough; the close X is not added). |
| Focus | On open, focus goes to **Got it**. (This is the safe default because nothing here is destructive.) |
| Close | Got it; Escape; tapping the scrim. No swipe needed. |
| Return focus | To the button that opened it. If that button no longer exists, to the section's `<h2>`. |
| Announcement | The dialog title and body are read on open (native). Nothing extra. |
| Storage | Nothing is stored. Not the email, not the plan she picked. (The plan's Decision 6 default; a real Reserve form needs sign-off by `software-architect` and `security-engineer`. If that changes, `docs/design/flows/reserve.md` comes later.) |
| One at a time | If a dialog is open, the opener buttons are inert. No second dialog opens over it. |
| Reduced motion | Appears instantly, or a 100 ms fade. No rise. |
| 200% text | The dialog scrolls inside itself; **Got it** stays reachable (sticky at the bottom of the dialog, never covered by anything). |

### 4.9 Pricing (section 14)

**Monthly / annual switch**
- Keep V3's pattern: two `<button aria-pressed>` in a `role="group" aria-label="Billing period"`, labels "Monthly" and "Annual". Exactly one is pressed. (A two-option segmented control as toggle buttons is already accessible and easy to explain.)
- Default: Monthly pressed.
- Pressing a button updates the prices on the three cards and the founding-offer strip in place, with no page jump. Focus stays on the pressed button.
- Announcement: the polite live region says "Showing annual prices" or "Showing monthly prices" (`landing.pricing.liveAnnual`, `landing.pricing.liveMonthly`).
- Prices are plain text numbers (DM Mono), never an image. Format with `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })`.
- Each plan card is a `<article aria-labelledby>`. One prominent button per card? **No.** Only one prominent button in the whole section, so a busy person sees where to go: **Member** has the prominent (Terracotta) button; Free and Circle use plain buttons. The "Most chosen" badge is removed (plan Decision 3), so Member is not claimed to be anything. If the product-lead rules to keep it, it needs a visible "SAMPLE" label next to it.
- Every plan button opens the demo dialog 4.8 (`common.demo.reserve`), including **Gift a seat**. No money, no card fields, no stored choice.
- "Why $29" line is a text paragraph, not a tooltip. No hover-only help.

**Founding offer strip ("Funding-Ready in 90 Days")**
- Visible text only, plus the same demo button. The promise is checklist-based (copy from PRD); no outcome claims.

### 4.10 Calculator (section 15)
**Job:** show the cost of doing it alone, with her own numbers. No drag-only controls (WCAG 2.5.7).

| Aspect | Behaviour |
|---|---|
| Inputs | Each input is a **number field with a visible label** plus **minus and plus buttons** (44x44, `aria-label="Decrease hours per week"`) on either side. The number field is the main control; if the design also shows a slider, it is a bonus (`<input type="range">`, which already has keyboard arrow support) and it is linked to the same value. Typing, the buttons or the slider all change one value. |
| Number input details | `type="text" inputmode="numeric" pattern="[0-9]*"` (not `type="number"`, which has spinner and locale quirks), `autocomplete="off"`, a visible unit (hours, $) outside the field, a hint under the label with the allowed range ("0 to 40 hours"). |
| Steps | +/- change by a sensible step (1 hour, $50 or $100 for money). Holding a button is not required; each press is one step. Auto-repeat on hold is allowed but not needed. |
| Validation | On blur: clamp out-of-range numbers to the range and say so: "We set that to 40, the most we can calculate." (`landing.calc.clamped`). Non-numbers: "Numbers only, please." The field keeps what she typed until blur, so she is never fighting the input. Empty counts as 0 with the hint visible. |
| Result | A result panel `<div role="status" aria-live="polite" aria-atomic="true">`: "Doing it alone costs about $X a month. Fanm Member is $29." Updates debounced by 400 ms after the last change, so a screen reader is not spammed while she holds a button. |
| Result honesty | The calculator is an estimate, labelled "Estimate" in text. The grant-writing add-on line is $750 per application, as in the PRD, and labelled as optional. No promise of savings or funding. The numbers behind it are her own inputs and fixed assumptions listed under "How we worked this out" (a disclosure, same pattern as 4.3). |
| Annual toggle | The calculator follows the pricing switch state; if she changes one, the other updates, and it is announced once. |
| Empty | Opens with example defaults, clearly marked "Example numbers. Change them to yours." |
| Reduced motion | Result counts up only when motion is allowed; otherwise it shows the final number. |
| Focus order | Heading, input 1 (minus, field, plus), input 2 ..., result (not focusable), "Get my free matches". |

### 4.11 FAQ (section 17)
- Native `<details><summary>` for each of the nine questions, in the PRD order. Do not make it an accordion that closes others (people compare answers).
- `<summary>` is at least 44 px tall and shows a visible "+" / "−" marker that is `aria-hidden` (the browser announces expanded or collapsed).
- Enter and Space toggle. No custom keyboard code.
- Anchor links to a question: `#faq-guarantee` and the like. Opening the page with that hash opens that `<details>` (`open` set on load) and moves focus to its `<summary>`.
- Reduced motion: no height animation.
- "Does Fanm guarantee funding?" answer starts with "No." This copy is non-negotiable (PRD hard rule).
- Print or find-in-page: closed `<details>` content is still findable in Chromium (it auto-expands); fine.

### 4.12 Newsletter (section 20)
- One field, one button **Sign up for the newsletter**, same validation as the hero field (3). On valid input it opens the demo dialog with `landing.demo.newsletter`. Nothing stored.
- Label is visible text "Email for the newsletter".

### 4.13 Sections with no interaction beyond links
Sections 6, 7, 8, 11, 13, 16, 18, 19: static content, and links and buttons that follow the rules in section 3 (Join free, Giver, Sponsor, Scorecard link). Specific notes:
- **11 Founding Giver (SAMPLE):** photo has meaningful `alt` that says the person is a sample ("SAMPLE portrait of …"). Credit "Made by Pixels / Pexels" is a real link, text only.
- **13 Partners:** the six fictional logos are labelled with a visible "SAMPLE logos, fictional" line; each logo image has `alt="SAMPLE fictional partner: Meridian & Vale"`. If the copy says "logos", they are decorative inside a list, so a list with names is the accessible form.
- **18 Partners & investors:** market stats follow rules 4.4. A package table (Chapter, Cohort, Cohort + Match) is a real `<table>` with `<caption>` and header cells, so it reads in order. The 1:1 match line sits under the table.
- **19 Closing CTA:** one prominent **Join free** (scrolls to the hero field); the Giver button is plain. The tonal-green FANM watermark is `aria-hidden` decoration (exempt).
- **20 Footer:** links in a stable order that repeats on `/scorecard`'s footer if shown (WCAG 3.2.6 Consistent Help): Contact, FAQ, Privacy, then the newsletter. Help is always reachable from the same place.

## 5. Focus order (top to bottom)

1. Skip link
2. Wordmark, nav links (or Menu button), Join free (header)
3. Hero: email field, Get my free matches
4. At a glance: Save my seat, Scorecard link, See how it works
5. Ticker: Pause button (only if motion allowed)
6. Section 5: Make it make sense, stat source links
7. Section 7 Scorecard link
8. Section 8 three buttons
9. Section 9 card track, Previous, Next, Get my free matches
10. Section 10 selected path tab, then panel
11. Section 11 Giver link
12. Section 12 track, Previous, dots, Next
13. Pricing: switch (2), plan buttons, Gift a seat
14. Calculator
15. FAQ summaries
16. Section 18, 19 buttons
17. Footer links and newsletter
18. Mobile Join free bar (mobile only, last)

Visual order and DOM order match in every section (no CSS `order` that changes reading order).

## 6. Announcements (summary)

| Moment | Announced text (key) | How |
|---|---|---|
| Card changes (4.5) | "3 of 6" (`landing.cards.position`) | Polite live region |
| Story changes (4.7) | "Story 2 of 4: Dominique, SAMPLE" | Polite live region, only after a control press |
| Billing switch (4.9) | "Showing annual prices" | Polite live region |
| Calculator result (4.10) | "Doing it alone costs about ..." | `role="status"` on the result, debounced |
| Hero or newsletter error (3) | The error text | Linked by `aria-describedby`, focus on the field |
| Dialog opens (4.8, menu) | Title and body | Native dialog semantics |
| Menu, FAQ, Make it make sense | State | `aria-expanded` only; no live region |

## 7. States table (what each control has)

| Control | Default | Hover | Focus | Pressed | Disabled | Loading | Error | Empty | Offline |
|---|---|---|---|---|---|---|---|---|---|
| Menu button | yes | yes | ring | yes | n/a | n/a | n/a | n/a | same |
| Join bar | yes | n/a | ring | yes | n/a | n/a | n/a | n/a | same |
| Hero / newsletter form | yes | yes | ring | yes | never disabled | none (no network) | inline text | n/a | same |
| Card and story buttons | yes | yes | ring | yes | `aria-disabled` at the ends (dimmed, still focusable) | n/a | n/a | n/a | same |
| Path tab | yes | yes | ring | selected | n/a | n/a | n/a | n/a | same |
| Pricing switch | yes | yes | ring | pressed | n/a | n/a | n/a | n/a | same |
| Calculator | yes | yes | ring | yes | n/a | none | inline clamp or number message | example defaults | same |
| Demo dialog | n/a | n/a | ring | n/a | n/a | n/a | n/a | n/a | same |

Nothing on `/` shows a "You're offline" banner because nothing on `/` needs the network after install. If the service worker is offline and a link to `/scorecard` is followed, the Scorecard is precached too (see `scorecard.md`).

## 8. Acceptance (for `qa-engineer`)
1. Keyboard only: reach and operate the menu, both carousels, the Path tabs, the pricing switch, the calculator, every FAQ item and the demo dialog. Each opens, closes and returns focus as above.
2. With 200% text and a 320 px viewport, no content is clipped and no horizontal page scroll appears (the card and tab tracks scroll inside themselves).
3. With the mobile Join bar visible, tabbing through the page never leaves the focused element under the bar or the header (axe cannot check this; use a Playwright bounding-box check).
4. Every story dot hit box is at least 24x24 (target 44x44).
5. With `prefers-reduced-motion: reduce`: the ticker is static, no auto-advance exists, all reveals are visible.
6. Every SAMPLE item has the visible word SAMPLE. Every stat has a link and a date.
7. axe (wcag2a, wcag2aa, wcag21aa, wcag22aa) reports no violations with the menu open, the demo dialog open, every Path tab, each slider position and the FAQ open.

## 9. Things this spec asks other owners to settle
- `copywriter`: the keys and strings named above (`common.demo.*`, `landing.*`).
- `product-lead`: confirm the "Most chosen" removal, and that **Become a founding Giver** and **See partner packages** open the demo dialog in v1.
- `ui-designer-apple-liquid-glass`: focus-ring colour pair on dark sections; the dialog/bottom-sheet look; the dot's visual size inside its 44 px hit box.
