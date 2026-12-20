// Mostra una carta casuale. Le carte escono in ordine mescolato senza ripetizioni
// finché non sono uscite tutte; poi si rimescola (la prima nuova non è mai l'ultima vista).
(function () {
  const stage = document.getElementById('stage');
  const info = document.getElementById('info');
  let deck = [], last = -1, shown = 0, cur = 0;

  // --- Stopwatch ---
  // Time of a whole round: from the first card appearing until the tap that ends the last card (all cards).
  // Shown on the start screen, in whole seconds, as the last finished round.
  const KEY = 'mb-last-total';
  const KEY2 = 'mb-prev-total';
  let tStart = 0, ultimo = null, penultimo = null;
  try { ultimo = JSON.parse(localStorage.getItem(KEY)); penultimo = JSON.parse(localStorage.getItem(KEY2)); } catch (e) {}
  const fmt = sec => Math.round(sec) + ' s';
  // The footer button shows the last recorded time on the start screen only (hidden during play).
  // Hovering it (mouse) or tapping it (3 s) shows the time before that, then it goes back.
  // The tooltip only explains the button, without values.
  const tempoEl = document.getElementById('tempo');
  tempoEl.title = 'Current / Previous';
  let mostraPrima = false, tapTimer = 0;
  function aggiornaTempo() {
    const v = mostraPrima ? penultimo : ultimo;
    tempoEl.textContent = typeof v === 'number' ? fmt(v) : '\u2014';
  }
  tempoEl.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { mostraPrima = true; aggiornaTempo(); } });
  tempoEl.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { mostraPrima = false; aggiornaTempo(); } });
  tempoEl.addEventListener('click', () => {
    mostraPrima = true; aggiornaTempo(); clearTimeout(tapTimer);
    tapTimer = setTimeout(() => { mostraPrima = false; aggiornaTempo(); }, 3000);
  });

  // Every round the cards get new colors: each card's colors are randomly swapped among the 8 real colors
  // (different blocks always stay different colors). Every card may also be mirrored left/right (all-white cards only get the mirror).
  // Chosen when the start screen appears, so thumbnails and the round that follows match.
  // The real set has exactly 8 bricks, all different: white, red, orange, yellow, green, brown, blue, dark blue.
  // The card data uses three blue codes (B, C, V) but never more than two on one card, so they are folded into
  // the two real blues first (lighter = blue, darker = dark blue). After the shuffle no color appears twice on a card.
  const PAL = ['W', 'R', 'O', 'Y', 'G', 'N', 'B', 'V'];
  const BLU = { C: 0, B: 1, V: 2 }; // lighter -> darker
  function variante(c) {
    {
      const bars = c.r.split(';').map(t => t.trim()).filter(Boolean).map(t => t.split(/\s+/));
      if (Math.random() < .5) bars.forEach(b => { // random mirror (all cards): x -> -x (a bar along x covers x..x+L)
        const L = b[5] ? +b[5] : 3, x = +b[2];
        b[2] = String(-(x + (b[1] === 'x' ? L : 1)));
      });
      if (!bars.every(b => b[0] === 'W')) {
        const blues = Object.keys(BLU).filter(k => bars.some(b => b[0] === k)).sort((x, y) => BLU[x] - BLU[y]);
        const fold = {}; // original blue code -> one of the two real blues
        blues.forEach((k, i) => { fold[k] = blues.length === 2 ? PAL[6 + i] : (k === 'V' ? 'V' : 'B'); });
        const p = PAL.slice();
        for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
        bars.forEach(b => { const o = fold[b[0]] || b[0], k = PAL.indexOf(o); if (k >= 0) b[0] = p[k]; });
      }
      return Object.assign({}, c, { r: bars.map(b => b.join(' ')).join('; ') });
    }
  }
  function nuoviColori() { return CARDS.map(variante); }
  let R = nuoviColori();

  // disegna la carta corrente adattandola alle dimensioni attuali della finestra
  function draw() {
    const r = stage.getBoundingClientRect();
    const aspect = Math.max(0.3, Math.min(3, (r.width - 20) / Math.max(1, r.height - 20)));
    stage.innerHTML = MB.sceneSvg(R[cur], aspect);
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
    if (!deck.length && shown > 0) { // all cards seen: close the round and show the start screen
      if (tStart) { penultimo = ultimo; ultimo = (Date.now() - tStart) / 1000; try { localStorage.setItem(KEY, JSON.stringify(ultimo)); localStorage.setItem(KEY2, JSON.stringify(penultimo)); } catch (e) {} }
      tStart = 0; shown = 0;
      mostraHome();
      return;
    }
    if (!deck.length) deck = shuffle();
    const i = deck.pop(); last = i; shown++;
    if (shown === 1) tStart = Date.now();
    cur = i; draw();
    stage.classList.remove('nuova'); void stage.offsetWidth; stage.classList.add('nuova');
    info.textContent = shown + ' / ' + CARDS.length;
  }

  // Start screen: title, all cards as small thumbnails, last average time. Tap anywhere to start.
  // Tapping the card counter ("12 / 60") during play brings it back.
  const home = document.getElementById('home');
  let griglia = null, giro = 0;
  // Pick the number of columns that makes the thumbnails as big as possible while all fit.
  function adatta() {
    if (!griglia || !document.body.classList.contains('casa')) return;
    const W = griglia.clientWidth, H = griglia.clientHeight, n = CARDS.length, G = 4, asp = MB.W / MB.H;
    let best = 0, cols = 1;
    for (let c = 1; c <= n; c++) {
      if (n % c) continue; // only column counts that divide the cards evenly: every row is full, no gaps
      const rows = Math.ceil(n / c);
      const w = Math.min((W - G * (c - 1)) / c, ((H - G * (rows - 1)) / rows) * asp);
      if (w > best) { best = w; cols = c; }
    }
    griglia.style.gridTemplateColumns = 'repeat(' + cols + ', ' + Math.floor(best) + 'px)';
    const gw = cols * Math.floor(best) + G * (cols - 1), l0 = griglia.getBoundingClientRect().left + (W - gw) / 2;
    alineaSinistra(l0, l0 + gw);
    centraInvito();
  }
  // Stats block and version button share the left edge of the card grid (start screen only).
  function alineaSinistra(left, right) {
    const st = home.querySelector('.stat'), v = document.getElementById('versione'), t = document.getElementById('tempo');
    if (t) { t.style.transform = 'none'; t.style.transform = 'translateX(' + (right - t.getBoundingClientRect().right).toFixed(1) + 'px)'; }
    if (st) { st.style.marginLeft = '0px'; st.style.marginLeft = (left - st.getBoundingClientRect().left).toFixed(1) + 'px'; }
    if (v) { v.style.transform = 'none'; v.style.transform = 'translateX(' + (left - v.getBoundingClientRect().left).toFixed(1) + 'px)'; }
  }
  // Put "tap to start" so that the VISIBLE glyphs sit exactly midway between the visible bottom of the title
  // and the top of the first row of cards (text boxes have invisible padding, so we measure the real glyph edges).
  function centraInvito() {
    const h1 = home.querySelector('h1'), inv = home.querySelector('.invito');
    if (!h1 || !inv || !griglia) return;
    inv.style.top = '0px';
    const cv = centraInvito.cv || (centraInvito.cv = document.createElement('canvas').getContext('2d'));
    const base = el => { // y of the text baseline on screen
      const m = document.createElement('span'); m.style.cssText = 'display:inline-block;width:0;height:0';
      el.appendChild(m); const y = m.getBoundingClientRect().bottom; m.remove(); return y;
    };
    const glyphs = el => { // visible ascent/descent of the text, in px
      const s = getComputedStyle(el);
      cv.font = s.fontStyle + ' ' + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
      let t = el.textContent;
      if (s.textTransform === 'uppercase') t = t.toUpperCase(); else if (s.textTransform === 'lowercase') t = t.toLowerCase();
      const m = cv.measureText(t); return { up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent };
    };
    const g1 = glyphs(h1), g2 = glyphs(inv);
    const titleBottom = base(h1) + g1.down;
    const y2 = base(inv), txtTop = y2 - g2.up, txtBottom = y2 + g2.down;
    const cardTop = griglia.getBoundingClientRect().top;
    const gapAbove = txtTop - titleBottom, gapBelow = cardTop - txtBottom;
    inv.style.top = ((gapBelow - gapAbove) / 2).toFixed(1) + 'px';
  }
  window.addEventListener('resize', adatta);
  // The grid size is measured whenever its box changes (fonts loading, mobile address bar, rotation...),
  // so the layout is the same on every load instead of depending on when it was first measured.
  let rafAdatta = 0;
  const richiedi = () => { cancelAnimationFrame(rafAdatta); rafAdatta = requestAnimationFrame(adatta); };
  if (window.ResizeObserver) { const ro = new ResizeObserver(richiedi); ro.observe(home); }
  if (window.visualViewport) window.visualViewport.addEventListener('resize', richiedi);
  window.addEventListener('load', richiedi);
  if (document.fonts) document.fonts.addEventListener('loadingdone', richiedi);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => adatta());
  // After the cascade, one random card pops up softly every 1.8-3.5 s.
  let recenti = [], dirs = [], ordine = []; // ordine[position on screen] = card index
  function lampeggia(mio) {
    if (mio !== giro || !document.body.classList.contains('casa')) return;
    // never pick one of the last 12 animated cards (no repeats, no overlap on the same card)
    let k;
    do { k = Math.floor(Math.random() * griglia.children.length); } while (recenti.includes(k));
    recenti.push(k); if (recenti.length > 12) recenti.shift();
    const s = griglia.children[k];
    // tilt direction: random, but never the same way more than twice in a row (so both orders show up)
    let dir = Math.random() < .5 ? -1 : 1;
    if (dirs.length >= 2 && dirs[dirs.length - 1] === dirs[dirs.length - 2]) dir = -dirs[dirs.length - 1];
    dirs.push(dir); if (dirs.length > 2) dirs.shift();
    s.style.setProperty('--r', dir * (3 + Math.random() * 3) + 'deg');
    const dur = 650 + Math.random() * 250; // each pop lasts a slightly different time (0.65-0.9 s)
    s.style.setProperty('--d', dur.toFixed(0) + 'ms');
    s.style.setProperty('--s', (1.17 + Math.random() * 0.10).toFixed(3)); // peak zoom 1.17-1.27, a small variation
    s.classList.remove('lampo'); void s.getBoundingClientRect(); s.classList.add('lampo');
    setTimeout(() => { // at the last enlargement of the pop the card gets new random colors and a random mirror
      if (mio !== giro || !s.isConnected) return;
      let nuova, n = 0; // re-roll until the card really looks different (max 30 tries)
      const id = ordine[k];
      do { nuova = variante(CARDS[id]); } while (nuova.r === R[id].r && ++n < 30);
      R[id] = nuova;
      const t = document.createElement('div');
      t.innerHTML = MB.cardSvg(R[id]);
      s.innerHTML = t.firstElementChild.innerHTML; // same <svg> element, so the running animation is not interrupted
    }, dur * 0.55); // 55% = the last (second) enlarged keyframe of the pop
    setTimeout(() => s.classList.remove('lampo'), dur + 50);
    setTimeout(() => lampeggia(mio), 2000 + Math.pow(Math.random(), 1.5) * 16000); // irregular gap, 2-18 s (about 3x longer on average), never immediate
  }
  // "tap to start": fully random pulse. Each step picks a random target (opacity, tiny scale) and a random duration.
  function respira(el, mio) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = (a, b) => a + Math.random() * (b - a);
    let o = 1, sc = 1, su = true;
    (function passo() {
      if (mio !== giro || !el.isConnected) return;
      su = !su; // alternate fading down / up, with random depth each time
      const o2 = su ? r(0.7, 1) : r(0.08, 0.55);
      const sc2 = r(0.97, 1.04);
      const dur = r(2700, 7800); // 3x slower than before
      const an = el.animate([{ opacity: o, transform: 'scale(' + sc + ')' }, { opacity: o2, transform: 'scale(' + sc2 + ')' }],
        { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
      o = o2; sc = sc2;
      an.onfinish = passo;
    })();
  }
  function mostraHome() {
    aggiornaTempo();
    R = nuoviColori();
    ordine = shuffle(); // thumbnails appear in a new random order every time
    giro++; const mio = giro; recenti = [];
    home.innerHTML = '<h1>Make \u2019n\u2019 Break</h1><div class="invito">Tap to start</div><div class="griglia">' +
      ordine.map((id, i) => MB.cardSvg(R[id]).replace('<svg ', '<svg style="--i:' + i + '" ')).join('') + '</div>' +
      '';
    griglia = home.querySelector('.griglia');
    document.body.classList.add('casa');
    respira(home.querySelector('.invito'), mio);
    adatta();
    // cascade done: stop the entrance animation for good (otherwise it would replay after each pop)
    setTimeout(() => { if (mio === giro) griglia.classList.add('pronto'); }, 2500);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(() => lampeggia(mio), 2600);
  }
  function avvia() {
    document.body.classList.remove('casa'); document.getElementById('versione').style.transform = 'none'; document.getElementById('tempo').style.transform = 'none';
    next();
  }
  home.addEventListener('click', avvia);
  info.addEventListener('click', e => { // leave the round: the next start is a brand-new round from card 1
    e.stopPropagation();
    tStart = 0; deck = []; shown = 0; // an unfinished round is thrown away
    mostraHome();
  });
  mostraHome();

  stage.addEventListener('click', () => { next(); });
  // Physical keyboard: Space / Enter / right arrow = next card (also starts from the start screen).
  const TASTI = [' ', 'Spacebar', 'Enter', 'ArrowRight'];
  document.addEventListener('keydown', e => {
    if (!TASTI.includes(e.key) && e.code !== 'Space') return;
    e.preventDefault();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // Space must not "press" a focused button
    if (e.repeat) return;
    if (document.body.classList.contains('casa')) avvia(); else next();
  });
  document.addEventListener('keyup', e => { if (e.key === ' ' || e.code === 'Space') e.preventDefault(); });

  // Versione (da ?v=N dello script) e ora del primo avvio di quella versione su questo telefono.
  (function () {
    const el = document.getElementById('versione');
    const m = /[?&]v=(\d+)/.exec((document.querySelector('script[src^="app.js"]') || {}).src || '');
    const ver = m ? m[1] : '?';
    el.textContent = 'v. ' + ver;
    el.addEventListener('click', e => {
      e.stopPropagation();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    });
  })();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    // Installazione: pulsante su Android, suggerimento su iPhone.
    const installata = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
    const pulsante = (id, testo, clic) => {
      const b = document.createElement('button');
      b.id = id; b.className = 'flottante'; b.textContent = testo;
      b.addEventListener('click', e => { e.stopPropagation(); clic(b); });
      document.body.appendChild(b);
      setTimeout(() => b.remove(), 8000); // sparisce da solo dopo 8 secondi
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
