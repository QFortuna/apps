// La voce nel gioco dei modi di dire. Prima: la frase si può dire invece di toccare i cubetti (le due strade sono
// aperte insieme, il primo tocco spegne l'ascolto). Poi, composta la frase, l'app ascolta la spiegazione (finché si
// parla, o «Ho finito»); il Worker trascrive e dice se il senso è giusto.
(function () {
  const URL_WORKER = 'https://makebreak.qfortuna-quiz.workers.dev/';
  // Il microfono si chiude da solo: se non si comincia a parlare entro ATTESA, poi dopo SILENZIO senza voce. Parlando il
  // tempo torna pieno. SICUREZZA ferma comunque (rumore continuo); SENZA_MISURA vale se il volume non si può misurare.
  const ATTESA = 10000, SILENZIO = 1500, SICUREZZA = 60000, SENZA_MISURA = 20000; // ms
  // La barra del tempo non scatta a ogni suono: le pause più brevi di CALMA non la muovono, e si riempie in RIEMPIE.
  const CALMA = 400, RIEMPIE = 600; // ms
  const box = document.getElementById('voce'), pulsante = box.querySelector('button'), testo = box.querySelector('div');
  let carta = null;   // carta del gioco a video
  let reg = null;     // registrazione in corso: { rec, flusso, timer, g, annullata }
  let dopoPausa = () => {};
  // quando è arrivato il giudizio (o l'errore): una seconda pressione subito dopo non lo salta
  let giudicato = 0, salta = false;
  const DOPPIA = 700;
  let pausa = null;   // il cronometro non conta registrazione e controllo: { inizio, dopo }
  const SENZA_MIC = 'Non posso usare il microfono: dai il permesso al sito.';
  // il cronometro non conta la lettura della spiegazione: si ferma finché non si passa avanti
  function leggendo() { if (!pausa) pausa = { inizio: Date.now(), dopo: dopoPausa }; }
  function finePausa() {
    if (!pausa) return;
    const p = pausa; pausa = null;
    p.dopo(Date.now() - p.inizio);
  }
  // Un solo pulsante, a forma di microfono, dice tutto con il colore e il movimento: blu = di' la frase, verde = spiega
  // il significato, rosso = ascolto (l'alone segue la voce, l'anello è il tempo che resta), rotellina = controllo,
  // ambra = riprova. Sotto, una parola sola. La frase intera resta per chi usa il lettore di schermo (aria-label).
  const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 14.5a3.5 3.5 0 0 0 3.5-3.5V5.5a3.5 3.5 0 0 0-7 0V11a3.5 3.5 0 0 0 3.5 3.5zm6.5-3.500a1 1 0 0 0-2 0 4.500 4.500 0 0 1-9 0 1 1 0 0 0-2 0 6.500 6.500 0 0 0 5.500 6.420V20H8.500a1 1 0 0 0 0 2h7a1 1 0 0 0 0-2H13v-2.580A6.500 6.500 0 0 0 18.500 11z"/></svg>';
  pulsante.type = 'button'; pulsante.className = 'mic'; pulsante.innerHTML = MIC; pulsante.setAttribute('aria-live', 'polite');
  // stato: '' (pronto), 'attesa', 'registra', 'errore'; fase 1 = la frase, 2 = il significato
  function microfonoMostra(fase, stato, parola, detto) {
    pulsante.disabled = stato === 'attesa';
    pulsante.classList.toggle('due', fase === 2);
    ['attesa', 'registra', 'errore'].forEach(c => pulsante.classList.toggle(c, c === stato));
    pulsante.dataset.parola = parola;
    pulsante.setAttribute('aria-label', detto); pulsante.title = detto;
  }
  function ascolta(r, ctx) {
    let analisi = null, dati = null;
    if (ctx) try {
      analisi = ctx.createAnalyser(); analisi.fftSize = 512; dati = new Uint8Array(analisi.fftSize);
      ctx.createMediaStreamSource(r.flusso).connect(analisi);
    } catch (e) { analisi = null; }
    const inizio = Date.now();
    let ultimo = 0, barra = 1, quando = Date.now();
    (function passo() {
      if (reg !== r) return;
      const misura = analisi && ctx.state === 'running';
      if (misura && Date.now() - ultimo > 60) {
        ultimo = Date.now();
        analisi.getByteTimeDomainData(dati);
        const forza = Math.sqrt(dati.reduce((s, x) => s + (x - 128) * (x - 128), 0) / dati.length) / 128;
        r.picco = Math.max(r.picco || 0, forza); r.misurato = true;
        if (forza > 0.03) r.parlato = Date.now();
      }
      const durata = !misura ? SENZA_MISURA : r.parlato ? SILENZIO : ATTESA, da = (misura && r.parlato) || inizio;
      const manca = Math.min(durata - (Date.now() - da), SICUREZZA - (Date.now() - inizio));
      const zitto = misura && r.parlato ? (SILENZIO - (Date.now() - r.parlato)) / (SILENZIO - CALMA) : manca / durata;
      const meta = Math.max(0, Math.min(1, zitto, manca / durata * (misura && r.parlato ? SILENZIO / (SILENZIO - CALMA) : 1)));
      const ora = Date.now();
      barra = meta > barra ? Math.min(meta, barra + (ora - quando) / RIEMPIE) : meta;
      quando = ora;
      pulsante.style.setProperty('--resto', barra);
      if (manca <= 0) return ferma();
      requestAnimationFrame(passo);
    })();
  }

  // Esito e spiegazione stanno dentro la carta, al posto dei cubetti; sotto: microfono, spiegazione, avanti.
  const fila = document.createElement('nav'), avanti = document.createElement('button');
  avanti.type = 'button'; avanti.className = 'avanti'; avanti.textContent = 'Avanti \u25B6';
  // sul telefono in orizzontale di questi due resta solo l'emoji: il nome è in uno <span> che lì sparisce
  function etichetta(a, emoji, nome) {
    const s = document.createElement('span');
    s.textContent = ' ' + nome; a.append(emoji, s); a.setAttribute('aria-label', nome); a.title = nome;
  }
  const nei = document.createElement('a');
  nei.className = 'nei'; nei.target = '_blank'; nei.rel = 'noopener'; etichetta(nei, '\uD83D\uDCDA', 'Nei libri');
  // chi vuole leggere altro sul significato lo cerca in Google
  const cerca = document.createElement('a');
  cerca.className = 'cerca'; cerca.target = '_blank'; cerca.rel = 'noopener'; etichetta(cerca, '\uD83D\uDD0E', 'Google');
  fila.append(pulsante, nei, cerca, avanti); box.appendChild(fila);
  const lettura = document.createElement('aside');
  lettura.id = 'lettura'; lettura.hidden = true;
  const alto = document.createElement('div'), sotto = document.createElement('div');
  alto.className = 'alto'; sotto.className = 'sotto'; sotto.hidden = true;
  testo.classList.add('testo');
  alto.appendChild(testo);
  // Il testo scorre senza barra: finché sotto c'è dell'altro lo dice una freccia, che toccata scende di una pagina.
  const freccia = document.createElement('button');
  freccia.type = 'button'; freccia.className = 'ancora'; freccia.hidden = true; freccia.textContent = '\u25BC';
  freccia.setAttribute('aria-label', 'Scorri il testo');
  alto.appendChild(freccia);
  let letto = false; // una volta arrivati in fondo, per questo testo la freccia non torna: resta la sfumatura
  function altro() {
    const resta = testo.scrollHeight - testo.clientHeight - testo.scrollTop;
    if (!lettura.hidden && testo.scrollTop > 0 && resta < 8) letto = true;
    freccia.hidden = lettura.hidden || letto || resta < 8;
    freccia.style.left = testo.offsetLeft + testo.offsetWidth / 2 + 'px';
  }
  testo.addEventListener('scroll', altro);
  freccia.addEventListener('click', e => { e.stopPropagation(); freccia.blur(); testo.scrollBy({ top: testo.clientHeight * .7, behavior: 'smooth' }); });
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
      const d = await spedisci('/scegli', { modo: g.frase, no: scartate().slice(-60), viste: [...new Set(viste().concat(RACCOLTA.di(g.frase).slice(-100)))], nuova });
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
  // La frase a voce. g.frase_voce = { fase, avviso, giro }; avviso = la scritta sotto il microfono quando non va.
  let prova = () => false, negato = false;
  const inOrdine = () => !!carta && carta.esito === null;
  function disegnaOrdine() {
    const v = carta.frase_voce;
    nei.hidden = cerca.hidden = avanti.hidden = true; lettura.hidden = true; sotto.hidden = true; mostrato = '';
    pulsante.hidden = !microfono;
    const occupato = v.fase === 'controllo' || v.fase === 'attesa';
    microfonoMostra(1, v.fase === 'registra' ? 'registra' : occupato ? 'attesa' : v.avviso ? 'errore' : '',
      occupato ? '\u2026' : (v.fase !== 'registra' && v.avviso) || 'Frase',
      v.fase === 'registra' ? 'Ho finito' : occupato ? 'Controllo' : 'Di\u2019 la frase o tocca i cubetti in ordine');
    requestAnimationFrame(spazio);
  }
  function stato(g, fase, testo) {
    Object.assign(g.frase_voce, { fase, avviso: testo || '' });
    if (g === carta && inOrdine()) disegnaOrdine();
  }
  async function mandaFrase(g, blob, giro, finito) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
    let testo = 'Riprova';
    try {
      const r = await fetch(URL_WORKER, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop.signal,
        body: JSON.stringify({ solo: 'frase', modo: g.frase, audio: await base64(blob), mime: blob.type }) });
      const d = await r.json();
      if (giro !== g.frase_voce.giro) return; // intanto si è toccato un cubetto
      if (r.ok && g === carta && prova(d.testo, finito)) return;
      // si fa vedere che cosa si è sentito: così si capisce se ha sbagliato chi parla o il microfono
      if (r.ok && d.testo) testo = 'Ho sentito: \u00AB' + (d.testo.length > 80 ? d.testo.slice(0, 80) + '\u2026' : d.testo) + '\u00BB';
      else if (r.status === 422) testo = 'Non ho sentito niente';
      else if (!r.ok) testo = 'Cubetti';
    } catch (e) { testo = 'Cubetti'; }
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
    try { flusso = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { spegni(); negato = true; return stato(g, 'pronto', 'No mic'); }
    const chiudi = () => { flusso.getTracks().forEach(t => t.stop()); spegni(); };
    if (giro !== g.frase_voce.giro || g !== carta || !inOrdine() || box.hidden || reg) { chiudi(); return stato(g, 'pronto'); }
    const pezzi = [], rec = new MediaRecorder(flusso, { audioBitsPerSecond: 32000 });
    const r = reg = { rec, flusso, g, frase: true, inizio: Date.now(), annullata: false, timer: setTimeout(() => ferma(), SICUREZZA) };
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
    if (v.errore) return [riga('no', v.errore)];
    const righe = [riga('', (v.r.vicino && !v.r.giusto ? 'Quasi. ' : '') + v.r.motivo)];
    return righe;
  }
  // Sotto la linea: la frase e il suo significato, giusti o sbagliati, tutti uguali per stile e grandezza.
  // Le scritte sono tutte nere: il colore sta solo nei segni, ✓ verde o ✗ rosso (≈ ambra per «Quasi»).
  function linea(classe, segno, detto, barrato) {
    const p = document.createElement('p'), t = document.createElement(barrato ? 's' : 'span');
    p.className = classe; t.textContent = detto;
    if (segno) { const i = document.createElement('i'); i.textContent = segno; p.append(i); }
    p.append(t);
    return p;
  }
  // Il modo di dire: il segno dice se l'ordine delle parole era giusto; se no, sopra resta barrato quello composto.
  function inOrdineRighe(g, frase) {
    const righe = [linea(g.esito ? 'si' : 'no', g.esito ? '\u2713' : '\u2717', frase)];
    if (!g.esito) righe.unshift(linea('tua', '', g.scelti.map(i => g.parole[i]).join(' '), true));
    return righe;
  }
  // Il significato: il segno dice se la spiegazione era giusta; senza giudizio non c'è segno.
  const significato = (r, testo) => !r ? linea('', '', testo)
    : linea(r.giusto ? 'si' : r.vicino ? 'quasi' : 'no', r.giusto ? '\u2713' : r.vicino ? '\u2248' : '\u2717', testo);
  function verdetto(g, r) {
    // quello che ho detto, in corsivo (discorso diretto)
    const detto = linea('detto', '\uD83C\uDFA4', r.testo);
    return [...inOrdineRighe(g, g.frase), detto, significato(r, r.significato)];
  }
  // Nella spiegazione, sotto la linea: il modo di dire e il significato.
  function inBreve(g) {
    return [...inOrdineRighe(g, g.frase), significato(g.voce && g.voce.r, SPIEGAZIONI[g.frase].testo)];
  }
  // Sopra la linea: come si usa, perché si dice così, esempi.
  function spiegazione(frase) {
    const s = SPIEGAZIONI[frase], o = (window.ORIGINI || {})[frase], esempi = document.createElement('ul');
    s.esempi.forEach(t => { const li = document.createElement('li'); li.textContent = t; esempi.appendChild(li); });
    const righe = [];
    if (o) righe.push(riga('titoletto', 'Come si usa'), riga('', o.uso), riga('titoletto', 'Perch\u00E9 si dice cos\u00EC'), riga('', o.origine));
    righe.push(riga('titoletto', 'Esempi'), esempi);
    return righe;
  }
  // Il testo sta dentro la carta, che non cambia: la zona dei cubetti, tutta la larghezza gialla, sopra la linea.
  // Dopo il giudizio prende tutto il giallo, e la linea sale quanto serve alle righe di sotto.
  // coordinate del disegno: largo 640, alto 420 o più (svg.viewBox), la linea del suolo a 102 dal fondo
  const ZONA = alta => ({ x: 30, y: 26, w: 580, h: alta - 142 }), GIALLO = alta => ({ x: 22, y: 20, w: 596, h: alta - 40 });
  function misura() {
    const svg = document.querySelector('#stage svg');
    if (!svg) return;
    const cubetti = svg.querySelector('g[clip-path]'), diviso = !lettura.hidden && !sotto.hidden;
    if (cubetti) cubetti.style.visibility = lettura.hidden ? '' : 'hidden';
    // la linea, la fascia e la frase disegnate lasciano il posto a quelle scritte
    svg.querySelectorAll(':scope > line, :scope > text, :scope > rect[fill="#f0b25f"]').forEach(e => e.style.visibility = diviso ? 'hidden' : '');
    if (lettura.hidden) return;
    const c = svg.getBoundingClientRect(), girata = svg.style.rotate === '90deg';
    const alta = svg.viewBox.baseVal.height;
    const k = parseFloat(svg.style.width) / MB.W, zona = (diviso ? GIALLO : ZONA)(alta), w = zona.w * k, h = zona.h * k;
    const giu = (zona.y + zona.h / 2 - alta / 2) * k; // dal centro della carta al centro della zona
    const base = Math.max(18, Math.min(30, parseFloat(svg.style.width) * 0.037));
    Object.assign(lettura.style, {
      width: w + 'px', height: h + 'px',
      left: c.left + c.width / 2 - w / 2 - (girata ? giu : 0) + 'px',
      top: c.top + c.height / 2 - h / 2 + (girata ? 0 : giu) + 'px',
      rotate: girata ? '90deg' : 'none',
      fontSize: base + 'px'
    });
    if (!diviso) return;
    sotto.style.minHeight = (zona.y + zona.h - (alta - 102)) * k + 'px';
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
    const legenda = document.querySelector('#stage .legenda'), sotto_carta = legenda && legenda.style.visibility !== 'hidden' ? legenda.offsetHeight + 12 : 0; // anche su due righe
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
        const alti = [pulsante, nei, cerca, avanti].filter(e => !e.hidden).map(e => e.getBoundingClientRect().top);
        const su = Math.max(prima, Math.min(c.bottom + sotto_carta + 8 - Math.min(innerHeight, ...alti), c.top - 8));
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
    avanti.hidden = false;
    const v = carta.voce || (carta.voce = { fase: 'pronto' });
    const spiegabile = !!(window.SPIEGAZIONI && SPIEGAZIONI[carta.frase]);
    const occupato = v.fase === 'controllo' || v.fase === 'attesa';
    microfonoMostra(2, v.fase === 'registra' ? 'registra' : occupato ? 'attesa' : v.errore ? 'errore' : '',
      occupato ? '\u2026' : v.errore && v.fase !== 'registra' ? 'Riprova' : 'Significato',
      v.fase === 'registra' ? 'Ho finito' : occupato ? 'Controllo' : 'Spiega il significato');
    // una risposta sola: dopo il giudizio niente microfono; resta solo se il controllo non è riuscito
    pulsante.hidden = !microfono || !!v.r; // dopo il giudizio c'è la spiegazione: non si risponde più
    // libri e Google ci sono solo se accesi nelle impostazioni (di partenza spenti)
    const acceso = k => { try { return localStorage.getItem(k) === 'si'; } catch (e) { return false; } };
    // mai prima della risposta: la ricerca svela il modo di dire
    nei.hidden = !acceso('mb-libri') || !v.r;
    nei.href = LIBRI.indirizzo(carta.frase);
    cerca.hidden = !acceso('mb-google') || !v.r;
    cerca.href = 'https://www.google.com/search?hl=it&q=' + encodeURIComponent('"' + carta.frase + '" significato');
    // si ridisegna solo se cambia il contenuto: così restano scorrimento e parole evidenziate
    // Dopo la valutazione viene subito la spiegazione, senza toccare niente. Con un errore tecnico no: si può
    // ancora rispondere, tranne quando il microfono è negato (o manca).
    const spiegata = spiegabile && (haEsito(v) && !v.errore || !microfono || v.errore === SENZA_MIC);
    const vista = haEsito(v) || spiegata ? 'esito' : '';
    const chiave = vista && [carta.frase, vista, v.errore, vista === 'esito' && v.r && v.r.testo + v.r.motivo + carta.scelti].join('|');
    if (chiave !== mostrato || testo.carta !== carta) {
      mostrato = chiave; testo.carta = carta;
      testo.replaceChildren(...(haEsito(v) ? esito(v) : []), ...(spiegata ? spiegazione(carta.frase) : []));
      testo.scrollTop = 0;
      letto = false;
      sotto.replaceChildren(...(v.r && !v.errore ? verdetto(carta, v.r) : spiegata ? inBreve(carta) : []));
      sotto.hidden = !sotto.firstChild;
    }
    lettura.hidden = !vista;
    // l'immagine vinta resta accanto anche mentre si legge la spiegazione
    const i = vista && !v.errore && v.r && v.r.giusto ? carta.immagine : null;
    figura.hidden = !i;
    alto.classList.toggle('con-figura', !!i);
    if (i) {
      foto.hidden = voti.hidden = !i.id;
      nota.textContent = i.avviso || i.nota || ''; nota.hidden = !nota.textContent;
      figura.classList.toggle('attesa', !i.id);
      if (i.id) { segnaVista(i.id); RACCOLTA.aggiungi(i.id, carta.frase); if (foto.src !== i.src) foto.src = i.src; su.setAttribute('aria-pressed', i.voto === 1); }
    }
    if (spiegata) leggendo();
    requestAnimationFrame(spazio); // dopo che la carta è stata ridisegnata
    requestAnimationFrame(altro);
  }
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
    aggiorna(g, { fase: 'attesa', r: null });
    let flusso;
    try { flusso = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { spegni(); fine(); return aggiorna(g, { fase: 'pronto', errore: SENZA_MIC }); }
    const chiudi = () => { flusso.getTracks().forEach(t => t.stop()); spegni(); };
    // nel frattempo si è cambiata carta o aperte le impostazioni
    if (pausa !== mia || g !== carta || box.hidden || reg) { chiudi(); fine(); return aggiorna(g, { fase: 'pronto' }); }
    const pezzi = [], rec = new MediaRecorder(flusso, { audioBitsPerSecond: 32000 });
    const r = reg = { rec, flusso, g, inizio: Date.now(), annullata: false, timer: setTimeout(() => ferma(), SICUREZZA) };
    rec.ondataavailable = e => { if (e.data.size) pezzi.push(e.data); };
    rec.onstop = async () => {
      chiudi();
      if (r.annullata) aggiorna(g, { fase: 'pronto' });
      // nessun suono: inutile mandarlo (e pagare la trascrizione)
      else if (r.misurato && r.picco < 0.01) aggiorna(g, { fase: 'pronto', errore: 'Non ho sentito niente.' });
      else await manda(g, new Blob(pezzi, { type: rec.mimeType }), (r.parlato || Date.now()) - r.inizio);
      fine();
      if (g === carta && g.voce.r && !g.voce.errore) leggendo();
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
