---
name: tailwind-daisyui
description: "Using Tailwind and DaisyUI with the Fanm themes: tokens, utility discipline, dark mode. Use when styling components."
user-invocable: false
metadata:
  roster-skill: "Tailwind + DaisyUI"
  lead: frontend-builder
  shared-by: "ui-designer-apple-liquid-glass"
---
# Tailwind + DaisyUI

- Themes `fanm-light` and `fanm-dark` are defined once (Tailwind/DaisyUI config) from the Fanm palette tokens. Switch with `data-theme`, following `prefers-color-scheme` unless she chooses.
- Use theme tokens (`bg-base-100`, `text-primary`, custom tokens such as `bg-paper`) instead of hex values.
- Glass surfaces get a shared utility class (e.g. `.glass-surface`) with the solid fallback built in; don't hand-roll blur per component.
- Focus: a shared `focus-visible` style (2px Terracotta ring, 3px offset) on every interactive element.
- Keep class lists readable; extract a component when a pattern repeats 3 times.
- Check DaisyUI component defaults for contrast in both themes before using them.
