// Example 3: service worker + offline. https://playwright.dev/docs/service-workers
import { test, expect } from '@playwright/test';

async function waitForControl(page) {
  await page.evaluate(async () => {
    if (navigator.serviceWorker.controller) return;
    await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
  });
}

test('shell loads offline from the service worker @pwa', async ({ page, context }) => {
  const swReady = context.waitForEvent('serviceworker');
  await page.goto('/');
  await swReady;
  await waitForControl(page);

  const online = await page.reload();
  expect(online.fromServiceWorker()).toBe(true); // navigation went through the SW fetch handler

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('From scattered to funded, together.');
  await expect(page.getByRole('status')).toHaveText("You're offline. Saved pages still work.");
  await context.setOffline(false);
});

test('Functions are network-only, never cached @pwa', async ({ page, context }) => {
  await page.goto('/');
  await waitForControl(page);
  const a = await page.evaluate(() => fetch('/.netlify/functions/ping').then((r) => r.json()));
  await context.setOffline(true);
  const failed = await page.evaluate(() => fetch('/.netlify/functions/ping').then(() => false, () => true));
  expect(a.ok).toBe(true);
  expect(failed).toBe(true); // offline means a real failure, not a stale cached answer
  const names = await page.evaluate(async () => (await caches.open('fanm-shell-v1').then((c) => c.keys())).map((r) => new URL(r.url).pathname));
  expect(names.some((p) => p.startsWith('/.netlify/functions/'))).toBe(false);
  await context.setOffline(false);
});
