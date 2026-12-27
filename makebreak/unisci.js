// Unisce i dati di due apparecchi (studio, partite, scelte) senza perdere niente. Lo usano sia l'app sia il Worker.
// Forma: { figure: [giri], modi: [giri], stati: { frase: stato FSRS }, raccolta: { id: [modo, quando, 1 | 0] }, scelte: { nome: [valore, quando] } }
(function (root) {
  const MAX_GIRI = 1000, MAX_CARTE = 200, MAX_STATI = 2000;
  const ISO = /^\d{4}-\d\d-\d\dT[\d:.]{8,12}Z$/, GIORNO = /^\d{4}-\d\d-\d\d$/;
  const giroBuono = r => !!r && ISO.test(r.d) && Number.isFinite(r.t) && Array.isArray(r.c) && r.c.length > 0 && r.c.length <= MAX_CARTE &&
    r.c.every(x => Array.isArray(x) && Number.isFinite(x[0]) && Number.isFinite(x[1]));
  const statoBuono = s => !!s && Number.isFinite(s.s) && s.s > 0 && Number.isFinite(s.d) && GIORNO.test(s.ultimo) && GIORNO.test(s.scade);

  // Lo stesso giro (stessa partenza): vale la copia con più carte. A parità resta quella di a, lo stesso oggetto:
  // il giro in corso continua a essere quello.
  function giri(a, b) {
    const per = new Map();
    for (const r of [].concat(a || [], b || [])) {
      if (!giroBuono(r)) continue;
      const v = per.get(r.d);
      if (!v || r.c.length > v.c.length) per.set(r.d, r);
    }
    return [...per.values()].sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0).slice(-MAX_GIRI);
  }
  // Per ogni modo di dire vale il voto dato più tardi (q). Stati più vecchi, senza q: la risposta più recente;
  // nello stesso giorno la più prudente (torna prima).
  function stati(a, b) {
    const out = Object.create(null);
    for (const elenco of [a, b]) {
      for (const [f, s] of Object.entries(elenco || {}).slice(0, MAX_STATI)) {
        if (f.length > 200 || f === '__proto__' || !statoBuono(s)) continue;
        const v = out[f];
        const piuTardi = v && Number.isFinite(s.q) && Number.isFinite(v.q) ? s.q - v.q : 0;
        if (!v || piuTardi > 0 || (!piuTardi && (s.ultimo > v.ultimo || (s.ultimo === v.ultimo && s.s < v.s)))) out[f] = s;
      }
    }
    return Object.assign({}, out);
  }
  // Scelte: vale l'ultima fatta. Mai fatte da nessuna parte (quando = 0): vince quella accesa o scritta.
  function scelte(a, b) {
    const out = {};
    for (const [k, vuoto] of [['modi', false], ['libere', false], ['nome', '']]) {
      const buona = x => Array.isArray(x) && typeof x[0] === typeof vuoto && Number.isFinite(x[1]);
      const p = buona(a?.[k]) ? a[k] : [vuoto, 0], q = buona(b?.[k]) ? b[k] : [vuoto, 0];
      const v = q[1] > p[1] || (q[1] === p[1] && !p[0]) ? q : p;
      out[k] = [vuoto === '' ? String(v[0]).slice(0, 16) : v[0], v[1]];
    }
    return out;
  }
  // Raccolta di immagini vinte { id: [modo, quando, 1 | 0] }: vale l'ultima cosa fatta; si tengono le 3000 più recenti.
  function raccolta(a, b) {
    const out = {};
    for (const elenco of [a, b]) {
      for (const [id, x] of Object.entries(elenco || {})) {
        if (!/^[0-9a-f-]{36}$/.test(id) || !Array.isArray(x) || typeof x[0] !== 'string' || x[0].length > 200 || !Number.isFinite(x[1])) continue;
        if (!out[id] || x[1] > out[id][1]) out[id] = [x[0], x[1], x[2] ? 1 : 0];
      }
    }
    return Object.fromEntries(Object.entries(out).sort((x, y) => y[1][1] - x[1][1]).slice(0, 3000));
  }
  root.UNISCI = (a, b) => ({ figure: giri(a?.figure, b?.figure), modi: giri(a?.modi, b?.modi),
    stati: stati(a?.stati, b?.stati), raccolta: raccolta(a?.raccolta, b?.raccolta), scelte: scelte(a?.scelte, b?.scelte) });
})(globalThis);
