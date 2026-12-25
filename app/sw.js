// Keeps the screens of the web app on the phone, so that it opens without a
// connection. What comes from the server is never kept here: the app keeps
// its own last copy of each list.
const VERSION = 'furakan-app-3';
const SHELL = ['./', 'app.css', 'app.js', 'manifest.webmanifest', 'icon-192.png',
  '../fonts/poppins-latin-400-normal.woff2', '../fonts/poppins-latin-600-normal.woff2'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name !== VERSION).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/app/api/')) return;
  // The copy on the phone answers at once; a newer one is fetched for next time.
  event.respondWith(caches.open(VERSION).then(async (cache) => {
    const kept = await cache.match(event.request, { ignoreSearch: true });
    const fresh = fetch(event.request).then((reply) => {
      if (reply.ok) cache.put(event.request, reply.clone());
      return reply;
    }).catch(() => kept);
    return kept || fresh;
  }));
});
