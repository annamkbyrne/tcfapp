// Fanm install UX (MDN beforeinstallprompt pattern + web.dev iOS guidance).
// Android/Chromium: show our own Install button only after beforeinstallprompt, call prompt() only from a tap.
// iOS: no install event exists, so show a one-time "Share, then Add to Home Screen" hint instead.
// Installed (standalone): show nothing.
export function setupInstall({ win = window, doc = document, storage = localStorage } = {}) {
  const button = doc.querySelector("#install");
  const iosHint = doc.querySelector("#ios-install-hint");
  const standalone = win.matchMedia("(display-mode: standalone)").matches || win.navigator.standalone === true;
  if (standalone) return { state: "installed" };

  let deferred = null;
  win.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();          // keep the browser's own mini-infobar away; we offer a clear button instead
    deferred = event;
    button.hidden = false;
  });
  button.addEventListener("click", async () => {
    if (!deferred) return;
    const { outcome } = await deferred.prompt();
    deferred = null;                 // a prompt can be used only once
    button.hidden = true;
    doc.querySelector("#install-status").textContent = outcome === "accepted" ? "Fanm is on your home screen." : "No problem. You can install it later from your browser menu.";
  });
  win.addEventListener("appinstalled", () => { button.hidden = true; });

  const ua = win.navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua);
  if (isIOS && !storage.getItem("fanm-ios-hint-dismissed")) {
    iosHint.hidden = false;
    iosHint.querySelector("button").addEventListener("click", () => {
      iosHint.hidden = true;
      storage.setItem("fanm-ios-hint-dismissed", "1");
    });
  }
  return { state: isIOS ? "ios" : "waiting-for-event" };
}
