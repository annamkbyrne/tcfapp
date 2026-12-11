# Tab bars (Apple HIG)

Source: https://developer.apple.com/design/human-interface-guidelines/tab-bars (fetched 2026-12-11; page updated June 8, 2026)

- **Use a tab bar for navigation, not for actions.** Actions that act on the current view belong in a toolbar.
- **Keep the tab bar visible** when people move between sections. The exception is a modal view covering it, because a modal is temporary.
- **Use the right number of tabs**: fewer is easier. Avoid overflow (a "More" tab hides content). On iPad, aim for **five or fewer** by default.
- **Don't disable or hide tab bar buttons**, even when their content is unavailable. If a section is empty, **explain why**.
- **Include tab labels**, single words where possible. Prefer filled icons.
- **Badges only for critical information**, so they keep their meaning.
- **Avoid colouring tab labels like the content background**; prefer monochrome over colourful content.
- iOS: the tab bar **floats above content at the bottom** on a Liquid Glass background; it can minimise on scroll and restore on tap or scroll-to-top. A **search tab** can sit at the trailing end.
- Tabs preserve each section's own navigation state when people switch.

## Fanm application
- The PRD sets **five tabs** (PRD line 383: Issue, Edit, Path, Table, Profile). Part VII replaces magazine terms with plain language, so the proposed labels are **Matches, Funding, Path, Ask, Profile** (one word each; final words come from `copywriter`, confirmed by `product-lead`). Five fits without a "More" tab.
- The Scorecard is a flow reached from the landing page and the Path tab, not a tab of its own.
- Funding with no saved items still shows its tab, with an empty state explaining how to save one.
- The tab bar is hidden only while a full-screen modal (onboarding) is open.
- Each tab keeps its own scroll position and sub-route; returning to a tab restores them.
- On the web: `<nav aria-label="Main">` with links, `aria-current="page"` on the active tab, bottom padding of `env(safe-area-inset-bottom)`.
