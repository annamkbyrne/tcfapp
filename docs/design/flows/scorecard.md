# Scorecard (`/scorecard`): flow and interaction spec

Owner: Wren (`ux-designer-apple-hig`). Written 2026-12-11. Sources: PRD Part VII §3 (flow), Part V Decision #13 (questions and scoring), `docs/plan/v1-plan.md` Decisions 1, 4, 5 and 8, and the worked examples `knowledge/ux-designer-apple-hig/examples/01-scorecard-flow` and `02-accessible-question`.
Targets: WCAG 2.2 AA, 44x44 CSS px targets, 200% text, 320 px reflow, reduced motion, one hand and ten minutes.

Words are copy keys under `scorecard.*` and `common.*` (proposed names; `copywriter` owns the final strings and keys, and the builder uses the keys that exist). Looks come from `docs/design/visual/v1.md`. Scoring comes only from `src/lib/scorecard/`; this file never restates points.

## 1. The whole journey in plain words

1. She taps **Get my free score** on the landing page and lands on a calm page with one job.
2. **Intro.** She learns it is free, 8 questions, about 2 minutes. She taps **Start my scorecard**.
3. **Questions 1 to 8**, one per screen. Tapping an answer moves her on. She can always go back.
4. **Details.** First name, email, county (optional). **See my results** enables once name and email are valid.
5. **Results.** Score, stage, three things to fix, the plan that fits, one button: **Get my free matches**.
6. She can **Retake** the Scorecard any time.

She is never asked the same thing twice: her answers stay on this phone for the rest of the visit, for the Back button, for a retry after a failed save, and for onboarding later (WCAG 3.3.7).

## 2. Page shell (same on every step)

| Part | Rule |
|---|---|
| Presentation | A full page route, not a modal and not a sheet (nine steps is a "complex, prolonged flow" in HIG Sheets). Distraction-free: no site nav, no sticky Join bar, no glass. |
| Top bar (in the page flow, not sticky) | Leading: **Back** (from Q2 through the Details step) or **Close** (on the Intro, Q1, and Results). Never Close and Back together. Trailing: nothing. Centre: the FANM wordmark (decorative, `alt=""`, not a link, so she is not lured away). |
| Target size | Back and Close are 44x44 minimum, visible text ("Back", "Close") with an icon, never an icon alone. |
| Close | Goes to `/`. With any answer given and no results yet, it first opens the **Leave dialog** (4.6). With no answers, or on Results, it goes straight to `/`. |
| Standalone mode | There is no browser back, so Back and Close here are the only way out. Browser or swipe-back also works (see History below). |
| History | Each step pushes a history entry (`history.pushState({ step })`), URL stays `/scorecard`. The system Back (and iOS edge swipe) goes to the previous step. The on-screen **Back** calls `history.back()`. After Results, Back goes to the Details step, answers kept. |
| Help | One line at the bottom of every step, same place every time (WCAG 3.2.6): "Questions? Contact us" (`common.help`). Same wording and order as the landing footer. |
| Title | `document.title` updates each step: "Question 3 of 8 · Scorecard · The Fanm Collective", "Your details · …", "Your results · …". |
| Focus on arrival | On every step change focus moves to that step's `<h1>` (`tabindex="-1"`). After that, Tab goes to the first control. Focus is moved after the new content is in the DOM and the old content is gone (no double focus). |
| Landmarks | `<main>`; the top bar is `<header>`; help is `<footer>`. One `<h1>` per step (the heading that receives focus). |
| Motion | A step change is a 150 ms cross-fade, not a slide. Under `prefers-reduced-motion: reduce` it is an instant swap. The results bar fills once and the score counts up once; under reduced motion both show the final value at once. |
| Live region | One polite region (`role="status"`) in `<main>`, used only for the messages listed in section 7. |
| Layout at 200% and 320 px | Everything wraps; nothing is truncated; no horizontal scroll. The primary button sits at the end of the content, not in a fixed bar, so nothing can hide it or the focused element (WCAG 2.4.11). |
| Offline | `/scorecard` is precached, so it loads with no network after the first visit. Only **saving** needs the network (section 5). |

## 3. Screens

### 3.1 Intro

