/* Service Worker leve — PWA pronto + dados 100% em tempo real */
const CACHE_NAME = "gardo-shell-v1";
const SHELL_ASSETS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./apple-touch-icon.png"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_ASSETS).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  const isSameOrigin = url.origin === self.location.origin;

  // Dados/API e terceiros sempre direto da rede (sem travar tempo real)
  if (!isSameOrigin || url.pathname.endsWith(".json") === false && req.mode !== "navigate" && !/\.(png|jpg|jpeg|webp|svg|ico)$/i.test(url.pathname)) {
    event.respondWith(fetch(req));
    return;
  }

  // Navegação e ícones: tenta rede primeiro, cai no cache só se falhar
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok && isSameOrigin) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then(cached => cached || caches.match("./index.html")))
  );
});
