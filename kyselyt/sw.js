'use strict';
const CACHE = 'kyselyt-ui-1';
const ASSETS = ['./', './index.html', './appi.html', './kuori.js', './manifest.webmanifest', './ikoni.png'];
const scope = self.registration.scope;
const assets = new Set(ASSETS.map(path => new URL(path, scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('kyselyt-ui-') && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !assets.has(event.request.url)) return;
  event.respondWith(caches.open(CACHE).then(cache => cache.match(event.request.url)).then(
    cached => cached || fetch(event.request)
  ));
});
