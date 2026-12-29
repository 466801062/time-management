const CACHE = "quadrant-sync-v5";

self.addEventListener("install", e => {
  e.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = e.request.url;

  // Supabase API、Realtime 不缓存
  if (url.includes("supabase.co")) return;

  // 外部 CDN 一律不缓存，避免缓存坏响应
  if (
    url.includes("jsdelivr.net") ||
    url.includes("unpkg.com") ||
    url.includes("cdnjs.cloudflare.com") ||
    url.includes("bootcdn.net")
  ) {
    return;
  }

  // 页面导航：网络优先
  if (e.request.mode === "navigate" || e.request.destination === "document") {
    e.respondWith(
      fetch(e.request)
        .then(resp => {
          const clone = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
          return resp;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }

  // 同源静态资源：缓存优先
  if (new URL(url).origin === self.location.origin) {
    e.respondWith(
      caches.match(e.request).then(cached => cached || fetch(e.request).then(resp => {
        const clone = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
        return resp;
      }))
    );
  }
});