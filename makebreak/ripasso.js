// Ripasso a intervalli dei modi di dire, come in Anki: FSRS-5 con gli stessi pesi e la stessa memoria desiderata
// (90%) dell'app Fortuna. Un voto per carta, come i quattro tasti di Anki: 1 Ancora, 2 Difficile, 3 Normale, 4 Facile.
// Lo stato di un modo di dire è { s: stabilità in giorni, d: difficoltà, ultimo: 'AAAA-MM-GG', scade: 'AAAA-MM-GG',
// q: quando è stato dato il voto (ms) }; chi non è mai uscito non ha stato.
(function (root) {
  const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11,
    0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
  const DECAY = -0.5, FACTOR = 19 / 81, MEMORIA = 0.9, MAX_GIORNI = 365;
  const IMPARATO = 21; // giorni di stabilità, la stessa soglia del colore «imparata» in Fortuna
  const limita = (x, a, b) => Math.min(b, Math.max(a, x));
  const d0 = g => limita(W[4] - Math.exp(W[5] * (g - 1)) + 1, 1, 10);

  // Il giorno di studio comincia alle 4 del mattino, come in Anki.
  const data = quando => {
    const x = new Date(quando - 4 * 3600e3), due = n => String(n).padStart(2, '0');
    return x.getFullYear() + '-' + due(x.getMonth() + 1) + '-' + due(x.getDate());
  };
  const tra = (da, a) => Math.round((Date.parse(a) - Date.parse(da)) / 86400e3);
  const piu = (giorno, n) => new Date(Date.parse(giorno) + n * 86400e3).toISOString().slice(0, 10);

  // Il voto, da ordine delle parole (vero o falso) e giudizio sul significato detto a voce: { giusto, vicino },
  // oppure niente se non si è risposto o il controllo non è riuscito (allora decide solo l'ordine).
  // Il significato pesa di più: le parole sono già scritte sui cubetti.
  function voto(ordine, detto, veloce) {
    if (!detto) return ordine ? 3 : 1;
    if (detto.giusto) return !ordine ? 2 : veloce ? 4 : 3;
    return detto.vicino && ordine ? 2 : 1;
  }

  // Una risposta col voto g: restituisce lo stato nuovo. Come in Fortuna, prima della scadenza non sposta niente;
  // «Ancora» conta sempre.
  function rispondi(prima, g, oggi) {
    if (prima && g > 1 && prima.scade > oggi) return prima;
    let s, d;
    if (!prima) { s = W[g - 1]; d = d0(g); }
    else {
      const t = Math.max(0, tra(prima.ultimo, oggi)), r = Math.pow(1 + FACTOR * t / prima.s, DECAY);
      if (g === 1) s = Math.min(prima.s, W[11] * Math.pow(prima.d, -W[12]) * (Math.pow(prima.s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r)));
      else if (t === 0) s = prima.s * Math.exp(W[17] * (g - 3 + W[18]));
      else s = prima.s * (1 + Math.exp(W[8]) * (11 - prima.d) * Math.pow(prima.s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1));
      d = limita(W[7] * d0(4) + (1 - W[7]) * (prima.d - W[6] * (g - 3) * (10 - prima.d) / 9), 1, 10);
    }
    s = Math.max(0.1, s);
    const giorni = limita(Math.round(s / FACTOR * (Math.pow(MEMORIA, 1 / DECAY) - 1)), 1, MAX_GIORNI);
    return { s: +s.toFixed(2), d: +d.toFixed(2), ultimo: oggi, scade: piu(oggi, giorni) };
  }

  // Le n frasi di un giro: prima quelle scadute (le più in ritardo per prime), poi quelle mai uscite, a caso,
  // e solo se non bastano quelle che scadranno più presto. Le scadute restano in testa: escono nelle prime carte.
  function scegli(frasi, stati, n, oggi, mescola) {
    const viste = mescola(frasi.filter(f => stati[f])).sort((a, b) => stati[a].scade.localeCompare(stati[b].scade));
    const scadute = viste.filter(f => stati[f].scade <= oggi).slice(0, n);
    const nuove = mescola(frasi.filter(f => !stati[f])).slice(0, n - scadute.length);
    const altre = viste.filter(f => stati[f].scade > oggi).slice(0, n - scadute.length - nuove.length);
    return { scadute: mescola(scadute), resto: mescola(nuove.concat(altre)) };
  }

  // Dal vecchio conteggio «giuste di fila» (mb-padronanza), che non aveva date.
  function daSerie(serie, oggi) {
    const stati = {};
    for (const f in serie) {
      const n = serie[f], s = n >= 3 ? 30 : n === 2 ? 10 : n === 1 ? W[2] : W[0];
      stati[f] = { s, d: +d0(n ? 3 : 1).toFixed(2), ultimo: oggi, scade: n ? piu(oggi, Math.round(s)) : oggi };
    }
    return stati;
  }

  const api = { IMPARATO, data, voto, rispondi, scegli, daSerie };
  if (typeof module !== 'undefined') module.exports = api; else root.RIPASSO = api;
})(typeof window !== 'undefined' ? window : globalThis);
