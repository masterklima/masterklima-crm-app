// Masterklima CRM – service worker: az app héja offline is betölt. Adatot nem tárol (azt az app maga kezeli).
const CACHE = 'mk-shell-v63';
const SHELL = ['./', './index.html', './app.js', './tech.js', './edit.js?5', './leads.js', './mic.js', './calls.js', './mails.js', './mat.webp?7', './logo.webp?1', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './rc-latin.woff2', './rc-ext.woff2'];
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
// Upozornenie na nový dopyt (posiela iba náš server crm-leads)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.t || 'Masterklima CRM', { body: d.b || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.lead ? 'lead-' + d.lead : 'mk', silent: !!d.quiet, data: { lead: d.lead || null } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const id = e.notification.data && e.notification.data.lead;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l[0]; if (c) { if (id) c.postMessage({ lead: id }); return c.focus(); } return self.clients.openWindow('./' + (id ? '?lead=' + encodeURIComponent(id) : '')); }));
});
