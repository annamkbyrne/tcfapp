// Register the worker from the site root so its scope covers the whole app (MDN: scope = the worker's directory).
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then(() => {
    document.getElementById("status").textContent = navigator.onLine ? "Online" : "Offline: showing your saved Path";
  });
}
