/* Mi Gimnasio PWA — shell cache versioned; user data is never stored in Cache Storage. */
"use strict";
const CACHE_PREFIX = "mi-gimnasio-shell-";
const CACHE_NAME = CACHE_PREFIX + "v1.0.0";
const BASE = self.registration.scope;
const SHELL = [
  new URL("./index.html", BASE).href,
  new URL("./manifest.webmanifest", BASE).href,
  new URL("./icons/icon-192.png", BASE).href,
  new URL("./icons/icon-512.png", BASE).href,
  new URL("./icons/icon-maskable-512.png", BASE).href,
  new URL("./icons/apple-touch-icon.png", BASE).href,
  new URL("./icons/favicon-32.png", BASE).href
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // addAll is deliberate: an incomplete shell should not be activated as an offline release.
    await cache.addAll(SHELL);
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  const type = event.data && event.data.type;
  if (type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(new URL("./index.html", BASE).href, response.clone());
        }
        return response;
      } catch (_) {
        return (await caches.match(request)) ||
          (await caches.match(new URL("./index.html", BASE).href)) ||
          new Response("No hay conexión y la aplicación aún no está disponible en caché.", {
            status: 503, headers: {"Content-Type":"text/plain; charset=utf-8"}
          });
      }
    })());
    return;
  }

  // Cache-first only for same-origin static app resources; no user data or external APIs.
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === "basic") {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (_) {
      return new Response("", {status:504, statusText:"Offline"});
    }
  })());
});