| | |
|---|---|
| Job | Tell her what she is about to do, then start. |
| Primary action | **Start my scorecard** (`scorecard.intro.cta`). The only prominent button. |
| Content | H1 "Are you funding-ready? Let's find out." (`scorecard.intro.title`). Three facts as a list: Free, 8 questions, about 2 minutes. One honest line about how it works: "Tap an answer and we move to the next question. You can go back any time." (`scorecard.intro.howItWorks`). One line on what happens to her data (`scorecard.intro.privacy`, wording by `copywriter` after the SPEC decision on what is stored). Demo line: "Demo: no email is actually sent." |
| Never | A promise of funding. "The Scorecard shows where you are today. It is not a decision about funding." (`scorecard.intro.notAPromise`). |
| Saved progress | If she has answers saved from earlier in this visit, the primary button becomes **Pick up where you left off** and a plain button **Start over** appears under it. **Start over** clears the saved answers (no confirm, nothing was submitted). |
| States | Default, resume, offline (same as default, nothing needs the network here). |
| Focus | H1, then primary button, then (if shown) Start over, then Close (top bar is earlier in the DOM), then Help. DOM order is Close, H1, body, buttons, Help. |

### 3.2 Question screen (Q1 to Q8)

Pattern copied from `examples/02-accessible-question/question.html` (4 checks pass).

| Part | Rule |
|---|---|
| Order in the DOM | Back (or Close on Q1) → progress text and bar → question → answers → inline error → Next → Help. Screen-reader order is the same as the visual order. |
| Progress | Visible text "Question 3 of 8" and a bar (`role="progressbar"`, `aria-valuemin="0"`, `aria-valuemax="8"`, `aria-valuenow="3"`, `aria-valuetext="Question 3 of 8"`, labelled by the visible text). Text is the main signal; the bar is not the only indicator. The bar fills with Forest. |
| Question | `<fieldset>` with a `<legend>` that contains the `<h1 tabindex="-1">` (valid HTML). The h1 starts with a visually hidden "Question 3 of 8: " so that the focus move announces position and question together. |
| Answers | Native radio buttons, `name="q3"`. Each answer is a full-width row (a `<label>` around the radio), at least 44 px tall, with 8 px between rows. The radio itself is at least 24x24. Wording is exactly the PRD answer text. Points are never shown. |
| Answer counts | Q2 and Q4 have 3 answers, Q1, Q3, Q5, Q6 and Q7 have 4, and Q8 has 5. The screen adapts; nothing is padded. |
| "Prefer not to say" (Q8) | A normal row, same style, last. No explanation text, no follow-up. (It counts as 1 point in scoring, a rule in the lib; never shown to her.) |
| Preselection | If she has answered this question before (she came back), her answer is checked. Nothing else is ever preselected. |
| Next button | **Next** (`scorecard.question.next`), the only prominent button. Always present, always focusable. On Q8 it says **Next** too (the next screen is Details, not Results). |
| Next with no answer | The button uses `aria-disabled="true"` only visually before an answer (dimmed). Pressing it is not a dead end: an inline message appears and is announced (see Error). It is never `disabled`, so keyboard and screen-reader users can find it and learn why. |
| Error | "Choose an answer to continue." (`scorecard.question.errorNone`), with a warning icon, shown directly under the answers, linked by `aria-describedby` on the fieldset, which gets `aria-invalid="true"`. Focus moves to the first radio. The error clears the moment she picks one. |
| Back | **Back** returns to the previous screen with her answer kept. From Q1, the top-bar control is **Close**. |

#### Auto-advance (PRD: "tapping an answer advances automatically") and its keyboard equivalent

Auto-advance changes the screen when she picks an answer. WCAG 3.2.2 allows this only if she is told first (done on the Intro) and only when it cannot trap someone using a keyboard or screen reader. So:

| Input | Behaviour |
|---|---|
| Touch, mouse or pen tap on an answer | The row selects (visible check and filled radio, plus a bolder border, not colour alone). After 250 ms the screen advances. The short pause shows her choice and lets a second tap on a different answer win. Advance runs once only (a lock stops double advance). |
| Tap on the already-selected answer (after Back) | Advances. |
| Keyboard (Tab, arrow keys, Space) | Arrow keys and Space **select without advancing**. She then presses **Enter** (in a radio, Enter submits the form) or Tab to **Next** and presses it. This is the "keyboard equivalent". |
| Screen reader (VoiceOver and TalkBack double-tap, NVDA) | Treated as keyboard-style: selecting does not advance (these do not report a real pointer event). She moves on with **Next**. This is the safe default; nobody is thrown to a new screen while exploring options. |
| Announcement after a selection that does not advance | Nothing extra; the radio state is read natively. |

