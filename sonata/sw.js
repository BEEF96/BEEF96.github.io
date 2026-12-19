const CACHE_NAME = 'sonata-care-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './og-image.png',
  './sonata.webp',
  './sonata-w6h.webp',
  './sonata-t4m.webp',
  './sonata-t2g.webp',
  './sonata-t9m.webp',
  './sonata-ny9.webp',
  './sonata-xb9.webp',
  './sonata-r2p.webp'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      // cache: 'reload' 로 브라우저 HTTP 캐시를 건너뛰고 항상 최신 파일을 받는다
      .then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k.startsWith('sonata-care-'))
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // 다른 출처(애드센스, 폰트 CDN 등)는 서비스 워커가 가로채지 않음
  if (url.origin !== self.location.origin) return;

  const isNav = e.request.mode === 'navigate';
  if (isNav) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
          return res;
        })
        .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
        }
        return res;
      });
    })
  );
});
