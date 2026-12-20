// Mostra una carta casuale. Le carte escono in ordine mescolato senza ripetizioni
// finché non sono uscite tutte; poi si rimescola (la prima nuova non è mai l'ultima vista).
(function () {
  const stage = document.getElementById('stage');
  const info = document.getElementById('info');
  let deck = [], last = -1, shown = 0, cur = 0;

  // --- Avg time per card ---
  // Time between one card and the next. Only counted between 5 s and 60 s, and only
  // if the app stayed in the foreground (fast flipping or long pauses don't count).
  // Right: average of the current round (resets after each full round of cards).
  // Left: average of the previous round and how the current round compares to it.
  const MIN_MS = 2000, MAX_MS = 60000, KEY = 'mb-prev-round';
  let t0 = 0, nascosta = false, giroSum = 0, giroN = 0, prev = null;
  try { prev = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  document.addEventListener('visibilitychange', () => { if (document.hidden) nascosta = true; });
  const fmt = s => (s < 10 ? s.toFixed(1) : String(Math.round(s))) + ' s';

  // Raw log of every interval (also the ones outside the limits), to tune MIN/MAX later.
  // Tap "Avg" to copy a summary + the raw list to the clipboard.
  const LOG = 'mb-intervals';
  let log = [];
  try { log = JSON.parse(localStorage.getItem(LOG)) || []; } catch (e) {}

  function misura() {
    const now = Date.now(), dt = now - t0;
    if (t0 && !nascosta) {
      log.push(Math.round(dt / 100) / 10);
      if (log.length > 5000) log.splice(0, log.length - 5000);
      try { localStorage.setItem(LOG, JSON.stringify(log)); } catch (e) {}
    }
    if (t0 && !nascosta && dt >= MIN_MS && dt < MAX_MS) { giroSum += dt; giroN++; }
    t0 = now; nascosta = false;
  }

  function exportLog(el) {
    const s = log.slice().sort((x, y) => x - y), n = s.length;
    const q = p => n ? s[Math.min(n - 1, Math.floor(p * n))] : null;
    const lines = ['Make n Break intervals (s), n=' + n + ', limits now ' + MIN_MS / 1000 + '-' + MAX_MS / 1000,
      'percentiles: ' + [0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.95, 0.99].map(p => 'p' + p * 100 + '=' + q(p)).join(' '),
      'raw (in order): ' + log.join(',')];
    const txt = lines.join('\n');
    const prevTxt = el.textContent;
    const done = ok => { el.textContent = ok ? 'Copied ✓' : 'Copy failed'; setTimeout(() => { el.textContent = prevTxt; }, 1500); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => done(true), () => done(false));
    else {
      const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove(); done(ok);
    }
  }

  // History of finished round averages, used on the start screen to compare the last average with the round before.
  let storia = [];
  try { storia = JSON.parse(localStorage.getItem('mb-rounds')) || []; } catch (e) {}
  if (!storia.length && typeof prev === 'number') storia = [prev];
  function chiudiGiro() { // a round just ended: it becomes the "previous" one
    if (giroN) {
      prev = giroSum / giroN / 1000;
      storia.push(prev); if (storia.length > 50) storia.shift();
      try { localStorage.setItem(KEY, JSON.stringify(prev)); localStorage.setItem('mb-rounds', JSON.stringify(storia)); } catch (e) {}
    }
    giroSum = 0; giroN = 0;
  }

  function mostraTempi() { // the average is not shown during play, only remembered
    const m = giroN ? giroSum / giroN / 1000 : null;
    if (m != null) { try { localStorage.setItem('mb-last-avg', JSON.stringify({ v: m, r: storia.length })); } catch (e) {} }
  }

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
    misura();
    if (!deck.length && shown > 0) { // all cards seen: close the round and show the start screen
      mostraTempi(); chiudiGiro(); shown = 0;
      mostraHome();
      return;
    }
    if (!deck.length) deck = shuffle();
    const i = deck.pop(); last = i; shown++;
    cur = i; draw();
    stage.classList.remove('nuova'); void stage.offsetWidth; stage.classList.add('nuova');
    info.textContent = shown + ' / ' + CARDS.length;
    mostraTempi();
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
  const tempoEl = document.getElementById('tempo'); // tap the number to copy the statistics (raw timing log)
  tempoEl.addEventListener('click', () => exportLog(tempoEl));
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
  let recenti = [], dirs = [];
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
      do { nuova = variante(CARDS[k]); } while (nuova.r === R[k].r && ++n < 30);
      R[k] = nuova;
      const t = document.createElement('div');
      t.innerHTML = MB.cardSvg(R[k]);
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
    // Only complete rounds (all cards) count. Last = latest full round, Previous = the full round before it.
    const ultima = storia[storia.length - 1], prec = storia[storia.length - 2];
    const ms = s => s.toFixed(3) + ' s'; // start screen shows milliseconds
    const num = x => typeof x === 'number' ? ms(x) : '\u2014';
    let diff = '';
    if (typeof ultima === 'number' && typeof prec === 'number') {
      const d = ultima - prec;
      diff = ' \u00b7 ' + (d < 0 ? '\u2212' : '+') + ms(Math.abs(d));
    }
    // thin open chevron next to "Last": up = slower than the previous round, down = faster
    let freccia = '';
    if (typeof ultima === 'number' && typeof prec === 'number' && ultima !== prec) {
      const su = ultima > prec;
      freccia = ' <svg class="freccia" viewBox="0 0 10 6" width="11" height="7" aria-hidden="true"><path d="' + (su ? 'M1 5.2 5 1.2 9 5.2' : 'M1 .8 5 4.8 9 .8') + '" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    const tempo = document.getElementById('tempo');
    tempo.textContent = typeof ultima === 'number' ? ultima.toFixed(3) : '';
    R = nuoviColori();
    giro++; const mio = giro; recenti = [];
    home.innerHTML = '<h1>Make \u2019n\u2019 Break</h1><div class="invito">Tap to start</div><div class="griglia">' +
      R.map((c, i) => MB.cardSvg(c).replace('<svg ', '<svg style="--i:' + i + '" ')).join('') + '</div>' +
      '<div class="stat">' + (typeof ultima === 'number'
        ? '<div class="media sotto" id="copia">Avg time per card</div>' +
          '<div class="media">Last:' + freccia + ' ' + num(ultima) + diff + '</div>' +
          '<div class="media">Previous: ' + num(prec) + '</div>'
        : '<div class="media sotto" id="copia">No full round recorded yet</div>') + '</div>';
    griglia = home.querySelector('.griglia');
    const copia = home.querySelector('#copia'); // tap the first line to copy the raw timing log
    copia.addEventListener('click', e => { e.stopPropagation(); exportLog(copia); });
    document.body.classList.add('casa');
    respira(home.querySelector('.invito'), mio);
    adatta();
    // cascade done: stop the entrance animation for good (otherwise it would replay after each pop)
    setTimeout(() => { if (mio === giro) griglia.classList.add('pronto'); }, 2500);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(() => lampeggia(mio), 2600);
  }
  function avvia() {
    document.body.classList.remove('casa'); document.getElementById('versione').style.transform = 'none'; document.getElementById('tempo').style.transform = 'none';
    t0 = 0; // time spent on the start screen is not a card interval
    next();
  }
  home.addEventListener('click', avvia);
  info.addEventListener('click', e => { // leave the round: the next start is a brand-new round from card 1
    e.stopPropagation();
    giroSum = 0; giroN = 0; deck = []; shown = 0; // an unfinished round is thrown away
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