Builder rule: advance only when the `click` came from a real pointer (`event.pointerType` is `touch`, `mouse` or `pen`, or `event.detail > 0`); never on `change` or `keydown`. Verify with VoiceOver on iOS before release (device test).

Reading order of the group as arrows move: radio, arrow, radio. Home and End are not custom; native arrow behaviour only.

#### Per-question notes
| Q | Note |
|---|---|
| 1 | Close (top) instead of Back. |
| 2, 4 | Three answers; nothing is blank. |
| 5 | Revenue ranges are text only; no currency input. |
| 8 | Five answers; "Prefer not to say" last. After Q8 the screen goes to Details (not Results). |

### 3.3 Details step ("Where should we send your results?")

| | |
|---|---|
| Job | Get a first name and an email so the results can be saved. |
| Primary action | **See my results** (`scorecard.details.cta`). The only prominent button. |
| Progress | Bar full and text "Last step" (`scorecard.details.progress`). |
| H1 | "Where should we send your results?" (`scorecard.details.title`). In the demo, a line under it says "Demo: no email is actually sent." (`scorecard.demoNoEmail`). |
| Fields, top to bottom | **First name**: `type="text" autocomplete="given-name" autocapitalize="words" enterkeyhint="next"`. **Email**: `type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" enterkeyhint="next"`. **County**: a native `<select autocomplete="off">`, options: "Choose one" (empty, selected), Miami-Dade, Broward, Palm Beach, Somewhere else. `enterkeyhint="done"` on the last text field. |
| Labels | Visible `<label for>` above each field (no placeholder labels). Placeholder only as an example ("you@business.com"). "County (optional)" says it is optional. |
| Why a select and not radios | Four options plus "Choose one" fits a native picker, which is a big, reachable wheel on iPhone and Android. Radios would add four more rows to a tall screen. The example spec used radios; this is a deliberate change, because the PRD adds "Somewhere else". |
| Eligibility | County is context for matches. It never blocks results, and nothing here asks about race or decides anything by it. |
| Validation timing | On blur for first name and email, and again on submit. Never per keystroke. Correcting a field clears its error as soon as it is valid. |
| Name error | "What should we call you?" (`scorecard.details.errorName`). A name of only spaces counts as empty. |
| Email errors | Missing @: "That email is missing an @. Mind checking it?" (`scorecard.details.errorEmailAt`). Other: "That doesn't look like a full email yet. It should look like name@example.com." (`scorecard.details.errorEmail`). Empty: "Add your email so we can save your results." (`scorecard.details.errorEmailEmpty`). Each error shows an icon and text next to the field, is linked with `aria-describedby`, and the field gets `aria-invalid="true"`. |
| The button rule (PRD: enables only with a name and a valid email) | The button looks dimmed and has `aria-disabled="true"` until the first name is non-empty and the email is valid. It stays focusable. A helper line under it, linked by `aria-describedby`, says why: "Add your first name and a valid email to see your results." (`scorecard.details.helper`). This keeps the PRD rule and still avoids a silent dead button. |
| Pressing it while dimmed | Nothing is submitted. Errors show for each invalid field. Focus moves to the first invalid field. The polite region says "2 things to fix." or "1 thing to fix." (`scorecard.details.fixCount`). |
| Consent line | Under the button: `scorecard.details.consent` (what is saved and how to delete it; wording after SPEC decides what is stored). |
| Keyboard | Tab: Back, first name, email, county, See my results, Help. Enter in a text field moves to the next field, and on the last text field is **not** a submit (it would skip the county); the county select has no Enter handling. Pressing Enter with focus on the button submits. (Use `enterkeyhint` and a normal form with `novalidate`, and prevent implicit submit from the text fields.) |
| Autofill | Browser autofill and password managers fill all three. Paste is allowed everywhere. |
| Saved input | If she goes Back to a question and returns, name, email and county are still there (held in memory). They are not written to storage (see 6). |
| Loading | See 5. |

