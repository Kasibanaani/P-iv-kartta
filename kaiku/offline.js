'use strict';

const prefix = 'p-iv-kartta.kaiku.shell.';
const shell = prefix + 'v2';
const root = new URL('./', self.location.href);
const index = new URL('index.html', root);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(shell).then(cache => cache.add(new Request(index, {cache:'reload'}))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== shell).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.mode !== 'navigate' || url.origin !== root.origin || ![root.pathname,index.pathname].includes(url.pathname)) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(event.request);
      if (!response.ok) return (await caches.match(index, {cacheName:shell})) || response;
      const cache = await caches.open(shell);
      await cache.put(index, response.clone());
      return response;
    } catch {
      return (await caches.match(index, {cacheName:shell})) || Response.error();
    }
  })());
});
