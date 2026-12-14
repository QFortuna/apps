// Mostra una carta casuale. Le carte escono in ordine mescolato senza ripetizioni
// finché non sono uscite tutte; poi si rimescola (la prima nuova non è mai l'ultima vista).
(function () {
  const stage = document.getElementById('stage');
  const info = document.getElementById('info');
  let deck = [], last = -1, shown = 0, cur = 0;
  // Tempo dei 60 carte: parte quando compare la prima carta del giro, si ferma quando si passa la 60ª.
  const recordEl = document.getElementById('record');
  const tempoEl = document.getElementById('tempo');
  const CHIAVE = 'makebreak-record';
  let inizio = 0;
  function fmt(ms) {
    const t = Math.round(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
    const ss = String(s).padStart(2, '0');
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + ss : m + ':' + ss;
  }
  function leggiRecord() { try { return parseInt(localStorage.getItem(CHIAVE), 10) || 0; } catch (e) { return 0; } }
  function mostraRecord() { const r = leggiRecord(); recordEl.textContent = r ? 'record ' + fmt(r) : ''; }
  function giroFinito(ms) {
    tempoEl.textContent = 'tempo ' + fmt(ms);
    const r = leggiRecord();
    if (!r || ms < r) { try { localStorage.setItem(CHIAVE, String(Math.round(ms))); } catch (e) {} }
    mostraRecord();
  }
  mostraRecord();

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
    const ora = performance.now();
    if (!deck.length) {
      if (shown === CARDS.length) giroFinito(ora - inizio); // appena passata la 60ª carta
      deck = shuffle(); shown = 0; inizio = ora;
    }
    const i = deck.pop(); last = i; shown++;
    cur = i; draw();
    stage.classList.remove('nuova'); void stage.offsetWidth; stage.classList.add('nuova');
    info.textContent = shown + ' / ' + CARDS.length;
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