### 3.4 Results

| | |
|---|---|
| Job | Tell her kindly where she stands and what to do next. |
| Primary action | **Get my free matches** (`scorecard.results.cta`). The only prominent button. |
| Arrival | Polite live region says "Your results are ready." (`scorecard.results.ready`). Focus moves to the H1. |
| H1 | A greeting with her name and county and the score: "Maya, you're at 62 out of 100." (`scorecard.results.title`, with name and score slots). County appears in the line under it: "Miami-Dade" (or nothing if she did not choose one; never "undefined"). |
| Score | Large number "62" and "out of 100", and a bar. The bar is `aria-hidden` (the same number is already in the H1 and text). The count-up runs once, only when motion is allowed. Never an image. |
| Order (top to bottom) | H1 → save status (see below) → stage block (H2 "Your stage": roman numeral, name, headline) → "3 things to fix first" (H2, ordered list of 3, each with the fix sentence) → "The plan that fits you" (H2, Forest card with the plan name and one line) → **Get my free matches** → **Retake the Scorecard** (plain) → demo note "Demo: no email is actually sent." → Help. |
| Fix list | Exactly the three lines the lib returns, in the lib's order. Fewer than three if she has fewer than three questions short of full points (then the heading reads "Things to fix first" with that count; never padded). If she is at full points on all eight, the section is replaced by "Nothing to fix right now. You've covered the basics." (`scorecard.results.noFixes`). |
| Guarantee rule | No sentence says or implies she will be funded or approved. The stage headline and plan lines come from the PRD table. The recommended plan is a suggestion ("A good fit for you"), not a promise. |
| Get my free matches | v1 has no matching or onboarding yet. It opens the shared demo dialog (`landing.md` 4.8) with `common.demo.matches`. Her answers stay in memory and storage for the next screens (see 6). Nothing is sent. |
| Retake | Plain button. Clears answers and goes to the Intro. If the results are saved, it just goes. If they are **not** saved yet (offline banner showing), it first opens the Leave dialog (4.6) with the title "Retake without saving?". |
| Back | The system Back goes to the Details step with everything kept. The top bar shows **Close**, not Back, on Results (Close and Back never appear together). |
| Share | Out of scope for v1. When added later it is a medium-detent sheet with Cancel (HIG Sheets), not another full screen. |

**Save status line (under the H1, a `role="status"` region).**
| State | Text | Controls |
|---|---|---|
| Saving | "Saving your results…" (`scorecard.save.saving`) | none |
| Saved | "Saved." (`scorecard.save.saved`) with a check icon | none |
| Not saved (offline or error) | The message in section 5 | **Try again** button |

### 3.5 Offline and error states (summary)

Defined in section 5. Results are always shown, even when saving fails.

### 3.6 Leave dialog

Pattern from `examples/03-sheet-dialog/` (native `<dialog>`, `showModal()`), but a centred dialog on all sizes, since it is a confirmation.

| | |
|---|---|
| When | Close with answers given and no results; Retake with unsaved results. |
| Content | Title "Leave the Scorecard?" (`scorecard.leave.title`). Body: "Your answers won't be saved." (`scorecard.leave.body`). |
| Buttons | **Keep going** (prominent, gets default focus, the safe choice) and **Leave** (plain, not prominent; it throws work away). Never both prominent. No third button. |
| Close paths | Keep going; Escape (same as Keep going); tapping the scrim (same as Keep going). Leave is only by the Leave button. |
| After Leave | Clears all saved answers and goes to `/` (or to the Intro for Retake). |
| Return focus | After Keep going: to the Close or Retake button that opened it. |
| One at a time | The demo dialog and this dialog never show together. |
| Reduced motion | Instant, or a 100 ms fade. |

## 4. Focus order and announcements (one table)

