# Sheets (Apple HIG)

Source: https://developer.apple.com/design/human-interface-guidelines/sheets (fetched 2026-12-11; button placement updated March 24, 2026)

- A sheet is for a **scoped task closely related to the current context**. For complex or long flows, use a **full-screen modal** instead.
- **Display only one sheet at a time.** If an action inside a sheet needs another sheet, close the first.
- Buttons: **Cancel** (dismiss without saving), **Done** (finish or save), **Back** (previous step; does not dismiss). **Pair Done with Cancel or Back**; never Done alone. **Never show Cancel, Done and Back together.**
- iOS single-view sheet: **Cancel leading, Done trailing**.
- Multi-step sheet: step 1 has Cancel (leading) and an **inactive Done**; later steps replace Cancel with **Back**; the final step makes Done active.
- Detents: **large** (full) and **medium** (about half). Use medium for progressive disclosure; skip it when content needs full height (compose).
- **Include a grabber** in a resizable sheet; it also works with VoiceOver.
- **Support swipe to dismiss.** If there are unsaved changes, confirm with an action sheet.
- Nonmodal sheets (iOS) let people keep working in the parent view.

## Fanm application
- "Save this opportunity" and "Share results" are sheets (medium detent). Onboarding (5 steps) is **full-screen**, not a sheet.
- Every swipe or drag dismissal also has a visible **Cancel** button (WCAG 2.5.7 Dragging Movements) and **Escape** on keyboards.
- On the web: native `<dialog>` opened with `showModal()` traps focus and closes on Escape; return focus to the button that opened it.
