// Spiegazione a voce del modo di dire: si registra, il Worker trascrive e dice se il senso è giusto.
(function () {
  const URL_WORKER = 'https://makebreak.qfortuna-quiz.workers.dev/';
  const MASSIMO = 20000; // ms di registrazione, poi si ferma da sola
  const box = document.getElementById('voce'), pulsante = box.querySelector('button'), testo = box.querySelector('div');
  let carta = null;   // carta del gioco a video
  let reg = null;     // registrazione in corso: { rec, flusso, timer, g, annullata }
  let fineTempo = () => {};

  const riga = (classe, t) => { const e = document.createElement('p'); e.className = classe; e.textContent = t; return e; };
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
      riga(v.r.giusto ? 'si' : 'no', (v.r.giusto ? '\u2713 ' : '\u2717 ') + v.r.motivo),
      riga('detto', 'Ho sentito: \u00AB' + v.r.testo + '\u00BB'),
      riga('', 'Significato: ' + v.r.significato));
    testo.replaceChildren(...righe);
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
      if (r.ok) aggiorna(g, { fase: 'pronto', r: d });
      else aggiorna(g, { fase: 'pronto', errore: d.errore ? d.errore[0].toUpperCase() + d.errore.slice(1) + '.' : 'Errore.' });
    } catch (e) {
      aggiorna(g, { fase: 'pronto', errore: navigator.onLine ? 'Il controllo non risponde, riprova.' : 'Serve internet.' });
    }
    clearTimeout(timer);
  }
  async function registra(g) {
    const inizio = Date.now(), tempo = fineTempo;
    aggiorna(g, { fase: 'attesa', r: null });
    let flusso;
    try { flusso = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { tempo(Date.now() - inizio); return aggiorna(g, { fase: 'pronto', errore: 'Non posso usare il microfono: dai il permesso al sito.' }); }
    const chiudi = () => flusso.getTracks().forEach(t => t.stop());
    if (g !== carta || box.hidden || reg) { chiudi(); return aggiorna(g, { fase: 'pronto' }); }
    const pezzi = [], rec = new MediaRecorder(flusso, { audioBitsPerSecond: 32000 });
    const mia = reg = { rec, g, annullata: false, timer: setTimeout(() => ferma(), MASSIMO) };
    rec.ondataavailable = e => { if (e.data.size) pezzi.push(e.data); };
    rec.onstop = async () => {
      chiudi();
      if (!mia.annullata) await manda(g, new Blob(pezzi, { type: rec.mimeType }));
      else aggiorna(g, { fase: 'pronto' });
      tempo(Date.now() - inizio); // il tempo passato a spiegare non conta nel cronometro
    };
    rec.start();
    aggiorna(g, { fase: 'registra' });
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
      if (!navigator.mediaDevices || !window.MediaRecorder) return;
      if (reg && reg.g !== g) ferma(true);
      carta = g; fineTempo = dopo; box.hidden = false; disegna();
    },
    nascondi() { ferma(true); carta = null; box.hidden = true; }
  };
})();
