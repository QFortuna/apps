// La voce nel gioco dei modi di dire. Prima: la frase si può dire invece di toccare i cubetti (le due strade sono
// aperte insieme, il primo tocco spegne l'ascolto). Poi, composta la frase, l'app ascolta la spiegazione (20 secondi,
// o «Ho finito»); il Worker trascrive e dice se il senso è giusto.
(function () {
  const URL_WORKER = 'https://makebreak.qfortuna-quiz.workers.dev/';
  const MASSIMO = 20000; // ms di registrazione, poi si ferma da sola
  const MASSIMO_FRASE = 8000, SILENZIO = 1100; // la frase è corta: si chiude poco dopo che si è smesso di parlare
  const box = document.getElementById('voce'), pulsante = box.querySelector('button'), testo = box.querySelector('div');
  let carta = null;   // carta del gioco a video
  let reg = null;     // registrazione in corso: { rec, flusso, timer, g, annullata }
  let dopoPausa = () => {};
  // quando è arrivato il giudizio (o l'errore): una seconda pressione subito dopo non lo salta
  let giudicato = 0, salta = false;
  const DOPPIA = 700;
  let pausa = null;   // il cronometro non conta registrazione e controllo: { inizio, dopo }
  function finePausa() {
    if (!pausa) return;
    const p = pausa; pausa = null;
    p.dopo(Date.now() - p.inizio);
  }
  // Grafica dell'ascolto: barrette che si muovono con la voce e conto alla rovescia.
  const onda = document.createElement('section'), barre = document.createElement('p'), resto = document.createElement('i'), secondi = document.createElement('b');
  onda.hidden = true;
  for (let i = 0; i < 15; i++) barre.appendChild(document.createElement('span'));
  onda.append(barre, resto, secondi);
  box.insertBefore(onda, pulsante);
  // Che cosa fare adesso, scritto ogni volta che tocca alla voce: blu per la frase, verde per il significato.
  const compito = document.createElement('section');
  compito.className = 'compito'; compito.hidden = true; compito.setAttribute('aria-live', 'polite');
  box.insertBefore(compito, onda);
  function chiedo(testo, fase) {
    compito.hidden = !testo;
    compito.textContent = testo; compito.classList.toggle('due', fase === 2);
  }
  // su Android la cancellazione dell'eco apre il microfono «da telefonata», che su certi telefoni registra quasi silenzio
  const MICROFONO = /Android/i.test(navigator.userAgent) ? { echoCancellation: false, noiseSuppression: false, autoGainControl: true } : true;
  // il microfono resta aperto tra una registrazione e l'altra: certi telefoni Android, se lo si chiude e si riapre
  // subito, registrano solo un attimo di suono. Si chiude dopo mezzo minuto senza registrare o uscendo dall'app.
  let aperto = null, chiusura = 0;
  const vivo = f => !!f && f.getAudioTracks().some(t => t.readyState === 'live' && !t.muted);
  function chiudiMicrofono() {
    clearTimeout(chiusura);
    if (aperto) aperto.then(f => f.getTracks().forEach(t => t.stop()), () => {});
    aperto = null;
  }
  async function apriMicrofono() {
    clearTimeout(chiusura);
    if (aperto && !vivo(await aperto.catch(() => null))) chiudiMicrofono();
    if (!aperto) aperto = navigator.mediaDevices.getUserMedia({ audio: MICROFONO });
    try { return await aperto; } catch (e) { aperto = null; throw e; }
  }
  const lascia = () => { clearTimeout(chiusura); chiusura = setTimeout(() => { if (!reg) chiudiMicrofono(); }, 30000); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { ferma(true); chiudiMicrofono(); } });
  function ascolta(r, ctx) {
    let analisi = null, dati = null;
    if (ctx) try {
      analisi = ctx.createAnalyser(); analisi.fftSize = 512; dati = new Uint8Array(analisi.fftSize);
      ctx.createMediaStreamSource(r.flusso).connect(analisi);
    } catch (e) { analisi = null; }
    const inizio = Date.now(), storia = Array(barre.children.length).fill(0);
    let ultimo = 0;
    (function passo() {
      if (reg !== r) return;
      const massimo = r.frase ? MASSIMO_FRASE : MASSIMO, manca = Math.max(0, massimo - (Date.now() - inizio));
      secondi.textContent = Math.ceil(manca / 1000) + ' s';
      resto.style.width = 100 * manca / massimo + '%';
      if (analisi && ctx.state === 'running' && Date.now() - ultimo > 60) {
        ultimo = Date.now();
        analisi.getByteTimeDomainData(dati);
        const forza = Math.sqrt(dati.reduce((s, x) => s + (x - 128) * (x - 128), 0) / dati.length) / 128;
        r.picco = Math.max(r.picco || 0, forza); r.misurato = true;
        storia.shift(); storia.push(Math.min(1, forza * 6));
        [...barre.children].forEach((b, i) => { b.style.height = 4 + 34 * storia[i] + 'px'; });
        if (forza > 0.03) r.parlato = Date.now();
        else if (r.frase && r.parlato && Date.now() - r.parlato > SILENZIO) return ferma();
      }
      requestAnimationFrame(passo);
    })();
  }

  // Esito e spiegazione stanno dentro la carta, al posto dei cubetti; sotto: microfono, spiegazione, avanti.
  const fila = document.createElement('nav'), libro = document.createElement('button'), avanti = document.createElement('button');
  libro.type = avanti.type = 'button'; avanti.textContent = 'Avanti \u25B6';
  const nei = document.createElement('a');
  nei.target = '_blank'; nei.rel = 'noopener'; nei.textContent = '\uD83D\uDCDA Nei libri';
  // chi vuole leggere altro sul significato lo cerca in Google
  const cerca = document.createElement('a');
  cerca.target = '_blank'; cerca.rel = 'noopener'; cerca.textContent = '\uD83D\uDD0E Google';
  fila.append(pulsante, libro, nei, cerca, avanti); box.appendChild(fila);
  const lettura = document.createElement('aside');
  lettura.id = 'lettura'; lettura.hidden = true;
  const alto = document.createElement('div'), sotto = document.createElement('div');
  alto.className = 'alto'; sotto.className = 'sotto'; sotto.hidden = true;
  testo.classList.add('testo');
  alto.appendChild(testo);
  lettura.append(alto, sotto);
  document.body.appendChild(lettura);

  // Risposta giusta: accanto al testo un'immagine per ricordare il modo di dire, con il voto.
  // Si chiede appena composta la frase, così è pronta quando arriva il giudizio.
  const URL_IMMAGINI = 'https://makebreak-immagini.qfortuna-quiz.workers.dev';
  const figura = document.createElement('figure'), foto = document.createElement('img'), voti = document.createElement('p');
  const grande = document.createElement('dialog'), fotoGrande = document.createElement('img');
  figura.hidden = true; foto.alt = 'Immagine per ricordare il modo di dire'; fotoGrande.alt = '';
  grande.id = 'grande'; grande.appendChild(fotoGrande);
  const [su, giu] = [['\uD83D\uDC4D', 'Mi aiuta a ricordare'], ['\uD83D\uDC4E', 'Non mostrarla più']].map(([segno, nome]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = segno; b.setAttribute('aria-label', nome); return b;
  });
  const nota = document.createElement('figcaption'); nota.hidden = true;
  voti.append(su, giu); figura.append(foto, voti, nota); alto.appendChild(figura); document.body.appendChild(grande);
  foto.addEventListener('click', () => { fotoGrande.src = foto.src; grande.showModal(); });
  grande.addEventListener('click', () => grande.close());
  const scartate = () => { try { return JSON.parse(localStorage.getItem('mb-no-immagini')) || []; } catch (e) { return []; } };
  const viste = () => { try { return JSON.parse(localStorage.getItem('mb-viste-immagini')) || []; } catch (e) { return []; } };
  function segnaVista(id) {
    const v = viste();
    if (!v.includes(id)) try { localStorage.setItem('mb-viste-immagini', JSON.stringify(v.concat(id).slice(-500))); } catch (e) {}
  }
  const spedisci = (via, dati) => fetch(URL_IMMAGINI + via, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(dati) }).then(r => r.ok ? r.json() : {});
  // A ogni risposta giusta un disegno nuovo (nuova = dopo un 👎, anche se ce n'è uno pronto): intanto la carta dice che sta disegnando.
  async function chiedi(g, nuova) {
    if (!nuova) g.immagine = { avviso: 'Disegno un\u2019immagine nuova\u2026' };
    try {
      const d = await spedisci('/scegli', { modo: g.frase, no: scartate().slice(-60), viste: viste(), nuova });
      if (!d.id) return messaggio(g, 'Per oggi niente disegni nuovi.');
      const img = new Image(); img.src = URL_IMMAGINI + '/i/' + d.id; // scaricata subito
      await img.decode();
      g.immagine = { id: d.id, src: img.src, voto: 0, nota: d.finite ? 'Disegni nuovi finiti per oggi' : '' };
      if (g === carta) disegna();
    } catch (e) { messaggio(g, 'Il disegno non \u00e8 riuscito.'); } // senza immagine si gioca lo stesso
  }
  function messaggio(g, testo) { g.immagine = { avviso: testo }; if (g === carta) disegna(); }
  su.addEventListener('click', () => {
    su.blur();
    const i = carta && carta.immagine;
    if (!i || i.voto) return;
    i.voto = 1; spedisci('/voto', { id: i.id, v: 1 }).catch(() => {}); disegna();
  });
  giu.addEventListener('click', () => {
    giu.blur();
    const g = carta, i = g && g.immagine;
    if (!i || !i.id) return;
    try { localStorage.setItem('mb-no-immagini', JSON.stringify(scartate().concat(i.id).slice(-500))); } catch (e) {}
    RACCOLTA.togli(i.id); // quella che non piace non entra nella raccolta
    messaggio(g, 'Disegno un\u2019immagine nuova\u2026');
    spedisci('/voto', { id: i.id, v: -1 }).catch(() => {});
    chiedi(g, true); // al suo posto una nuova, subito
  });
  // La frase a voce: avviso quando non si è capito. g.frase_voce = { fase, avviso, giro }.
  const avviso = document.createElement('section');
  avviso.className = 'avviso'; avviso.hidden = true; avviso.setAttribute('aria-live', 'polite');
  box.insertBefore(avviso, fila);
  let prova = () => false, negato = false;
  const inOrdine = () => !!carta && carta.esito === null;
  function disegnaOrdine() {
    const v = carta.frase_voce;
    libro.hidden = nei.hidden = cerca.hidden = avanti.hidden = true; lettura.hidden = true; sotto.hidden = true; mostrato = '';
    pulsante.hidden = !microfono;
    pulsante.disabled = v.fase === 'controllo' || v.fase === 'attesa';
    pulsante.classList.toggle('registra', v.fase === 'registra');
    pulsante.textContent = v.fase === 'registra' ? '\u25A0 Ho finito' : v.fase === 'controllo' ? 'Controllo\u2026'
      : v.fase === 'attesa' ? 'Microfono\u2026' : '\uD83C\uDFA4 Di\u2019 la frase';
    chiedo('Di\u2019 la frase o tocca i cubetti in ordine', 1);
    onda.hidden = v.fase !== 'registra'; onda.classList.add('breve');
    avviso.hidden = !v.avviso; avviso.textContent = v.avviso || '';
    requestAnimationFrame(spazio);
  }
  function stato(g, fase, testo) {
    Object.assign(g.frase_voce, { fase, avviso: testo || '' });
    if (g === carta && inOrdine()) disegnaOrdine();
  }
  async function mandaFrase(g, blob, giro, finito) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
    let testo = 'Non ho capito: riprova o tocca i cubetti.';
    try {
      const r = await fetch(URL_WORKER, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop.signal,
        body: JSON.stringify({ solo: 'frase', modo: g.frase, audio: await base64(blob), mime: blob.type }) });
      const d = await r.json();
      if (giro !== g.frase_voce.giro) return; // intanto si è toccato un cubetto
      if (r.ok && g === carta && prova(d.testo, finito)) return;
      if (!r.ok && r.status !== 422) testo = 'La voce ora non funziona: tocca i cubetti.';
    } catch (e) { testo = 'La voce ora non funziona: tocca i cubetti.'; }
    finally { clearTimeout(timer); }
    if (giro === g.frase_voce.giro) stato(g, 'pronto', testo);
  }
  async function registraFrase(g) {
    const giro = ++g.frase_voce.giro;
    const Audio = window.AudioContext || window.webkitAudioContext;
    let ctx = null;
    try { ctx = new Audio(); ctx.resume().catch(() => {}); } catch (e) {}
    const spegni = () => { if (ctx) ctx.close().catch(() => {}); ctx = null; };
    stato(g, 'attesa');
    let flusso;
    try { flusso = await apriMicrofono(); }
    catch (e) { spegni(); negato = true; return stato(g, 'pronto', 'Per dire la frase serve il microfono.'); }
    const chiudi = () => { lascia(); spegni(); };
    if (giro !== g.frase_voce.giro || g !== carta || !inOrdine() || box.hidden || reg) { chiudi(); return stato(g, 'pronto'); }
    const pezzi = [], rec = new MediaRecorder(flusso, { audioBitsPerSecond: 32000 });
    const r = reg = { rec, flusso, g, frase: true, inizio: Date.now(), annullata: false, timer: setTimeout(() => ferma(), MASSIMO_FRASE) };
    rec.ondataavailable = e => { if (e.data.size) pezzi.push(e.data); };
    rec.onstop = () => {
      chiudi();
      // tocco arrivato prima, oppure silenzio: non si manda niente
      if (r.annullata || (r.misurato && r.picco < 0.03)) return stato(g, 'pronto');
      mandaFrase(g, new Blob(pezzi, { type: rec.mimeType }), giro, r.parlato || Date.now());
    };
    rec.start();
    stato(g, 'registra');
    ascolta(r, ctx);
  }

  const riga = (classe, t) => { const e = document.createElement('p'); e.className = classe; e.textContent = t; return e; };
  const haEsito = v => !!(v.errore || (v.r && v.fase === 'pronto'));
  function esito(v) {
    if (v.errore) {
      const p = riga('no', v.errore);
      if (v.suono) p.append(document.createElement('br'), riascolta(v.suono));
      return [p];
    }
    const righe = [riga('', (v.r.vicino && !v.r.giusto ? 'Quasi. ' : '') + v.r.motivo)];
    if (v.r.pagata) righe.unshift(riga('titoletto', 'Attenzione, adesso si usa la chiave di pagamento.'));
    return righe;
  }
  // Sotto la linea: la frase e il suo significato, giusti o sbagliati, tutti uguali per stile e grandezza.
  // l'ultima registrazione resta solo sul telefono: si può riascoltare per capire che cosa è arrivato al controllo
  const riascolto = document.createElement('audio');
  let ultimoUrl = '';
  function riascolta(s) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'riascolta'; b.textContent = '\u25B6 ' + s.nota;
    b.style.cssText = 'font:inherit;font-style:normal;margin-left:.6em;padding:.1em .6em;border:1px solid currentColor;border-radius:1em;background:none;color:inherit;cursor:pointer';
    b.addEventListener('click', e => { e.stopPropagation(); b.blur(); riascolto.src = s.url; riascolto.play().catch(() => {}); });
    return b;
  }
  function linea(classe, segno, detto, barrato) {
    const p = document.createElement('p'), i = document.createElement('i'), t = document.createElement(barrato ? 's' : 'span');
    p.className = classe; i.textContent = segno; t.textContent = detto; p.append(i, t);
    return p;
  }
  function verdetto(g, r) {
    const tua = g.scelti.map(i => g.parole[i]).join(' ');
    const righe = g.esito ? [linea('si', '\u2713', tua)] : [linea('no', '\u2717', tua, true), linea('si', '\u2713', g.frase)];
    // quello che ho detto: in corsivo (discorso diretto), verde se giusto, rosso se sbagliato
    const detto = linea(r.giusto ? 'si' : r.vicino ? 'quasi' : 'no', '\uD83C\uDFA4', r.testo);
    detto.classList.add('detto');
    if (g.voce.suono) detto.append(riascolta(g.voce.suono));
    righe.push(detto);
    righe.push(linea('si', '\u2713', r.significato));
    return righe;
  }
  // Nella spiegazione, sotto la linea: il modo di dire con la sua emoji e il significato.
  function inBreve(frase) {
    const prima = linea('si', '\u2713', frase), o = (window.ORIGINI || {})[frase];
    if (o) { // l'emoji sta fuori dal testo che Readlang o la selezione prendono
      const e = document.createElement('i'); e.className = 'emoji'; e.textContent = o.emoji; e.setAttribute('aria-hidden', 'true'); prima.appendChild(e);
    }
    return [prima, linea('si', '\u2713', SPIEGAZIONI[frase].testo)];
  }
  // Sopra la linea: come si usa, perché si dice così, esempi.
  function spiegazione(frase) {
    const s = SPIEGAZIONI[frase], o = (window.ORIGINI || {})[frase], esempi = document.createElement('ul');
    s.esempi.forEach(t => { const li = document.createElement('li'); li.textContent = t; esempi.appendChild(li); });
    const segno = (el, e) => { const i = document.createElement('i'); i.textContent = e; i.setAttribute('aria-hidden', 'true'); el.prepend(i); return el; };
    const righe = [];
    if (o) righe.push(segno(riga('titoletto', 'Come si usa'), '\uD83D\uDDE3\uFE0F'), riga('', o.uso), segno(riga('titoletto', 'Perch\u00E9 si dice cos\u00EC'), '\uD83C\uDFDB\uFE0F'), riga('', o.origine));
    righe.push(segno(riga('titoletto', 'Esempi'), '\u270F\uFE0F'), esempi);
    return righe;
  }
  // Il testo sta dentro la carta, che non cambia: la zona dei cubetti, tutta la larghezza gialla, sopra la linea.
  // Dopo il giudizio prende tutto il giallo, e la linea sale quanto serve alle righe di sotto.
  const ZONA = { x: 30, y: 26, w: 580, h: 278 }, GIALLO = { x: 22, y: 20, w: 596, h: 380 }; // coordinate del disegno (640 x 420, linea a 318)
  function misura() {
    const svg = document.querySelector('#stage svg');
    if (!svg) return;
    const cubetti = svg.querySelector('g[clip-path]'), diviso = !lettura.hidden && !sotto.hidden;
    if (cubetti) cubetti.style.visibility = lettura.hidden ? '' : 'hidden';
    // la linea, la fascia e la frase disegnate lasciano il posto a quelle scritte
    svg.querySelectorAll(':scope > line, :scope > text, :scope > rect[fill="#f0b25f"]').forEach(e => e.style.visibility = diviso ? 'hidden' : '');
    if (lettura.hidden) return;
    const c = svg.getBoundingClientRect(), girata = svg.style.rotate === '90deg';
    const k = parseFloat(svg.style.width) / MB.W, zona = diviso ? GIALLO : ZONA, w = zona.w * k, h = zona.h * k;
    const giu = (zona.y + zona.h / 2 - MB.H / 2) * k; // dal centro della carta al centro della zona
    const base = Math.max(18, Math.min(30, parseFloat(svg.style.width) * 0.037));
    Object.assign(lettura.style, {
      width: w + 'px', height: h + 'px',
      left: c.left + c.width / 2 - w / 2 - (girata ? giu : 0) + 'px',
      top: c.top + c.height / 2 - h / 2 + (girata ? 0 : giu) + 'px',
      rotate: girata ? '90deg' : 'none',
      fontSize: base + 'px'
    });
    if (!diviso) return;
    sotto.style.minHeight = (GIALLO.y + GIALLO.h - 318) * k + 'px';
    // modo di dire e significato hanno la stessa grandezza in tutte le schermate;
    // quello che ho detto è grande la metà, ma non sotto i 12 px
    const grande = Math.max(13, Math.min(30, 26 * k)), detto = sotto.querySelector('.detto');
    sotto.style.fontSize = grande + 'px';
    if (detto) detto.style.fontSize = Math.max(12, grande / 2) + 'px';
  }
  // La carta si sposta quanto basta perché i pulsanti non la coprano: in su (verticale) o a sinistra.
  function spazio() {
    const svg = document.querySelector('#stage svg');
    if (!svg) return;
    // la legenda, finché c'è, si sposta con la carta
    const legenda = document.querySelector('#stage .legenda'), sotto_carta = legenda && legenda.style.visibility !== 'hidden' ? 30 : 0;
    const sposta = t => { svg.style.translate = t; if (legenda) legenda.style.translate = t; };
    sposta('');
    if (!box.hidden && svg.style.rotate !== '90deg') {
      const c = svg.getBoundingClientRect(), v = box.getBoundingClientRect();
      if (innerWidth > innerHeight) {
        const via = Math.min(c.right + 8 - v.left, c.left - 8);
        if (via > 0) sposta(-via + 'px 0');
      } else {
        // una volta alzata, per questa carta resta lì: non balla quando finisce l'ascolto
        const misure = innerWidth + 'x' + innerHeight, prima = carta && carta.su && carta.su[0] === misure ? carta.su[1] : 0;
        const su = Math.max(prima, Math.min(c.bottom + sotto_carta + 8 - v.top, c.top - 8));
        if (carta) carta.su = [misure, su];
        if (su > 0) sposta('0 ' + -su + 'px');
      }
    }
    misura();
  }
  let mostrato = '';
  const microfono = !!(navigator.mediaDevices && window.MediaRecorder);
  function disegna() {
    if (!carta) return;
    if (inOrdine()) return disegnaOrdine();
    avanti.hidden = false; avviso.hidden = true; onda.classList.remove('breve');
    const v = carta.voce || (carta.voce = { fase: 'pronto' });
    const spiegabile = !!(window.SPIEGAZIONI && SPIEGAZIONI[carta.frase]);
    pulsante.disabled = v.fase === 'controllo' || v.fase === 'attesa';
    pulsante.classList.toggle('registra', v.fase === 'registra');
    pulsante.textContent = v.fase === 'registra' ? '\u25A0 Ho finito' : v.fase === 'controllo' ? 'Controllo\u2026'
      : v.fase === 'attesa' ? 'Microfono\u2026' : '\uD83C\uDFA4 ' + (v.errore ? 'Riprova' : 'Spiega');
    // una risposta sola: dopo il giudizio niente microfono; resta solo se il controllo non è riuscito
    pulsante.hidden = !microfono || !!v.r || !!v.spiega; // letta la spiegazione, non si risponde più
    // aperta la spiegazione non si torna indietro; durante il controllo si aspetta il giudizio
    libro.hidden = !spiegabile || !!v.spiega || v.fase === 'controllo';
    libro.textContent = '\uD83D\uDCD6 Spiegazione';
    // mai prima della risposta: la ricerca svela il modo di dire
    nei.hidden = !(v.r || v.spiega);
    nei.href = LIBRI.indirizzo(carta.frase);
    cerca.hidden = nei.hidden;
    cerca.href = 'https://www.google.com/search?hl=it&q=' + encodeURIComponent('"' + carta.frase + '" significato');
    // si ridisegna solo se cambia il contenuto: così restano scorrimento e parole evidenziate
    const vista = v.spiega && spiegabile ? 'spiega' : haEsito(v) ? 'esito' : '';
    const chiave = vista && [carta.frase, vista, v.errore, vista === 'esito' && v.r && v.r.testo + v.r.motivo + carta.scelti].join('|');
    if (chiave !== mostrato || testo.carta !== carta) {
      mostrato = chiave; testo.carta = carta;
      testo.replaceChildren(...(vista === 'spiega' ? spiegazione(carta.frase) : vista === 'esito' ? esito(v) : []));
      testo.scrollTop = 0;
      sotto.replaceChildren(...(vista === 'spiega' ? inBreve(carta.frase) : vista === 'esito' && v.r && !v.errore ? verdetto(carta, v.r) : []));
      sotto.hidden = !sotto.firstChild;
    }
    lettura.hidden = !vista;
    chiedo(v.r || v.errore || v.spiega || v.fase === 'controllo' ? '' : 'Ora spiega il significato', 2);
    const i = vista === 'esito' && !v.errore && v.r && v.r.giusto ? carta.immagine : null;
    figura.hidden = !i;
    alto.classList.toggle('con-figura', !!i);
    if (i) {
      foto.hidden = voti.hidden = !i.id;
      nota.textContent = i.avviso || i.nota || ''; nota.hidden = !nota.textContent;
      figura.classList.toggle('attesa', !i.id);
      if (i.id) { segnaVista(i.id); RACCOLTA.aggiungi(i.id, carta.frase); if (foto.src !== i.src) foto.src = i.src; su.setAttribute('aria-pressed', i.voto === 1); }
    }
    onda.hidden = v.fase !== 'registra';
    requestAnimationFrame(spazio); // dopo che la carta è stata ridisegnata
  }
  libro.addEventListener('click', e => {
    e.stopPropagation(); libro.blur();
    if (!carta) return;
    const v = carta.voce;
    if (reg) { ferma(true); finePausa(); } // letta la spiegazione, non si risponde sulla registrazione di prima
    v.spiega = true;
    if (!pausa) pausa = { inizio: Date.now(), dopo: dopoPausa }; // il cronometro non conta la lettura
    disegna();
  });
  // si legge in un'altra scheda: il cronometro si ferma finché non si passa avanti
  [nei, cerca].forEach(a => a.addEventListener('click', e => {
    e.stopPropagation(); a.blur();
    if (!pausa) pausa = { inizio: Date.now(), dopo: dopoPausa };
  }));
  // il tocco sul pulsante vale come un tocco sulla carta: si passa alla prossima
  // il pulsante «Avanti» salta sempre, anche mentre si ascolta o si controlla
  avanti.addEventListener('click', e => { e.stopPropagation(); avanti.blur(); salta = true; document.getElementById('stage').click(); salta = false; });
  function aggiorna(g, dati) {
    Object.assign(g.voce, { errore: '' }, dati);
    if (dati.r || dati.errore) giudicato = Date.now();
    if (g === carta) disegna();
  }
  const base64 = blob => new Promise((si, no) => {
    const f = new FileReader(); f.onload = () => si(String(f.result).split(',')[1] || ''); f.onerror = no; f.readAsDataURL(blob);
  });
  async function manda(g, blob, durata) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
    try {
      const r = await fetch(URL_WORKER, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop.signal,
        body: JSON.stringify({ modo: g.frase, audio: await base64(blob), mime: blob.type }) });
      const d = await r.json();
      if (r.ok) { if (g.verdetto) g.verdetto(d, durata); aggiorna(g, { fase: 'pronto', r: d }); } // il giudizio conta per il ripasso
      else aggiorna(g, { fase: 'pronto', errore: d.errore ? d.errore[0].toUpperCase() + d.errore.slice(1) + '.' : 'Errore.' });
    } catch (e) {
      aggiorna(g, { fase: 'pronto', errore: navigator.onLine ? 'Il controllo non risponde, riprova.' : 'Serve internet.' });
    }
    clearTimeout(timer);
  }
  async function registra(g) {
    finePausa();
    const mia = pausa = { inizio: Date.now(), dopo: dopoPausa };
    const fine = () => { if (pausa === mia) finePausa(); };
    // creato subito, ancora dentro il tocco: dopo l'attesa del microfono l'iPhone lo lascerebbe muto
    const Audio = window.AudioContext || window.webkitAudioContext;
    let ctx = null;
    try { ctx = new Audio(); ctx.resume().catch(() => {}); } catch (e) {}
    const spegni = () => { if (ctx) ctx.close().catch(() => {}); ctx = null; };
    aggiorna(g, { fase: 'attesa', r: null, spiega: false, suono: null });
    let flusso;
    try { flusso = await apriMicrofono(); }
    catch (e) { spegni(); fine(); return aggiorna(g, { fase: 'pronto', errore: 'Non posso usare il microfono: dai il permesso al sito.' }); }
    const chiudi = () => { lascia(); spegni(); };
    // nel frattempo si è cambiata carta o aperte le impostazioni
    if (pausa !== mia || g !== carta || box.hidden || reg) { chiudi(); fine(); return aggiorna(g, { fase: 'pronto' }); }
    const pezzi = [], rec = new MediaRecorder(flusso, { audioBitsPerSecond: 32000 });
    const r = reg = { rec, flusso, g, inizio: Date.now(), annullata: false, timer: setTimeout(() => ferma(), MASSIMO) };
    rec.ondataavailable = e => { if (e.data.size) pezzi.push(e.data); };
    rec.onstop = async () => {
      chiudi();
      const audio = new Blob(pezzi, { type: rec.mimeType });
      if (!r.annullata) {
        URL.revokeObjectURL(ultimoUrl);
        g.voce.suono = { url: (ultimoUrl = URL.createObjectURL(audio)), nota: Math.round((Date.now() - r.inizio) / 1000) + ' s' + (r.misurato ? ' · ' + Math.round(r.picco * 100) + '%' : '') };
      }
      if (r.annullata) aggiorna(g, { fase: 'pronto' });
      // nessun suono: inutile mandarlo (e pagare la trascrizione)
      else if (r.misurato && r.picco < 0.01) aggiorna(g, { fase: 'pronto', errore: 'Non ho sentito niente.' });
      else await manda(g, audio, (r.parlato || Date.now()) - r.inizio);
      fine();
    };
    rec.start();
    aggiorna(g, { fase: 'registra' });
    ascolta(r, ctx);
  }
  function ferma(annulla) {
    if (!reg) return;
    const r = reg; reg = null;
    clearTimeout(r.timer);
    r.annullata = !!annulla;
    if (!annulla) { if (r.frase) stato(r.g, 'controllo'); else aggiorna(r.g, { fase: 'controllo' }); }
    r.rec.stop();
  }
  pulsante.addEventListener('click', e => {
    e.stopPropagation(); pulsante.blur();
    if (!carta) return;
    if (reg) ferma(); else if (inOrdine()) registraFrase(carta); else registra(carta);
  });

  window.VOCE = {
    // Spazio, Invio, freccia o tocco sulla carta. Mentre si ascolta vogliono dire «ho finito»; mentre si controlla,
    // e subito dopo il giudizio, niente. Risponde true se per ora non si va avanti.
    trattieni() {
      if (salta || !carta || box.hidden) return false;
      if (reg) { if (Date.now() - reg.inizio > DOPPIA) ferma(); return true; }
      if (inOrdine()) return false;
      const fase = carta.voce && carta.voce.fase;
      return fase === 'attesa' || fase === 'controllo' || Date.now() - giudicato < DOPPIA;
    },
    // g = carta da comporre; componi(testo) applica la frase detta e risponde se si è capita
    ordine(g, componi) {
      if (!microfono) { box.hidden = true; return; }
      if (reg && reg.g !== g) ferma(true);
      finePausa();
      const nuova = !g.frase_voce;
      if (nuova) g.frase_voce = { fase: 'pronto', giro: 0 };
      carta = g; prova = componi; box.hidden = false; lettura.hidden = true; disegnaOrdine();
      // si ascolta da soli una volta per carta, finché non si è toccato niente
      if (nuova && !negato && !g.scelti.length) registraFrase(g);
    },
    // primo tocco su un cubetto: la voce non conta più
    taccio() {
      if (!carta || !inOrdine()) return;
      carta.frase_voce.giro++;
      if (reg) ferma(true);
      stato(carta, 'pronto');
    },
    // g = carta del gioco già risolta; dopo(ms) toglie dal cronometro il tempo della spiegazione
    mostra(g, dopo) {
      if (reg && reg.g !== g) ferma(true);
      const nuova = microfono && !g.voce; // appena composta la frase si ascolta da soli, una volta per carta
      carta = g; dopoPausa = dopo; box.hidden = false; disegna();
      if (nuova) { registra(g); if (g.esito) chiedi(g); } // l'immagine compare solo a frase e significato giusti
    },
    nascondi() { if (grande.open) grande.close(); if (carta && carta.frase_voce) carta.frase_voce = { fase: 'pronto', giro: carta.frase_voce.giro + 1 }; ferma(true); finePausa(); carta = null; box.hidden = true; lettura.hidden = true; misura(); }
  };
})();
