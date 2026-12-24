/* Mani Volailles Gestion v2.2.6 — service worker hors connexion */
const CACHE_NAME = 'mani-volailles-gestion-v2-2-6-offline-1';
const APP_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './mani-volailles-icon.png',
  './mani-volailles-icon-192.png',
  './mani-volailles-logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Chaque fichier est mis en cache séparément : un fichier manquant
    // ne doit pas empêcher l'installation du service worker.
    await Promise.all(APP_FILES.map(async (file) => {
      try {
        const response = await fetch(file, { cache: 'reload' });
        if (response && response.ok) await cache.put(file, response);
      } catch (_) {
        // Le fichier pourra être mis en cache lors d'une prochaine visite en ligne.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith('mani-volailles-gestion-') && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', response.clone());
          await cache.put('./', response.clone());
        }
        return response;
      } catch (_) {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(request)) ||
          (await cache.match('./index.html')) ||
          (await cache.match('./')) ||
          new Response('Mani Volailles est indisponible hors connexion. Ouvre une fois l’application avec Internet pour terminer son installation.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) await cache.put(request, response.clone());
      return response;
    } catch (_) {
      return new Response('', { status: 504, statusText: 'Hors connexion' });
    }
  })());
});
