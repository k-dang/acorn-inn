const base = new URL('./', self.location.href)
const prefix = 'little-acorn-inn:' + base.pathname + ':'
const cacheName = prefix + '@@version@@'
const files = ['index.html', 'manifest.webmanifest', 'keeper-192.png', 'keeper-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(files.map((name) => new Request(new URL(name, base), { cache: 'reload' }))),
      ),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== base.origin || !url.pathname.startsWith(base.pathname))
    return
  const file = url.pathname.slice(base.pathname.length) || 'index.html'
  if (!files.includes(file)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      return (await cache.match(new URL(file, base))) || fetch(event.request)
    })(),
  )
})