| Screen | Focus on arrival | Tab order | Announced |
|---|---|---|---|
| Intro | H1 | Close, Start (and Start over), Help | Title change; H1 read |
| Question | H1 ("Question 3 of 8: …") | Back or Close, answers (one tab stop), Next, Help | H1 with position and question; answers by the radio group |
| Question, error | First radio | Same | "Choose an answer to continue." through `aria-describedby` and the live region |
| Details | H1 | Back, first name, email, county, See my results, Help | H1 read |
| Details, error | First invalid field | Same | Field error text plus "2 things to fix." |
| Results | H1 | Close, Get my free matches, Retake, Help (and Try again if shown, directly after the H1 in DOM order, before the stage block) | "Your results are ready." then H1; save status when it changes |
| Leave dialog | Keep going | Keep going, Leave (trapped) | Dialog title and body |

## 5. Saving, loading, offline and errors

**What happens when she presses See my results.** The page works out the score locally with the shared scoring lib first (so she always has a result), and sends the answers, name, email and county to the save function. The server recomputes the score; the server's result is the one that counts. If the two ever differ, the server's wins and is shown.

| State | What she sees | How it is announced |
|---|---|---|
| Loading (the button was pressed) | The button keeps its label, shows a spinner, gets `aria-busy="true"` and `aria-disabled="true"` (not `disabled`, so focus is not lost), and ignores a second press. After 1 second a line appears under it: "Saving your results…" (`scorecard.save.saving`). | Polite region: "Saving your results." once |
| Success | Move to Results. Save status "Saved." | "Your results are ready." |
| Offline (no network, or the request cannot connect) | She still goes to Results, which are shown from the local computation. Under the H1 the status line reads "You're offline, so your results aren't saved yet. They stay on your screen, and we'll try again when you're back." (`scorecard.save.offline`) with **Try again**. No red alarm styling; calm Ochre-free notice (Sable picks the colour; an icon and text carry the meaning). | Polite region: the same sentence |
| Back online | One automatic retry when the browser fires `online`. If it works the status becomes "Saved." and the polite region says "Back online. Your results are saved." (`scorecard.save.recovered`). If it fails, the status stays and nothing else changes. | As stated |
| Server busy or other error (5xx, timeout after 15 s, 429, 403) | Same as offline but the sentence is: "We couldn't save your results just now. They're still here, and you can try again." (`scorecard.save.error`) with **Try again**. For 429 the sentence adds "A lot of people are using this right now. Try again in a minute." (`scorecard.save.busy`). | Polite region |
| Rejected by the server (400: it says a field is wrong) | Stay on the Details step. Show the field's error in the same place as local errors, using the server's field names: first name, email, county. Focus the first one. Any other 400 shows the generic "Something in your answers didn't look right. Please check them and try again." (`scorecard.save.invalid`) as a message above the button; she can go Back to fix answers. | "1 thing to fix." plus the message |
| Try again pressed | The same loading state on that button. Success, offline and error as above. No limit on presses by the UI (the server rate-limits). | As above |

Rules:
- A failed save never costs her the results screen or her answers.
- **Try again** is a real button (44 px), not a link, placed right after the message.
- Error text never shows a stack, a status code or "undefined".
- The email is **not** kept anywhere in her browser after she leaves (see 6).
- The server's response is trusted only for the saved flag and the result. Anything else it sends is ignored.

## 6. What stays on this phone (to match 3.3.7 and keep data minimal)

| Item | Where | When it is cleared |
|---|---|---|
| Her eight answers and the current step | `sessionStorage` (key proposed: `fanm.scorecard.v1`) | Retake, Leave, Start over, or when the tab or app closes |
| First name, email, county | **Memory only** (never written to storage) | Leaving the page, Retake, or a reload |
| The computed result (score, stage, fixes, plan) | Memory only, and stored with the answers after a successful save so that onboarding can read them | As the answers |

After a reload on the Details step, her answers are back and the Details fields are empty. After a reload on Results she lands on the Details step with her answers kept (the result is recomputed once she presses the button again). This is a deliberate trade for privacy, flagged to `security-engineer` and `software-architect` below.

Onboarding (later work, outside v1): it reads this answer set and never asks any of these eight questions again. The first question onboarding asks that the Scorecard did not is where it starts. If the data is gone (new session), onboarding asks, once, and says why.

## 7. Live-region messages (complete list)

1. "Question n of 8" is not a live message; it is in the H1 that receives focus.
2. "Choose an answer to continue." (question error)
3. "2 things to fix." / "1 thing to fix." (details error)
4. "Saving your results."
5. "Your results are ready."
6. The offline, error and recovery sentences from section 5
7. "Saved."

