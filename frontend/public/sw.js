const CACHE_NAME = 'kohra-run-v1'
const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)))
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  event.respondWith(
    fetch(event.request)
      .then((resp) => {
        const clone = resp.clone()
        caches.open(CACHE_NAME).then((c) => c.put(event.request, clone))
        return resp
      })
      .catch(() => caches.match(event.request)),
  )
})
