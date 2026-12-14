/* Cambia VERSIONE a ogni aggiornamento dei file, così i telefoni scaricano la nuova copia. */
const VERSIONE = 'sopralluogo-1.3';
const FILES = ['./', './index.html', './app.js', './manifest.webmanifest',
  './lib/jspdf.umd.min.js', './lib/jszip.min.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSIONE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request)));
});
