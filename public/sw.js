/* سرویس‌ورکر PWA — شهدای بهاباد
   صفحات: شبکه‌اول + کش آفلاین | استاتیک: کش‌اول | پنل و API هرگز کش نمی‌شوند */
const STATIC_CACHE = 'bahabad-static-v5';
const PAGE_CACHE = 'bahabad-pages-v5';

const PRECACHE = [
  '/favicon.svg',
  '/manifest.webmanifest',
  '/css/style.css?v=10',
  '/js/main.js?v=10',
  '/js/theme-init.js',
  '/js/jalali-picker.js?v=10',
  '/offline.html',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/fonts/Vazirmatn-Regular.woff2',
  '/fonts/Vazirmatn-Medium.woff2',
  '/fonts/Vazirmatn-Bold.woff2',
  '/fonts/Vazirmatn-ExtraBold.woff2',
  '/fonts/Vazirmatn-Black.woff2',
  '/fonts/Amiri-Regular.woff2',
  '/fonts/Amiri-Bold.woff2',
].map((url) => new Request(url, { cache: 'reload' }));

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(STATIC_CACHE);
    await cache.addAll(PRECACHE);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = [STATIC_CACHE, PAGE_CACHE];
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => !keep.includes(key)).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

function putClone(event, cacheName, request, response) {
  const copy = response.clone();
  event.waitUntil(caches.open(cacheName).then((cache) => cache.put(request, copy)).catch(() => {}));
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/api/')) return;

  const isNavigate = request.mode === 'navigate';
  const isMartyrImage = /^\/martyrs\/[^/]+\/image$/.test(url.pathname);
  const isStatic = /\.(css|js|woff2|svg|png|webmanifest)$/.test(url.pathname);

  event.respondWith((async () => {
    if (isNavigate) {
      try {
        const fresh = await fetch(request);
        if (fresh.ok) putClone(event, PAGE_CACHE, request, fresh);
        return fresh;
      } catch {
        const cached = await caches.match(request);
        if (cached) return cached;
        return caches.match('/offline.html');
      }
    }

    if (isMartyrImage || !isStatic) {
      // عکس شهید و صفحات گرفته‌شده با ناوبری نرم: اول شبکه، بعد کش
      try {
        const fresh = await fetch(request);
        if (fresh.ok) putClone(event, PAGE_CACHE, request, fresh);
        return fresh;
      } catch {
        const cached = await caches.match(request);
        if (cached) return cached;
        throw new Error('offline');
      }
    }

    // استاتیک‌ها: اول کش، بعد شبکه
    const cached = await caches.match(request);
    if (cached) return cached;
    const fresh = await fetch(request);
    if (fresh.ok) putClone(event, STATIC_CACHE, request, fresh);
    return fresh;
  })());
});
