// Cache minima per usare l'app anche offline.
const NOME = 'makebreak-v105';
const FILE = ['./', 'index.html', 'cards.js', 'gen.js', 'render.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'fonts/GoogleSans-400.woff2', 'fonts/GoogleSans-700.woff2', 'fonts/GoogleSansFlex-300.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(NOME).then(c => c.addAll(FILE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== NOME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Rete prima; se è lenta (>4 s) o assente, usa la copia in cache.
  const rete = fetch(e.request, { cache: 'no-cache' }).then(r => {
    const copia = r.clone(); caches.open(NOME).then(c => c.put(e.request, copia)); return r;
  });
  const lento = new Promise((_, no) => setTimeout(no, 4000));
  e.respondWith(Promise.race([rete, lento]).catch(() =>
    caches.match(e.request).then(c => c || rete)));
});
