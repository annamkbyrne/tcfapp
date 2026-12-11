# Text fields (Apple HIG)

Source: https://developer.apple.com/design/human-interface-guidelines/text-fields (fetched 2026-12-11)

- Use a text field for **small amounts of information** (name, email); use a text view for long text.
- **Placeholder text is a hint, not a label**: it disappears on typing, so include a **separate visible label**.
- **Use secure fields for passwords.**
- **Match field size to the expected text.**
- **Space fields evenly, stack vertically**, keep consistent widths.
- **Tab order flows as people expect.**
- **Validate when it makes sense**: email on leaving the field; usernames/passwords before leaving the field.
- **Use a number formatter** for numeric data; don't assume presentation, it varies by locale.
- **Show the right keyboard type** on iOS.
- iOS: offer a **Clear button** at the trailing end.

## Fanm application (web)
- `<label for>` on every field; placeholder only as an example ("you@business.com").
- Keyboards: `type="email"`, `inputmode="numeric"`, `autocomplete="email"`, `autocomplete="organization"`, `autocomplete="current-password"` (lets password managers fill it, WCAG 3.3.8 Accessible Authentication).
- Errors: shown on blur for email, with text and an icon, linked by `aria-describedby`, and the field gets `aria-invalid="true"`. Never colour alone.
- Annual revenue uses `Intl.NumberFormat('en-US', {style:'currency', currency:'USD'})` for display only.
- Never ask for information already given (WCAG 3.3.7 Redundant Entry): Scorecard answers prefill onboarding.
