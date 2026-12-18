// Mostra una carta casuale. Le carte escono in ordine mescolato senza ripetizioni
// finché non sono uscite tutte; poi si rimescola (la prima nuova non è mai l'ultima vista).
(function () {
  const stage = document.getElementById('stage');
  const info = document.getElementById('info');
  let deck = [], last = -1, shown = 0, cur = 0;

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
    if (!deck.length) { deck = shuffle(); shown = 0; }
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
    // Installazione: pulsante su Android, suggerimento su iPhone.
    const installata = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
    const pulsante = (id, testo, clic) => {
      const b = document.createElement('button');
      b.id = id; b.className = 'flottante'; b.textContent = testo;
      b.addEventListener('click', e => { e.stopPropagation(); clic(b); });
      document.body.appendChild(b);
    };
    let invito = null;
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault(); invito = e;
      if (installata) return;
      pulsante('installa', 'Installa l\u2019app', b => {
        invito.prompt(); invito = null; b.remove();
      });
    });
    window.addEventListener('appinstalled', () => document.getElementById('installa')?.remove());
    if (!installata && /iphone|ipad|ipod/i.test(navigator.userAgent) && !localStorage.getItem('ios-ok')) {
      pulsante('ios', 'Per installare: tocca Condividi, poi \u201CAggiungi a Home\u201D (tocca per chiudere)',
        b => { try { localStorage.setItem('ios-ok', '1'); } catch (_) {} b.remove(); });
    }

    // Aggiornamenti automatici: confronta i file con quelli caricati all'avvio.
    const FILES = ['index.html', 'cards.js', 'render.js', 'app.js'];
    const impronta = () => Promise.all(FILES.map(f =>
      fetch(f, { cache: 'no-cache' }).then(r => r.text()))).then(t => t.join('\u0000'));
    let base = null, mostrato = false;
    const controlla = () => {
      if (mostrato || !navigator.onLine) return;
      impronta().then(x => {
        if (base === null) { base = x; return; }
        if (x === base) return;
        mostrato = true;
        const b = document.createElement('button');
        b.id = 'aggiorna'; b.className = 'flottante';
        b.textContent = 'Aggiornamento disponibile, tocca per ricaricare';
        b.addEventListener('click', e => { e.stopPropagation(); location.reload(); });
        document.body.appendChild(b);
      }).catch(() => {});
    };
    controlla();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) controlla(); });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
