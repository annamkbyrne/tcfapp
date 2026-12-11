// Release-gate config (qa-engineer). Serves the BUILT app (never the dev server) through tests/e2e/server.mjs,
// which sends the netlify.toml headers and calls the real Scorecard handler with an in-memory store.
// Local run:  npm run build && npx playwright test --trace off
// Deploy Preview / main:  BASE_URL=https://<preview-url> npx playwright test   (skips the local server)
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const CI = !!process.env.CI;
const PORT = Number(process.env.E2E_PORT || 4173);
const baseURL = process.env.BASE_URL || `http://127.0.0.1:${PORT}`;
// A second build with VITE_DEMO_MODE=false, served on its own port, for tests/e2e/demo-mode.spec.js.
const OFF_PORT = PORT + 1;
const OFF_DIST = join(tmpdir(), 'fanm-e2e-demo-off');
process.env.E2E_DEMO_OFF_URL = process.env.E2E_DEMO_OFF_URL || `http://127.0.0.1:${OFF_PORT}`;

// The sandbox has a Chromium build that differs from the one this Playwright version expects.
// Use it when it exists; CI (no such file) falls back to the browser `npx playwright install` provides.
const SANDBOX_CHROMIUM = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const launchOptions = existsSync(SANDBOX_CHROMIUM) ? { executablePath: SANDBOX_CHROMIUM } : {};

const chromium = { defaultBrowserType: 'chromium', launchOptions };

const projects = [
  // "iPhone-class" mobile at 390 px. Chromium engine so service workers and offline work (WebKit has no SW support in Playwright).
  { name: 'mobile', use: { ...devices['iPhone 13'], ...chromium } },
  { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, ...chromium } },
];
// Real WebKit (Safari engine) in CI only: `npx playwright install webkit`. Not runnable in the sandbox.
if (CI) projects.push({ name: 'iphone-webkit', use: { ...devices['iPhone 13'] }, grepInvert: /@pwa/ });

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.js',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  workers: CI ? 2 : undefined,
  globalTimeout: 15 * 60 * 1000,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL,
    trace: CI ? 'on-first-retry' : 'off',
    locale: 'en-US',
    timezoneId: 'America/New_York',
    // Pure UI specs run without a worker so they are predictable. tests/e2e/pwa.spec.js turns workers on.
    serviceWorkers: 'block',
  },
  projects,
  webServer: process.env.BASE_URL ? undefined : [
    {
      command: 'npm run build && node tests/e2e/server.mjs',
      url: baseURL,
      reuseExistingServer: !CI,
      timeout: 120_000,
      env: { PORT: String(PORT) },
    },
    {
      command: `npx vite build --outDir "${OFF_DIST}" --emptyOutDir && node tests/e2e/server.mjs`,
      url: `http://127.0.0.1:${OFF_PORT}`,
      reuseExistingServer: !CI,
      timeout: 120_000,
      env: { PORT: String(OFF_PORT), E2E_DIST: OFF_DIST, VITE_DEMO_MODE: 'false' },
    },
  ],
});
