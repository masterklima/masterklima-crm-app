// Masterklima CRM – service worker: az app héja offline is betölt. Adatot nem tárol (azt az app maga kezeli).
const CACHE = 'mk-shell-v50';
const SHELL = ['./', './index.html', './app.js', './tech.js', './edit.js?5', './mat.webp?7', './logo.webp?1', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './rc-latin.woff2', './rc-ext.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.pathname.endsWith('/version.json')) return;
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // API-hívások és külső tartalom: mindig hálózat
  // héj: hálózat elsőként (friss verzió), ha nincs net, a tárolt példány
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
