---
name: fanm-design-system
description: "The Fanm design system: palette, fonts, DaisyUI fanm-light and fanm-dark themes, and contrast rules. Use whenever choosing colours, type or components."
user-invocable: false
metadata:
  roster-skill: "Fanm design system"
  lead: ui-designer-apple-liquid-glass
  shared-by: "frontend-builder, ux-designer-apple-hig"
---
# Fanm design system

Palette (PRD Part VII): Paper `#F4EEE4`, Ink `#161412`, Terracotta `#B5552F`, Forest `#1E3A2B`, Bone `#E8DFD0`, Blush `#E9C6B1`, Oxblood `#7A2E2A`, Cocoa `#4A2C22`, Taupe `#5E574F`, Tonal green `#2D5641`, Ochre `#C8913A`.

Type: Bodoni Moda (logo only), Jost (UI and body, min 17px), Playfair Display italic (editorial accents), DM Mono (numbers, labels). Self-hosted.

Contrast rules: Terracotta buttons use **white** text (cream on Terracotta fails); no Ochre text on Forest; no Forest headings on Blush; Taupe is the secondary text colour on Paper and Bone. Check every new pair at 4.5:1 (3:1 for large text).

Themes: DaisyUI `fanm-light` (Paper base) and `fanm-dark` (Ink/Cocoa base), defined once in the Tailwind config as tokens. Components use tokens, never raw hex.

Focus ring: 2px Terracotta with a 3px offset on every interactive element.
