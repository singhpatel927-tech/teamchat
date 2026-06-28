// ── RRPS ROU TeamChat Service Worker ──
// Change VERSION every time you update the app.
// Installed devices will auto-update within 24 hours or on next open.
const VERSION = "v1.0.0";
const CACHE = "teamchat-" + VERSION;

// Files to cache for offline use
const ASSETS = [
  "./index.html",
  "./manifest.json"
];

// Install — cache app shell
self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS))
  );
  // Activate immediately without waiting for old tabs to close
  self.skipWaiting();
});

// Activate — delete old caches so update takes effect
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE).map(k => caches.delete(k))
      )
    )
  );
  // Take control of all open tabs immediately
  self.clients.claim();
});

// Fetch — network first, fallback to cache
// This means: always try to get fresh version from server,
// only use cache if offline. So updates are instant when online.
self.addEventListener("fetch", e => {
  // Skip Firebase and CDN requests — those should always go to network
  const url = e.request.url;
  if (
    url.includes("firebase") ||
    url.includes("googleapis.com") ||
    url.includes("anthropic.com") ||
    url.includes("unpkg.com") ||
    url.includes("fonts.googleapis.com") ||
    url.includes("translate.googleapis.com")
  ) {
    return; // Let browser handle normally
  }

  e.respondWith(
    fetch(e.request)
      .then(res => {
        // Got fresh response — update cache
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(e.request)) // Offline fallback
  );
});

// Listen for message from app to skip waiting
self.addEventListener("message", e => {
  if (e.data === "SKIP_WAITING") self.skipWaiting();
});
