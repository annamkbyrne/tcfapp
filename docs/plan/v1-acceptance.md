# v1 acceptance criteria (product-lead, Rose)

Owner: `product-lead`. Written 2026-12-11. Source of truth: PRD Part VII (§1 brand, §2 the 20 sections, §3 Scorecard) and Part V Decision #13 (questions and scoring). Where Part VII and an earlier Part conflict, Part VII wins. Architecture: `CLAUDE.md` (static PWA, Netlify Functions, Netlify Blobs, no other servers).

How to read this: each criterion has an ID (`AC-…`), a PRD anchor, and Given / When / Then in plain words. QA turns each ID into a Playwright, Vitest or function test and names the test after the ID. "Mobile" is 390px wide, "desktop" is 1440px. All copy is read from `src/lib/copy/`, so criteria quote copy only where the PRD fixes the words.

Definition of done for every criterion (from the `acceptance-criteria` skill): passes in Playwright on mobile and desktop (or Vitest for logic); axe shows 0 violations on the state; keyboard and screen-reader paths work; hard rules hold; copy lives in `src/lib/copy/`; no secret in the bundle; docs updated if behaviour changed.

---

## 0. Rulings (read these first)

### Ruling 1: Paid buttons (Decision 6)

**Part VII §5 says:** "No payments: paid buttons open a Reserve form." Part IV §0 says: "Paid CTAs open a 'Reserve your spot' form, not a checkout." Part VII wins, so a paid button must still open something called a Reserve step. It must not go to a checkout and must not take money.

**Ruling:** The orchestrator's default stands for v1, with one change of wording to honour Part VII. Every paid button opens a **"Reserve your spot" dialog** (a sheet on mobile) that holds **no input fields** and shows: "Demo: reservations open soon. Nothing is charged or stored." The dialog has a visible Close button. Nothing is sent to a Function and nothing is written to Blobs.

Why I won't ship a form that collects and then discards: a name-and-email form that silently throws the data away breaks trust, and a form that stores it needs a privacy decision Fanm hasn't made yet (the `privacy-data-minimisation` skill allows name, email and tier, but only with a stated reason and a deletion path).

**Settled (update, after SPEC.md §10.2):** `software-architect` ruled "no stored Reserve form in v1", and I agree. The dialog is message-only; AC-PAY-6 is withdrawn. A stored Reserve form is a v2 item that needs `software-architect` and `security-engineer` sign-off on the fields, consent line, retention and a deletion procedure.

**Still the user's to confirm (SPEC.md §12 item 3):** this departs from Part VII §5's build prompt ("paid buttons open a Reserve form"). I recommend confirming it. Build message-only meanwhile.

Which buttons are "paid" in v1: the Member, Circle and Founding-rate CTAs, "Claim a Founding Spot", "Gift a seat", and any partner-package button that implies a purchase. Free CTAs ("Join free", "Get my free matches", "Get my free score") are not paid and follow the "Join free" rule below: the hero's own button goes to `/scorecard`, and "Join free" and every other section-level "Get my free matches" scroll to the hero email field and focus it (AC-LAND-2, Wren §3). "Get my free score" goes to `/scorecard`.

### Ruling 2: The "Most chosen" badge

**Source:** Part IV §8 puts a `MOST CHOSEN` kicker on the Member tier. Part VII §2 row 14 does not mention it, and Part VII §1 says: "Every invented person, number, quote or logo carries a visible SAMPLE / illustrative / fictional label." The FTC guidance in `knowledge/product-lead/docs/02-ftc-advertising-claims.md` says a claim needs a reasonable basis before the ad runs. "Most chosen" is a factual claim about what members pick, and Fanm has no members or data yet.

**Ruling: remove it.** The v1 pricing section shows no popularity badge, no "most popular", no "best value" and no "recommended for most founders" text. A SAMPLE label on it is not enough: a label on an invented popularity claim still leaves a misleading net impression in a screenshot, and the demo has no reason to need it.

The Member tier may keep its visual emphasis (the 2px Terracotta top rule and the 8px lift from Part IV), because that is layout and claims nothing. If the founder wants a kicker, it may only state a fact Fanm can prove, for example "Founding rate". This ruling is within my scope (it narrows a claim; it doesn't change the product's promise), so no user decision is needed. I will mention it in the Handoff for the user's awareness.

Related, same family: I first let the hero microcopy "Founding rate: first 100 only" stand, but I now overrule that (Ruling B6): v1 has no way to count or enforce a limit, so the wording becomes "Founding rate for 100 early members", and the founder confirms the 100 cap is a real offer. Any "NN OF 100 SPOTS CLAIMED" counter (Part IV §8) must show SAMPLE in the demo and must never be faked in production. In v1 it is not built from live data, so either omit the counter or label it SAMPLE (AC-HARD-3).

### Other rulings made while writing

- **Demo flag (settled with the builder).** Demo mode stays on unless `VITE_DEMO_MODE` is exactly the string `"false"`. Unset, empty, `"true"` or any other value means demo on, so SAMPLE labels can't vanish by accident. When it is exactly `"false"`, the sections built on invented content (11, 12, 13, the "27" count and the clinic date) are hidden, so no invented item shows without its label. Tests cover both (AC-HARD-2).
- **Name and email in v1 (settled by SPEC.md §7.1).** The email step still asks for first name and email and enables its button only with both (Part VII §3), but they stay in React state. They are never sent to the Function and never stored. The saved record holds only score, stage, recommended plan, top fixes and county (plus id, schema and created-at), kept 12 months. This departs from Part VII §3 ("Save … name, email and county"). I approve it on data-minimisation grounds: v1 sends no email and has no accounts, so a stored email would have no use. The departure is the user's to confirm (SPEC.md §12 item 1).
- **No accounts, no `/privacy` page in v1.** "Join free" scrolls to the hero email field and focuses it. Privacy is stated in an inline line wherever data is asked for (AC-HARD-10).
- **The "Real founders. real money moved." heading** is replaced (the copywriter owns the new words). Criterion AC-V3-5.
- **Price figures** differ between Part IV ($29 a month, $249 a year) and Part VII §2 row 14 (Funding-Ready in 90 Days $149 a year). I don't restate prices here. Criteria say "as in `src/lib/copy/`", and the copywriter takes the figures from Part VII §2 row 14 and Part V Decision #1. If the two still conflict after that, the copywriter flags it to me.

---

## 1. Scope

### In v1

- Landing page at `/`: the 20 sections in Part VII §2 order.
- Scorecard at `/scorecard`: intro, 8 questions, email step, results, retake.
- `POST` Function that validates, re-computes the score and saves to Netlify Blobs.
- PWA basics: manifest, service worker, offline for `/` and `/scorecard`, iOS install meta.
- Glass on the sticky header, the mobile "Join free" bar and dialogs/sheets only.
- `netlify.toml` (headers, SPA fallback), bundle secret scan, WCAG 2.2 AA, the QA gate.

### Out of scope for v1 (do not build; a criterion that needs them is not a v1 criterion)

| Out of scope | Why |
|---|---|
| Agent Console, Console login, GitHub commits | Not in the v1 goal |
| Member accounts, logins, onboarding screens, "Get my free matches" destination beyond a demo message | Needs auth decisions and the matcher |
| Any Claude or other AI call (Matcher, Writer, funding assistant) | Decision 1: no Claude API calls in v1 |
| Sending email (results, newsletter, "Save my seat") | Decision 1. The UI says "Demo: no email is actually sent" |
| The feed, Monday Matches content, real listings, the directory | Needs `content/resources/` and verification |
| Payments, checkout, real Reserve storage (unless Ruling 1 reverses) | PRD: no real payments in the demo |
| Newsletter sign-up in the footer, partner enquiry email, "Save my seat" booking | No email or storage in v1; they show the same demo message as paid buttons (AC-LAND-20) |
| Native wrapper, push notifications | Stay a PWA (`native-wrapper-judgement`) |

