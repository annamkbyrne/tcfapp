# Vite env in front-end code

Source: https://vite.dev/guide/env-and-mode (fetched 2026-12-11)

- `import.meta.env.MODE`, `.DEV`, `.PROD`, `.BASE_URL` are build-time constants; `if (import.meta.env.DEV)` blocks are tree-shaken from production.
- Only `VITE_*` variables reach the browser, **as strings**, and they are **inlined into the bundle**, visible to anyone. Never put a key in one.
- Fanm has exactly one: `VITE_DEMO_MODE`. Read it once:
  ```js
  export const DEMO = import.meta.env.VITE_DEMO_MODE === 'true';
  ```
- Calls to Claude or GitHub go to same-origin `/api/*` Functions; the front end never sees a key.
- TypeScript: augment `ImportMetaEnv` in `src/vite-env.d.ts` (no `import` lines in that file).
