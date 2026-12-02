const scope = self.registration.scope;
const cachePrefix = `ritmo:${scope}:`;
const cacheName = `${cachePrefix}0.0.1-ritmo`;
const assets = [
  'index.html',
  'styles.css',
  'app.js',
  'calendar.js',
  'store.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
];
const assetUrls = new Set(assets.map(asset => new URL(asset, scope).href));
const indexUrl = new URL('index.html', scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...assetUrls])));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    const obsolete = names.filter(name => name.startsWith(cachePrefix) && name !== cacheName);
    await Promise.all(obsolete.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const path = url.origin + url.pathname;
  const isHome = request.mode === 'navigate' && (path === scope || path === indexUrl);
  const asset = isHome ? indexUrl : url.href;
  if (!assetUrls.has(asset)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(asset) ?? fetch(request);
  })());
});
