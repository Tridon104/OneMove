// Only public shell resources are eligible. Never cache Cup requests or RSC data.
const CACHE = "one-move-shell-chessfive-1.3.12";
function asset(url) {
  return url.origin === self.location.origin && url.pathname.startsWith("/_next/static/");
}

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(["/","/manifest.webmanifest","/rook-192.png","/rook-512.png"])).then(()=>self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("one-move-shell-") && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

// The initial page loaded before we took control. Warm its hashed chunks and fonts too.
self.addEventListener("message", event => {
  if (!Array.isArray(event.data)) return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(event.data.map(async path => {
      const url = new URL(path);
      if (asset(url) && !await cache.match(url)) await cache.add(url);
    }));
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && url.pathname === "/") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if (response.ok && !response.redirected) await cache.put("/",response.clone());
        return response; // Never hide a failed deployment behind an older cached application.
      } catch { /* Offline */ }
      return await cache.match("/") || Response.error();
    })());
  } else if (asset(url) || ["/manifest.webmanifest","/rook-192.png","/rook-512.png"].includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(request);
      if (hit) return hit;
      const response = await fetch(request);
      if (response.ok) await cache.put(request,response.clone());
      return response;
    })());
  }
});
