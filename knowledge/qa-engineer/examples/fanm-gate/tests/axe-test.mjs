// Example 2 (part 1): shared axe fixture. https://playwright.dev/docs/accessibility-testing
import { test as base, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
export const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
export const test = base.extend({
  makeAxeBuilder: async ({ page }, use) => { await use(() => new AxeBuilder({ page }).withTags(WCAG)); },
});
export { expect };
// Stable fingerprint for snapshots of known issues; never snapshot whole violations.
export const fingerprint = (r) => r.violations.map((v) => ({ rule: v.id, targets: v.nodes.map((n) => n.target) }));
