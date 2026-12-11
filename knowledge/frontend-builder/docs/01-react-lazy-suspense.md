# Code splitting with React `lazy` and `Suspense`

Source: https://react.dev/reference/react/lazy (fetched 2026-12-11)

- `const Scorecard = lazy(() => import('./Scorecard.jsx'))` defers loading a component's code until it first renders.
- `load` must return a Promise (or thenable) resolving to a module whose **`.default`** is a component: the lazy module must use a **default export**.
- React calls `load` **once**; the Promise and its result are cached.
- If the Promise rejects, React throws the reason to the **nearest Error Boundary**: wrap lazy routes in one (offline chunk loads fail!).
- While loading, rendering **suspends**; wrap it (or a parent) in `<Suspense fallback={…}>`.
- **Declare `lazy` at module top level, never inside a component**, or state resets on every re-render.

## Fanm rules
- Lazy-load every route except Home and the Scorecard's first question (first paint under budget).
- Fallback is a skeleton with the same layout height (no layout shift) and an `aria-busy="true"` region, not a spinner alone.
- An Error Boundary around routes shows "This page needs a connection. Try again." with a Retry button when a chunk fails offline.
- The service worker precaches route chunks after first load so repeat visits work offline.
