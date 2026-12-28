// Generatore di figure nuove per Make 'n' Break. Ogni giro: 60 carte mai scritte a mano.
// Figure piane (asse x e z) fatte di barre 1x1x3, al massimo 8 (tanti sono i mattoncini veri).
// Ogni figura deve: stare in piedi con margine, potersi montare un pezzo alla volta, avere qualcosa di interessante
// e non somigliare troppo a un'altra dello stesso giro. Coordinate interne in mezzi cubi (interi), ma le barre si
// posano solo a cubi interi: nessun cubetto sta a metà su un altro.
(function (root) {
  const PAL = ['W', 'R', 'O', 'Y', 'G', 'N', 'B', 'V'];
  const PER_LIVELLO = 20, BIANCHE_PER_LIVELLO = 6;   // come nel mazzo vero: 18 carte tutte bianche su 60
  const ALT = 9, LARG = 11;                          // limiti in cubi (entro quelli delle carte vere)
  const MARGINE = 0.3;                               // in mezzi cubi: ogni appoggio è ristretto di tanto per lato

  const caso = n => Math.floor(Math.random() * n);
  const scegli = a => a[caso(a.length)];

  // barra: {x, z, w, h} in mezzi cubi
  const sovrap = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const sopraDi = (a, b) => a.z === b.z + b.h && sovrap(a, b) > 0;   // a appoggia su b
  const scontro = (a, b) => sovrap(a, b) > 0 && a.z < b.z + b.h && b.z < a.z + a.h;

  // --- Equilibrio: ogni barra ha peso 1; le forze sui contatti orizzontali possono solo spingere.
  // Si cerca un sistema di forze (>= 0) che annulli forza e momento su ogni barra (fase 1 del simplesso).
  function ammissibile(A, b) {
    const m = A.length, n = A[0].length;
    const T = A.map((r, i) => r.concat(b[i]));
    const base = A.map((_, i) => n + i);            // variabili artificiali in base
    const obj = Array(n + 1).fill(0);
    for (let i = 0; i < m; i++) for (let j = 0; j <= n; j++) obj[j] += T[i][j];
    for (let it = 0; it < 500; it++) {
      let c = -1;
      for (let j = 0; j < n; j++) if (obj[j] > 1e-9) { c = j; break; }
      if (c < 0) break;
      let r = -1, q = Infinity;
      for (let i = 0; i < m; i++) if (T[i][c] > 1e-9) {
        const v = T[i][n] / T[i][c];
        if (v < q - 1e-12 || (v < q + 1e-12 && base[i] < base[r])) { q = v; r = i; }
      }
      if (r < 0) break;
      const p = T[r][c];
      for (let j = 0; j <= n; j++) T[r][j] /= p;
      for (let i = 0; i < m; i++) if (i !== r && T[i][c]) { const f = T[i][c]; for (let j = 0; j <= n; j++) T[i][j] -= f * T[r][j]; }
      const f = obj[c];
      for (let j = 0; j <= n; j++) obj[j] -= f * T[r][j];
      base[r] = c;
    }
    return obj[n] < 1e-7;
  }

  function sta(bars) {
    const n = bars.length, col = [];
    bars.forEach((a, i) => {
      const appoggi = a.z === 0 ? [[-1, a.x, a.x + a.w]] :
        bars.map((b, j) => sopraDi(a, b) ? [j, Math.max(a.x, b.x), Math.min(a.x + a.w, b.x + b.w)] : null).filter(Boolean);
      appoggi.forEach(([j, da, fino]) => [da + MARGINE, fino - MARGINE].forEach(px => {
        const v = Array(2 * n).fill(0);
        v[2 * i] = 1; v[2 * i + 1] = px - (a.x + a.w / 2);
        if (j >= 0) { v[2 * j] = -1; v[2 * j + 1] = -(px - (bars[j].x + bars[j].w / 2)); }
        col.push(v);
      }));
    });
    if (!col.length) return !n;
    const A = [], b = [];
    for (let e = 0; e < 2 * n; e++) { A.push(col.map(v => v[e])); b.push(e % 2 ? 0 : 1); }
    return ammissibile(A, b);
  }

  // Si può montare un pezzo alla volta (senza tenere niente in mano)? Si smonta a ritroso dalla figura finita.
  function montabile(bars) {
    const visto = new Map();
    const sopra = bars.map(a => bars.reduce((m, b, j) => sopraDi(b, a) ? m | (1 << j) : m, 0));
    function ok(set) {
      if (!set) return true;
      if (visto.has(set)) return visto.get(set);
      let r = false;
      if (sta(bars.filter((_, i) => set & (1 << i)))) {
        for (let i = 0; i < bars.length && !r; i++) if (set & (1 << i) && !(sopra[i] & set)) r = ok(set & ~(1 << i));
      }
      visto.set(set, r);
      return r;
    }
    return ok((1 << bars.length) - 1);
  }

  // Figura a caso: si lasciano cadere n barre, coricate o in piedi, una dopo l'altra.
  function caduta(n) {
    const bars = [];
    for (let tentativi = 0; bars.length < n && tentativi < 60; tentativi++) {
      const piedi = Math.random() < 0.48;
      const w = piedi ? 2 : 6, h = piedi ? 6 : 2;
      let x = 0;
      if (bars.length) {
        const r = scegli(bars);                       // vicino a una barra già posata
        x = r.x + (caso(r.w + w + 5) - w - 2);
        x = Math.round(x / 2) * 2;                    // a cubi interi
      }
      const b = { x, z: 0, w, h };
      bars.forEach(o => { if (sovrap(b, o) > 0) b.z = Math.max(b.z, o.z + o.h); });
      const mn = Math.min(b.x, ...bars.map(o => o.x)), mx = Math.max(b.x + w, ...bars.map(o => o.x + o.w));
      if (b.z + h > 2 * ALT || mx - mn > 2 * LARG) continue;
      bars.push(b);
    }
    return bars.length === n ? bars : null;
  }

  // Un solo blocco di costruzione: tutte le barre collegate (appoggio o fianco a fianco).
  function unita(bars) {
    const n = bars.length, coda = [0];
    let presi = 1;
    for (let k = 0; k < coda.length; k++) {
      const a = bars[coda[k]];
      for (let j = 1; j < n; j++) {
        if (presi & (1 << j)) continue;
        const b = bars[j], s = sovrap(a, b);
        const tocca = (s > 0 && (a.z === b.z + b.h || b.z === a.z + a.h)) || (s === 0 && a.z < b.z + b.h && b.z < a.z + a.h);
        if (tocca) { presi |= 1 << j; coda.push(j); }
      }
    }
    return coda.length === n;
  }

  // Che cosa rende la figura interessante da guardare e rifare.
  function tratti(bars) {
    let ponti = 0, sbalzi = 0, piedi = 0, mn = Infinity, mx = -Infinity;
    for (const a of bars) {
      if (a.h > a.w) piedi++;
      mn = Math.min(mn, a.x); mx = Math.max(mx, a.x + a.w);
      if (!a.z) continue;
      let appoggi = 0, da = Infinity, fino = -Infinity;
      for (const b of bars) if (sopraDi(a, b)) { appoggi++; da = Math.min(da, b.x); fino = Math.max(fino, b.x + b.w); }
      if (appoggi > 1) ponti++;
      if (a.x <= da - 2 || a.x + a.w >= fino + 2) sbalzi++;
    }
    // buchi: celle vuote con una barra da qualche parte sopra
    let vuote = 0;
    for (let x = mn; x < mx; x++) {
      let cima = 0, piene = 0;
      for (const a of bars) if (a.x <= x && x < a.x + a.w) { piene += a.h; cima = Math.max(cima, a.z + a.h); }
      vuote += cima - piene;
    }
    return { ponti, sbalzi, buchi: vuote / 4, piedi, coricate: bars.length - piedi };
  }
  function celle(bars) { // celle di mezzo cubo occupate, con la figura spostata a x = 0
    const mn = Math.min(...bars.map(b => b.x)), s = new Set();
    bars.forEach(b => { for (let x = b.x; x < b.x + b.w; x++) for (let z = b.z; z < b.z + b.h; z++) s.add((x - mn) + ',' + z); });
    return s;
  }
  function specchio(bars) { return bars.map(b => Object.assign({}, b, { x: -b.x - b.w })); }
  function simili(a, b) { // quota di celle in comune
    let c = 0; a.forEach(k => { if (b.has(k)) c++; });
    return c / (a.size + b.size - c);
  }

  // Il livello dipende dal numero di barre (come sulle carte vere) e da quanti "tratti" ha la figura.
  const LIVELLI = {
    1: { n: [3, 4, 4, 5, 5], ok: t => t.piedi >= 1 && t.coricate >= 1 && t.ponti + t.sbalzi + (t.buchi >= 1) >= 1 },
    2: { n: [6, 6, 7], ok: t => t.piedi >= 2 && t.coricate >= 2 && t.ponti + t.sbalzi >= 2 && t.ponti + t.sbalzi + (t.buchi >= 2) >= 3 },
    3: { n: [8], ok: t => t.piedi >= 2 && t.coricate >= 2 && t.ponti >= 2 && t.sbalzi >= 2 && t.buchi >= 3 }
  };

  function figura(d, fatte) {
    const L = LIVELLI[d], n = scegli(L.n);
    for (let i = 0; i < 20000; i++) {
      const bars = caduta(n);
      if (!bars || !unita(bars) || !L.ok(tratti(bars))) continue;
      const a = celle(bars), s = celle(specchio(bars));
      // se dopo tante prove non viene niente di abbastanza diverso, si allenta la soglia
      const soglia = i < 10000 ? 0.6 : 0.85;
      if (fatte.some(f => simili(a, f) > soglia || simili(s, f) > soglia)) continue;
      if (!montabile(bars)) continue;
      fatte.push(a);
      return bars;
    }
    return null;
  }

  function carta(bars, bianca) {
    const col = PAL.slice();
    for (let i = col.length - 1; i > 0; i--) { const j = caso(i + 1); [col[i], col[j]] = [col[j], col[i]]; }
    return bars.map((b, i) => (bianca ? 'W' : col[i]) + (b.h > b.w ? ' z ' : ' x ') + b.x / 2 + ' 0 ' + b.z / 2).join('; ');
  }

  // Mazzo nuovo: 20 carte per livello. Se una figura non riesce (rarissimo), si usa una carta vera di quel livello.
  // "passi" si ferma dopo ogni carta, così il mazzo si può preparare anche a pezzetti mentre si guarda lo schermo.
  function* passi(riserva) {
    const out = [], fatte = [];
    for (const d of [1, 2, 3]) {
      const bianche = Array.from({ length: PER_LIVELLO }, (_, i) => i < BIANCHE_PER_LIVELLO);
      for (let i = bianche.length - 1; i > 0; i--) { const j = caso(i + 1); [bianche[i], bianche[j]] = [bianche[j], bianche[i]]; }
      for (let i = 0; i < PER_LIVELLO; i++) {
        const bars = figura(d, fatte);
        out.push(bars ? { id: d + '-' + (i + 1), d, r: carta(bars, bianche[i]) }
          : Object.assign({}, scegli(riserva.filter(c => c.d === d && !c.r.includes('.5')))));
        yield;
      }
    }
    return out;
  }
  function mazzo(riserva) { const p = passi(riserva); let s; do s = p.next(); while (!s.done); return s.value; }

  const api = { passi, mazzo, sta, montabile, tratti };
  if (typeof module !== 'undefined') module.exports = api; else root.GEN = api;
})(typeof window !== 'undefined' ? window : globalThis);
