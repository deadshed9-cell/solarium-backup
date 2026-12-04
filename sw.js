/* global caches, clients */
// Bump this when the app shell should drop every previous cache.
const CACHE = "solarium-v3"

function scopeRoot() {
  return new URL("./", self.location.href)
}

function shellUrl() {
  return new URL("./index.html", self.location.href).href
}

function isDocument(request, url) {
  const root = scopeRoot()
  return (
    request.mode === "navigate" ||
    request.destination === "document" ||
    url.href === root.href ||
    url.pathname.endsWith("/index.html")
  )
}

async function networkFirstDocument(request) {
  const cache = await caches.open(CACHE)
  try {
    const fresh = await fetch(request, { cache: "no-store" })
    if (fresh && fresh.ok) cache.put(shellUrl(), fresh.clone())
    return fresh
  } catch {
    return (await cache.match(shellUrl())) || (await cache.match(scopeRoot().href)) || Response.error()
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin || event.request.method !== "GET") return
  if (isDocument(event.request, url)) {
    event.respondWith(networkFirstDocument(event.request))
    return
  }
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)))
})
