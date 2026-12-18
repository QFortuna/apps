// Mostra una carta casuale. Le carte escono in ordine mescolato senza ripetizioni
// finché non sono uscite tutte; poi si rimescola (la prima nuova non è mai l'ultima vista).
(function () {
  const stage = document.getElementById('stage');
  const info = document.getElementById('info');
  const ieriEl = document.getElementById('ieri');
  const tempoEl = document.getElementById('tempo');
  let deck = [], last = -1, shown = 0, cur = 0;

  // --- Tempo medio per carta ---
  // Si misura il tempo tra una carta e la successiva, ma solo se è sotto 1 minuto
  // (pausa lunga = non si conta); sotto 5 secondi non si conta (carte sfogliate di corsa) e solo se l'app è rimasta in primo piano.
  // Giro: media delle carte di questo giro (si azzera a ogni rimescolata).
  // Giorno: media di oggi, salvata nel browser; a sinistra si mostra la media di ieri
  // e la differenza di oggi rispetto a ieri.
  const MIN_MS = 5000, MAX_MS = 60000, KEY = 'mb-tempi';
  let t0 = 0, nascosta = false, giroSum = 0, giroN = 0;
  let giorni = {};
  try { giorni = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const oggi = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) nascosta = true; });
  const fmt = s => (s < 10 ? s.toFixed(1) : String(Math.round(s))).replace('.', ',') + ' s';
  const media = g => g && g[1] ? g[0] / g[1] / 1000 : null;

  function misura() {
    const now = Date.now(), dt = now - t0;
    if (t0 && !nascosta && dt >= MIN_MS && dt < MAX_MS) {
      giroSum += dt; giroN++;
      const k = oggi(), g = giorni[k] || (giorni[k] = [0, 0]);
      g[0] += dt; g[1]++;
      const tieni = Object.keys(giorni).sort().slice(-14); // solo le ultime due settimane
      Object.keys(giorni).forEach(x => { if (tieni.indexOf(x) < 0) delete giorni[x]; });
      try { localStorage.setItem(KEY, JSON.stringify(giorni)); } catch (e) {}
    }
    t0 = now; nascosta = false;
  }

  function mostraTempi() {
    tempoEl.textContent = 'Ø ' + (giroN ? fmt(giroSum / giroN / 1000) : '—');
    const k = oggi(), prima = Object.keys(giorni).sort().filter(x => x < k).pop();
    const m = media(giorni[k]), mp = prima && media(giorni[prima]);
    if (mp == null) { ieriEl.textContent = 'ieri —'; return; }
    let t = 'ieri ' + fmt(mp);
    if (m != null) {
      const d = m - mp;
      t += ' · ' + (d < 0 ? '−' : '+') + fmt(Math.abs(d));
    }
    ieriEl.textContent = t;
  }

  // disegna la carta corrente adattandola alle dimensioni attuali della finestra
  function draw() {
    const r = stage.getBoundingClientRect();
    const aspect = Math.max(0.3, Math.min(3, (r.width - 20) / Math.max(1, r.height - 20)));
    stage.innerHTML = MB.sceneSvg(CARDS[cur], aspect);
  }
  window.addEventListener('resize', draw);

  function shuffle() {
    const a = CARDS.map((_, i) => i);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (a.length > 1 && a[a.length - 1] === last) { // evita la ripetizione al cambio di mazzo
      [a[0], a[a.length - 1]] = [a[a.length - 1], a[0]];
    }
    return a;
  }

  function next() {
    misura();
    if (!deck.length) { deck = shuffle(); shown = 0; giroSum = 0; giroN = 0; }
    const i = deck.pop(); last = i; shown++;
    cur = i; draw();
    stage.classList.remove('nuova'); void stage.offsetWidth; stage.classList.add('nuova');
    info.textContent = shown + ' / ' + CARDS.length;
    mostraTempi();
  }

  // Browsers allow fullscreen only after a user gesture: the first tap enters it.
  function goFull() {
    const el = document.documentElement;
    if (document.fullscreenElement || !el.requestFullscreen) return;
    el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  }
  stage.addEventListener('click', () => { goFull(); next(); });
  document.addEventListener('keydown', e => {
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); next(); }
  });
  next();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
