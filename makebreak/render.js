// Renderer SVG per le carte Make 'n' Break.
// Ogni carta = lista di barre 1x1xL (di solito L=3). Barra: "Colore asse x y z [lunghezza]"
// x = destra, y = profondità (verso il fondo), z = altezza. Proiezione obliqua come sul cartoncino:
// la profondità sposta a destra e leggermente in basso (si vede il lato destro e la faccia inferiore).
(function (root) {
  let U = 35;                  // lato di un cubo in unità SVG
  // Regola unica di prospettiva: l'occhio è all'altezza del suolo.
  // La profondità y sposta a destra di DX per unità e "schiaccia" l'altezza verso la linea del suolo:
  // z_schermo = z * D / (D + y). Così la faccia inferiore di una barra è invisibile a terra
  // e diventa più spessa man mano che la barra sta più in alto, come sulle carte vere.
  const DX = 0.45, D = 25;
  const W = 640, H = 420;      // dimensione della carta intera
  const GX = 320, SUOLO = 102; // centro orizzontale; altezza della fascia sotto la linea del suolo
  let GY = H - SUOLO, OFF = 0; // linea del suolo: nella carta in gioco su un telefono in verticale sta più in basso
  // La figura più larga e più alta che può uscire in gioco: modi di dire (catalogo.js) e gioco classico (gen.js).
  // La carta in gioco usa la scala più grande con cui ci sta: in un gioco i cubetti sono uguali in tutte le carte,
  // qualunque sia la figura.
  const LIMITI = modi => modi ? [9.45, 7] : [11.45, 9]; // [largo, alto] in cubi, profondità compresa
  const ALTA = modi => { const [largo, alto] = LIMITI(modi); return Math.ceil(35 + alto * 580 / largo + SUOLO); }; // oltre comanda la larghezza

  const COL = {
    W: '#e6e9f6', R: '#e2334b', O: '#ee7a3a', Y: '#f1c232', G: '#8dc63f',
    D: '#2f9d58', B: '#338bea', C: '#17a2e6', N: '#7b3a2c', P: '#8a4fc7', K: '#2b2b2f', V: '#27379b'
  };
  function hex2rgb(h) { return [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); }
  function mix(h, t) {
    return '#' + hex2rgb(h).map(v => Math.round(v + (255 - v) * t).toString(16).padStart(2, '0')).join('');
  }

  // "W x 0 0 0; R z 2 0 1" -> [[colore, asse, x, y, z, lunghezza], ...]
  function parse(str) {
    return str.split(';').map(t => t.trim()).filter(Boolean).map(t => {
      const a = t.split(/\s+/);
      return [a[0], a[1], +a[2], +a[3], +a[4], a[5] ? +a[5] : 3];
    });
  }
  function box(r) {
    const [c, ax, x, y, z, L] = r;
    return { c, x0: x, y0: y, z0: z,
      x1: x + (ax === 'x' ? L : 1), y1: y + (ax === 'y' ? L : 1), z1: z + (ax === 'z' ? L : 1) };
  }
  const P = (x, y, z) => [GX + OFF + U * (x + DX * y), GY - U * z * D / (D + y)];
  const pts = a => a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');

  // Quale barra è più vicina all'occhio? Per ogni punto dello schermo (sx, sz) dove le proiezioni di A e B
  // si sovrappongono, il raggio visivo è l'insieme dei punti con x = sx - DX*y e z = sz*(D+y)/D;
  // prendo la profondità y a cui entra in ciascuna barra: la più piccola sta davanti.
  function entry(B, sx, sz) {
    if (sz <= 0) return null;
    const lo = Math.max(B.y0, (sx - B.x1) / DX, B.z0 * D / sz - D);
    const hi = Math.min(B.y1, (sx - B.x0) / DX, B.z1 * D / sz - D);
    return lo < hi - 1e-9 ? lo : null;
  }
  function votes(A, B) {
    const sx0 = Math.max(A.x0 + DX * A.y0, B.x0 + DX * B.y0), sx1 = Math.min(A.x1 + DX * A.y1, B.x1 + DX * B.y1);
    const sz0 = Math.max(A.z0 * D / (D + A.y1), B.z0 * D / (D + B.y1)), sz1 = Math.min(A.z1 * D / (D + A.y0), B.z1 * D / (D + B.y0));
    let a = 0, b = 0;
    if (sx1 <= sx0 || sz1 <= sz0) return { a, b };
    const STEP = 0.06;
    for (let sx = sx0 + STEP / 2; sx < sx1; sx += STEP) for (let sz = sz0 + STEP / 2; sz < sz1; sz += STEP) {
      const ea = entry(A, sx, sz), eb = entry(B, sx, sz);
      if (ea === null || eb === null) continue;
      if (ea < eb - 1e-9) a++; else if (eb < ea - 1e-9) b++;
    }
    return { a, b };
  }
  // ordine di disegno: prima le barre più lontane
  function order(boxes) {
    const n = boxes.length;
    const needs = boxes.map(() => new Set());   // needs[i] = barre che devono essere disegnate prima di i (stanno dietro)
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const v = votes(boxes[i], boxes[j]);
      if (v.a > v.b) needs[i].add(j); else if (v.b > v.a) needs[j].add(i);
    }
    const out = [], done = Array(n).fill(false);
    for (let k = 0; k < n; k++) {
      let pick = -1;
      for (let i = 0; i < n && pick < 0; i++) if (!done[i] && [...needs[i]].every(j => done[j])) pick = i;
      if (pick < 0) { api.cicli++; for (let i = 0; i < n && pick < 0; i++) if (!done[i]) pick = i; }
      done[pick] = true; out.push(boxes[pick]);
    }
    return out;
  }

  const inOrdine = (a, b) => b.z1 - a.z1 || a.x0 - b.x0 || a.y0 - b.y0;
  // Le barre di una carta (indici nella stringa r) in ordine di lettura.
  const lettura = r => parse(r).map(box).map((b, i) => [b, i]).sort((x, y) => inOrdine(x[0], y[0])).map(x => x[1]);
  // Parole di un modo di dire sui blocchi, una per blocco, in ordine di lettura:
  // dall'alto in basso e, alla stessa altezza, da sinistra a destra.
  // Il risultato è blocco -> posto della parola in "parole" (una parola vuota lascia il blocco libero).
  function assegna(boxes, parole) {
    const m = new Map();
    boxes.slice().sort(inOrdine).forEach((b, i) => { if (parole[i]) m.set(b, i); });
    return m;
  }
  const SCURI = 'RNBVDPK'; // scritta bianca (sull'azzurro C si legge meglio scura)
  // Scritta sulla faccia davanti. Di norma si legge diritta (sui blocchi in piedi dal basso in alto); con la
  // lettura difficile va in una direzione qualsiasi, anche capovolta, e le parole corte anche di traverso. La direzione dipende da un seme, così ridisegnando non cambia.
  function sorte(t) {
    let h = 2166136261;
    for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
    return (h ^ (h >>> 15)) >>> 0;
  }
  function scritta(b, parola, seme, libere) {
    const [x0, y0] = P(b.x0, b.y0, b.z1), [x1, y1] = P(b.x1, b.y0, b.z0);
    const w = x1 - x0, h = y1 - y0, cx = x0 + w / 2, cy = y0 + h / 2, lungo = Math.max(w, h), corto = Math.min(w, h);
    const size = Math.min(corto * 0.56, lungo * 0.9 / (parola.length * 0.58));
    const base = h > w ? 90 : 0;                                  // lungo il blocco
    const versi = [base, base + 180];
    if (parola.length <= 2) versi.push(base + 90, base + 270);    // ci sta anche di traverso
    const gradi = libere ? versi[sorte(seme + ' ' + b.x0 + ' ' + b.z0 + ' ' + parola) % versi.length] % 360
      : h > w && parola.length > 2 ? 270 : 0;
    return `<text x="${cx.toFixed(1)}" y="${(cy + size * 0.34).toFixed(1)}" text-anchor="middle"` +
      (gradi ? ` transform="rotate(${gradi} ${cx.toFixed(1)} ${cy.toFixed(1)})"` : '') +
      ` font-family="Google Sans,Arial,sans-serif" font-weight="700" font-size="${size.toFixed(1)}" stroke="none"` +
      ` fill="${SCURI.includes(b.c) ? '#fff' : '#14204a'}">${parola}</text>`;
  }

  // La frase sotto la linea del suolo: quella che si sta componendo, poi il verdetto.
  function riga(testo, y, colore) {
    const size = Math.min(28, 560 / (testo.length * 0.55));
    return `<text x="${W / 2}" y="${y}" text-anchor="middle" font-family="Google Sans,Arial,sans-serif" font-weight="700" font-size="${size.toFixed(1)}" fill="${colore}">${testo}</text>`;
  }
  function sotto(g) {
    const tua = g.scelti.map(i => g.parole[i]).join(' ');
    if (g.esito === null) return riga(tua || (g.aiuto ? 'tocca i cubetti in ordine' : ''), GY + 48, tua ? '#14204a' : '#8a6a3a');
    // scritte nere: il colore sta solo nel segno, che dice se l'ordine era giusto
    const nero = '#14100a';
    if (g.esito) return riga('<tspan fill="#0f7a3d">\u2713</tspan> ' + tua, GY + 50, nero);
    return riga('<tspan text-decoration="line-through">' + tua + '</tspan>', GY + 32, nero) + riga('<tspan fill="#c0182f">\u2717</tspan> ' + g.frase, GY + 66, nero);
  }

  // Il contorno di un blocco sullo schermo: davanti, fianco destro e sotto, in senso orario.
  const contorno = b => [P(b.x0, b.y0, b.z1), P(b.x1, b.y0, b.z1), P(b.x1, b.y1, b.z1), P(b.x1, b.y1, b.z0), P(b.x0, b.y1, b.z0), P(b.x0, b.y0, b.z0)];
  // La parte del segmento p-q che sta dentro il poligono convesso (almeno 0,5 oltre il bordo), o null.
  function dentro(p, q, poli) {
    let t0 = 0, t1 = 1;
    for (let i = 0; i < poli.length; i++) {
      const a = poli[i], c = poli[(i + 1) % poli.length], ex = c[0] - a[0], ey = c[1] - a[1], len = Math.hypot(ex, ey);
      if (len < 1e-6) continue;
      const dist = r => (ex * (r[1] - a[1]) - ey * (r[0] - a[0])) / len - 0.5, d0 = dist(p), d1 = dist(q);
      if (d0 < 0 && d1 < 0) return null;
      if (d0 < 0) t0 = Math.max(t0, d0 / (d0 - d1)); else if (d1 < 0) t1 = Math.min(t1, d0 / (d0 - d1));
    }
    const punto = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    return t0 < t1 ? [punto(t0), punto(t1)] : null;
  }
  // Due cubetti dello stesso colore che si toccano sembrerebbero un pezzo solo: lungo il confine, sopra il bordo
  // scuro, va una linea chiara. "sotto" sono i blocchi dello stesso colore già disegnati.
  function confini(b, sotto) {
    const p = contorno(b);
    let out = '';
    sotto.forEach(a => {
      const q = contorno(a);
      p.forEach((da, i) => {
        const s = dentro(da, p[(i + 1) % p.length], q);
        if (!s || Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) < 10) return; // un angolo che si sfiora non conta
        const l = `<line x1="${s[0][0].toFixed(1)}" y1="${s[0][1].toFixed(1)}" x2="${s[1][0].toFixed(1)}" y2="${s[1][1].toFixed(1)}"`;
        out += l + ' stroke="#26356b" stroke-width="4.6"/>' + l + ' stroke="#fff" stroke-width="2.2"/>';
      });
    });
    return out;
  }

  // gioco (facoltativo): { parole, scelti: posti toccati in ordine, esito: null | true | false, frase, libere }
  function barsSvg(boxes, gioco, seme) {
    let g = '';
    const testo = assegna(boxes, gioco ? gioco.parole : []);
    boxes.forEach((b, i) => {
      const base = COL[b.c] || b.c;
      const sideC = b.c === 'W' ? '#eceffa' : mix(base, 0.28);
      const botC = b.c === 'W' ? '#f0f2fc' : mix(base, 0.36);
      const f = pts([P(b.x0, b.y0, b.z1), P(b.x1, b.y0, b.z1), P(b.x1, b.y0, b.z0), P(b.x0, b.y0, b.z0)]);
      const s = pts([P(b.x1, b.y0, b.z1), P(b.x1, b.y1, b.z1), P(b.x1, b.y1, b.z0), P(b.x1, b.y0, b.z0)]);
      const d = pts([P(b.x0, b.y0, b.z0), P(b.x1, b.y0, b.z0), P(b.x1, b.y1, b.z0), P(b.x0, b.y1, b.z0)]);
      const p = testo.get(b), n = p === undefined ? -1 : gioco.scelti.indexOf(p);
      const bordo = p === undefined ? null : gioco.esito === true ? '#0f7a3d' : gioco.esito === false ? '#c0182f' : n >= 0 ? '#fff' : null;
      let segno = '';
      if (bordo) {
        segno = `<polygon points="${f}" fill="none" stroke="${bordo}" stroke-width="5"/>`;
        if (n >= 0) { // il numero del tocco, nell'angolo in alto a sinistra
          const [x, y] = P(b.x0, b.y0, b.z1);
          segno += `<circle cx="${(x + 3).toFixed(1)}" cy="${(y + 3).toFixed(1)}" r="10" fill="#fff" stroke="#14204a" stroke-width="1.5"/>` +
            `<text x="${(x + 3).toFixed(1)}" y="${(y + 7.5).toFixed(1)}" text-anchor="middle" font-family="Google Sans,Arial,sans-serif" font-weight="700" font-size="13" stroke="none" fill="#14204a">${n + 1}</text>`;
        }
      }
      g += `<g stroke="#26356b" stroke-width="1.3" stroke-linejoin="round"${p === undefined ? '' : ` data-p="${p}"`}>` +
        `<polygon points="${d}" fill="${botC}"/><polygon points="${s}" fill="${sideC}"/><polygon points="${f}" fill="${base}"/>` +
        (gioco ? confini(b, boxes.slice(0, i).filter(a => a.c === b.c)) : '') +
        (p === undefined ? '' : scritta(b, gioco.parole[p], seme, gioco.libere)) + segno + `</g>`;
    });
    return g;
  }

  // Scala delle miniature: il cubetto è il più grande con cui la carta più alta e quella più larga del mazzo
  // stanno ancora nella carta.
  const extent = boxes => {
    let mn = 1e9, mx = -1e9, hz = 0;
    boxes.forEach(b => { mn = Math.min(mn, b.x0 + DX * b.y0); mx = Math.max(mx, b.x1 + DX * b.y1); hz = Math.max(hz, b.z1); });
    return { mn, mx, hz };
  };
  let scala = 0, scalaPer = null;
  function unit(all) {
    if (scalaPer !== all) {
      let h = 1, w = 1;
      all.forEach(c => { const e = extent(parse(c.r).map(box)); h = Math.max(h, e.hz); w = Math.max(w, e.mx - e.mn); });
      scala = Math.min((GY - 35) / h, 520 / w); scalaPer = all;
    }
    return scala;
  }
  function prep(card, all, alta, modi) {
    const raw = parse(card.r).map(box), { mn, mx, hz } = extent(raw);
    GY = (alta || H) - SUOLO;
    const [largo, alto] = LIMITI(modi);
    U = alta ? Math.min((GY - 35) / alto, 580 / largo) : unit(all || [card]);
    OFF = -U * (mn + mx) / 2;
    return { boxes: order(raw), mn, mx, hz };
  }

  // Carta intera, come sul cartoncino (640x420). gioco: solo nel gioco dei modi di dire. alta: l'altezza della
  // carta in gioco (da 420 a ALTA); senza, è una miniatura.
  function cardSvg(card, all, gioco, alta) {
    const { boxes } = prep(card, all, alta, !!gioco), tutta = alta || H;
    const id = 'g' + Math.random().toString(36).slice(2, 8);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${tutta}" width="${W}" height="${tutta}" role="img" aria-label="Carta ${card.id}">
      <defs><radialGradient id="${id}" cx="50%" cy="58%" r="70%">
        <stop offset="0" stop-color="#fff6b0"/><stop offset=".55" stop-color="#fbd45a"/><stop offset="1" stop-color="#f0a93a"/></radialGradient></defs>
      <rect x="2" y="2" width="${W - 4}" height="${tutta - 4}" rx="30" fill="#f4a24f"/>
      <rect x="22" y="20" width="${W - 44}" height="${tutta - 40}" rx="8" fill="url(#${id})"/>
      <rect x="22" y="${GY}" width="${W - 44}" height="${tutta - 20 - GY}" fill="#f0b25f" opacity=".75"/>
      <line x1="22" y1="${GY}" x2="${W - 22}" y2="${GY}" stroke="#222" stroke-width="2"/>
      <g font-family="Google Sans,Arial,sans-serif" font-weight="700" font-size="30" fill="#1f6fd6">
        <text x="52" y="66">${card.d}</text><text x="${W - 70}" y="66">${card.d}</text></g>
      <clipPath id="${id}c"><rect x="0" y="0" width="${W}" height="${GY + 1}"/></clipPath>
      <g clip-path="url(#${id}c)">${barsSvg(boxes, gioco, card.r)}</g>${gioco ? sotto(gioco) : ''}</svg>`;
  }

  const api = { cardSvg, parse, lettura, COL, W, H, ALTA, cicli: 0 };
  if (typeof module !== 'undefined') module.exports = api; else root.MB = api;
})(typeof window !== 'undefined' ? window : globalThis);
