# daisyUI themes (Tailwind CSS v4)

Source: https://daisyui.com/docs/themes/ (fetched 2026-12-11)

- Configure in CSS: `@import "tailwindcss"; @plugin "daisyui" { themes: light --default, dark --prefersdark; }`. `--default` = default theme, `--prefersdark` = used when `prefers-color-scheme: dark`.
- `themes: false` disables all built-in themes (Fanm does this and defines its own).
- **Custom theme**: `@plugin "daisyui/theme" { name: "…"; default: true; prefersdark: false; color-scheme: light; --color-base-100: …; --color-base-content: …; --color-primary: …; --color-primary-content: …; … }` with the full set of `--color-*` tokens (`base-100/200/300/content`, `primary`, `secondary`, `accent`, `neutral`, `info`, `success`, `warning`, `error`, each with `-content`), plus `--radius-selector/field/box`, `--size-selector/field`, `--border`, `--depth`, `--noise`.
- Apply with `data-theme="name"` on `<html>` or any element (themes nest).
- To make Tailwind's `dark:` follow a daisyUI theme: `@custom-variant dark (&:where([data-theme=fanm-dark], [data-theme=fanm-dark] *));`.

## Fanm
- Two themes: `fanm-light` (default) and `fanm-dark` (`prefersdark`); a user toggle in Profile overrides and is saved.
- Every `-content` colour is the contrast-checked partner of its base (Sable's checker): `--color-primary` Terracotta with `--color-primary-content` white (4.88:1).
- Components use tokens (`btn-primary`, `bg-base-100`), never raw hex.
