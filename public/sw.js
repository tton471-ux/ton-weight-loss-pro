const BASE = "/ton-weight-loss-pro/";
const CACHE = "ton-wlp-v3";

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      cache.addAll([BASE, BASE + "index.html", BASE + "manifest.webmanifest"])
    )
  );
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("ton-wlp-") && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.pathname.includes("/api/")) return;
  if (url.origin !== self.location.origin) return;

  // Always try the latest app shell/assets first; use the cached shell only offline.
  event.respondWith((async () => {
    try {
      const response = await fetch(request, { cache: "no-cache" });
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return response;
    } catch {
      return (await caches.match(request)) || (await caches.match(BASE + "index.html"));
    }
  })());
});
