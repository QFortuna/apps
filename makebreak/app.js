// Ogni giro ha un mazzo nuovo: la schermata iniziale mostra tutte le carte in ordine mescolato
// e in gioco escono nello stesso ordine.
(function () {
  const stage = document.getElementById('stage');
  const info = document.getElementById('info');
  let deck = [], shown = 0, cur = 0;
  let giochi = null; // solo nel gioco dei modi di dire: giochi[card index] = { frase, parole, scelti, esito }

  // --- Settings kept on this device ---
  const leggiScelta = k => { try { return localStorage.getItem(k) === 'si'; } catch (e) { return false; } };
  let modi = leggiScelta('mb-modi'), libere = leggiScelta('mb-libere'); // both off until switched on

  // --- Stopwatch and statistics ---
  // A run is all cards, from the first one appearing until the tap that ends the last one.
  // Every run is saved, also short and unfinished ones, after each card (so closing the app loses nothing).
  // Saved runs (plain JSON, ready to be sent to a server later): {d: start (ISO), t: total s, c: [[card number, s], ...]}.
  // Unfinished = fewer cards in c than the deck has. The two games (figures, idioms) keep their runs apart.
  // The button opens the settings. For the statistics every CONTA cards of a round are one turn (cards 1-20,
  // 21-40, 41-60), timed on its own; a turn left half way, or done in less than MIN_RUN seconds (cards only flipped through),
  // does not count. The button shows the best counted game of the game type that is switched on.
  const CONTA = 20, MIN_RUN = 120, KEY = 'mb-runs', KEY_MODI = 'mb-runs-modi';
  // Senza modi di dire una carta passata in meno di RAPIDA secondi (soglia provvisoria) non conta: il resto del turno sì.
  // Un turno a cui manca una carta non entra in media, migliore e classifica, così il tempo mancante non fa record;
  // lì non c'è più il minimo di MIN_RUN. Coi modi di dire vale il turno intero, di almeno MIN_RUN secondi.
  const RAPIDA = 5;
  const intero = (p, figure) => figure ? !p.rapide : p.t >= MIN_RUN;
  const inElenco = (p, figure) => figure ? p.rapide <= CONTA / 2 : p.t >= MIN_RUN; // sfogliato per più di metà: nascosto
  let tStart = 0, tCard = 0, run = null;
  const carica = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } };
  const archivio = { [KEY]: carica(KEY), [KEY_MODI]: carica(KEY_MODI) };
  let chiave = KEY; // runs of the game on the table
  const due = n => String(n).padStart(2, '0');
  const fmt = sec => { const t = Math.round(sec); return due(Math.floor(t / 60)) + ':' + due(t % 60); }; // minutes:seconds
  const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const giorno = iso => GIORNI[new Date(iso).getDay()];

  const tempoEl = document.getElementById('tempo'), orologio = tempoEl.querySelector('.orologio');
  tempoEl.title = 'Impostazioni';
  // Le statistiche guardano gli ultimi 7 turni validi del gioco acceso (un turno ogni CONTA carte, vedi partite()).
  const ultimePartite = () => [].concat(...archivio[modi ? KEY_MODI : KEY].map(partite)).filter(p => inElenco(p, !modi)).slice(-7);
  const piuVeloce = a => a.length ? Math.min(...a.map(r => r.t)) : 0;
  function aggiornaTempo() {
    orologio.textContent = fmt(piuVeloce(ultimePartite().filter(p => intero(p, !modi))));
  }
  // Progresso e ripasso dei modi di dire: per ognuno lo stato FSRS (vedi ripasso.js), tenuto su questo apparecchio.
  const KEY_STATI = 'mb-fsrs';
  const stati = (() => {
    try {
      const salvati = JSON.parse(localStorage.getItem(KEY_STATI));
      // la prima volta: si parte dal vecchio conteggio delle risposte giuste di fila
      return salvati || RIPASSO.daSerie(JSON.parse(localStorage.getItem('mb-padronanza')) || {}, RIPASSO.data(Date.now()));
    } catch (e) { return {}; }
  })();
  // Il voto di una carta si calcola sempre dallo stato di prima (g.prima): il giudizio sul significato, che arriva
  // dopo l'ordine delle parole, lo sostituisce invece di contare come una seconda risposta.
  // q (l'ora del voto) serve a unisci.js: il voto finale vale anche se è più generoso di quello provvisorio.
  const VELOCE = 15000; // ms per comporre la frase e dire il significato, senza le attese del controllo: «Facile»
  function vota(g, voto) {
    const nuovo = RIPASSO.rispondi(g.prima, voto, RIPASSO.data(Date.now()));
    if (nuovo === stati[g.frase]) return;
    stati[g.frase] = Object.assign({}, nuovo, { q: Date.now() });
    try { localStorage.setItem(KEY_STATI, JSON.stringify(stati)); } catch (e) {}
    conto.salva();
  }
  function salva() {
    run.t = Math.round((Date.now() - tStart) / 100) / 10;
    try { localStorage.setItem(chiave, JSON.stringify(archivio[chiave])); } catch (e) {}
  }
  function segnaCarta() { // the card on screen is done: note how long it took and save
    const ora = Date.now();
    const carta = [cur + 1, Math.round((ora - tCard) / 100) / 10];
    if (giochi) carta.push(giochi[cur].esito ? 1 : 0); // frase giusta o no, per la classifica
    run.c.push(carta);
    tCard = ora;
    const runs = archivio[chiave];
    if (!runs.includes(run)) { runs.push(run); if (runs.length > 1000) runs.shift(); }
    salva();
    if (run.c.length % CONTA === 0) { invia(); conto.salva(); } // fine di un turno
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
  // Every round has 60 brand-new figures (gen.js); CARDS only fixes the number of cards and the cube size.
  // (To go back to the 60 real cards: R = CARDS.map(variante).)
  // The next deck is prepared card by card in the background, so only the first one can take a moment.
  let pronto = null, inCorso = null, timer = 0;
  function prepara() {
    clearTimeout(timer);
    if (pronto || modi) return;
    inCorso = inCorso || GEN.passi(CARDS);
    timer = setTimeout(() => {
      const s = inCorso.next();
      if (s.done) { pronto = s.value; inCorso = null; } else prepara();
    }, 30);
  }
  function nuovoMazzo() {
    clearTimeout(timer); // the background preparation must not run on a deck already taken
    let m = pronto;
    if (!m) { // not ready yet: finish it now
      inCorso = inCorso || GEN.passi(CARDS);
      let s; do s = inCorso.next(); while (!s.done);
      m = s.value;
    }
    pronto = inCorso = null;
    return m.map(variante); // random mirror
  }
  // Gioco dei modi di dire: 60 dei 200 (prima quelli da ripassare oggi, poi i mai usciti), ognuno con la sua figura fissa (catalogo.js).
  // Cambiano solo colori, specchio e il blocco su cui cade ogni parola.
  function mescola(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function mazzoModi() {
    const perFrase = new Map(MODI.MODI.map(m => [m.join(' '), m]));
    const { scadute, resto } = RIPASSO.scegli([...perFrase.keys()], stati, CARDS.length, RIPASSO.data(Date.now()), mescola);
    const scelti = scadute.concat(resto).map(f => perFrase.get(f));
    giochi = [];
    return scelti.map((modo, i) => {
      const frase = modo.join(' '), bars = CATALOGO[frase].split('; '), cat = GRAM.TAG[MODI.MODI.indexOf(modo)];
      // tutta bianca: variante() la specchia soltanto, i colori vengono dalla grammatica
      const card = variante({ id: String(i + 1), d: '', // senza i numeri di difficoltà negli angoli
        r: bars.map(b => 'W' + b.slice(1)).join('; ') });
      const coppie = bars.map((_, j) => modo[j] ? [modo[j], cat[j]] : ['', '']); // blocchi in più: vuoti
      const posti = () => coppie.map(c => c[0]);
      do mescola(coppie); while (modo.length > 1 && posti().filter(Boolean).join(' ') === frase);
      const tags = coppie.map(c => c[1]), r = card.r.split('; ');
      MB.lettura(card.r).forEach((k, n) => { r[k] = GRAM.tinta(tags[n]) + r[k].slice(1); });
      card.r = r.join('; ');
      giochi.push({ modo, frase, parole: posti(), tags, scelti: [], esito: null });
      return card;
    });
  }
  let R = [];

  // La carta in gioco è un rettangolo con le proporzioni della carta vera. I bordi destro e sinistro sono fissi,
  // a 10px dai bordi dello schermo (meno larga solo se non ci sta in altezza). A schermo intero con il telefono
  // in verticale la carta si gira di 90° per riempire lo schermo, sempre con le stesse proporzioni.
  // Nel gioco dei modi di dire, a frase composta, compare il microfono per spiegarne il significato.
  function voce() {
    const g = giochi && giochi[cur];
    if (!g) return VOCE.nascondi();
    if (g.esito === null) g.visto = g.visto || Date.now();
    if (g.esito === null) return VOCE.ordine(g, (testo, quando) => {
      const posti = giochi && giochi[cur] === g && g.esito === null && MODI.ordine(g.modo, g.parole, testo);
      if (!posti) return false;
      g.scelti = posti; g.aiuto = false;
      composta(g, quando);
      stage.classList.remove('nuova'); draw();
      return true;
    });
    const giro = run; // il tempo si toglie solo al giro in cui si è parlato
    VOCE.mostra(g, ms => { if (run === giro && tStart) { tStart += ms; tCard += ms; } });
  }
  let centroY = 0; // misurato sulla schermata iniziale (adatta)
  let pieno = false; // schermo intero (su iPhone il browser non lo permette: resta solo la carta girata)
  // La scritta «tocca i cubetti in ordine»: chi non ha mai giocato con i modi di dire la vede subito, finché non
  // completa la prima carta. Gli altri (anche per i dati arrivati con l'account Google) solo dopo 10 secondi fermi.
  const ATTESA = 10000, haGiocato = () => Object.keys(stati).length > 0 || archivio[KEY_MODI].length > 0;
  let attesa = 0;
  function aiuto() {
    clearTimeout(attesa);
    const g = giochi && giochi[cur];
    if (navigator.mediaDevices && window.MediaRecorder) return; // con il microfono lo scrive voce.js, sotto la carta
    if (!g || g.esito !== null || g.scelti.length) return;
    if (!haGiocato()) g.aiuto = true;
    else if (!g.aiuto) attesa = setTimeout(() => {
      if (!giochi || giochi[cur] !== g || g.scelti.length || document.body.matches('.casa, .impostazioni')) return;
      g.aiuto = true; stage.classList.remove('nuova'); draw();
    }, ATTESA);
  }
  function draw() {
    if (!fine.hidden) return; // tra una partita e l'altra la carta non si vede
    voce();
    aiuto();
    const r = stage.getBoundingClientRect(), g = giochi && giochi[cur];
    const basso = matchMedia('(orientation: landscape) and (max-height: 520px)').matches; // telefono in orizzontale
    // il posto della legenda: sotto la carta, o alla sua sinistra sul telefono in orizzontale
    const margine = basso ? 6 : 10, lato = g && basso ? 94 : 0, sottoCarta = g && !basso ? 40 : 0;
    const W = r.width - 2 * margine - lato, H = r.height - 2 * margine - sottoCarta; // spazio dentro il margine
    const girata = pieno && window.innerHeight > window.innerWidth;
    // In verticale la carta si allunga, così i cubetti sono più grandi; in gioco con i modi di dire resta
    // posto in basso per i pulsanti della voce.
    const alta = basso || girata || H <= W ? MB.H : Math.max(MB.H, Math.min(MB.ALTA(!!g), Math.floor((H - (g ? 200 : 0)) * MB.W / W)));
    stage.innerHTML = MB.cardSvg(R[cur], CARDS, g && Object.assign({ libere }, g), alta);
    const svg = stage.firstElementChild, asp = MB.W / alta;
    if (g) { // la legenda dei colori, in fondo; dopo la risposta non serve più
      stage.insertAdjacentHTML('beforeend', '<div class="legenda">' + GRAM.legenda(MB.COL, g.tags) + '</div>');
      if (g.esito !== null) stage.lastElementChild.style.visibility = 'hidden';
    }
    const w = girata ? Math.min(H, W * asp) : Math.min(W, H * asp), h = w / asp; // w = lato lungo della carta
    svg.style.width = w + 'px';
    svg.style.height = h + 'px';
    svg.style.rotate = girata ? '90deg' : 'none';
    svg.style.marginLeft = lato + (W - w) / 2 + 'px';
    svg.style.marginTop = (girata || basso ? (H - h) / 2 : Math.max(0, Math.min(H - h, (centroY || r.top + r.height / 2) - h / 2 - r.top - 10))) + 'px';
    if (g && !basso) stage.lastElementChild.style.top = Math.min(r.height - 40, svg.getBoundingClientRect().bottom - r.top + 10) + 'px'; // subito sotto la carta
  }
  // Finestra cambiata durante il gioco: rimisura la schermata iniziale (senza mostrarla a video) e ridisegna.
  window.addEventListener('resize', () => {
    if (document.body.classList.contains('casa') || document.body.classList.contains('impostazioni') || !shown || !fine.hidden) return;
    document.body.classList.add('casa'); adatta(); document.body.classList.remove('casa');
    document.getElementById('versione').style.transform = 'none'; document.getElementById('tempo').style.transform = 'none';
    draw();
  });

  function shuffle() {
    const a = CARDS.map((_, i) => i);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function next() {
    VOCE.nascondi(); // prima di segnare la carta: chiude la pausa del cronometro
    if (!deck.length && shown > 0) { // all cards seen: close the round and show the start screen
      if (tStart) segnaCarta();
      tStart = 0; // il giro è finito: resta a video il risultato dell'ultimo turno
      conto.salva();
      return finePartita();
    }
    if (tStart && shown > 0) {
      segnaCarta();
      if (run.c.length % CONTA === 0) return finePartita(); // fine di un turno: risultato prima di continuare
    }
    avanti();
  }
  function avanti() {
    if (!deck.length) deck = ordine.slice().reverse(); // same order as on the start screen (pop takes from the end)
    const i = deck.pop(); shown++;
    if (shown === 1) { tStart = tCard = Date.now(); run = { d: new Date(tStart).toISOString(), t: 0, c: [] }; chiave = giochi ? KEY_MODI : KEY; }
    cur = i; draw();
    stage.classList.remove('nuova'); void stage.offsetWidth; stage.classList.add('nuova');
    info.textContent = shown + ' / ' + CARDS.length;
  }

  // Fine di un turno (20 carte): risultato, confronto con la classifica e, se restano carte, domanda se continuare.
  // Vale anche senza accesso. Il tempo passato su questa schermata non conta.
  const fine = document.getElementById('fine');
  let fermo = 0, esitoFine = null;
  function finePartita() {
    fermo = Date.now(); esitoFine = null;
    fine.hidden = false; document.body.classList.add('fine');
    disegnaFine(); confronta();
    fine.scrollTop = 0;
  }
  function chiudiFine() { fine.hidden = true; document.body.classList.remove('fine'); }
  function continua() {
    if (fine.hidden || Date.now() - fermo < 600) return; // un doppio tocco sull'ultima carta non salta il risultato
    const pausa = Date.now() - fermo;
    tStart += pausa; tCard += pausa;
    chiudiFine(); avanti();
  }
  const turno = () => partite(run)[run.c.length / CONTA - 1]; // quello appena finito
  function confronta() {
    const mia = fermo, p = turno();
    if (!intero(p, !giochi)) return;
    const gioco = giochi ? 'modi' : 'figure';
    invia().then(() => fetch(SERVER + '?gioco=' + gioco + '&id=' + mioId + '&carte=' + CONTA + '&t=' + p.t + '&giuste=' + (giochi ? p.giuste : 0), { cache: 'no-store' }))
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(j => { if (!j.confronto) throw new Error('senza confronto'); return j.confronto; })
      .catch(() => null)
      .then(c => { if (fermo === mia && !fine.hidden) { esitoFine = { c }; scriviConfronto(); } });
  }
  function fraseConfronto() {
    const p = turno();
    if (!intero(p, !giochi)) return giochi ? 'Sotto i ' + MIN_RUN / 60 + ' minuti il turno non conta per la classifica, quindi non lo confronto.'
      : 'Carte sotto i ' + RAPIDA + ' secondi, non contate: ' + p.rapide + '. Il turno non va in classifica.';
    if (!esitoFine) return 'Confronto con gli altri\u2026';
    const c = esitoFine.c;
    if (!c) return 'Il confronto con gli altri non \u00e8 disponibile. Controlla la rete.';
    if (!c.altri) return 'Non c\u2019\u00e8 ancora nessun altro in classifica con cui confrontarti.';
    const chi = c.altri === 1 ? 'giocatore' : 'giocatori';
    if (c.battuti === c.altri) return 'Meglio di tutti: hai battuto ' + c.altri + ' ' + chi + ' in classifica.';
    return 'Hai fatto meglio di ' + c.battuti + ' su ' + c.altri + ' ' + chi + ' in classifica.';
  }
  function scriviConfronto() { const e = fine.querySelector('.confronto'); if (e) e.textContent = fraseConfronto(); }
  function disegnaFine() {
    const p = turno(), dentro = !!conto.sessione(), n = run.c.length / CONTA, ultimo = run.c.length >= CARDS.length;
    const scheda = nodo('div', 'card'), numeri = nodo('div', 'numeri');
    scheda.append(nodo('div', 'q', 'Il ' + ['primo', 'secondo', 'terzo'][n - 1] + ' turno \u00e8 finito!'), numeri);
    riquadri(numeri, [['il tuo tempo, ' + (giochi ? CONTA : CONTA - p.rapide) + ' carte', fmt(giochi ? p.t : p.tBuone)]].concat(giochi ? [['frasi giuste su ' + CONTA, String(p.giuste)]] : []));
    scheda.append(nodo('p', 'confronto', fraseConfronto()));
    const vinte = RACCOLTA.elenco(Date.parse(run.d));
    if (vinte.length) scheda.append(nodo('p', 'vinte-titolo', 'Le immagini che hai vinto: ' + vinte.length), RACCOLTA.griglia(vinte));
    if (!dentro) {
      const posto = nodo('div', 'google');
      scheda.append(nodo('p', 'dim', 'Vuoi salvare il tuo nome in classifica, o studiare i modi di dire e ritrovare i progressi su ogni apparecchio? Entra con Google.'), posto);
      conto.pulsante(posto);
    } else if (!nome) {
      const etichetta = nodo('label', 'nome', 'Il tuo nome in classifica'), i = nodo('input', '');
      i.type = 'text'; i.maxLength = 16; i.autocomplete = 'nickname'; i.enterKeyHint = 'done';
      i.addEventListener('keydown', e => { if (e.key === 'Enter') i.blur(); });
      i.addEventListener('change', () => { if (i.value.trim()) cambiaNome(i.value).then(() => { if (!fine.hidden) disegnaFine(); }); });
      etichetta.appendChild(i);
      scheda.append(etichetta, nodo('div', 'dim', 'Il nome e il risultato migliore li vede chiunque apra il gioco.'));
    } else if (intero(p, !giochi)) scheda.append(nodo('p', 'dim', 'In classifica come ' + nome + '.'));
    const tasti = nodo('div', 'tasti'), si = nodo('button', 'cubetto', 'Continua'), no = nodo('button', 'basta', 'Basta cos\u00ec');
    si.type = no.type = 'button'; si.setAttribute('aria-pressed', 'true');
    si.addEventListener('click', continua);
    no.addEventListener('click', () => { if (Date.now() - fermo >= 600) lascia(); });
    if (ultimo) { // dopo il terzo turno non c'è altro da continuare
      const chiudi = nodo('button', 'cubetto', 'Fine'); chiudi.type = 'button'; chiudi.setAttribute('aria-pressed', 'true');
      chiudi.addEventListener('click', () => no.click());
      tasti.append(chiudi); scheda.append(tasti);
    } else {
      tasti.append(si, no);
      scheda.append(nodo('div', 'q domanda', 'Vuoi continuare?'), tasti);
    }
    fine.replaceChildren(scheda);
  }

  // Start screen: title, all cards as small thumbnails, last average time. Tap anywhere to start.
  // Tapping the card counter ("12 / 60") during play brings it back.
  const home = document.getElementById('home');
  let griglia = null, giro = 0;
  // Pick the number of columns that makes the thumbnails as big as possible while all fit.
  function adatta() {
    if (!griglia || !document.body.classList.contains('casa') || document.body.classList.contains('impostazioni')) return;
    const pieno = griglia.clientWidth, H = griglia.clientHeight, n = CARDS.length, G = 4, asp = MB.W / MB.H;
    // la griglia non può essere più larga di quanto può esserlo la carta in gioco (che deve stare in altezza)
    const altoGioco = document.querySelector('footer').getBoundingClientRect().top - parseFloat(getComputedStyle(document.body).paddingTop) - 20;
    const W = Math.min(pieno, altoGioco * asp);
    let best = 0, cols = 1;
    for (let c = 1; c <= n; c++) {
      if (n % c) continue; // only column counts that divide the cards evenly: every row is full, no gaps
      const rows = Math.ceil(n / c);
      const w = Math.min((W - G * (c - 1)) / c, ((H - G * (rows - 1)) / rows) * asp);
      if (w > best) { best = w; cols = c; }
    }
    griglia.style.gridTemplateColumns = 'repeat(' + cols + ', ' + Math.floor(best) + 'px)';
    const gw = cols * Math.floor(best) + G * (cols - 1), l0 = griglia.getBoundingClientRect().left + (pieno - gw) / 2;
    const righe = n / cols;
    centroY = griglia.getBoundingClientRect().top + (righe * Math.floor(best) / asp + G * (righe - 1)) / 2;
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
  // (The random card "pop" with new colors was removed in v94; it lives in version v93, see git history.)
  let ordine = []; // ordine[position on screen] = card index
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
    chiudiFine();
    VOCE.nascondi();
    aggiornaTempo();
    giochi = null;
    R = modi ? mazzoModi() : nuovoMazzo();
    // new random order every time; the idioms deck comes already in order (the ones to review first)
    ordine = giochi ? CARDS.map((_, i) => i) : shuffle();
    giro++; const mio = giro;
    home.innerHTML = '<h1>Make \u2019n\u2019 Break</h1><div class="invito">Tap to start</div><div class="griglia">' +
      ordine.map((id, i) => MB.cardSvg(R[id], CARDS).replace('<svg ', '<svg style="--i:' + i + '" ')).join('') + '</div>' +
      '';
    griglia = home.querySelector('.griglia');
    document.body.classList.add('casa');
    respira(home.querySelector('.invito'), mio);
    adatta();
    // cascade done: stop the entrance animation for good, then prepare the next deck
    setTimeout(() => { if (mio === giro) { griglia.classList.add('pronto'); prepara(); } }, 2500);
  }
  function avvia() {
    document.body.classList.remove('casa'); document.getElementById('versione').style.transform = 'none'; document.getElementById('tempo').style.transform = 'none';
    next();
  }
  home.addEventListener('click', avvia);
  info.addEventListener('click', e => { // leave the round: the next start is a brand-new round from card 1
    e.stopPropagation();
    impostazioni(false);
    lascia();
  });
  mostraHome();

  stage.addEventListener('click', e => { if (giochi) tocco(e.target); else next(); });
  // Physical keyboard: Space / Enter / right arrow = next card (also starts from the start screen).
  const TASTI = [' ', 'Spacebar', 'Enter', 'ArrowRight'];
  document.addEventListener('keydown', e => {
    if (!TASTI.includes(e.key) && e.code !== 'Space') return;
    if (!pagina.hidden || !fine.hidden) return; // in the settings and on the result the keys belong to the page
    if (document.querySelector('dialog[open]')) return; // e nelle finestre delle immagini
    e.preventDefault();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // Space must not "press" a focused button
    if (e.repeat) return;
    if (document.body.classList.contains('casa')) avvia();
    else if (!giochi) next();
    else if (!VOCE.trattieni() && giochi[cur].esito !== null) next();
  });
  document.addEventListener('keyup', e => { if (e.key === ' ' || e.code === 'Space') e.preventDefault(); });

  // Gioco dei modi di dire: si toccano i cubetti nell'ordine delle parole. Un secondo tocco toglie la parola.
  // Detta l'ultima, si vede se è giusto; il tocco dopo porta alla carta seguente.
  // Frase composta, con i tocchi o a voce.
  // quando = l'istante in cui si è finito di dire la frase (senza l'attesa della trascrizione).
  function composta(g, quando) {
    const tempo = (quando || Date.now()) - g.visto;
    g.esito = MODI.giusta(g.modo, g.scelti.map(i => g.parole[i]));
    g.prima = stati[g.frase];
    // ms = quanto è durata la spiegazione detta
    g.verdetto = (detto, ms) => vota(g, RIPASSO.voto(g.esito, detto, tempo + ms <= VELOCE));
    vota(g, RIPASSO.voto(g.esito));
  }
  function tocco(el) {
    const g = giochi[cur];
    if (g.esito !== null) { if (!VOCE.trattieni()) next(); return; }
    const b = el && el.closest('[data-p]'), scritta = g.aiuto;
    g.aiuto = false; // al primo tocco la scritta sparisce (a chi è nuovo resta finché non sceglie un cubetto)
    if (!b) { if (scritta) { stage.classList.remove('nuova'); draw(); } return; }
    VOCE.taccio();
    const p = +b.getAttribute('data-p'), k = g.scelti.indexOf(p);
    if (k >= 0) g.scelti.splice(k, 1); else g.scelti.push(p);
    if (g.scelti.length === g.modo.length) composta(g);
    stage.classList.remove('nuova');
    draw();
  }

  // Impostazioni: il pulsante del tempo le apre, un secondo tocco o la croce le chiude.
  const pagina = document.getElementById('set');
  document.getElementById('legenda').innerHTML = GRAM.legenda(MB.COL);
  let modiPrima = modi;
  function cubetto(id, acceso, si, no) {
    const b = document.getElementById(id);
    b.setAttribute('aria-pressed', acceso);
    b.querySelector('b').textContent = acceso ? si : no;
  }
  function interruttori() { cubetto('sModi', modi, 'acceso', 'spento'); cubetto('sLibere', libere, 'accesa', 'spenta'); for (const [id, k] of AIUTI) cubetto(id, leggiScelta(k), 'acceso', 'spento'); }
  // I due pulsanti in più dopo la risposta: spenti finché non si accendono qui; restano su questo telefono (li legge voce.js).
  const AIUTI = [['sLibri', 'mb-libri'], ['sGoogle', 'mb-google']];
  for (const [id, k] of AIUTI) document.getElementById(id).addEventListener('click', () => { scrivi(k, !leggiScelta(k)); interruttori(); });
  const scrivi = (k, v) => { try { localStorage.setItem(k, v ? 'si' : 'no'); } catch (e) {} };
  document.getElementById('sModi').addEventListener('click', () => { modi = !modi; scrivi('mb-modi', modi); cambiata('modi'); interruttori(); statistiche(); classifica(); aggiornaTempo(); });
  document.getElementById('sLibere').addEventListener('click', () => { libere = !libere; scrivi('mb-libere', libere); cambiata('libere'); interruttori(); });

  const nodo = (tag, classe, testo) => { const e = document.createElement(tag); e.className = classe; if (testo !== undefined) e.textContent = testo; return e; };
  function riquadri(dove, coppie) {
    dove.replaceChildren(...coppie.map(([nome, valore]) => {
      const q = nodo('div', 'numero'); q.append(nodo('strong', '', valore), nodo('span', '', nome)); return q;
    }));
  }
  // In fondo alle impostazioni: che cosa è in ripasso, un gruppo per ogni giorno in cui torna.
  const aperti = new Set([0]); // i gruppi aperti restano aperti anche quando la pagina si ridisegna
  function inRipasso() {
    const dove = document.getElementById('ripassi'), oggi = RIPASSO.data(Date.now()), gruppi = new Map();
    for (const frase of MODI.MODI.map(m => m.join(' '))) {
      if (!stati[frase]) continue;
      const fra = Math.max(0, Math.round((Date.parse(stati[frase].scade) - Date.parse(oggi)) / 86400e3));
      if (!gruppi.has(fra)) gruppi.set(fra, []);
      gruppi.get(fra).push(frase);
    }
    dove.hidden = !modi || !gruppi.size;
    const quanti = [...gruppi.values()].reduce((n, a) => n + a.length, 0);
    dove.querySelector('h2').textContent = 'In ripasso: ' + quanti;
    dove.querySelector('.gruppi').replaceChildren(...[...gruppi.keys()].sort((a, b) => a - b).map(fra => {
      const d = nodo('details', ''), elenco = nodo('ul', '');
      const quando = fra === 0 ? 'Oggi' : fra === 1 ? 'Domani' : fra === 2 ? 'Dopodomani' : 'Tra ' + fra + ' giorni';
      const titolo = nodo('summary', ''); titolo.append(nodo('span', '', quando), nodo('b', '', String(gruppi.get(fra).length)));
      elenco.append(...gruppi.get(fra).sort((a, b) => a.localeCompare(b, 'it')).map(f => nodo('li', '', f)));
      d.open = aperti.has(fra);
      d.addEventListener('toggle', () => { if (d.open) aperti.add(fra); else aperti.delete(fra); });
      d.append(titolo, elenco);
      return d;
    }));
  }
  function progresso() {
    document.getElementById('padr').hidden = !modi;
    inRipasso();
    if (!modi) return;
    const tutti = MODI.MODI, stato = m => stati[m.join(' ')], oggi = RIPASSO.data(Date.now()), parole = a => new Set([].concat(...a)).size;
    const imparato = m => !!stato(m) && stato(m).s >= RIPASSO.IMPARATO;
    const imparati = tutti.filter(imparato);
    // l'invito a chiederne di nuovi compare già a metà; il testo cambia quando sono finiti
    document.getElementById('finiti').hidden = imparati.length < tutti.length / 2;
    document.querySelector('#finiti b').textContent = imparati.length < tutti.length ? 'Sei a metà dei modi di dire!' : 'I modi di dire sono finiti: li sai tutti!';
    riquadri(document.getElementById('pNumeri'), [['modi di dire che sai bene', Math.floor(100 * imparati.length / tutti.length) + '%'],
      ['imparati su ' + tutti.length, String(imparati.length)],
      ['parole su ' + parole(tutti), String(parole(imparati))],
      ['in corso', String(tutti.filter(m => stato(m) && !imparato(m)).length)],
      ['da ripassare oggi', String(tutti.filter(m => stato(m) && stato(m).scade <= oggi).length)]]);
    document.getElementById('pBarra').style.width = 100 * imparati.length / tutti.length + '%';
    document.getElementById('pBarra').style.background = MB.COL.B;
  }
  // Richiesta di nuovi modi di dire, senza account: la riceve il Worker, l'autore ha un'email (vedi worker/richieste.js).
  (function () {
    const box = document.getElementById('finiti'), apri = box.querySelector('.chiedi'), modulo = box.querySelector('form'),
      testo = modulo.querySelector('textarea'), invio = modulo.querySelector('button'), stato = box.querySelector('.stato');
    apri.addEventListener('click', () => { modulo.hidden = false; apri.hidden = true; stato.textContent = ''; testo.focus(); });
    modulo.addEventListener('submit', e => {
      e.preventDefault();
      invio.disabled = true; stato.textContent = 'Invio\u2026';
      fetch(SERVER.replace('/classifica', '/richieste'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ testo: testo.value }) })
        .then(async r => {
          if (r.ok) { modulo.hidden = true; testo.value = ''; stato.textContent = 'Richiesta inviata. Grazie!'; return; }
          const j = await r.json().catch(() => ({}));
          stato.textContent = j.errore || 'Non inviata: riprova pi\u00f9 tardi.';
        })
        .catch(() => { stato.textContent = 'Non inviata: controlla la rete.'; })
        .then(() => { invio.disabled = false; });
    });
  })();
  // I numeri e l'elenco vengono dagli stessi 7 giri: quando, quanto, e una barra per confrontarli.
  function statistiche() {
    progresso();
    document.getElementById('tTitolo').textContent = 'Ultimi 7 turni, ' + (modi ? 'con i' : 'senza') + ' modi di dire';
    const sette = ultimePartite(), ultimi = sette.slice().reverse(), buoni = sette.filter(p => intero(p, !modi)), n = buoni.length;
    // le carte che contano: senza modi di dire si scartano le svelte
    const carte = [].concat(...sette.map(p => p.tempi)).filter(c => modi || c[1] >= RAPIDA);
    const perCarta = a => a.length ? (a.reduce((s, c) => s + c[1], 0) / a.length).toFixed(1) : '\u2014';
    riquadri(document.getElementById('tNumeri'), [['media', n ? fmt(buoni.reduce((s, r) => s + r.t, 0) / n) : '\u2014'],
      ['ultimo', n ? fmt(buoni[n - 1].t) : '\u2014'], ['migliore', n ? fmt(piuVeloce(buoni)) : '\u2014'],
      ['secondi a carta', perCarta(carte)]]);
    document.getElementById('tNota').textContent = 'Un turno sono ' + CONTA + ' carte. ' + (modi ? 'Sotto i ' + MIN_RUN / 60 + ' minuti non conta.'
      : 'Una carta sotto i ' + RAPIDA + ' secondi non conta, e il suo turno resta fuori da media, migliore e classifica.');
    gradi(modi ? [] : carte, perCarta);
    const tempo = r => modi ? r.t : r.tBuone;
    const lungo = Math.max(1, ...ultimi.map(tempo));
    document.getElementById('giri').replaceChildren(...ultimi.map(r => {
      const riga = nodo('div', 'giro'), barra = nodo('i', ''), pista = nodo('div', 'pista'), tutto = intero(r, !modi);
      barra.style.width = Math.max(3, 100 * tempo(r) / lungo) + '%'; barra.style.background = tutto ? MB.COL.B : 'var(--line)';
      pista.append(barra);
      riga.append(nodo('span', '', giorno(r.d)), pista, nodo('span', '', fmt(tempo(r)) + (tutto ? '' : ' \u00b7 ' + (CONTA - r.rapide))));
      return riga;
    }));
    if (!ultimi.length) document.getElementById('giri').textContent = 'Ancora nessun turno di ' + CONTA + ' carte.';
    else if (ultimi.some(r => !intero(r, !modi))) document.getElementById('giri').append(nodo('div', 'dim', 'In grigio i turni incompleti, con il numero di carte contate.'));
  }
  // Senza modi di dire: secondi a carta per grado di difficolt\u00e0. Il mazzo ha 20 carte per grado, in ordine di numero.
  function gradi(carte, perCarta) {
    const dove = document.getElementById('gradi');
    if (!carte.length) return dove.replaceChildren();
    const gruppi = [1, 2, 3].map(g => carte.filter(c => Math.ceil(c[0] / (CARDS.length / 3)) === g));
    const media = a => a.length ? a.reduce((s, c) => s + c[1], 0) / a.length : 0, lungo = Math.max(1, ...gruppi.map(media));
    dove.replaceChildren(nodo('h2', '', 'Secondi a carta, per difficolt\u00e0'), ...gruppi.map((a, i) => {
      const riga = nodo('div', 'giro'), barra = nodo('i', ''), pista = nodo('div', 'pista');
      barra.style.width = 100 * media(a) / lungo + '%'; barra.style.background = MB.COL.B;
      pista.append(barra);
      riga.append(nodo('span', '', ['facile', 'media', 'difficile'][i]), pista, nodo('span', '', perCarta(a) + ' s'));
      return riga;
    }));
  }
  // Classifica: nome e giri completi vanno nel database, solo se si è scritto un nome.
  // Il codice a caso distingue i telefoni; il server ne ricava la classifica e la storia dei record.
  const SERVER = 'https://makebreak.qfortuna-quiz.workers.dev/classifica';
  const leggi = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const salvaTesto = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let nome = leggi('mb-nome'), mioId = leggi('mb-id');
  function nuovoId() { return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); }
  if (!mioId) { mioId = nuovoId(); salvaTesto('mb-id', mioId); }
  const manda = corpo => fetch(SERVER, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ sessione: conto.sessione(), nome }, corpo)) })
    .then(r => { if (!r.ok) throw new Error(r.status); });
  // Ogni 20 carte sono un turno: 1-20, 21-40, 41-60. In classifica vale il tempo di ciascuno, mai sotto i 2 minuti
  // (lo ricontrolla il server). I tempi si ricavano dalle carte salvate, anche per i giri vecchi; le frasi giuste
  // per turno solo dai giri che le segnano carta per carta (terzo numero).
  function partite(r) {
    const somma = a => a.reduce((s, c) => s + c[1], 0), tutte = [];
    for (let i = 0; i + CONTA <= r.c.length; i += CONTA) {
      const carte = r.c.slice(i, i + CONTA);
      tutte.push({ d: new Date(Date.parse(r.d) + Math.round(somma(r.c.slice(0, i)) * 1000)).toISOString(), // quando è cominciato
        t: Math.round(somma(carte) * 10) / 10, carte: CONTA, rapide: carte.filter(c => c[1] < RAPIDA).length,
        tBuone: Math.round(somma(carte.filter(c => c[1] >= RAPIDA)) * 10) / 10, tempi: carte,
        giuste: carte.every(c => c[2] !== undefined) ? carte.reduce((s, c) => s + c[2], 0) : undefined });
    }
    return tutte;
  }
  // Si rimandano ogni volta tutte: un invio perso (senza rete) parte la volta dopo, il server scarta i doppioni.
  function invia() {
    if (!nome || !conto.sessione()) return Promise.resolve();
    return Promise.all(['figure', 'modi'].map(gioco => {
      const figure = gioco === 'figure';
      const giri = [].concat(...archivio[figure ? KEY : KEY_MODI].map(partite))
        .filter(r => intero(r, figure) && (figure || r.giuste !== undefined))
        .slice(-200).map(r => ({ d: r.d, t: r.t, carte: r.carte, rapide: r.rapide, giuste: figure ? 0 : r.giuste }));
      return manda({ gioco, giri });
    })).catch(() => {});
  }
  let richiesta = 0;
  function classifica() {
    const gioco = modi ? 'modi' : 'figure', mia = ++richiesta, dove = document.getElementById('classifica');
    document.getElementById('cTitolo').textContent = 'Classifica, turni di ' + CONTA + ' carte, ' + (modi ? 'con i' : 'senza') + ' modi di dire';
    const storia = document.getElementById('storico');
    dove.textContent = 'Carico\u2026';
    storia.textContent = '';
    const punti = r => (modi ? r.giuste + ' giuste \u00b7 ' : '') + fmt(r.t);
    const giorno = iso => { const d = new Date(iso); return due(d.getDate()) + '.' + due(d.getMonth() + 1) + '.' + due(d.getFullYear() % 100); };
    const riga = (r, primo) => { const e = nodo('div', 'posto' + (r.tu ? ' tu' : '')); e.append(nodo('span', '', primo), nodo('span', 'chi', r.nome), nodo('span', '', punti(r))); return e; };
    invia().then(() => fetch(SERVER + '?gioco=' + gioco + '&id=' + mioId, { cache: 'no-store' }))
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(({ righe, storico }) => {
        if (mia !== richiesta) return;
        dove.replaceChildren(...righe.map(r => riga(r, r.posto + '.')));
        storia.replaceChildren(...storico.map(r => riga(r, giorno(r.d))));
        if (!righe.length) dove.textContent = storia.textContent = 'Ancora nessuno. Conta un turno di ' + CONTA + ' carte, ' + (modi ? 'di almeno ' + MIN_RUN / 60 + ' minuti.' : 'nessuna sotto i ' + RAPIDA + ' secondi.');
      })
      .catch(() => { if (mia === richiesta) dove.textContent = 'Classifica non disponibile. Controlla la rete.'; });
  }
  const campo = document.getElementById('nome');
  campo.value = nome;
  // In classifica si entra solo con l'account Google: senza, il nome non serve.
  function conNome() {
    const si = !!conto.sessione();
    document.getElementById('conNome').hidden = !si;
    document.getElementById('senzaNome').hidden = si;
  }
  function cambiaNome(valore) {
    nome = campo.value = valore.trim().replace(/\s+/g, ' ').slice(0, 16);
    salvaTesto('mb-nome', nome);
    cambiata('nome');
    // nome cancellato: ci si toglie dalla classifica
    if (!conto.sessione()) return Promise.resolve();
    return (nome ? invia().then(() => manda({})) : manda({})).catch(() => {});
  }
  campo.addEventListener('change', () => cambiaNome(campo.value).then(classifica));
  campo.addEventListener('keydown', e => { if (e.key === 'Enter') campo.blur(); });
  // Conto Google (conto.js): cosa si manda e cosa si fa con quello che torna.
  const quandoScelte = () => { try { return JSON.parse(localStorage.getItem('mb-quando')) || {}; } catch (e) { return {}; } };
  const segnaQuando = (k, t) => { const q = quandoScelte(); q[k] = t; salvaTesto('mb-quando', JSON.stringify(q)); };
  function cambiata(k) { segnaQuando(k, Date.now()); conto.salva(); }
  function locali() {
    const q = quandoScelte();
    return { figure: archivio[KEY], modi: archivio[KEY_MODI], stati, raccolta: RACCOLTA.tutto(),
      scelte: { modi: [modi, q.modi || 0], libere: [libere, q.libere || 0], nome: [nome, q.nome || 0] } };
  }
  RACCOLTA.quandoCambia(() => {
    conto.salva();
    // un'immagine vinta o tolta: i numeri già a video seguono
    if (!pagina.hidden) mostraRaccolta();
    const vinte = fine.querySelector('.vinte-titolo');
    if (vinte) vinte.textContent = 'Le immagini che hai vinto: ' + RACCOLTA.elenco(Date.parse(run.d)).length;
  });
  const conto = CONTO.avvia({
    raccogli: () => ({ id: mioId, dati: locali() }),
    accesso: () => { conNome(); if (!fine.hidden) disegnaFine(); },
    applica({ id, dati }, primo) {
      const prima = JSON.stringify([archivio, stati, modi, libere, nome, mioId, RACCOLTA.tutto()]);
      const tutto = UNISCI(locali(), dati);
      mioId = id; salvaTesto('mb-id', id);
      for (const [k, giri] of [[KEY, tutto.figure], [KEY_MODI, tutto.modi]]) {
        archivio[k] = giri; salvaTesto(k, JSON.stringify(giri));
      }
      Object.assign(stati, tutto.stati); salvaTesto(KEY_STATI, JSON.stringify(stati));
      RACCOLTA.applica(tutto.raccolta);
      const inCasa = document.body.classList.contains('casa') && pagina.hidden, giocoPrima = modi;
      if (inCasa || !pagina.hidden) { // a giro in corso le scelte non cambiano: arrivano dopo
        const s = tutto.scelte;
        modi = s.modi[0]; libere = s.libere[0];
        if (document.activeElement !== campo) { nome = campo.value = s.nome[0]; salvaTesto('mb-nome', nome); segnaQuando('nome', s.nome[1]); }
        scrivi('mb-modi', modi); scrivi('mb-libere', libere);
        segnaQuando('modi', s.modi[1]); segnaQuando('libere', s.libere[1]);
      }
      const cambiato = JSON.stringify([archivio, stati, modi, libere, nome, mioId, RACCOLTA.tutto()]) !== prima;
      if (cambiato && !fine.hidden) disegnaFine(); // il nome salvato nell'account è arrivato
      if (cambiato) aggiornaTempo();
      if (!pagina.hidden) {
        if (cambiato) { interruttori(); statistiche(); mostraRaccolta(); }
        if (cambiato || primo) classifica(); // classifica() manda anche i risultati
        return;
      }
      if (!cambiato) { if (primo) invia(); return; }
      // sulla schermata iniziale il mazzo va rifatto se cambia il gioco o quello che c'è da ripassare
      if (inCasa && (modi !== giocoPrima || modi)) mostraHome();
      invia();
    },
    // Si esce: i dati restano qui, ma il telefono torna a essere anonimo (nome e codice di classifica restano all'account).
    lascia() {
      nome = campo.value = ''; salvaTesto('mb-nome', '');
      mioId = nuovoId(); salvaTesto('mb-id', mioId);
      segnaQuando('nome', 0);
      conNome(); classifica();
    },
  });
  // Fine del giro in corso (resta nelle statistiche, col tempo fino a qui) e ritorno all'inizio.
  function lascia() {
    if (tStart && run.c.length) salva();
    tStart = 0; deck = []; shown = 0;
    mostraHome();
    conto.salva();
  }
  function mostraRaccolta() {
    const voci = RACCOLTA.elenco();
    document.getElementById('raccTitolo').textContent = 'La tua raccolta' + (voci.length ? ': ' + voci.length : '');
    document.getElementById('racc').replaceChildren(voci.length ? RACCOLTA.griglia(voci)
      : nodo('div', 'dim', 'Vuota. Ogni risposta giusta nei modi di dire ti fa vincere un\u2019immagine.'));
  }
  // Il tempo passato nelle impostazioni a giro in corso non conta (sul risultato di fine turno ci pensa continua()).
  let inPagina = 0;
  function impostazioni(aperte) {
    if (pagina.hidden !== aperte) return;
    if (aperte) inPagina = tStart && fine.hidden ? Date.now() : 0;
    else if (inPagina) {
      const pausa = Date.now() - inPagina, g = giochi && giochi[cur];
      inPagina = 0; tStart += pausa; tCard += pausa;
      if (g && g.visto) g.visto += pausa;
    }
    pagina.hidden = !aperte;
    if (aperte) mostraRaccolta();
    tempoEl.classList.toggle('on', aperte);
    document.body.classList.toggle('impostazioni', aperte);
    if (aperte) { VOCE.nascondi(); modiPrima = modi; interruttori(); statistiche(); conto.mostra(); conNome(); classifica(); pagina.scrollTop = 0; return; }
    if (modi !== modiPrima) lascia(); // l'altro gioco: si riparte da capo
    else if (!fine.hidden) disegnaFine(); // magari si è entrati con Google
    else if (document.body.classList.contains('casa')) adatta(); else if (shown) draw(); // the window may have changed meanwhile
  }
  tempoEl.addEventListener('click', e => { e.stopPropagation(); tempoEl.blur(); impostazioni(pagina.hidden); });
  pagina.querySelector('.x').addEventListener('click', () => impostazioni(false));

  // Versione (da ?v=N dello script) e ora del primo avvio di quella versione su questo telefono.
  (function () {
    const el = document.getElementById('versione');
    const m = /[?&]v=(\d+)/.exec((document.querySelector('script[src^="app.js"]') || {}).src || '');
    const ver = m ? m[1] : '?';
    el.textContent = 'v. ' + ver;
    const root = document.documentElement;
    el.addEventListener('click', e => {
      e.stopPropagation();
      if (document.fullscreenElement) { uscito = true; document.exitFullscreen().catch(() => {}); }
      else if (root.requestFullscreen) { uscito = false; schermoPieno(); }
      else impostaPieno(!pieno);
    });
    // Sul telefono lo schermo intero è sempre in orizzontale (il browser gira la pagina intera, pulsanti compresi).
    // L'app installata ci va da sola al primo tocco, se non l'ha già fatto il manifest (vecchie installazioni,
    // ritorno da Google). Chi esce con il pulsante della versione resta fuori fino al prossimo avvio.
    const telefono = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
    let uscito = false;
    function schermoPieno() {
      root.requestFullscreen({ navigationUI: 'hide' })
        .then(() => telefono && screen.orientation.lock('landscape')).catch(() => {});
    }
    document.addEventListener('click', () => {
      if (uscito || !telefono || document.fullscreenElement || !root.requestFullscreen) return;
      if (matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) schermoPieno();
    }, true);
    // anche uscendo col gesto "indietro" la carta torna dritta
    document.addEventListener('fullscreenchange', () => impostaPieno(!!document.fullscreenElement));
    function impostaPieno(si) {
      pieno = si;
      if (shown && !document.body.classList.contains('casa') && pagina.hidden) draw();
    }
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
    const FILES = ['index.html', 'unisci.js', 'conto.js', 'gen.js', 'modi.js', 'ripasso.js', 'catalogo.js', 'cards.js', 'render.js', 'spiegazioni.js', 'origini.js', 'libri.js', 'raccolta.js', 'voce.js', 'app.js'];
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
