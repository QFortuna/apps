// Cache minima per usare l'app anche offline.
const NOME = 'makebreak-v193';
const FILE = ['./', 'index.html', 'cards.js', 'gen.js', 'modi.js', 'grammatica.js', 'ripasso.js', 'catalogo.js', 'render.js', 'spiegazioni.js', 'origini.js', 'libri.js', 'raccolta.js', 'voce.js', 'unisci.js', 'conto.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'fonts/GoogleSans-400.woff2', 'fonts/GoogleSans-700.woff2', 'fonts/GoogleSansFlex-300.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(NOME).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('makebreak-') && k !== NOME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; // la classifica non va in cache
  // Rete prima; se è lenta (>4 s) o assente, usa la copia in cache.
  const rete = fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(NOME).then(c => c.put(e.request, copia)); }
    return r;
  });
  const lento = new Promise((_, no) => setTimeout(no, 4000));
  // La pagina chiede app.js?v=N, in cache c'è anche app.js: in mancanza della copia esatta va bene quella.
  const copia = () => caches.open(NOME).then(c =>
    c.match(e.request).then(x => x || c.match(e.request, { ignoreSearch: true })));
  e.respondWith(Promise.race([rete, lento]).catch(() => copia().then(c => c || rete)));
});
