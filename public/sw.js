// Network first, cache as fallback: online you always get the newest version, offline the last one seen.
const CACHE = 'md-notes-v2';
// prettier-ignore
const PRECACHE = /*__PRECACHE__*/['./'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)));
});

self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      // crossorigin bundle requests send Origin, so the server's Vary: Origin would miss entries cached by addAll
      .catch(() => caches.match(e.request, { ignoreSearch: true, ignoreVary: true })),
  );
});
