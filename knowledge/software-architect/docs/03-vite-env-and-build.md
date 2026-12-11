# Vite env variables, modes and the static build

Source: https://vite.dev/guide/env-and-mode (fetched 2026-12-11)

- `import.meta.env` constants are **statically replaced at build time**: `MODE`, `BASE_URL`, `PROD`, `DEV`, `SSR`.
- **Only `VITE_`-prefixed variables reach client code.** `DB_PASSWORD` in `.env` is `undefined` in the browser; `VITE_SOME_KEY` is inlined into the bundle.
- Docs, verbatim intent: **`VITE_*` variables should not contain sensitive information such as API keys**; they are bundled into source at build time. Use serverless functions to secure secrets.
- Values are always **strings** (`VITE_DEMO_MODE=true` is `"true"`): convert explicitly.
- Load order: `.env` < `.env.local` < `.env.[mode]` < `.env.[mode].local`; variables already in the process environment win over files. `*.local` files are git-ignored by convention and may hold local secrets; add `*.local` to `.gitignore`.
- Modes: `vite` = development, `vite build` = production; `--mode staging` loads `.env.staging`. `NODE_ENV` and mode are different things.
- HTML can use `%VITE_X%` replacement.

## Fanm architecture rules
- Exactly one client flag: `VITE_DEMO_MODE` (string, Builds scope). Nothing else is `VITE_`.
- Browser → `/api/*` (same origin) → Function → Claude / GitHub. The browser never holds a key.
- CI scans `dist/` for secret patterns and for any env var name not on the allow-list (see example 03).