"Get my free matches" in v1: the button exists everywhere Part VII puts it. The hero's button goes to `/scorecard` (the one working free path); every other landing-page "Get my free matches" and "Join free" scrolls to the hero email field and moves focus into it (visible focus ring, not hidden by the sticky header or bar, WCAG 2.4.11; under reduced motion the scroll is instant). Pressing it on the results screen shows a demo message such as "Demo: matches open soon. Nothing is sent." (the copywriter supplies the final words). It is never a dead button and never claims matches exist.

---

## 2. Landing page: the 20 sections in order (PRD Part VII §2)

### AC-LAND-0: page-level

1. **Order.** Given `/` on mobile and desktop, when the page loads, then the 20 sections appear in the DOM order of Part VII §2 rows 1–20, each as a landmark or heading-led region, and a test lists their headings (or accessible names) and compares them to the expected order.
2. **One h1.** Given `/`, then exactly one `h1` exists (the hero headline) and headings never skip a level.
3. **Landmarks.** The header is `banner`, the page content is one `main`, the footer is `contentinfo`, and a "Skip to content" link is the first focusable element and moves focus to `main`.
4. **No broken CTAs.** Given any button or link on `/`, when she activates it, then it goes to `/scorecard`, scrolls to an in-page section with a visible focus target, opens the paid dialog (Ruling 1), or shows the demo message. No dead `#` links, no 404, no real checkout.
5. **Performance.** Given a throttled "venue Wi-Fi" profile (about 10 Mbps, 40 ms), when `/` loads cold in the preview build, then the largest content is visible in under 3 s (demo target from `demo-mode`; Lighthouse performance 90+ is the stretch goal, not a gate).
6. **Responsive.** At 390px and 1440px: no horizontal scroll, no overlapped text, every control at least 24×24 CSS px (WCAG 2.5.8).

### AC-LAND-1 to 20: one block per section

Each block: *Given the page at `/`, when I view section N, then …*

