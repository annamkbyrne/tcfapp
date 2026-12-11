# Accessibility rules for flows (Apple HIG)

Source: https://developer.apple.com/design/human-interface-guidelines/accessibility (fetched 2026-12-11)

- Touch targets: **44x44 pt** default, **28x28 pt** minimum on iOS. Padding about 12 pt around bezelled and 24 pt around unbezelled controls.
- Text contrast **4.5:1** up to 17 pt, **3:1** at 18 pt or bold.
- Allow text enlargement to **at least 200%** without loss of content or function.
- **Offer alternatives to gestures**: anything done by swipe, drag or long press also has a simple tap control.
- **Minimise timed interactions**; let people extend or stop anything that times out.
- With **Reduce Motion**, replace slides and zooms with fades.
- Make the VoiceOver reading order match the visual order; give every control a clear label.

## Flow checklist (Wren)
1. Every step reachable and completable by keyboard alone and by VoiceOver alone.
2. Every drag/swipe has a button alternative.
3. Focus moves to the new step's heading on step change; nothing is hidden under the sticky tab bar (WCAG 2.4.11 Focus Not Obscured).
4. Errors say what happened and how to fix it, next to the field and in a summary.
5. Help ("Questions? Ask the assistant") is in the same place on every screen (WCAG 3.2.6 Consistent Help).
