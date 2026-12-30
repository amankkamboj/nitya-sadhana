const CACHE = 'nitya-sadhana-v2.5.0';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './js/i18n.js',
  './js/challenges.js',
  './js/mantra-library.js',
  './js/ai-engine.js',
  './js/config.js',
  './js/storage.js',
  './js/cloud.js',
  './js/audio.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './images/ganesh.jpg',
  './images/gayatri.jpg',
  './images/saraswati.jpg',
  './images/lakshmi.jpg',
  './images/sidebar-ghat.jpg',
  './audio/ganesh.mp3',
  './audio/gayatri.mp3',
  './audio/saraswati.mp3',
  './audio/lakshmi.mp3',
  './audio/sankalpa.mp3',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS))
  );
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function respondWithCachedAudioOrAsset(request) {
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) {
    // Handle HTTP Range requests for <audio> elements in offline mode
    const rangeHeader = request.headers.get('range');
    if (rangeHeader && cached.status === 200) {
      const buf = await cached.arrayBuffer();
      const bytes = /^bytes=(\d+)-(\d+)?$/i.exec(rangeHeader);
      if (bytes) {
        const start = Number(bytes[1]);
        const end = bytes[2] ? Math.min(Number(bytes[2]), buf.byteLength - 1) : buf.byteLength - 1;
        if (start >= buf.byteLength || start > end) {
          return new Response(null, {
            status: 416,
            statusText: 'Range Not Satisfiable',
            headers: { 'Content-Range': `bytes */${buf.byteLength}` },
          });
        }
        const sliced = buf.slice(start, end + 1);
        return new Response(sliced, {
          status: 206,
          statusText: 'Partial Content',
          headers: {
            'Content-Type': cached.headers.get('Content-Type') || 'audio/mpeg',
            'Content-Length': String(sliced.byteLength),
            'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`,
            'Accept-Ranges': 'bytes',
          },
        });
      }
    }
    return cached;
  }
  try {
    const res = await fetch(request);
    if (sameOrigin && res && res.status === 200 && res.type === 'basic') {
      cache.put(request, res.clone());
    }
    return res;
  } catch {
    if (request.mode === 'navigate') {
      return (await cache.match('./index.html')) || Response.error();
    }
    return Response.error();
  }
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(respondWithCachedAudioOrAsset(e.request));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('./');
    })
  );
});