| ID | Section (Part VII §2) | Then |
|---|---|---|
| AC-LAND-1 | **1 Sticky header** (Paper) | The FANM Collective wordmark, links How it works, What you get, Pricing, FAQ, Partners, and **Join free**. The header sticks while scrolling. On mobile the links collapse into a menu button with an accessible name and `aria-expanded`. The menu opens as a dialog: focus moves into it, Tab stays inside, Escape closes it, and focus returns to the menu button. Each link scrolls to its section and moves focus to that section's heading. The header is glass with a solid fallback (AC-GLASS) |
| AC-LAND-2 | **2 Hero** (Cocoa, solid, no photo) | Strip reads "For Black women founders · Miami-Dade · Broward · Palm Beach · Free to join". "FANM" at 100px max (56px on mobile) over "THE COLLECTIVE". The h1 is the headline in `src/lib/copy/` with the accent in Playfair italic (wording per Ruling B1 in section 14). An email field with a visible label and **Get my free matches →**. Microcopy "Free to start · Every listing verified · Founding rate for 100 early members" (no "first 100 only"; AC-HARD-6). Given the email is empty or has no @, when she presses the button, then an error is announced next to the field ("That email is missing an @ — mind checking it?" or the copy-module equivalent) and nothing is sent. Given a valid email, when she presses the button, then she goes to `/scorecard` with the email carried in memory only (router or React state) so she isn't asked twice (WCAG 3.3.7). The email is not sent, stored or written to any browser storage in v1, and a short line beside the field says so. The description makes no funding promise. "Every listing verified" stays only if it reads as how Fanm works, not as a result; v1 has no listings (flag to Zora) |
| AC-LAND-3 | **3 At a glance** (Blush) | Three panels. (a) "27" open opportunities carries a visible SAMPLE label, also announced to screen readers. (b) "Next funding clinic" shows the date without a weekday ("Jan 8 · 6 p.m." with the year, 2027; the PRD's "Thu" is wrong because 8 Jan 2027 is a Friday) and a visible SAMPLE label, with **Save my seat →**, which shows the demo message (no email, no booking). (c) **Take the free Funding-Ready Scorecard →** goes to `/scorecard`; **See how it works ↓** scrolls to section 6. Label text on Blush is Oxblood or Ink (AC-V3-1) |
| AC-LAND-4 | **4 Ticker** (Forest) | Counties and funding types scroll. Given `prefers-reduced-motion: reduce`, then the ticker is static (a wrapped or horizontally scrollable list). Given any motion setting, there is a pause control or the ticker stops on focus or hover (WCAG 2.2.2). Text contrast at least 4.5:1. Screen readers get the list once, not repeated copies (duplicates are `aria-hidden`) |
| AC-LAND-5 | **5 Sound familiar?** (Ink) | Heading "Forty-one tabs. Zero next steps." The pile of dead links is decorative (`aria-hidden`). The **Make it make sense** toggle is a button with `aria-expanded`; activating it reveals the Monday Matches card, and the card is clearly illustrative (SAMPLE or "illustrative" label). Three stats (1 in 6, $1.5–5K, 3.1%) each show a visible source link and a "verified" date, taken from `content/stats.json` ids `founders-one-in-six`, `grant-size-range`, `black-women-vc-share`. A stat with `status: drop` is not rendered. No stat appears without both source and date (AC-HARD-5) |
| AC-LAND-6 | **6 How it works** (Paper) | Heading "Three steps. *Zero guesswork.*" The sentence "Most grant databases are built for nonprofits. Fanm filters for for-profit businesses like yours" is present. The AI line reads "AI does the searching and sorting. Real people verify every listing and review your package" (the copywriter may soften "verify every listing" if it can't be proven in v1; no "first/only"). Steps 01 to 03 are an ordered list |
| AC-LAND-7 | **7 Scorecard band** (Terracotta) | Heading "Are you funding-ready? *Find out in two minutes.*" and the sentence about score, stage, three fixes and plan. No wording says the results are emailed or "sent to your inbox" (v1 sends no email). The note "Demo: no email is actually sent." is required wherever email or sending is mentioned (Ruling B4); a band that never mentions email doesn't need it (F7 waived on that basis), and the note stays on the Scorecard email step and results. Button **Get my free score →** is white text on Terracotta (at least 4.5:1) and goes to `/scorecard` |
| AC-LAND-8 | **8 Which one are you?** (Paper) | Three cards. Builder: **Get my free matches →** (Terracotta; scrolls to the hero email field and focuses it). Giver: **Become a founding Giver →** (black; shows the demo message). Sponsor: Ink card with **See partner packages →** (cream; scrolls to section 18). No card says a Giver or sponsor is guaranteed anything |
| AC-LAND-9 | **9 What you get** (Paper) | Heading "Everything you need. *One membership.*" Six swipe cards: Monday Matches, The Feed, The Fanm Path, Funding Clinic, Ask & Give, Circles, then **Get my free matches →** (scrolls to the hero email field and focuses it). Keyboard and button access: see AC-V3-2. Any sample figure on a card is labelled SAMPLE |
| AC-LAND-10 | **10 The Fanm Path** (Blush) | Stages I to V selectable (tabs or a disclosure). Each stage shows its checklist. The Funded stage includes "Raise from your village with a rewards crowdfunding plan". Headings are black or Ink, not Forest on Blush. Given a stage is activated by keyboard (arrow keys for tabs, or Enter and Space for a disclosure), then its panel shows and the selected state is announced (`aria-selected` or `aria-expanded`) |
| AC-LAND-11 | **11 Founding Giver** (Oxblood) | The spotlight (Simone Laurent, Laurent Botanicals, Broward, 11 years) carries a visible SAMPLE label, announced to screen readers. The Playfair quote is also SAMPLE. The photo credit "Made by Pixels / Pexels" is shown. Text on Oxblood is at least 4.5:1. No real person is implied |
| AC-LAND-12 | **12 Results from the tribe** (Paper) | The label "Sample stories & figures · illustrative" is visible above the figures ($212K · 143 · 68 · 9 wks). The heading does not say "real" (AC-V3-5). Each figure and each of the four stories (Keisha, Marisol, Dominique, Ayana) is SAMPLE-labelled. The slider: AC-V3-3. These figures are not stats and have no source link; they must not be styled like the sourced stats in section 5 |
| AC-LAND-13 | **13 Our partners** (Bone) | Six fictional logos (Meridian & Vale, Hibiscus Community Bank, Kessler Ward Capital, Anchor & Ash, Tidewell, Coralline), each labelled fictional or SAMPLE. The note "real logos only with written permission" is present. No logo is a real company mark. Image alt text says "Sample logo: …" |
| AC-LAND-14 | **14 Pricing** (Paper) | A monthly/annual switch (`role="switch"` or a labelled radio pair) with state announced; prices update and the change is announced politely. The Funding-Ready in 90 Days banner and "Your business in 90 days" strip are present. Free, Member (Forest, with the "Why $29" line) and Circle cards. **The Fanm Fund: Gift a seat** shows the amount from copy and "not tax-deductible". **No "Most chosen" badge** (Ruling 2). Every paid button follows Ruling 1. The 90-day banner's "checklist-based promise" must be worded as a promise about what Fanm provides (a checklist, clinics, a review), never about funding received (AC-HARD-1). Any founding-spots counter is SAMPLE or omitted |
| AC-LAND-15 | **15 Calculator** (Bone) | Label "Is it worth it?", heading "How much is doing it all alone *costing you?*". Inputs have visible labels, units, and sensible min and max; changing an input updates the totals without a page reload, and the total is announced (`aria-live="polite"`). The Fanm total includes grant writing at $750 per application. Given a non-numeric or negative entry, then an inline error appears and the total stays at the last valid value. The calculator labels its totals as an estimate based on her inputs, not a guarantee of savings |
| AC-LAND-16 | **16 Why we built Fanm** (Blush) | The Letter with a drop cap (Bodoni Moda), a Playfair signature, a Join button and a Giver button. The drop cap does not change the reading order for a screen reader (the first word is not split into unreadable pieces) |
| AC-LAND-17 | **17 FAQ** (Paper) | Native `<details>`/`<summary>` (or an equivalent with `aria-expanded`), with + in Forest. The nine questions are all present: Is Fanm just AI? · Does Fanm guarantee funding? · Can I rely on the AI's answers? · Only for Black women? · Keeping listings current · Changing plans · What the Founding rate includes · Grant-writing pricing · Partnering. The funding question uses the PRD's word "guarantee" and its answer begins "No" (Ruling B2). "Only for Black women?" says Fanm is built for Black women founders and that no program is restricted by race, using the PRD draft; counsel approval is pending, and the words "pending counsel" never show to visitors. "Can I change plans?" shows the drafted answer approved in Ruling B9. Questions follow the PRD order of Part VII §2 row 17. The grant-writing answer states $750 / $1,500, never a percentage of the award, readiness 50+. The listings answer says "never pay to apply" |
| AC-LAND-18 | **18 Partners & investors** (Ink) | Market stats each with source link and verified date (from `content/stats.json`; a stat marked drop is not rendered). Blocks: The model, The flywheel, The math, The engine ("AI-powered, human-verified"), The proof. The Terracotta banner shows Chapter $7,500 · Cohort $15,000 · Cohort + Match $25,000 (1:1 village match up to $1,000) and is labelled illustrative (Part VI says these come from hypothetical sponsor talks, so a visible "illustrative" label is required). Single-county cohorts are mentioned. The text "Fanm never holds grant funds" is present. "The proof" may not show any figure that isn't a sourced stat or a SAMPLE-labelled item. No "first AI-powered funding hub" or any "first/only" |
| AC-LAND-19 | **19 Closing CTA** (Forest) | "You weren't meant to build *alone.*" Join and Giver buttons. The tonal-green FANM watermark is decorative (`aria-hidden`) and is not a contrast failure because it carries no information |
| AC-LAND-20 | **20 Footer** (Ink) + mobile sticky bar | Newsletter field, links and "© 2026 The Fanm Collective · Nobody handed you the map. We're handing it down." Newsletter submit opens the same demo dialog as paid buttons ("Demo: no email is actually sent. Nothing is stored."), with no Function call and no storage. The calculator's final button goes to `/scorecard` (it does not claim to save numbers). The mobile sticky **Join free** bar: appears only after the hero's own CTA has scrolled out of view, is hidden at desktop width, never covers a focused element (WCAG 2.4.11: given keyboard focus on any control, then the control is scrolled into view above the bar), and is glass with a solid fallback. **Join free** scrolls to the hero email field and focuses it (on the hero itself it focuses the field without scrolling) |

---

## 3. Scorecard (PRD Part VII §3 and Part V Decision #13)

### AC-SC-1: intro

Given `/scorecard`, when it loads, then a distraction-free page (no landing header menu) shows the h1 "Are you funding-ready? *Let's find out.*", "Free · 8 questions · 2 minutes", and one primary button **Start my scorecard →**. A link back to the home page is available. Focus lands on the h1 after navigation.

### AC-SC-2: one question per screen

1. Given the intro, when she presses Start, then question 1 shows alone, with its text as the heading, the answers as a group of options (radio semantics, one of them selectable), and a progress indicator "Question 1 of 8" exposed as `role="progressbar"` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax` (or an equivalent text value).
2. Given a question, when she taps or clicks an answer, then the answer is recorded and the next question appears once, after 250 ms (immediately under `prefers-reduced-motion`), and focus moves to the new question's heading and the change is announced.
3. Given a keyboard or switch user (ARIA radio pattern), when she moves between answers with the arrow keys and presses Space, then the answer is selected and the screen does **not** advance. She advances only by pressing Enter or the visible **Next** button, and moving focus or selecting never advances by itself. Only a pointer tap auto-advances (point 2), once, after 250 ms.
4. Given question 2 or later, when she presses **Back**, then the previous question shows with her earlier answer still selected, and changing it with a pointer re-advances once, while changing it with the keyboard waits for Enter or Next.
5. Given question 1, then Back returns to the intro (or is hidden); it never loses her place without warning.
6. Given the last answer is chosen, then the email step shows.
7. The answers and points are exactly Part V Decision #13, in this order:

| Q | Answers (points) |
|---|---|
| 1 Registered? | Not yet (0) · Sole proprietor, no EIN (1) · Sole proprietor with EIN (2) · LLC or corporation with EIN (3) |
| 2 Business bank account? | No, mixed with personal (0) · Yes, but I still mix them (1) · Yes, used only for business (3) |
| 3 Tracking money? | I don't yet (0) · Receipts or a spreadsheet, sometimes (1) · Updated every month (2) · Software or a bookkeeper, with a profit and loss statement (3) |
| 4 Tax returns filed? | None yet (0) · One year (2) · Two or more (3) |
| 5 Average monthly revenue, last 6 months? | No revenue yet (0) · Under $2K (1) · $2K–$10K (2) · Over $10K (3) |
| 6 Know funding need? | Not yet (0) · A rough number (1) · A number and what it buys (2) · A written budget showing how it pays back (3) |
| 7 Business plan or pitch? | No (0) · It's in my head (1) · A one-page plan or a deck (2) · A plan and deck updated in the last 6 months (3) |
| 8 Know personal credit score? | I don't know (0) · Under 600 (1) · 600–679 (2) · 680 or higher (3) · **Prefer not to say (1)** |

Note: as written in the PRD, Q2 has no 2-point answer and Q4 has no 1-point answer. A test checks that the max for every question is 3 and the max total is 24.

8. **No race question.** Given the whole Scorecard, then no field or question asks about race or ethnicity, and nothing in the score, stage, fixes or plan depends on it (AC-HARD-4).

### AC-SC-3: email step

1. Given the email step, then the heading reads "Where should we send *your results?*" with fields **First name**, **Email** and **County** (a select with exactly: Miami-Dade, Broward, Palm Beach, Somewhere else), each with a visible label. No other field is asked. An inline privacy line (no `/privacy` page in v1) says in plain words: her name and email stay on her device and are not sent or saved; only her score, stage, plan, fixes and county are saved, anonymously, for 12 months; and "Demo: no email is actually sent." Why the name and email are asked at all (to greet her and, later, to send results) is stated in the same line. County is optional for the server (SPEC §5.2), and the select's default is allowed.
2. Given the name is empty, or the email is empty or invalid, then the **See my results** button is disabled (`disabled` or `aria-disabled`) and the reason is available as text next to the field, not by colour alone.
3. Given the email has no @, when she leaves the field or tries to submit, then the message "That email is missing an @ — mind checking it?" (or the copy-module equivalent) is shown next to the field, linked with `aria-describedby`, and announced.
4. Given a name and a valid email and a county (or the county left as the default), then the button is enabled.
5. Given the answers from the earlier steps, then she is never asked for them again (WCAG 3.3.7). If she reaches this step after the hero email field, the email is prefilled (WCAG 3.3.7, `autocomplete="email"`, `autocomplete="given-name"`).
6. Given a keyboard user, then focus moves to the step heading on entry and the tab order is name, email, county, button, Back.

### AC-SC-4: results

Given the email step is submitted (online), when the server returns, then the results screen shows, in this order:

1. A greeting with her first name and county.
2. Her score as "NN out of 100" and a bar. The bar has a text value and is not conveyed by colour only.
3. The Fanm Path stage and its headline (table below).
4. **3 things to fix first**: the three fix lines (fewer if fewer questions score below full points; none if all are full).
5. The Forest card **the plan that fits you** (the recommended plan from the table below) and one button, **Get my free matches →**. No second primary button.
6. "Demo: no email is actually sent." under the results.
7. A **Retake the scorecard** control that clears her answers and returns to the intro (it asks for confirmation if she has not saved, or just restarts; either way focus goes to the intro heading).
8. Focus moves to the results heading on arrival and the score is announced.

| Score | Stage | Headline | Recommended plan |
|---|---|---|---|
| 0–24 | I. Idea | "You're laying the foundation." | Free: start the Idea checklist |
| 25–49 | II. Launch | "You're building the base." | Member (Founding rate) |
| 50–74 | III. Loan-ready | "You're closer than you think." | Member (Founding rate), with the Funding-Ready in 90 Days plan |
| 75–89 | IV. Funded | "You're ready to apply." | Member, plus a grant-writing add-on |
| 90–100 | V. Scale | "You're ready for the room." | Circle, and an invitation to become a Giver |

The results never say or imply she will be funded, approved or matched with an amount (AC-HARD-1). The stage name "Funded" is a Path stage, not a claim about her; the headline for it is "You're ready to apply."

### AC-SC-5: scoring rules (exact)

Rule: score = round(points / 24 × 100), where `round` is `Math.round` (so .5 rounds up). Stage by score: 0–24 Idea, 25–49 Launch, 50–74 Loan-ready, 75–89 Funded, 90–100 Scale. Fix order: the lowest-scoring questions first, ties broken in the order **2, 3, 1, 4, 6, 7, 8, 5**; a question already at full points (3) is skipped; at most 3 fixes.

A scoring function test (Vitest, `tests/unit/scorecard.test.js`) uses these as a table.

**Points to score and stage (every outline row is checked against the formula):**

| Points | Score | Stage |
|---|---|---|
| 0 | 0 | I. Idea |
| 5 | 21 | I. Idea |
| 6 | 25 | II. Launch |
| 11 | 46 | II. Launch |
| 12 | 50 | III. Loan-ready |
| 17 | 71 | III. Loan-ready |
| 18 | 75 | IV. Funded |
| 21 | 88 | IV. Funded |
| 22 | 92 | V. Scale |
| 24 | 100 | V. Scale |

The scores 24, 49, 74 and 89 cannot be reached from the answers (the nearest reachable scores are 21 and 25, 46 and 50, 71 and 75, 88 and 92). So the boundaries 24/25, 49/50, 74/75 and 89/90 are tested by calling the stage function directly with those scores, in addition to the table above.

**Worked examples** (answers are given as points per question, Q1 to Q8):

| Case | Points per question | Total | Score | Stage | Fixes shown (in order) |
|---|---|---|---|---|---|
| All-zero | 0,0,0,0,0,0,0,0 | 0 | 0 | I. Idea | Q2, Q3, Q1 (all tie at 0; tie order 2,3,1) |
| All-max | 3,3,3,3,3,3,3,3 | 24 | 100 | V. Scale | none (every question is at full points) |
| Tie case, four zeros | 0,0,0,3,0,3,3,3 | 12 | 50 | III. Loan-ready | Q2, Q3, Q1 (Q5 also scores 0 but is last in the tie order) |
| Mixed ties | 3,3,3,0,1,1,1,3 | 15 | 63 (62.5 rounds up) | III. Loan-ready | Q4 (0), then Q6 and Q7 (tie at 1; Q5 also ties at 1 but is last in tie order) |
| "Prefer not to say" | 3,3,3,3,3,3,3,1 (Q8 = Prefer not to say) | 22 | 92 | V. Scale | Q8 only (it is the only question below 3) |
| Same, if it counted 0 | 3,3,3,3,3,3,3,0 | 21 | 88 | IV. Funded | Q8 only. Compared with the row above, this shows Q8 "Prefer not to say" scores 1, not 0 |
| Partial points are not full | 2,1,2,2,2,2,2,2 | 15 | 63 | III. Loan-ready | Q2 (1), then the 2-point questions in tie order: Q3, Q1. Q4 with "One year" is 2 and is not skipped, because only 3 is full |

All totals were checked by hand: 12 points is 50; 15 points is 62.5, which rounds up to 63; 22 is 91.67, which is 92; 21 is 87.5, which is 88.

**Gherkin form for QA (same data):**

```gherkin
Scenario Outline: Fix order on ties
  Given a founder whose answers score <q1>,<q2>,<q3>,<q4>,<q5>,<q6>,<q7>,<q8> points
  When she finishes the Scorecard
  Then her fixes are <fixes>
  Examples:
    | q1 | q2 | q3 | q4 | q5 | q6 | q7 | q8 | fixes    |
    | 0  | 0  | 0  | 0  | 0  | 0  | 0  | 0  | 2,3,1    |
    | 3  | 3  | 3  | 3  | 3  | 3  | 3  | 3  | none     |
    | 0  | 0  | 0  | 3  | 0  | 3  | 3  | 3  | 2,3,1    |
    | 3  | 3  | 3  | 0  | 1  | 1  | 1  | 3  | 4,6,7    |
    | 3  | 3  | 3  | 3  | 3  | 3  | 3  | 1  | 8        |
```

Acceptance:
- Given the all-max answers, then the results show the stage, headline, plan and Retake, plus an honest "nothing to fix" line from the copy module (flag to Zora: the PRD doesn't write this line), and no empty "3 things to fix" list.
- Given a score of 100, then the page still does not say she will be funded (matches the example in `knowledge/product-lead/examples/01-scorecard-feature/scorecard.feature`).
- Given an answer set with a missing question, then the Function refuses it and the UI never shows a score (see AC-FN-4).
- Given the fix lines, then they are the PRD wording per question, never rephrased by code in v1 (the Writer agent isn't built), with two approved edits (Ruling B3): Q2 says lenders "look at it early" (not "the first thing"), and Q7 doesn't mention a Library template (no Library exists in v1).
- Given the results, then headline, fix lines and plan names come from `src/lib/copy/` by id; the server sends ids only (SPEC §5.4).

### AC-SC-6: offline and failure states

1. Given a network error, a 10-second timeout, a 429 or a 503 when she submits the email step, then the screen still shows her results computed locally from the shared scoring module, with a clear message ("We couldn't save your results — you're offline. Your score is below, and you can try again.") and a **Try again** button that re-sends the same body. Nothing is lost. The message is announced (`role="alert"` or a live region).
2. Given she presses **Try again** and the save works (201), then the message is replaced by a short confirmation (announced). The local score and the server's score must be equal; if they differ, the server's is shown.
3. Given the server returns 400, 403, 413 or 415 (SPEC §5.7: these are bugs, not user errors), then the local result shows with the generic save-failed message and no retry loop. The email-step field errors come from client-side validation, not from the server.
4. No response ever shows a stack trace or an internal detail.
5. Given she reloads `/scorecard` mid-quiz, then she restarts. Nothing from the Scorecard (answers, name, email, county, result) is written to `localStorage`, `sessionStorage`, IndexedDB or the Cache API (SPEC §5.7). Her pending retry body lives in React state only.

### AC-SC-7: reduced motion

Given `prefers-reduced-motion: reduce`, then question transitions, the score bar fill, the progress bar animation, fade-ups, ticker and any "Border Beam" are disabled or instant. All content is still reachable and nothing depends on motion to be understood.

---

## 4. The Function contract (`POST /api/scorecard`, SPEC.md §5 and §7; SPEC.md wins on exact numbers)

Check order is SPEC §5.3: method, Origin, content type, size, JSON, fields, compute, save.

| ID | Given / When / Then |
|---|---|
| AC-FN-1 valid save | Given a POST with `Content-Type: application/json`, an Origin equal to the request's own origin, `answers` with exactly keys "1" to "8" (each a valid option id) and an optional valid `county`, when the Function runs, then it responds 201 with `{id, score, stage, stageLabel, recommendedPlan, topFixes}` computed on the server, and writes exactly one record to the `scorecards` store at key `v1/{yyyy-mm}/{uuid}`. The record has exactly the fields in SPEC §7.3. Every response has `Cache-Control: no-store` |
| AC-FN-2 server recomputes | Given a body that also includes `score`, `stage` or `topFixes` the client invented, when the Function runs, then the response and the stored record contain the server-computed values, and the client's values are neither stored nor echoed |
| AC-FN-3 wrong method | Given a GET, PUT, DELETE or OPTIONS, then 405 with an `Allow: POST` header and no record is written |
| AC-FN-4 invalid answers | Given a missing question, an unknown option id, an extra key, a non-object `answers`, or a non-string value, then 400 `invalid_request` with `fields` naming the answer (field names only, never values), and no record is written |
| AC-FN-5 county, and name and email ignored | Given a `county` that is not one of `miami-dade`, `broward`, `palm-beach`, `elsewhere` (or null or absent), then 400 naming `county`. The Function does not validate name or email: given `firstName` or `email` in the body (an old or tampered client), then the request still succeeds and neither value is stored, logged or echoed. The client never sends them (AC-SC-3) |
| AC-FN-6 wrong Origin | Given an Origin that is missing or different from the request's origin, then 403 `forbidden_origin` and no record is written |
| AC-FN-7 content type, size, JSON | Given a non-JSON content type, then 415. Given a body over 2048 bytes, then 413. Given invalid JSON or a non-object, then 400 `invalid_json`. No record is written in any case |
| AC-FN-8 no leakage | Given any error, then the response has no stack trace, no file path, no environment name, no secret and no store error text. Given any request, then the log line holds only the function name, request ID and status (and `cause: blobs_write` with the error name on a failed write): no body, answers, county, Origin, IP or user agent. A test spies on `console.log` |
| AC-FN-9 minimal record | Given a stored record, then it contains only `schema`, `id`, `createdAt`, `score`, `stage`, `recommendedPlan`, `topFixes` and `county`. It has no name, email, IP, user agent, Origin, race, date of birth, and no raw answers (Q5 revenue and Q8 credit band are financial details). Records are kept 12 months. There is no per-person deletion because nothing identifies a person; the inline privacy line says so. A store that fails gives 503 `save_failed` |
| AC-FN-10 injected store | Given the handler is called directly with an in-memory store that implements `get` and `setJSON`, then all of AC-FN-1 to 9 can be tested with no network, no Netlify login and no token (Decision 10) |
| AC-FN-11 shared scoring | Given the client and the Function, then both import the same module from `src/lib/scorecard/`. A test feeds the same answers to both and compares the output |
| AC-FN-12 no extras | The Function makes no outbound network call: no email, no Claude, no third party |

---

## 5. Offline and PWA (PRD Part III responsive and Part VII build notes; Decision on PWA)

| ID | Given / When / Then |
|---|---|
| AC-PWA-1 manifest valid | Given `/manifest.webmanifest`, then it parses as JSON with name, short_name, `start_url` `/` or `/?source=pwa` (the only query parameter allowed is `source`, with a fixed non-personal value; F8 waived on that basis, and the offline route for the start URL must still render), `scope` `/`, `display` `standalone`, `theme_color` and `background_color` from the palette, and icons at 192, 512, and a maskable 512. Every icon URL returns 200 with an image content type. `index.html` links it |
| AC-PWA-2 iOS install meta | Given `index.html`, then it has `<meta name="viewport" content="… viewport-fit=cover">`, a `theme-color` meta, `apple-mobile-web-app-capable`, `apple-mobile-web-app-title`, and a 180×180 `apple-touch-icon` link that returns 200. Given the installed app on iPhone, then content isn't hidden behind the notch or the home indicator (safe-area insets applied to the sticky bar and header) |
| AC-PWA-3 SW registered | Given the production build, when the page loads, then a service worker registers for scope `/` and reaches the activated state (a Playwright check reads `navigator.serviceWorker.ready`). In `vite dev` it may be off |
| AC-PWA-4 offline load | Given a first visit with the network on, when she goes offline (`context.setOffline(true)`) and reloads `/` and then `/scorecard`, then both render fully, including the self-hosted fonts and the heading, with no browser offline error |
| AC-PWA-5 API not cached | Given the network is down, then a call to `/api/scorecard` fails (network only); the service worker never serves a stored response for it, and never caches a response that contains her details |
| AC-PWA-6 offline submit | Given she is offline on the email step, when she submits, then AC-SC-6 point 1 holds |
| AC-PWA-7 safe update | Given a new build is deployed, then the next load picks it up without a stale shell stuck forever (old caches are removed on activate), and an update never interrupts a Scorecard in progress without a prompt |
| AC-PWA-8 fallback route | Given she opens `/scorecard` directly (cold, deep link) in production, then the SPA fallback serves the app and it doesn't 404; `/api/*` and `/.netlify/*` are not shadowed by the fallback |

---

## 6. Glass (PRD Part VII §1, "Glass where it makes sense")

| ID | Given / When / Then |
|---|---|
| AC-GLASS-1 where | Given the whole app, then translucent glass is used only on the sticky header, the mobile sticky "Join free" bar, and dialogs and sheets (mobile menu, the paid-button dialog, any confirmation). Sections, cards, pricing, stats, the hero and reading text are solid. A test (computed style) asserts no other element has a `backdrop-filter` |
| AC-GLASS-2 solid fallback | Given a browser without `backdrop-filter` support (`@supports not (backdrop-filter: blur(1px))`), then each glass surface has an opaque background and its text still meets 4.5:1 |
| AC-GLASS-3 increased contrast | Given `prefers-contrast: more`, then every glass surface renders solid (opaque background, no blur) |
| AC-GLASS-4 solid option | Given `data-surfaces="solid"` on the root element, then every glass surface renders solid |
| AC-GLASS-5 worst case | Given each glass surface over the lightest and the darkest content that can scroll behind it (Terracotta, Ink, Blush, Paper, Forest), then the text on it is at least 4.5:1 (3:1 for large text and UI parts). Recorded as a table in `docs/design/visual/v1.md` and re-run by QA |
| AC-GLASS-6 shape | Glass surfaces have square corners and a 1px rule, and no drop shadow |

---

## 7. The V3 fixes (Decision 3)

| ID | Fix | Given / When / Then |
|---|---|---|
| AC-V3-1 | Taupe on Blush | Given any label on a Blush section (3 At a glance, 10 The Fanm Path, 16 The Letter), then its colour is Oxblood or Ink, never Taupe, and the contrast measured by `contrast.mjs` or axe is at least 4.5:1 |
| AC-V3-2 | Swipe cards by keyboard | Given section 9, then the card region is focusable and has an accessible name (for example "What you get, 6 cards"), has visible **Previous** and **Next** buttons (24×24 px or larger, with accessible names), arrow keys also move between cards, the current card position is announced ("Card 2 of 6"), and the focus ring is visible and not covered (WCAG 2.4.11). A user without a pointer or touch can reach every card |
| AC-V3-3 | Stories slider | Given section 12, then the slider dots are at least 24×24 CSS px (WCAG 2.5.8; measure the hit area), each has an accessible name ("Story 2 of 4: Marisol"), the slider doesn't auto-advance, or if it does there is a visible Pause button (WCAG 2.2.2), and the current story is announced when it changes. A non-drag alternative (buttons or dots) exists (WCAG 2.5.7) |
| AC-V3-4 | Type size | Given the computed style of every text node (excluding the decorative watermark and logo), then body text is 17px and every label, source note and mono text is at least 12px. At 200% browser zoom and 320px width nothing is cut off (WCAG 1.4.4, 1.4.10) |
| AC-V3-5 | Copy fixes | Given section 12, then the heading doesn't say "real founders" or "real money moved"; the copywriter's replacement describes sample, illustrative figures. A test greps the rendered page and `src/lib/copy/` for "real money moved" and fails on it |
| AC-V3-6 | Badge | Given section 14, then the text "Most chosen" (any case) doesn't appear anywhere in the rendered page or `src/lib/copy/` (Ruling 2). The same test fails on "Most popular" and "Best value" |
| AC-V3-7 | Stats sourced | Given any statistic on the page (sections 5 and 18), then it shows a link to its source (opens in a new tab with `rel="noopener noreferrer"`, with an accessible name that says it opens a new tab) and a "verified" date, both read from `content/stats.json`. A test fails if a rendered stat has no matching record, a missing URL or a missing date, and fails if a record marked `drop` is rendered |
| AC-V3-8 | Fonts self-hosted | Given the production build, then no request goes to a font CDN (Google Fonts or other third party) (check the network log: all requests are same-origin), Jost, DM Mono, Bodoni Moda and **both** Playfair Display italic files used by the page are served from `/assets/…`, and the OFL licence notices are kept (in the CSS comment or a licence file shipped in `dist`). The page renders in the correct fonts offline (AC-PWA-4). Italic accent words use Playfair, not a fallback serif |

---

## 8. Hard rules (PRD and `prd-hard-rules`)

| ID | Rule | Given / When / Then |
|---|---|---|
| AC-HARD-1 | No promised funding | Given every page and string in `src/lib/copy/`, then none says or implies she will be funded, approved, matched with an amount, or guaranteed a result. A search (test) flags "guarantee" unless the sentence says Fanm does not, and flags "you will get", "you'll be funded", "get funded in", "approved". Allowed: the FAQ "Does Fanm guarantee funding? No." (Ruling B2), "Funding-Ready in 90 Days" when described as a checklist-and-support plan that "never covers whether a funder says yes", and the hero headline in `src/lib/copy/` once the user rules on it (Ruling B1; the lint carries an exact-string exception for whichever headline the user approves, and for no other sentence) |
| AC-HARD-2 | SAMPLE labels | Given `VITE_DEMO_MODE=true`, then each invented person, number, quote, logo, date and count shows a visible SAMPLE / illustrative / fictional label that a screen reader also announces: section 3 (27, clinic date), 5 (Monday Matches card), 9 (any figures on cards), 11 (Giver, quote), 12 (figures, four stories), 13 (six logos), 14 (any spots counter), 18 (Chapter, Cohort amounts as illustrative; The proof). A test finds each of these by its text and asserts the label is in the same card, not only in a distant caption. Given `VITE_DEMO_MODE` is exactly `"false"`, then sections 11, 12 and 13, the "27" count and the clinic date are not in the DOM. Given it is unset, empty, `"true"` or any other value, then demo mode is on and all labels show (see "Other rulings") |
| AC-HARD-3 | No fake counters | Given a "N of 100 spots claimed" counter, then it is SAMPLE-labelled or absent in v1. No live counter exists without a data source |
| AC-HARD-4 | Eligibility never by race | Given the whole site, then no form field, option, filter, score input or copy sentence decides who may use a resource, get a score or a match by race. Section 17 says no program is restricted by race. Copy may say who the community is built for (Part VII §2 row 2, "For Black women founders"), but never as a condition of access |
| AC-HARD-5 | Every stat sourced | Given a number presented as a fact about the world (not a SAMPLE figure), then it shows a source link and a verified date; the stat's record in `content/stats.json` has `source_url` and `verified_date`. "Market rates" is not an acceptable source name. A stat with no citable source is dropped, not shown |
| AC-HARD-6 | No first/only/#1 | Given the rendered page and `src/lib/copy/`, then the words "first" and "only" don't appear as claims about Fanm (e.g. "the first", "the only", "#1", "number one", "leading", "best"). The allowed uses are: "first name", "first steps", "first invitation" and "first matches". "First 100 only" and "the first thing lenders check" are not allowed (Rulings B3 and B6). A test with an allow-list of those phrases fails on any other hit |
| AC-HARD-6b | No false urgency or unsourced claims | Given the rendered page and `src/lib/copy/`, then no countdown, "then they're gone", "only N left" or similar pressure appears, and none of these removed claims returns without a record in `content/stats.json`: "tens of thousands", "3 → 6 cities", "federal programs shrinking", "4% of market". Any statement about the future ("we plan to publish results") is worded as a plan and is confirmed by the founder |
| AC-HARD-7 | No real payments | Given every paid button, then no request goes to a payment provider, no card field exists, and the page never says "charged" except in "Nothing is charged". The CSP has no third-party payment origin |
| AC-HARD-8 | No Solopreneur Studio or SMAKK | Given the repo content and rendered page, then neither name appears |
| AC-HARD-9 | No scam resources | No listing or link on the page asks a member to pay to apply or to see a list of grants, and no copy says SBA offers start-up grants (`knowledge/product-lead/docs/03-ftc-grant-scams.md`). The FAQ says "never pay to apply" |
| AC-HARD-10 | Privacy | v1 has no `/privacy` page (Ruling B11), so no link points to one: a test fails on any link to a missing route (the footer "Privacy" link included, which is removed or shows the same inline text). Given any field that asks for personal details (hero email, Scorecard email step, footer newsletter), then an inline line beside it says in plain words what happens: the email and name are not sent or stored in v1, and the Scorecard saves only an anonymous result for 12 months. No form asks for race, date of birth or financial account data. If a `/privacy` page is added later, this criterion changes with it |

---

## 9. Paid buttons and the dialog (Ruling 1)

| ID | Given / When / Then |
|---|---|
| AC-PAY-1 trigger | Given a paid button (see Ruling 1 for the list), when she activates it with mouse, touch or keyboard, then a dialog titled "Reserve your spot" opens |
| AC-PAY-2 message-only | Given the dialog is open (default build), then it shows "Demo: reservations open soon. Nothing is charged or stored." (copy module), no input fields, no card field, and a visible **Close** button. No network request is made when it opens or closes, and nothing is written to Blobs |
| AC-PAY-3 focus | Given the dialog opens, then focus moves into it (to the title or the Close button, not outside), Tab and Shift+Tab stay inside, Escape closes it, and focus returns to the paid button that opened it. The page behind is inert (`inert` or `aria-modal`) and the dialog is announced with its title |
| AC-PAY-4 glass | The dialog is a glass surface with a solid fallback (AC-GLASS) |
| AC-PAY-5 axe | axe reports 0 violations with the dialog open on mobile and desktop |
| AC-PAY-6 withdrawn | SPEC.md §10.2 rules out a stored Reserve form in v1, so AC-PAY-2 is the only behaviour. Given the whole app, then no request is made to any Function other than `/api/scorecard`, and no "reservations" key is ever written |

---

## 10. Accessibility: WCAG 2.2 AA (`wcag-22-aa`)

| ID | Given / When / Then |
|---|---|
| AC-A11Y-1 axe | Given each state in this list, then `@axe-core/playwright` (tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa) reports 0 violations, on mobile and desktop: landing at rest, mobile menu open, paid dialog open, FAQ expanded, "Make it make sense" expanded, Path stage changed, pricing switched to annual, calculator changed, swipe cards on card 3, stories slider on story 4, Scorecard intro, each of the 8 questions, email step at rest, email step with an error, results, results with all-max answers, offline submit message |
| AC-A11Y-2 keyboard only | Given a keyboard only, when she completes the whole journey (open `/`, use the menu, open and close the dialog, go to the Scorecard, answer 8 questions, fill the email step, see results, retake), then every control is reachable, the focus ring is visible, no focus trap exists except the dialogs (which have Escape), and the order matches the visual order (2.4.3, 2.4.7) |
| AC-A11Y-3 focus not obscured | Given keyboard focus on any control with the sticky header and the mobile bar showing, then the focused control isn't fully hidden by either (2.4.11) |
| AC-A11Y-4 target size | Given every interactive control (including dots, close buttons and inline links in body text excepted per WCAG's inline exception), then the hit area is at least 24×24 CSS px; primary touch targets are 44×44 where the layout allows |
| AC-A11Y-5 contrast | Given every text and background pair and every UI boundary or state, then contrast is at least 4.5:1 for text under 24px (3:1 for large text and UI parts), in the palette in Part VII §1. Terracotta buttons use white text. No Ochre text on Forest, no Forest headings on Blush |
| AC-A11Y-6 screen reader | Given VoiceOver (iOS Safari) and NVDA (Firefox or Chrome), then QA's manual pass notes show: landmarks announced, each question and its options read as a group, progress read, the results score and stage announced on arrival, errors announced, the SAMPLE labels read |
| AC-A11Y-7 status messages | Given any change that doesn't move focus (progress, calculator total, pricing price change, save confirmation, offline message), then it is announced through a live region (4.1.3) |
| AC-A11Y-8 reflow and zoom | Given 320px width and 200% zoom, then there's no loss of content or two-direction scrolling, except the horizontally scrollable swipe region which also has buttons |
| AC-A11Y-9 consistent help | If a help or contact link appears, it sits in the same place on each page (3.2.6) |
| AC-A11Y-10 reduced motion and transparency | Given `prefers-reduced-motion: reduce` and `prefers-reduced-transparency: reduce`, then motion is off (AC-SC-7) and glass is solid |
| AC-A11Y-11 text spacing | Given the text spacing overrides in WCAG 1.4.12, then nothing is clipped or overlaps |
| AC-A11Y-12 language | `<html lang="en">`; the page and each page title are meaningful ("The Fanm Collective" and "Funding-Ready Scorecard · The Fanm Collective") and the title updates on route change |

---

## 11. Bundle secret scan (Decision 9)

| ID | Given / When / Then |
|---|---|
| AC-SEC-1 scan runs | Given `npm run build`, then the last step `node scripts/scan-bundle-secrets.mjs` scans `dist/` and the build exits non-zero if it finds a secret pattern (`sk-ant-`, `ghp_`, `github_pat_`, `-----BEGIN`, `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`, `CONSOLE_PASSWORD_HASH`, and a long high-entropy string in a `VITE_` value) |
| AC-SEC-2 scan self-test | Given a temp folder with a planted pattern, then the scanner exits 1; given a clean folder, then it exits 0 |
| AC-SEC-3 clean bundle | Given the real `dist/`, then the scan exits 0, and no `VITE_*` variable other than `VITE_DEMO_MODE` is used by the code |
| AC-SEC-4 headers | Given the deployed headers in `netlify.toml`, then the CSP has `default-src 'self'`, `connect-src 'self'`, `font-src 'self'`, `img-src 'self' data:`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, no inline script, no third-party origin; HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy` and `Permissions-Policy` are present. `/sw.js` is `no-cache`; hashed `/assets/*` is immutable. The page loads with no CSP violation in the console |
| AC-SEC-5 repo | Given the repo, then there's no secret in code, `.env.example`, `netlify.toml`, logs or commits; `.gitignore` covers `node_modules`, `dist`, `.netlify`, `test-results` |
| AC-SEC-6 external images | The Giver photo (Pexels credit) is self-hosted under `img-src 'self'`, not hot-linked |

---

## 12. Traceability: v1 goal item to criteria

| v1 goal item (`v1-plan.md`) | Criteria |
|---|---|
| V3 landing page at `/` | AC-LAND-0 to 20, AC-V3-*, AC-HARD-*, AC-PAY-* |
| Scorecard at `/scorecard` | AC-SC-1 to 7 |
| Function and Blobs | AC-FN-1 to 12 |
| PWA basics | AC-PWA-1 to 8 |
| Glass only on floating controls | AC-GLASS-1 to 6 |
| Netlify config | AC-SEC-4, AC-SEC-5, AC-PWA-8 |
| Bundle secret scan | AC-SEC-1 to 3 |
| WCAG 2.2 AA | AC-A11Y-1 to 12 |
| V3 fixes (Decision 3) | AC-V3-1 to 8 |
| Hard rules (Decision 8) | AC-HARD-1 to 10 |
| Passing QA gate | every ID above; `qa-engineer` names each test with its ID |

## 13. Open questions and flags

1. **For the user, to confirm (see section 14):** the hero headline (B1), plus the two departures from the PRD that SPEC.md settled: no name or email stored, and no Reserve form. Build as decided until they say otherwise.
2. **Counsel review:** the FAQ answer "Only for Black women?" needs counsel's approval of the wording (Part IV §8). Until then the draft in the PRD is used and the question stays open. This is a PRD item, not a build blocker.
3. **For Zora (copy):** see section 14, plus: (a) the "nothing to fix" line for an all-max score; (b) the replacement heading for section 12; (c) the price figures in Part IV and Part VII differ, so confirm which apply.
4. **For Vera (stats):** confirm the three section 5 stat ids exist, and that the "27" and the section 12 figures are not in `stats.json` as stats.
5. **Email and deletion (closed):** SPEC.md §7.1 decided that no name or email is stored, so there is no per-person deletion; AC-FN-9 and AC-HARD-10 match it.
6. **For Bea (builder):** closed. `VITE_DEMO_MODE` behaviour is settled (see "Other rulings").
7. **Part VII wins check:** Part VII §2 row 14 and Part IV §8 disagree on "Most chosen" (Part IV has it, Part VII §2 doesn't). I read Part VII as the current design and Part VII §1's SAMPLE rule as binding, so the badge is removed.

---

## 14. Rulings on the copy deviations (Zora's list, 2026-12-11)

Part VII wins on conflicts. Where I approve a change to PRD wording, it is because the PRD wording would state something Fanm can't prove in v1, or doesn't change what the PRD promises.

| # | Change | Ruling | Reason |
|---|---|---|---|
| B1 | Hero "get funded" becomes "find funding" | **Not mine to overrule: the user decides.** Recommendation: keep the PRD headline, "Everything you need to get funded. *In one place. Period.*" | Part VII §1 names this exact headline as approved, and it describes what she gets (tools, in one place), not an outcome. The FTC test looks at net impression; with the "Does Fanm guarantee funding? No." FAQ, the "never covers whether a funder says yes" line and no result claims anywhere, I judge it safe. "Find funding" is the safer fallback and also fine, and it would be the user's choice to make because it changes the approved headline. Until the user rules: ship the PRD headline, with the lint allowing that one exact string (AC-HARD-1). Zora's version is written; swapping is a one-line change |
| B2 | FAQ "guarantee" becomes "promise" | **Overrule.** Keep "Does Fanm guarantee funding?" with "No." first | It is the PRD's wording of the question visitors actually ask, and "guarantee" is the word the FTC guidance and the hard rule use. A lint false positive is fixed in the lint (a sentence that denies a guarantee is allowed), not in the copy |
| B3 | Q2 "the first thing lenders check" becomes "lenders look at it early"; Q7 drops the Library template | **Approve both** | "First thing lenders check" is an unsupported factual claim (FTC reasonable-basis rule). There is no Library in v1, so a Library line is a false claim. Neither changes the scoring or the promise |
| B4 | Inbox and email wording removed; "Demo: no email is actually sent." added | **Approve** | v1 sends no email, and Part VII §3 asks for the note |
| B5 | Hero email field, newsletter and calculator "Save my numbers" open the demo dialog, no backend | **Approve newsletter and calculator; overrule the hero.** Newsletter opens the demo dialog. The calculator button goes to `/scorecard` (Zora's copy already does: "Get my free score"). The hero **Get my free matches →** goes to `/scorecard` and carries the email in memory only | A hero field that opens a "nothing is stored" dialog makes her type an email for nothing, and I ruled against forms that collect and discard. The Scorecard is the one working free path, and carrying the email in memory means she isn't asked twice (WCAG 3.3.7). Nothing is sent or stored (SPEC §5.2) |
| B6 | "Then they're gone" removed; "First 100" becomes "100 early members" | **Approve, and withdraw my earlier allowance of "first 100 only"** | v1 has no counter or waitlist to enforce a cap, so pressure wording is false urgency. The founder must still confirm the 100-member Founding rate is a real offer, since "100 early members" still states a limit |
| B7 | Unsourced claims removed or softened ("tens of thousands", "3 → 6 cities", "federal programs shrinking", "4% of market"; "results published" becomes "we plan to publish") | **Approve all** | Every stat needs a source and a verified date. Vera may restore any of them with a record in `content/stats.json`. "We plan to publish" is acceptable only if the founder confirms the plan (AC-HARD-6b) |
| B8 | Clinic weekday dropped, date labelled SAMPLE | **Approve** | 8 Jan 2027 is a Friday, so the PRD's "Thu" is wrong. A placeholder date must carry a SAMPLE label (Part VII §2 placeholders). Show the year |
| B9 | Sponsor prices "starting points we're testing"; "Can I change plans?" drafted; race FAQ pending counsel | **Approve with conditions.** Prices stay labelled illustrative (Part VI). The change-plans answer ("move between Free and Member when you like, and cancel anytime") **needs the founder's confirmation** as business policy, because the PRD doesn't set it and v1 has no plan switching. The race answer uses the PRD draft and "pending counsel" is never shown to visitors | Fanm can't state a plan policy it hasn't decided. No program is restricted by race |
| B10 | The Letter rebuilt from the screenshot | **Approve as a draft; the founder must read and approve it before it ships (user).** Changes I require: "scattered across a hundred places" becomes a non-numeric phrase (no source), and check "help that works costs more than a good month of revenue" and "Real, current" for claims Fanm can't prove | The Letter is the founder's voice, and the PRD gives only its position, not its words. I won't sign off a rebuilt text for her |
| B11 | No `/privacy` page in v1; inline privacy line | **Approve** | Agrees with SPEC §7.1 and §12. The line must match what the system does (AC-HARD-10). The footer "Privacy" link is removed or points at that text, never to a missing route |

### New issues I found while reading `src/lib/copy/landing.js` (for Zora, no user decision needed unless noted)

1. **FAQ order.** Zora's list starts with "Is Fanm only for Black women?"; Part VII §2 row 17 starts with "Is Fanm just AI?" and puts the race question fourth. Restore the PRD order.
2. **Closing CTA** says "Join free and get your first matches Monday." v1 sends no matches and no email, so this promises something that won't happen. Reword as what Fanm is building, or tie it to the demo (AC-HARD-1).
3. **"Every listing is verified by real people" and "Each listing shows the date we last verified it"** (hero microcopy, FAQ, section 6) describe a process v1 doesn't run (no listings). Keep them only as "how Fanm works", or add "in the live app" wording. This is the founder's call as it touches the product promise; I recommend softening.
4. **The 90-day promise** ("we'll keep working with you at no extra cost") is a PRD Part V commitment with the right limit sentence. Approved as written. The founder should confirm it is a commitment she will keep.
