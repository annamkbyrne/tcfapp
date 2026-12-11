# Scorecard flow spec (Wren)

Owner: ux-designer-apple-hig. Sources: PRD Part VII #13 (questions, scoring, results), HIG tab bars, sheets, buttons, text fields, accessibility (see `../../docs/`).

## Journey
Landing → "Take the 2-minute Scorecard" → Q1 … Q8 (one per screen) → details (first name, email, county) → Results → "Get my free matches" → onboarding (prefilled).

## Presentation
- **Full-screen modal**, not a sheet: 9 steps is a "complex or prolonged flow" (HIG Sheets). The tab bar is hidden while it is open, which HIG allows for modals.
- Top bar: **Close** (leading) on Q1; **Back** (leading) from Q2 on. Never Close, Back and Done together. Close with answers given asks "Leave the Scorecard? Your answers won't be saved." (Leave / Keep going).
- Progress: "Question 3 of 8" as text **and** a bar (`role="progressbar"`, `aria-valuenow`). Not colour alone.

## One question screen
| Element | Rule |
|---|---|
| Heading | The question as `<h1>`, gets focus on arrival |
| Answers | Native radio group in a `<fieldset>` with `<legend>` = the question; each option a full-width row ≥ 44px tall |
| "Prefer not to say" (Q8) | A normal option, same style; scores 1 (PRD) |
| Next | The one prominent (Terracotta) button; enabled always; with no answer it shows an inline error instead of silently doing nothing |
| Error | "Choose an answer to continue." next to the group, linked with `aria-describedby`, group gets `aria-invalid`, focus moves to the first radio |
| Swipe | Swipe left/right is **not** used; Back and Next buttons only (no gesture-only actions) |
| Timing | No timers |

## Details step
- Labels visible above fields; placeholder only as example text.
- `autocomplete="given-name"`, `type="email" autocomplete="email"`, county as a 3-option radio group (Miami-Dade, Broward, Palm Beach), not a free-text field.
- Email validated on blur. Consent line under the button (copy from `copywriter`).

## Results
- Announce "Your results are ready" in a polite live region; focus moves to the score heading.
- Shows score, stage (I–V), headline, three fix lines, recommended plan, one button: **Get my free matches**.
- Never says or implies guaranteed funding (PRD hard rule).
- Share is a **medium-detent sheet** with Cancel, not a second full-screen view.

## Edge cases
| Case | Behaviour |
|---|---|
| Offline mid-quiz | Answers live in memory and `sessionStorage`; submit waits with "You're offline. We'll send it when you're back." |
| Back after results | Returns to Q8 with answers kept |
| Text at 200% | Options wrap; nothing truncated; Next stays reachable (not obscured by a sticky bar) |
| Reduce Motion | Step change is a fade, no slide |
| Screen reader | Order: progress → question → options → error → Next |

## Acceptance (for product-lead / qa-engineer)
- Keyboard only: complete all 8 questions with Tab, arrow keys, Space and Enter.
- axe (wcag2a, wcag2aa, wcag21aa, wcag22aa): 0 violations on question, error and results states, in both themes.
- Every tap target ≥ 44x44 CSS px.
