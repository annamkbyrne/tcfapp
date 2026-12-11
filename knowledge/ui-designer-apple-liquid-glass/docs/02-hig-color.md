# Color (Apple HIG)

Source: https://developer.apple.com/design/human-interface-guidelines/color (fetched 2026-12-11)

## Rules that apply to Fanm
- **Avoid using the same color to mean different things.** Terracotta = primary action; status colours (Palm, Amber, Rouge, Atlantic) only mean status.
- **Make sure all colors work in light, dark and increased-contrast contexts.** Fanm checks every pair in `fanm-light` and `fanm-dark`.
- **Avoid relying solely on color** to differentiate objects, show interactivity or communicate essential information. Pair status colours with an icon and a word.
- **Avoid colors that make content hard to perceive**: insufficient contrast and colour-blindness both matter.
- **Consider cultural meaning** of colours.
- **Consider how artwork and translucency affect nearby colors.**

## Liquid Glass color
- Liquid Glass has **no inherent colour**; it takes colour from content behind it.
- **Apply color sparingly to Liquid Glass**, and to symbols or text on it. Reserve it for elements that truly benefit from emphasis, such as **status indicators or primary actions**; for a primary action, tint the control's background.
- **Avoid similar colors in control labels if the background is colorful.** Prefer monochrome bars over colourful content (the tab-bar page says the same).
- **Be aware of the placement of color in the content layer**: avoid similar colours overlapping between content and controls.

## Brand
- **Consider a limited palette that coordinates with the logo**; subtle colour communicates brand while deferring to content.
- **Avoid using only color to indicate focus** (Fanm: 2px Terracotta ring with 3px offset **and** the native focus outline shape).
- Use sRGB colour profiles for images; P3 is optional enhancement.
