// Example 1: release-gate config. https://playwright.dev/docs/test-configuration
import { defineConfig, devices } from '@playwright/test';
const CI = !!process.env.CI;
const PORT = 4173;
const baseURL = process.env.BASE_URL || `http://localhost:${PORT}`; // a Deploy Preview URL in CI

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  globalTimeout: 15 * 60 * 1000,
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, trace: CI ? 'on-first-retry' : 'off' },
  projects: [
    // Service workers only work in Chromium, so PWA tests run here.
    { name: 'android', use: { ...devices['Pixel 7'] } },
    // iPhone uses WebKit. Run it in CI with `npx playwright install webkit`. Not run in this sandbox.
    { name: 'iphone', use: { ...devices['iPhone 13'], serviceWorkers: 'block' }, grepInvert: /@pwa/ },
  ],
  webServer: process.env.BASE_URL ? undefined : {
    command: `node server.mjs`, url: baseURL, reuseExistingServer: !CI, env: { PORT: String(PORT) },
  },
});
