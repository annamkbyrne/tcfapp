// Proves install.js in Chromium (synthetic beforeinstallprompt) and with an iPhone profile (WebKit is not installed here,
// so the iPhone run uses Chromium with the iPhone user agent: enough to test our branching logic).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");
const html = readFileSync(new URL("./page.html", import.meta.url), "utf8");
const js = readFileSync(new URL("./install.js", import.meta.url), "utf8").replace("export function", "function");
let failed = 0;
// Serve the page from a real origin (localStorage throws on about:blank).
async function open(context) {
  const page = await context.newPage();
  await page.route("https://fanm.test/**", (route) => route.fulfill({ contentType: "text/html", body: html }));
  await page.goto("https://fanm.test/");
  return page;
}
const check = (ok, msg) => { console.log(`${ok ? "PASS" : "FAIL"}: ${msg}`); if (!ok) failed++; };

const browser = await chromium.launch();
try {
  // Android / Chromium path
  const android = await open(await browser.newContext());
  await android.addScriptTag({ content: `${js}; window.result = setupInstall();` });
  check(await android.locator("#install").isHidden(), "Install button is hidden until the browser says the app is installable");
  await android.evaluate(() => {
    const e = new Event("beforeinstallprompt", { cancelable: true });
    e.prompt = () => { window.promptCalls = (window.promptCalls ?? 0) + 1; return Promise.resolve({ outcome: "accepted" }); };
    window.dispatchEvent(e);
    window.defaultPrevented = e.defaultPrevented;
  });
  check(await android.evaluate(() => window.defaultPrevented), "the event's default is prevented");
  check(await android.getByRole("button", { name: "Install app" }).isVisible(), "Install button appears after beforeinstallprompt");
  await android.getByRole("button", { name: "Install app" }).click();
  check(await android.evaluate(() => window.promptCalls) === 1, "prompt() is called once, from the tap");
  check(await android.locator("#install").isHidden(), "button hides again after use");
  check((await android.getByRole("status").textContent()).includes("home screen"), "the outcome is announced in a live region");
  check(await android.locator("#ios-install-hint").isHidden(), "no iOS hint on Android");

  // iPhone path
  const ctx = await browser.newContext({ ...devices["iPhone 15"] });
  const iphone = await open(ctx);
  await iphone.addScriptTag({ content: `${js}; window.result = setupInstall();` });
  check(await iphone.getByRole("complementary", { name: "Add Fanm to your Home Screen" }).isVisible(), "iPhone sees the Share → Add to Home Screen hint");
  await iphone.getByRole("button", { name: "Got it" }).click();
  check(await iphone.locator("#ios-install-hint").isHidden(), "the hint can be dismissed");

  // Already installed (standalone): nothing shown
  const installed = await open(await browser.newContext());
  await installed.addScriptTag({ content: `window.matchMedia = (q) => ({ matches: q.includes("standalone") }); ${js}; window.result = setupInstall();` });
  check(await installed.evaluate(() => window.result.state) === "installed", "standalone mode shows no install UI");
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
