// Minimal service worker so Chrome treats FinTrack as an installable app.
// It never stores your financial data: pages and API calls always go to the network.
const OFFLINE_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FinTrack is offline</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0f14;color:#e8eef5;font-family:system-ui,sans-serif;text-align:center;padding:24px}p{color:#9aa7b8}button{margin-top:16px;padding:12px 24px;border:0;border-radius:8px;background:#3ddc97;color:#06210f;font-weight:600;font-size:16px}</style></head><body><main><h1>You are offline</h1><p>FinTrack needs an internet connection to show your data.</p><button onclick="location.reload()">Try again</button></main></body></html>`;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  // Only page opens are handled; API calls are never touched
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(OFFLINE_HTML, {
          status: 503,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        })
    )
  );
});