// La raccolta personale: le immagini vinte con le risposte giuste. Su questo apparecchio in localStorage;
// con l'accesso Google passa agli altri (vedi unisci.js). Si salvano solo gli identificativi: { id: [modo, quando, 1 | 0] }.
// 0 = tolta (👎): resta segnata, così non torna da un altro apparecchio.
(function (root) {
  const K = 'mb-raccolta', SERVER = 'https://makebreak-immagini.qfortuna-quiz.workers.dev';
  const leggi = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
  const scrivi = d => { try { localStorage.setItem(K, JSON.stringify(d)); } catch (e) {} };
  let cambiata = () => {};
  const spedisci = (via, dati) => fetch(SERVER + via, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(dati) }).catch(() => {});

  function aggiungi(id, modo) {
    const d = leggi();
    if (d[id]) return;
    d[id] = [modo, Date.now(), 1]; scrivi(d);
    spedisci('/tieni', { id }); // il server non la cancella più
    cambiata();
  }
  function togli(id) {
    const d = leggi();
    if (!d[id] || !d[id][2]) return;
    d[id] = [d[id][0], Date.now(), 0]; scrivi(d);
    cambiata();
  }
  // le immagini della raccolta, le ultime vinte per prime; da = solo quelle vinte da quel momento
  const elenco = (da = 0) => Object.entries(leggi()).filter(([, x]) => x[2] && x[1] >= da).sort((a, b) => b[1][1] - a[1][1]).map(([id, x]) => ({ id, modo: x[0] }));

  const nodo = (tag, classe, testo) => { const e = document.createElement(tag); e.className = classe; if (testo !== undefined) e.textContent = testo; return e; };
  function finestra(classe) {
    const d = document.createElement('dialog'); d.className = classe; document.body.appendChild(d);
    d.addEventListener('close', () => d.remove());
    d.addEventListener('click', e => e.stopPropagation());
    return d;
  }
  // un'immagine grande, con il modo di dire, il significato e il modo di toglierla
  function apri(voce, tolta) {
    const d = finestra('foto-grande'), img = nodo('img', ''), s = (root.SPIEGAZIONI || {})[voce.modo];
    img.src = SERVER + '/i/' + voce.id; img.alt = voce.modo;
    const via = nodo('button', '', '\uD83D\uDC4E Togli'), chiudi = nodo('button', '', 'Chiudi'), tasti = nodo('p', 'tasti-foto');
    via.type = chiudi.type = 'button';
    via.addEventListener('click', () => {
      togli(voce.id);
      try { const no = JSON.parse(localStorage.getItem('mb-no-immagini')) || []; localStorage.setItem('mb-no-immagini', JSON.stringify(no.concat(voce.id).slice(-500))); } catch (e) {}
      spedisci('/voto', { id: voce.id, v: -1 });
      d.close(); tolta();
    });
    chiudi.addEventListener('click', () => d.close());
    tasti.append(via, chiudi);
    d.append(img, nodo('h3', '', voce.modo), nodo('p', '', s ? s.testo : ''), tasti);
    d.showModal();
  }
  function griglia(voci) {
    const g = nodo('div', 'raccolta');
    for (const voce of voci) {
      const b = nodo('button', ''), img = nodo('img', '');
      b.type = 'button'; img.loading = 'lazy'; img.alt = ''; img.src = SERVER + '/i/' + voce.id;
      b.append(img, nodo('span', '', voce.modo));
      b.addEventListener('click', () => apri(voce, () => b.remove()));
      g.appendChild(b);
    }
    return g;
  }
  // a fine giro: le immagini vinte, sopra la schermata
  function mostra(titolo, voci) {
    const d = finestra('vinte'), chiudi = nodo('button', 'chiudi', 'Chiudi');
    chiudi.type = 'button'; chiudi.addEventListener('click', () => d.close());
    d.append(nodo('h3', '', titolo), griglia(voci), chiudi);
    d.showModal();
  }

  root.RACCOLTA = {
    aggiungi, togli, elenco, griglia, mostra, tutto: leggi,
    // tutto ciò che si è già visto di un modo di dire, anche su un altro apparecchio (e le tolte)
    di: modo => Object.entries(leggi()).filter(([, x]) => x[0] === modo).map(([id]) => id),
    applica(d) { if (d) scrivi(d); },
    quandoCambia(f) { cambiata = f; },
  };
})(window);
