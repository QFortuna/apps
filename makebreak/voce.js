// Spiegazione a voce del modo di dire: composta la frase l'app ascolta da sola (20 secondi, o «Ho finito»),
// poi il Worker trascrive e dice se il senso è giusto.
(function () {
  const URL_WORKER = 'https://makebreak.qfortuna-quiz.workers.dev/';
  const MASSIMO = 20000; // ms di registrazione, poi si ferma da sola
  const box = document.getElementById('voce'), pulsante = box.querySelector('button'), testo = box.querySelector('div');
  let carta = null;   // carta del gioco a video
  let reg = null;     // registrazione in corso: { rec, flusso, timer, g, annullata }
  let dopoPausa = () => {};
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
      const manca = Math.max(0, MASSIMO - (Date.now() - inizio));
      secondi.textContent = Math.ceil(manca / 1000) + ' s';
      resto.style.width = 100 * manca / MASSIMO + '%';
      if (analisi && ctx.state === 'running' && Date.now() - ultimo > 60) {
        ultimo = Date.now();
        analisi.getByteTimeDomainData(dati);
        const forza = Math.sqrt(dati.reduce((s, x) => s + (x - 128) * (x - 128), 0) / dati.length) / 128;
        r.picco = Math.max(r.picco || 0, forza); r.misurato = true;
        storia.shift(); storia.push(Math.min(1, forza * 6));
        [...barre.children].forEach((b, i) => { b.style.height = 4 + 34 * storia[i] + 'px'; });
      }
      requestAnimationFrame(passo);
    })();
  }

  // Pulsante «Spiegazione» accanto al microfono, e la scheda con spiegazione ed esempi.
  const fila = document.createElement('nav'), libro = document.createElement('button'), scheda = document.createElement('aside');
  libro.type = 'button'; libro.textContent = '\uD83D\uDCD6 Spiegazione';
  fila.append(pulsante, libro); box.appendChild(fila);
  scheda.id = 'scheda'; scheda.hidden = true;
  document.body.appendChild(scheda);
  function chiudiScheda() {
    if (scheda.hidden) return;
    scheda.hidden = true;
    // se il controllo è ancora in corso la pausa del cronometro la chiude lui
    if (carta && carta.voce && carta.voce.fase !== 'controllo') finePausa();
  }
  function apriScheda(g) {
    const s = window.SPIEGAZIONI && SPIEGAZIONI[g.frase];
    if (!s) return;
    if (reg) { ferma(true); finePausa(); } // letta la spiegazione, non si risponde sulla registrazione di prima
    if (!pausa) pausa = { inizio: Date.now(), dopo: dopoPausa };
    const foglio = document.createElement('div'), titolo = document.createElement('h2'), chiudi = document.createElement('button'), esempi = document.createElement('ul');
    titolo.textContent = g.frase;
    s.esempi.forEach(t => { const li = document.createElement('li'); li.textContent = t; esempi.appendChild(li); });
    chiudi.type = 'button'; chiudi.textContent = 'Chiudi'; chiudi.addEventListener('click', chiudiScheda);
    const o = (window.ORIGINI || {})[g.frase];
    // l'emoji sta in un elemento a parte, fuori dal testo che Readlang o la selezione prendono
    const segno = (el, e) => { const i = document.createElement('i'); i.textContent = e; i.setAttribute('aria-hidden', 'true'); el.prepend(i); return el; };
    if (o) segno(titolo, o.emoji);
    foglio.append(titolo, riga('', s.testo));
    if (o) foglio.append(segno(riga('titoletto', 'Come si usa'), '🗣️'), riga('', o.uso), segno(riga('titoletto', 'Perché si dice così'), '🏛️'), riga('', o.origine));
    foglio.append(segno(riga('titoletto', 'Esempi'), '✏️'), esempi, chiudi);
    scheda.replaceChildren(foglio);
    scheda.hidden = false;
  }
  // niente stopPropagation: i traduttori (Readlang) ascoltano i tocchi sulle parole a livello di documento
  scheda.addEventListener('click', e => { if (e.target === scheda) chiudiScheda(); });
  libro.addEventListener('click', e => { e.stopPropagation(); libro.blur(); if (carta) apriScheda(carta); });

  const riga = (classe, t) => { const e = document.createElement('p'); e.className = classe; e.textContent = t; return e; };
  // In verticale la carta si alza quanto basta perché esito e pulsante non la coprano.
  function spazio() {
    const svg = document.querySelector('#stage svg');
    if (!svg) return;
    svg.style.translate = '';
    if (box.hidden || innerWidth > innerHeight || svg.style.rotate === '90deg') return;
    const c = svg.getBoundingClientRect(), v = box.getBoundingClientRect();
    const su = Math.min(c.bottom + 8 - v.top, c.top - 8);
    if (su > 0) svg.style.translate = '0 ' + -su + 'px';
  }
  function disegna() {
    if (!carta) return;
    const v = carta.voce || (carta.voce = { fase: 'pronto' });
    pulsante.disabled = v.fase === 'controllo' || v.fase === 'attesa';
    pulsante.classList.toggle('registra', v.fase === 'registra');
    pulsante.textContent = v.fase === 'registra' ? '\u25A0 Ho finito' : v.fase === 'controllo' ? 'Controllo\u2026'
      : v.fase === 'attesa' ? 'Microfono\u2026' : '\uD83C\uDFA4 ' + (v.r ? 'Riprova' : 'Spiega il significato');
    const righe = [];
    if (v.errore) righe.push(riga('no', v.errore));
    else if (v.r && v.fase === 'pronto') righe.push(
      riga(v.r.giusto ? 'si' : v.r.vicino ? 'quasi' : 'no', (v.r.giusto ? '\u2713 ' : v.r.vicino ? '\u2248 Quasi. ' : '\u2717 ') + v.r.motivo),
      riga('detto', 'Ho sentito: \u00AB' + v.r.testo + '\u00BB'),
      riga('', 'Significato: ' + v.r.significato));
    testo.replaceChildren(...righe);
    onda.hidden = v.fase !== 'registra';
    requestAnimationFrame(spazio); // dopo che la carta è stata ridisegnata
  }
  function aggiorna(g, dati) {
    Object.assign(g.voce, { errore: '' }, dati);
    if (g === carta) disegna();
  }
  const base64 = blob => new Promise((si, no) => {
    const f = new FileReader(); f.onload = () => si(String(f.result).split(',')[1] || ''); f.onerror = no; f.readAsDataURL(blob);
  });
  async function manda(g, blob) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
    try {
      const r = await fetch(URL_WORKER, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop.signal,
        body: JSON.stringify({ modo: g.frase, audio: await base64(blob), mime: blob.type }) });
      const d = await r.json();
      if (r.ok) { if (g.verdetto) g.verdetto(!!d.giusto); aggiorna(g, { fase: 'pronto', r: d }); } // il giudizio conta per il ripasso, «quasi» come sbaglio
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
    catch (e) { spegni(); fine(); return aggiorna(g, { fase: 'pronto', errore: 'Non posso usare il microfono: dai il permesso al sito.' }); }
    const chiudi = () => { flusso.getTracks().forEach(t => t.stop()); spegni(); };
    // nel frattempo si è cambiata carta o aperte le impostazioni
    if (pausa !== mia || g !== carta || box.hidden || reg) { chiudi(); fine(); return aggiorna(g, { fase: 'pronto' }); }
    const pezzi = [], rec = new MediaRecorder(flusso, { audioBitsPerSecond: 32000 });
    const r = reg = { rec, flusso, g, annullata: false, timer: setTimeout(() => ferma(), MASSIMO) };
    rec.ondataavailable = e => { if (e.data.size) pezzi.push(e.data); };
    rec.onstop = async () => {
      chiudi();
      if (r.annullata) aggiorna(g, { fase: 'pronto' });
      // nessun suono: inutile mandarlo (e pagare la trascrizione)
      else if (r.misurato && r.picco < 0.01) aggiorna(g, { fase: 'pronto', errore: 'Non ho sentito niente.' });
      else await manda(g, new Blob(pezzi, { type: rec.mimeType }));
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
    if (!annulla) aggiorna(r.g, { fase: 'controllo' });
    r.rec.stop();
  }
  pulsante.addEventListener('click', e => {
    e.stopPropagation(); pulsante.blur();
    if (!carta) return;
    if (reg) ferma(); else registra(carta);
  });

  window.VOCE = {
    // g = carta del gioco già risolta; dopo(ms) toglie dal cronometro il tempo della spiegazione
    mostra(g, dopo) {
      const microfono = !!(navigator.mediaDevices && window.MediaRecorder);
      pulsante.hidden = !microfono;
      if (reg && reg.g !== g) ferma(true);
      const nuova = microfono && !g.voce; // appena composta la frase si ascolta da soli, una volta per carta
      carta = g; dopoPausa = dopo; box.hidden = false; disegna();
      if (nuova) registra(g);
    },
    nascondi() { ferma(true); finePausa(); carta = null; box.hidden = true; scheda.hidden = true; }
  };
})();
