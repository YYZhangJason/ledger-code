/**
 * @file sw.js
 * @brief YiKa记账 PWA Service Worker，提供离线打开与静态资源缓存。
 * @author YYZhang
 * @date 2026-12-03
 */

const CACHE_NAME = 'ledger-v3'
const CORE_ASSETS = [
  './',
  './manifest.json',
  './cover.jpg',
  './icons/icon-192.png',
  './icons/icon-512.png'
]

// 安装时预缓存核心资源，并立即接管
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  )
})

// 激活时清理旧版本缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET')
  {
    return
  }
  const url = new URL(request.url)
  if (url.origin !== self.location.origin)
  {
    return
  }

  // 页面导航：网络优先，失败时回退缓存，保证新增记录后仍能离线打开
  if (request.mode === 'navigate')
  {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          return response
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('./')))
    )
    return
  }

  // 静态资源：缓存优先，后台更新
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.status === 200)
          {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() => cached)
      return cached || network
    })
  )
})
