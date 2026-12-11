// Registers the service worker and reports updates. frontend-builder calls registerSW() from src/main.jsx.
//
// Update flow: a new worker installs and WAITS. We never swap versions mid-question.
//  - onUpdateReady(applyUpdate) fires once a worker is waiting. The app shows "New version available" with a Refresh button
//    (polite live region) and calls applyUpdate() only when she taps it. The same info is dispatched as a
//    "fanm:sw-update" window event (event.detail.applyUpdate) for components that prefer listening.
//  - If she ignores it, the waiting worker takes over on the next visit after all tabs are closed.

const UPDATE_CHECK_MS = 60 * 60 * 1000; // hourly while the app stays open

export function registerSW({ onUpdateReady, onOfflineReady } = {}) {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', async () => {
    let registration;
    try {
      registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    } catch {
      return; // the site works without a worker
    }

    const hadController = Boolean(navigator.serviceWorker.controller);
    let userRequested = false;

    const announce = (worker) => {
      const applyUpdate = () => {
        userRequested = true;
        worker.postMessage('SKIP_WAITING');
      };
      onUpdateReady?.(applyUpdate);
      window.dispatchEvent(new CustomEvent('fanm:sw-update', { detail: { applyUpdate } }));
    };

    if (registration.waiting && hadController) announce(registration.waiting);

    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state !== 'installed') return;
        if (navigator.serviceWorker.controller) announce(worker);
        else onOfflineReady?.(); // first install: the shell is now cached
      });
    });

    // Reload only after she taps Refresh (first-install claims and other changes never reload her mid-question).
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!userRequested || reloading) return;
      reloading = true;
      window.location.reload();
    });

    const check = () => registration.update().catch(() => {});
    setInterval(check, UPDATE_CHECK_MS);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check();
    });
  });
}
