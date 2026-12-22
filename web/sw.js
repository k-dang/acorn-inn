const base = new URL('./', self.location.href)
const prefix = 'little-acorn-inn:' + base.pathname + ':'
const cacheName = prefix + '@@version@@'
const files = '@@files@@'
const locationFor = name => new URL(name === 'index.html' ? './' : name, base)

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      await Promise.all(files.map(async name => {
        const url = locationFor(name)
        if (name.startsWith('assets/')) {
          const saved = await caches.match(url)
          if (saved) return cache.put(url, saved)
          return cache.add(url)
        }
        return cache.add(new Request(url, { cache: 'reload' }))
      }))
    })(),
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
      return (await cache.match(locationFor(file))) || fetch(event.request)
    })(),
  )
})
