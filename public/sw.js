// Opens the app shell without a connection. Always tries the network first, so an update is never hidden.
// Prices are not cached: they come from Firestore, and the app shows its own "no connection" message.
const CACHE = 'shell-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/__/') || u.pathname === '/dev-config.js') return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return res;
  }).catch(async () => await caches.match(e.request) || Response.error()));
});
