/* Dhru app-shell service worker (Phase 1). ignoreVary: cached copies were stored without an Origin header, while crossorigin CSS/JS requests send one.
 * - Navigations: network first, fall back to the cached shell so the app opens offline.
 * - /assets/* (hashed, immutable): cache first.
 * - Never touches API/WebSocket traffic (none exists yet) and does NOT implement push.
 * Bump VERSION to invalidate old caches. */
const VERSION = 'dhru-shell-v1';

/** Precache the shell: index.html, its hashed JS/CSS, and fonts referenced by that CSS. */
async function precache() {
  const cache = await caches.open(VERSION);
  const res = await fetch('/', { cache: 'reload' });
  const html = await res.clone().text();
  await cache.put('/', res);
  const urls = new Set(['/favicon.svg', '/manifest.webmanifest']);
  for (const m of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) urls.add(m[1]);
  for (const u of [...urls].filter((x) => x.endsWith('.css'))) {
    const css = await (await fetch(u)).text();
    for (const m of css.matchAll(/url\(([^)]+)\)/g)) {
      const raw = m[1].replace(/["']/g, '');
      if (!raw.startsWith('data:')) urls.add(new URL(raw, new URL(u, self.location.origin)).pathname);
    }
  }
  await Promise.all([...urls].map((u) => cache.add(u).catch(() => undefined)));
}

self.addEventListener('install', (e) => { e.waitUntil(precache().then(() => self.skipWaiting())); });

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const copy = r.clone(); void caches.open(VERSION).then((c) => c.put('/', copy)); return r; }).catch(() => caches.match('/')));
    return;
  }
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {
    e.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((r) => { const copy = r.clone(); void caches.open(VERSION).then((c) => c.put(req, copy)); return r; })));
  }
});
