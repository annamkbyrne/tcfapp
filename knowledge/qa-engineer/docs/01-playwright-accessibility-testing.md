# Accessibility testing with Playwright and axe

Source: https://playwright.dev/docs/accessibility-testing (fetched 2026-12-11)

- Uses **`@axe-core/playwright`**: `import AxeBuilder from '@axe-core/playwright'` (CommonJS: `require('@axe-core/playwright').default`).
- Basic scan: `const results = await new AxeBuilder({ page }).analyze(); expect(results.violations).toEqual([]);`
- **`analyze()` scans the page in its current state.** Open menus, dialogs and error states with locators first, and `waitFor()` the state before scanning.
- **`.include(selector)`** limits the scan; **`.exclude(selector)`** skips an element *and all its descendants* for *all* rules (use sparingly).
- **`.withTags([...])`** limits to WCAG rules: `wcag2a, wcag2aa, wcag21a, wcag21aa` (add `wcag22aa` for WCAG 2.2). Default runs best-practice rules too.
- **`.disableRules(['duplicate-id'])`** temporarily disables a rule by id.
- Known issues: snapshot a **fingerprint** (`{rule: v.id, targets: v.nodes.map(n => n.target)}`), **never** the whole violations array (it holds HTML snippets and is fragile).
- Attach full results for debugging: `testInfo.attach('accessibility-scan-results', { body: JSON.stringify(results, null, 2), contentType: 'application/json' })`.
- Share config with a **fixture**: `base.extend({ makeAxeBuilder: async ({ page }, use) => use(() => new AxeBuilder({ page }).withTags([...]).exclude(...)) })`.
- **Disclaimer from the docs:** automated tests catch only some problems; combine with manual assessment (Accessibility Insights for Web) and inclusive user testing.

## Fanm rule
Scan every page **state** (default, error, empty, dialog open) in **both themes** (`fanm-light`, `fanm-dark`), with `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`. Zero violations to merge. No `exclude()` without a linked issue and a security/QA owner.
