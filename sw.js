/* Cambia VERSIONE a ogni aggiornamento dei file. */
const VERSIONE = 'sopralluogo-1.5';
const FILES = ['./', './index.html', './app.js', './manifest.webmanifest',
  './lib/jspdf.umd.min.js', './lib/jszip.min.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'];

self.addEventListener('install', e => {
  // cache:'reload' scavalca la cache HTTP di GitHub Pages: prende sempre i file nuovi
  e.waitUntil(caches.open(VERSIONE)
    .then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSIONE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Rete prima (se risponde entro 2,5 s), altrimenti copia salvata: offline funziona sempre.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSIONE);
    const hit = await cache.match(req, {ignoreSearch: true});
    const net = fetch(req.url, {cache: 'no-cache'}).then(r => {
      if (r.ok) cache.put(req, r.clone());
      return r;
    });
    if (!hit) return net.catch(() => cache.match('./index.html'));
    const wait = new Promise(res => setTimeout(() => res(hit), 2500));
    return Promise.race([net.catch(() => hit), wait]);
  })());
});
