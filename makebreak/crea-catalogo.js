// Scrive catalogo.js: una figura fissa per ogni modo di dire (stesso ordine di modi.js).
// Blocchi = parole, ma almeno 3 (le figure con pochi blocchi sono poche: quando finiscono se ne usa uno in più). Nessuna figura si ripete,
// nemmeno allo specchio. Si lancia a mano (node crea-catalogo.js) solo quando cambia l'elenco:
// le figure già assegnate restano quelle, si aggiungono solo quelle che mancano.
const fs = require('fs');
const { MODI } = require('./modi.js');
const { sta, montabile } = require('./gen.js');
let vecchio = {};
try { vecchio = require('./catalogo.js'); } catch (e) {}

let s = 20261227;                                   // sempre gli stessi numeri a caso
const caso = n => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return Math.floor(s / 4294967296 * n); };
const sovrap = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);

// I limiti in cubi: figure compatte, così i cubetti sulla carta sono grandi (stessi numeri in render.js).
const LARGO = 9, ALTO = 7;
function figura(n) {                                // come in gen.js: barre lasciate cadere, in mezzi cubi
  const bars = [];
  for (let t = 0; bars.length < n && t < 80; t++) {
    const piedi = caso(100) < 48, w = piedi ? 2 : 6, h = piedi ? 6 : 2;
    let x = 0;
    if (bars.length) { const r = bars[caso(bars.length)]; x = Math.round((r.x + caso(r.w + w + 5) - w - 2) / 2) * 2; } // a cubi interi: niente a metà
    const b = { x, z: 0, w, h };
    bars.forEach(o => { if (sovrap(b, o) > 0) b.z = Math.max(b.z, o.z + o.h); });
    const mn = Math.min(b.x, ...bars.map(o => o.x)), mx = Math.max(b.x + w, ...bars.map(o => o.x + o.w));
    if (b.z + h > 2 * ALTO || mx - mn > 2 * LARGO) continue;
    bars.push(b);
  }
  return bars.length === n ? bars : null;
}
function unita(bars) {
  const coda = [0], presi = new Set(coda);
  for (let k = 0; k < coda.length; k++) bars.forEach((b, j) => {
    const a = bars[coda[k]], o = sovrap(a, b);
    if (!presi.has(j) && ((o > 0 && (a.z === b.z + b.h || b.z === a.z + a.h)) || (o === 0 && a.z < b.z + b.h && b.z < a.z + a.h))) { presi.add(j); coda.push(j); }
  });
  return presi.size === bars.length;
}
const chiave = bars => { const mn = Math.min(...bars.map(b => b.x)); return bars.map(b => [b.x - mn, b.z, b.w].join()).sort().join(';'); };
const specchio = bars => bars.map(b => ({ x: -b.x - b.w, z: b.z, w: b.w, h: b.h }));
const leggi = r => r.split(';').map(t => { const a = t.trim().split(' '); const p = a[1] === 'z'; return { x: a[2] * 2, z: a[4] * 2, w: p ? 2 : 6, h: p ? 6 : 2 }; });

const usate = new Set(), out = {};
const prendi = bars => { usate.add(chiave(bars)); usate.add(chiave(specchio(bars))); };
// una figura vecchia fuori dai limiti, o con un cubetto a metà, viene rifatta (le precedenti stanno nella storia di git)
const entra = bars => bars.every(b => b.x % 2 === 0) && Math.max(...bars.map(b => b.z + b.h)) <= 2 * ALTO && Math.max(...bars.map(b => b.x + b.w)) - Math.min(...bars.map(b => b.x)) <= 2 * LARGO;
MODI.forEach(m => { const k = m.join(' '); if (vecchio[k] && entra(leggi(vecchio[k]))) { out[k] = vecchio[k]; prendi(leggi(vecchio[k])); } });
// prima i più corti; se le figure con quei blocchi sono finite, un blocco in più (resta vuoto)
MODI.slice().sort((a, b) => a.length - b.length).forEach(m => {
  const k = m.join(' ');
  if (out[k]) return;
  for (let n = Math.max(3, m.length); n <= 8; n++) for (let i = 0; i < 20000; i++) {
    const bars = figura(n);
    if (!bars || usate.has(chiave(bars)) || !unita(bars) || !sta(bars) || !montabile(bars)) continue;
    prendi(bars);
    out[k] = bars.map(b => 'W ' + (b.h > b.w ? 'z' : 'x') + ' ' + b.x / 2 + ' 0 ' + b.z / 2).join('; ');
    return;
  }
  throw new Error('nessuna figura libera per ' + k);
});
// l'ordine delle chiavi resta quello di prima, così cambiano solo le righe delle figure rifatte
const ordinato = Object.assign(Object.fromEntries(Object.keys(vecchio).filter(k => out[k]).map(k => [k, out[k]])), out);
fs.writeFileSync('catalogo.js', `// La figura di ogni modo di dire (fissa). Scritto da crea-catalogo.js: non si modifica a mano.
(function (root) {
  const CATALOGO = ${JSON.stringify(ordinato, null, 0).replace(/","/g, '",\n"')};
  if (typeof module !== 'undefined') module.exports = CATALOGO; else root.CATALOGO = CATALOGO;
})(typeof window !== 'undefined' ? window : globalThis);
`);
console.log(Object.keys(out).length, new Set(Object.values(out)).size);
