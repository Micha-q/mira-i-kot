/* Service worker «Мира и кот». Кэш оболочки отделён от сохранений (они в IndexedDB). */
const CACHE = '__CACHE__';
const FILES = __FILES__;
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // Докачка: кладём по одному файлу, готовые пропускаем.
    for (const f of FILES) {
      const url = new URL(f === 'index.html' ? './' : f, self.registration.scope).href;
      if (await c.match(url, { ignoreVary: true })) continue;
      const r = await fetch(url, { cache: 'no-cache' });
      if (!r.ok) throw new Error('sw: ' + f);
      await c.put(url, r);
    }
  })());
  // Без skipWaiting: новая версия включается при следующем запуске, а не посреди игры.
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('mira-shell-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', (e) => {
  if (e.data === 'clear-cache') e.waitUntil((async () => { for (const k of await caches.keys()) await caches.delete(k); })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = (await c.match(req, { ignoreSearch: true, ignoreVary: true })) || (req.mode === 'navigate' ? await c.match(new URL('./', self.registration.scope).href) : undefined);
    if (hit) return hit;
    // Запасные обычные картинки (папка plain) заранее не качаем: кладём в кэш, только если устройству они понадобились.
    try { const r = await fetch(req); if (r.ok && req.url.includes('/plain/')) c.put(req, r.clone()).catch(() => {}); return r; } catch { return new Response('Нет сети', { status: 503 }); }
  })());
});
