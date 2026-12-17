/* Keeps thumbnails and previews on the device after the first view, so a second visit
   (or stepping back through the viewer) does not download them again. Originals are not
   stored here: they are large and the browser's own cache handles them. */
const CACHE = 'wedding-photos-v1';
const MAX = 900;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('wedding-photos-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const thumb = url.origin === location.origin && /\/thanks\/photos\/t\/[^/]+\.jpg$/.test(url.pathname);
  const preview = /\/wedding-previews\/p\/[^/]+\.jpg$/.test(url.pathname);
  if (!thumb && !preview) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(e.request);
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok) {
      cache.put(e.request, res.clone()).then(async () => {
        const keys = await cache.keys();
        if (keys.length > MAX) await Promise.all(keys.slice(0, keys.length - MAX).map(k => cache.delete(k)));
      }).catch(() => {});
    }
    return res;
  }));
});
