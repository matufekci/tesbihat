// Generated at build time; this worker only controls the separate preview path.
const CACHE = 'ruhi-next-v__VERSION__'
const ASSETS = JSON.parse('__PRECACHE_ASSETS__')

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('ruhi-next-v') && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  const scope = new URL(self.registration.scope)
  if (url.origin !== scope.origin) return
  if (request.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === `${scope.pathname}index.html`)) {
    event.respondWith(caches.open(CACHE).then(cache => cache.match('./index.html', { ignoreVary: true })).then(response => response || fetch(request)))
    return
  }
  // Only prebuilt assets are handled. Other requests and the main app remain untouched.
  event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(request, { ignoreVary: true })) || fetch(request)))
})
self.addEventListener('notificationclick', event => {
  if (!event.notification.tag.startsWith('ruhi-next-')) return
  event.notification.close()
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
    const scope = self.registration.scope
    const existing = clients.find(client => client.url.startsWith(scope))
    return existing ? existing.focus() : self.clients.openWindow(scope)
  }))
})
