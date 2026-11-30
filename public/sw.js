const CACHE_NAME = 'aquaprofish-pwa-v3';
const APP_ROOT = '/AquaProFish/';
const CORE_ASSETS = [APP_ROOT, APP_ROOT + 'manifest.webmanifest', APP_ROOT + 'aquaprofish-logo.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/rest/v1/') || url.pathname.includes('/auth/v1/')) return;
  if (!url.pathname.startsWith(APP_ROOT)) return;

  // Sempre tenta buscar a versão publicada; usa o cache somente sem conexão.
  event.respondWith(
    fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        const cacheKey = request.mode === 'navigate' ? APP_ROOT : request;
        caches.open(CACHE_NAME).then(cache => cache.put(cacheKey, copy));
      }
      return response;
    }).catch(async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const app = await caches.match(APP_ROOT);
        if (app) return app;
      }
      return Response.error();
    })
  );
});
