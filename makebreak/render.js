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
  const GX = 320, GY = 318;    // origine della scena (centro orizzontale, linea del suolo)
  let OFF = 0;

  const COL = {
    W: '#e6e9f6', R: '#e2334b', O: '#ee7a3a', Y: '#f1c232', G: '#8dc63f',
    D: '#2f9d58', B: '#1f58c8', C: '#17a2e6', N: '#7b3a2c', P: '#8a4fc7', K: '#2b2b2f', V: '#27379b'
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

  function barsSvg(boxes) {
    let g = '';
    boxes.forEach(b => {
      const base = COL[b.c] || b.c;
      const sideC = b.c === 'W' ? '#f3f5fe' : mix(base, 0.55);
      const botC = b.c === 'W' ? '#fafbff' : mix(base, 0.68);
      const f = pts([P(b.x0, b.y0, b.z1), P(b.x1, b.y0, b.z1), P(b.x1, b.y0, b.z0), P(b.x0, b.y0, b.z0)]);
      const s = pts([P(b.x1, b.y0, b.z1), P(b.x1, b.y1, b.z1), P(b.x1, b.y1, b.z0), P(b.x1, b.y0, b.z0)]);
      const d = pts([P(b.x0, b.y0, b.z0), P(b.x1, b.y0, b.z0), P(b.x1, b.y1, b.z0), P(b.x0, b.y1, b.z0)]);
      g += `<g stroke="#26356b" stroke-width="1.3" stroke-linejoin="round">` +
        `<polygon points="${d}" fill="${botC}"/><polygon points="${s}" fill="${sideC}"/><polygon points="${f}" fill="${base}"/></g>`;
    });
    return g;
  }

  function prep(card, autoscale) {
    const raw = parse(card.r).map(box);
    let mn = 1e9, mx = -1e9, hz = 0;
    raw.forEach(b => { mn = Math.min(mn, b.x0 + DX * b.y0); mx = Math.max(mx, b.x1 + DX * b.y1); hz = Math.max(hz, b.z1); });
    U = autoscale ? Math.min(35, 270 / (hz + 0.3), 520 / (mx - mn)) : 35;
    OFF = autoscale ? -U * (mn + mx) / 2 : 0;
    return { boxes: order(raw), mn, mx, hz };
  }

  // Carta intera, come sul cartoncino (formato fisso 640x420).
  function cardSvg(card) {
    const { boxes } = prep(card, true);
    const id = 'g' + Math.random().toString(36).slice(2, 8);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Carta ${card.id}">
      <defs><radialGradient id="${id}" cx="50%" cy="58%" r="70%">
        <stop offset="0" stop-color="#fff6b0"/><stop offset=".55" stop-color="#fbd45a"/><stop offset="1" stop-color="#f0a93a"/></radialGradient></defs>
      <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="30" fill="#f4a24f"/>
      <rect x="22" y="20" width="${W - 44}" height="${H - 40}" rx="8" fill="url(#${id})"/>
      <rect x="22" y="${GY}" width="${W - 44}" height="${H - 20 - GY}" fill="#f0b25f" opacity=".75"/>
      <line x1="22" y1="${GY}" x2="${W - 22}" y2="${GY}" stroke="#222" stroke-width="2"/>
      <g font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="30" fill="#1f6fd6">
        <text x="52" y="66">${card.d}</text><text x="${W - 70}" y="66">${card.d}</text></g>
      <clipPath id="${id}c"><rect x="0" y="0" width="${W}" height="${GY + 1}"/></clipPath>
      <g clip-path="url(#${id}c)">${barsSvg(boxes)}</g></svg>`;
  }

  // Scena a tutta finestra: la figura riempie lo spazio. aspect = larghezza/altezza del contenitore.
  // Scala unica per tutte le carte: la finestra è dimensionata sulla carta più alta/larga del mazzo (all),
  // così cubetti e contorni hanno la stessa grandezza su ogni carta; le figure basse restano basse.
  function sceneSvg(card, aspect, all) {
    const { boxes, mn, mx, hz } = prep(card, false);
    const fx0 = GX + U * mn, fx1 = GX + U * mx;
    const FILL = 0.85;                                   // quota della finestra occupata dalla figura più grande
    let mw = fx1 - fx0, mh = U * hz + 2;
    (all || []).forEach(c => {
      const e = parse(c.r).map(box); let a = 1e9, b = -1e9, h = 0;
      e.forEach(q => { a = Math.min(a, q.x0 + DX * q.y0); b = Math.max(b, q.x1 + DX * q.y1); h = Math.max(h, q.z1); });
      mw = Math.max(mw, U * (b - a)); mh = Math.max(mh, U * h + 2);
    });
    const vh = Math.max(mh / FILL, mw / FILL / aspect), vw = vh * aspect;
    const fh = mh;
    const cx = (fx0 + fx1) / 2, cy = GY + 2 - mh / 2;
    const vx = cx - vw / 2, vy = cy - vh / 2 - vh * 0.03;
    const fs = Math.min(vw, vh) * 0.075;
    const id = 'g' + Math.random().toString(36).slice(2, 8);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}" role="img" aria-label="Carta ${card.id}">
      <defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx.toFixed(1)}" cy="${(GY - fh * 0.35).toFixed(1)}" r="${(Math.max(vw, vh) * 0.75).toFixed(1)}">
        <stop offset="0" stop-color="#fff6b0"/><stop offset=".55" stop-color="#fbd45a"/><stop offset="1" stop-color="#f0a93a"/></radialGradient></defs>
      <rect x="${(vx - 5).toFixed(1)}" y="${(vy - 5).toFixed(1)}" width="${(vw + 10).toFixed(1)}" height="${(vh + 10).toFixed(1)}" fill="url(#${id})"/>
      <rect x="${(vx - 5).toFixed(1)}" y="${GY}" width="${(vw + 10).toFixed(1)}" height="${(vh + 10).toFixed(1)}" fill="#f0b25f" opacity=".8"/>
      <line x1="${(vx - 5).toFixed(1)}" y1="${GY}" x2="${(vx + vw + 5).toFixed(1)}" y2="${GY}" stroke="#222" stroke-width="${(vh / 210).toFixed(2)}"/>
      <g font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="${fs.toFixed(1)}" fill="#1f6fd6">
        <text x="${(vx + fs * 0.7).toFixed(1)}" y="${(vy + fs * 1.5).toFixed(1)}">${card.d}</text>
        <text x="${(vx + vw - fs * 1.4).toFixed(1)}" y="${(vy + fs * 1.5).toFixed(1)}">${card.d}</text></g>
      <clipPath id="${id}c"><rect x="${(vx - 5).toFixed(1)}" y="${(vy - 5).toFixed(1)}" width="${(vw + 10).toFixed(1)}" height="${(GY + 1 - vy + 5).toFixed(1)}"/></clipPath>
      <g clip-path="url(#${id}c)">${barsSvg(boxes)}</g></svg>`;
  }

  const api = { cardSvg, sceneSvg, parse, COL, W, H, cicli: 0 };
  if (typeof module !== 'undefined') module.exports = api; else root.MB = api;
})(typeof window !== 'undefined' ? window : globalThis);
