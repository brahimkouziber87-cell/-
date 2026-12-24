const CACHE_NAME = 'daftar-annusus-v2.10';

function isDevOrSourceRequest(url) {
  const host = url.hostname || '';
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('ais-dev-') ||
    host.startsWith('ais-pre-')
  ) {
    return true;
  }
  const p = url.pathname;
  if (
    p.startsWith('/src/') ||
    p.startsWith('/@') ||
    p.startsWith('/node_modules/') ||
    p.startsWith('/__') ||
    p.startsWith('/_aistudio') ||
    p.endsWith('/sw.js') ||
    p === '/sw.js' ||
    /\.(tsx?|mts|jsx)$/i.test(p)
  ) {
    return true;
  }
  const s = url.search;
  if (s && /[?&](v|t|import|direct|raw|url)=?/.test(s)) {
    return true;
  }
  return false;
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const staleKeys = keys.filter((k) => k !== CACHE_NAME);
      await Promise.all(staleKeys.map((k) => caches.delete(k)));
      await self.clients.claim();
      if (staleKeys.length > 0) {
        const windowClients = await self.clients.matchAll({ type: 'window' });
        for (const client of windowClients) {
          if ('navigate' in client) {
            client.navigate(client.url).catch(() => undefined);
          }
        }
      }
    })()
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  let url;
  try {
    url = new URL(event.request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (isDevOrSourceRequest(url)) return;

  // Network-first so updated app bundles and modules are always served fresh,
  // with offline cache fallback for PWA reliability.
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(event.request, copy))
            .catch(() => undefined);
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html').then((idx) => idx || Response.error());
          }
          return Response.error();
        })
      )
  );
});
