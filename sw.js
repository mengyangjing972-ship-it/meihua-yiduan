const CACHE = "meihua-yiduan-v4";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./lunar.js", "./ai-client.js"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const isAppShell = new URL(event.request.url).pathname.endsWith("/index.html") || new URL(event.request.url).pathname.endsWith("/lunar.js") || new URL(event.request.url).pathname.endsWith("/");
  if (isAppShell) {
    event.respondWith(fetch(event.request, {cache:"no-store"}).then(response => {
      const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(event.request, copy)); return response;
    }).catch(() => caches.match(event.request).then(cached => cached || caches.match("./index.html"))));
  } else {
    event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
      const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(event.request, copy)); return response;
    }).catch(() => caches.match("./index.html"))));
  }
});