# Frontend-builder worked examples

Run on 2026-12-11 with Node 22, React 19.3.1, esbuild 0.28.2, Tailwind CSS 4.3.5, daisyUI 5.8.3 and the pre-installed Playwright Chromium.

| Example | What good looks like | Run | Result |
|---|---|---|---|
| `01-scorecard-logic/` | Pure scoring logic, kept apart from React, that follows the PRD exactly: score = round(pts/24×100), the five stages, top 3 fixes lowest-first with ties broken in the order 2,3,1,4,6,7,8,5 and full-mark questions skipped, and "Prefer not to say" = 1 | `node --test` (in the folder) | 7/7 pass |
| `02-daisyui-theme/` | `app.css` holds the `fanm-light` (default) and `fanm-dark` (`prefersdark`) themes as `@plugin "daisyui/theme"` blocks with built-in themes off. Every `*-content` colour passes 4.5:1 on its colour, and Tailwind's `dark:` variant follows the daisyUI theme | compile, then `node check-theme.mjs out.css` | PASS (20 pairs) |
| `03-lazy-route/` | A top-level `lazy()` route wrapped in an error boundary and `<Suspense>`. The fallback is a `role="status"` message, and a failed chunk shows a `role="alert"` with Try again instead of a blank screen | `node check-lazy.mjs` | 5/5 PASS |

## How 02 was run
```bash
tailwindcss -i app.css -o out.css   # @tailwindcss/cli 4.3.5 with daisyui 5.8.3 installed
node check-theme.mjs out.css
```
The check reads the compiled `[data-theme="fanm-…"]` blocks, so it tests what daisyUI actually emitted, not the source. It also confirms that `fanm-dark` is wired to `prefers-color-scheme: dark`. The contrast maths is Sable's `ui-designer-apple-liquid-glass/examples/01-palette-contrast/contrast.mjs`, so it is not duplicated here.

**Negative check:** with `--color-primary-content` set to Paper (#F4EEE4) instead of white, the check printed `FAIL fanm-light primary: 4.23:1`. White on Terracotta is 4.88:1, which is why buttons use white text.

## How 03 was run
`check-lazy.mjs` builds `src/` with esbuild, using `splitting: true` and ESM output, which gives the same kind of dynamic-import chunk that Vite produces. It serves the build to Chromium through `page.route` and holds back the `Results-*.js` chunk so the fallback can be seen. It proves four things:
1. The chunk is **not** downloaded on first load.
2. The fallback "Loading your results…" is shown as a status.
3. The results screen renders once the chunk arrives.
4. When the chunk request is aborted, the error boundary appears.

Error boundaries still have to be class components in React 19, because no hook catches render errors. That is why `RouteErrorBoundary` is a class.

The same patterns apply in the real Vite app. The only difference is that Vite names its chunks `assets/Results-[hash].js`.
