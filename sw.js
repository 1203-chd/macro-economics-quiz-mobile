/* 宏观经济学刷题室：iOS Safari 离线缓存 Service Worker */
const CACHE_PREFIX = "macro-quiz-safari-";
const CACHE_NAME = CACHE_PREFIX + "v2";
const SCOPE_URL = self.registration.scope;
const assetUrls = [
  "",
  "index.html",
  "desktop.html",
  "manifest.webmanifest",
  "icon.svg",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png"
].map(path => new URL(path, SCOPE_URL).href);
const indexUrl = new URL("index.html", SCOPE_URL).href;

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(assetUrls))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  // 在线时优先更新；断网时读取缓存。主页面导航在离线状态回退到已缓存的 index.html。
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === "navigate") {
        const fallback = await caches.match(indexUrl);
        if (fallback) return fallback;
      }
      return Response.error();
    }
  })());
});
