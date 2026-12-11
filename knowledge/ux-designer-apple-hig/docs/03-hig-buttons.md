# Buttons (Apple HIG)

Source: https://developer.apple.com/design/human-interface-guidelines/buttons (fetched 2026-12-11)

- **Make buttons easy to use**: enough space around each to distinguish and hit it (targets: 44x44 pt, see accessibility doc).
- **Always include a press state** for custom buttons.
- **Use a prominent style for the most likely action** in a view; only one or two prominent buttons per view.
- **Use style, not size, to distinguish the preferred choice** among options of the same set.
- **Avoid button label colours similar to the content background.**
- **Each button clearly communicates its purpose**: icon, text or both. **Use text when a short label is clearer than an icon.** Familiar actions get familiar icons (share, close).
- **Primary role = the choice people are most likely to make.** In a sheet, the primary button can respond to Return.
- **Never give a destructive action the primary role**, even if it is the likely choice; people press prominent buttons without reading.
- iOS: **show an activity indicator inside the button** for actions that don't complete instantly.

## Fanm application
- One Terracotta (prominent) button per screen: "See my results", "Save", "Approve".
- "Discard proposal" in the Console is a plain (non-prominent) button with a confirm step.
- Loading: the button keeps its label, adds a spinner, sets `aria-busy="true"` and `disabled` to stop double submits; the result is announced in a live region.