No message is announced twice, and none is announced on first load of a screen except 5.

## 8. Edge cases

| Case | Behaviour |
|---|---|
| She goes Back many times and changes an answer | Later answers are kept. The score is always recomputed from all eight on submit. |
| She opens `/scorecard` in a second tab | Each tab has its own sessionStorage; no conflict. |
| She never finishes | Nothing is sent. Nothing has been asked of her except answers kept on this phone. |
| Double tap on an answer | One advance. |
| Very long first name | Allowed up to the server's limit (field `maxlength` matches SPEC); wraps in the H1; never truncated. |
| Name with accents or apostrophes | Allowed. The H1 reads it as text. |
| Text at 200% | Rows wrap to many lines; 44 px is a minimum, not fixed height. Next stays after the last row, reachable by scrolling. |
| Reduce Transparency or high contrast | Nothing on this page is glass, so no change is needed. |
| Reduce Motion | Fades become instant swaps; bar and count-up show the final value. |
| JavaScript fails to load | The Scorecard cannot run (it is an app screen). `index.html` shows a `<noscript>` line "The Scorecard needs JavaScript. You can read about it on the home page." (`common.noscript`). |
| Mid-quiz the service worker updates | The update waits until she is on the Intro or Results or reloads; it never replaces the page mid-question. (Message for `pwa-engineer`.) |

## 9. Acceptance (for `qa-engineer`)

1. **Keyboard only:** complete all 8 questions with Tab, arrow keys, Space and Enter, enter details, and reach Results. No step advances without Enter or Next.
2. **Touch:** tapping an answer advances once after about 250 ms, and a double tap does not skip a question. Playwright: `page.tap`, then assert the heading changed once.
3. **Screen reader (manual, VoiceOver on iPhone):** selecting an answer does not advance; the H1 is read with "Question n of 8" on each new screen; the error is read; the results announce. Record in `docs/qa/`.
4. **Details:** the button is dimmed and `aria-disabled` until a name and a valid email exist; pressing it dimmed shows errors and focuses the first bad field; the errors have text and an icon; `aria-invalid` and `aria-describedby` are set.
5. **Offline:** load `/scorecard`, go offline, finish, see Results plus the offline message and Try again; go online and see "Saved."
6. **Server error:** with a mocked 500 the Results show with the error message and Try again; with a mocked 400 on the email the Details step stays and the email field is focused.
7. **Results:** known answers give the known score, stage and the three fixes (use the unit-test fixtures). No guarantee words anywhere on the screen.
8. **Focus:** every step moves focus to the H1; nothing is covered by a bar at 200% text and 320 px.
9. **Targets:** every control is at least 44x44 CSS px (axe `target-size` as a floor, plus a bounding-box check).
10. **Reduced motion:** with `prefers-reduced-motion: reduce`, there is no slide, no count-up, and the bar is full at once.
11. **axe** (wcag2a, wcag2aa, wcag21aa, wcag22aa): 0 violations on the Intro, a question, the question error, Details, the Details error, Results, Results with the offline message, and the Leave dialog.
12. **Storage:** after Results, `sessionStorage` has the answers but no name, email or county; `localStorage` is empty of Scorecard data.

## 10. Open items for other owners (through the orchestrator)

- `copywriter`: all `scorecard.*` and `common.*` keys named here; the consent line; the privacy line on the Intro; the two save messages; the "Get my free matches" demo line (`common.demo.matches`).
- `software-architect`: the status codes and field names the Function returns for the 400, 413, 429 and 5xx cases above, and what is stored (the consent and privacy lines depend on it). Also confirm the optional county, and whether name and email are stored in v1 at all.
- `security-engineer`: the `sessionStorage` choice in section 6 (answers only; no name, email, county).
- `product-lead`: the PRD says the button "enables only with a name and a valid email". This spec reads that as `aria-disabled` with a reason line, so the button stays discoverable. Confirm.
- `pwa-engineer`: do not swap the service worker version mid-question.
- `ui-designer-apple-liquid-glass`: the notice colour and icon for "not saved yet" (calm, not alarming), and the Paper focus ring on Terracotta and Forest.
- `frontend-builder`: auto-advance only on real pointer clicks (section 3.2); the history and focus rules (section 2).
