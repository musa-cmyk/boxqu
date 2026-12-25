const SIMPANAN = 'boxqu-v1';
const DASAR = new URL('./', self.location).pathname;

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const simpanan = await caches.open(SIMPANAN);
  const beranda = await fetch(DASAR, { cache: 'no-cache' });
  const html = await beranda.clone().text();
  await simpanan.put(DASAR, beranda);
  const berkas = [...new Set([...html.matchAll(/(?:href|src)="([^"]*\/_astro\/[^"]+)"/g)].map((m) => m[1]))];
  for (const css of berkas.filter((b) => b.endsWith('.css'))) {
    const isi = await fetch(css).then((r) => r.text()).catch(() => '');
    berkas.push(...[...isi.matchAll(/url\(([^)]*\/_astro\/[^)]+\.woff2)\)/g)].map((m) => m[1].replace(/["']/g, '')));
  }
  await Promise.allSettled([...berkas, `${DASAR}meta/info.json`, `${DASAR}ikon/ikon.svg`, `${DASAR}awal.js`].map((b) => simpanan.add(b)));
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const nama of await caches.keys()) if (nama.startsWith('boxqu-') && nama !== SIMPANAN) await caches.delete(nama);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(DASAR)) return;
  e.respondWith((async () => {
    const simpanan = await caches.open(SIMPANAN);
    if (url.pathname.includes('/_astro/')) {
      const ada = await simpanan.match(e.request, { ignoreVary: true });
      if (ada) return ada;
    }
    try {
      const balasan = await fetch(e.request);
      if (balasan.ok) await simpanan.put(e.request, balasan.clone());
      return balasan;
    } catch (galat) {
      const ada = await simpanan.match(e.request, { ignoreSearch: true, ignoreVary: true });
      if (ada) return ada;
      if (e.request.mode === 'navigate') return (await simpanan.match(DASAR)) ?? Response.error();
      throw galat;
    }
  })());
});
