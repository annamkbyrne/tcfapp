# Accessibility (Apple HIG)

Source: https://developer.apple.com/design/human-interface-guidelines/accessibility (fetched 2026-12-11)

## Contrast minimums
| Text size | Weight | Minimum ratio |
|---|---|---|
| Up to 17 pt | All | 4.5:1 |
| 18 pt | All | 3:1 |
| All | Bold | 3:1 |

Fanm is stricter where WCAG 2.2 AA differs: WCAG "large text" is 18pt (24px) regular or 14pt (~18.66px) bold. Use 4.5:1 for everything under 24px regular.

## Touch targets
| Platform | Default | Minimum |
|---|---|---|
| iOS, iPadOS | 44x44 pt | 28x28 pt |
| watchOS | 44x44 pt | 28x28 pt |
| macOS | 28x28 pt | 20x20 pt |
| visionOS | 60x60 pt | 28x28 pt |

Spacing: about **12 pt padding around bezelled** elements and **24 pt around unbezelled** ones. Fanm: every tap target ≥ 44x44 CSS px (WCAG 2.2 2.5.8 minimum is 24x24).

## Other rules
- **Support larger text sizes**: allow enlargement to at least **200%**.
- Offer **alternatives to gestures**: anything done by swipe or drag also has a button.
- **Be cautious with fast-moving and blinking animation.** With Reduce Motion on, tighten springs, replace x/y/z transitions with **fades**, and avoid animated blur and depth changes.
- Minimise timed UI; give people control of auto-dismissing content.
- Respect Reduce Transparency, Increase Contrast and Bold Text.
