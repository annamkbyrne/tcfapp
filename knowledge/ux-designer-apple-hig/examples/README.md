# Wren's worked examples

| Example | What good looks like | Checked |
|---|---|---|
| `01-scorecard-flow/scorecard-flow-spec.md` | A flow spec tied to the PRD Part VII questions and the HIG: full-screen modal (not a sheet) for 9 steps, one prominent button, button alternatives to gestures, edge cases, testable acceptance | Reviewed against `../docs/` and PRD #13 (a spec, nothing to run) |
| `02-accessible-question/` | One Scorecard question: native radio group in a fieldset, visible error linked with `aria-describedby`, focus management, 44px targets | `question.spec.mjs`: 4/4 pass |
| `03-sheet-dialog/` | A bottom sheet built on `<dialog>`: Cancel leading, Done trailing, Escape dismisses (no drag needed), focus returns to the opener, 35% scrim | `sheet.spec.mjs`: 3/3 pass |

## How they were run (2026-12-11)
These used `@playwright/test` 1.63.0 and `@axe-core/playwright` 4.14.1 (axe-core 4.14.1), installed in a scratch folder, with Chromium and `--trace off`. axe tags were `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`.

```
7 passed (2.1s)
```

## What a negative check showed
A broken copy of `question.html` had the `<legend>` removed and the progress text set to a light grey (#B8B0A8).
- axe reported **`color-contrast`**.
- axe did **not** report the missing legend. The radios still have labels, so axe sees no rule broken.

That is why the spec also checks `getByRole('group', { name: 'Do you know your personal credit score?' })`. Automated scans catch only part of the problem, as the Playwright docs say. Keyboard and screen-reader passes are still needed.
