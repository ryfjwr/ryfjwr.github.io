const cacheName = 'mrender-v1'
const assets = ['./','./index.html','./style.css','./app.js','./audio.js','./visual.js',
  './export.js','./manifest.webmanifest','./icon-192.png','./icon-512.png']

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('mrender-') && key !== cacheName) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const url = event.request.url
  if (event.request.method !== 'GET' || !url.startsWith(self.registration.scope)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    return await cache.match(event.request,{ignoreSearch:true}) || fetch(event.request)
  })())
})
