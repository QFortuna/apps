// Classifica: /classifica sullo stesso Worker "makebreak". Tabelle in schema.sql (binding DB).
// GET  ?gioco=figure|modi&id=...  -> { righe: i 10 migliori (uno per telefono), storico: chi ha battuto il record }
//      con &carte=20&t=...&giuste=... (un risultato, anche senza accesso): anche confronto: { altri, battuti }
// I turni di 20 carte stanno in giri.gioco come «figure20» e «modi20». Le righe «figure» e «modi» sono le vecchie
// partite da 30 carte: restano, ma non si vedono.
// POST { sessione, nome, gioco, giri: [{ d, t, giuste, rapide }] }; nome vuoto = togliti dalla classifica.
// Compare solo chi è entrato con Google (vedi conto.js); le righe più vecchie, senza account, restano ma non si vedono.
// Il codice "id" dell'account non viene mai restituito. I tempi li dichiara il telefono: non sono verificabili.

import { idDiSessione } from './conto.js';

const GIOCHI = ['figure', 'modi'], MIN_T = 120; // un turno di 20 carte, mai sotto i 2 minuti
const MAX_GIRI = 200, MAX_GIOCATORI = 1000, CARTE = 20;
const MAX_RAPIDE = 2; // figure: carte passate in meno di 5 secondi ("rapide", contate dall'app) oltre le quali il turno non vale

// figure: vince il più veloce; modi di dire: più frasi giuste, poi il più veloce
export const meglio = (a, b) => b.giuste - a.giuste || a.t - b.t;

export function classificaDa(giri, mioId) { // giri in ordine di data
  const voce = r => ({ nome: r.nome, t: r.t, giuste: r.giuste, d: r.d, tu: r.id === mioId });
  const migliori = new Map(), storico = [];
  let record = null;
  for (const r of giri) {
    const m = migliori.get(r.id);
    if (!m || meglio(r, m) < 0) migliori.set(r.id, r);
    if (!record || meglio(r, record) < 0) { record = r; storico.push(voce(r)); }
  }
  const tutti = [...migliori.values()].sort(meglio).map((r, i) => Object.assign({ posto: i + 1 }, voce(r)));
  return { righe: tutti.filter(r => r.posto <= 10 || r.tu), storico: storico.reverse().slice(0, 20) };
}

// Quanti altri giocatori ci sono in classifica e quanti hanno il migliore risultato peggiore di questo.
export function confrontoDa(giri, mioId, mio) {
  const migliori = new Map();
  for (const r of giri) {
    if (r.id === mioId) continue;
    const m = migliori.get(r.id);
    if (!m || meglio(r, m) < 0) migliori.set(r.id, r);
  }
  return { altri: migliori.size, battuti: [...migliori.values()].filter(r => meglio(mio, r) < 0).length };
}

export async function classifica(req, env, rispondi) {
  if (req.method === 'GET') {
    const q = new URL(req.url).searchParams, gioco = q.get('gioco');
    if (!GIOCHI.includes(gioco)) return rispondi({ errore: 'richiesta non valida' }, 400);
    const { results } = await env.DB.prepare('SELECT g.id, p.nome, g.d, g.t, g.giuste FROM giri g JOIN giocatori p ON p.id = g.id JOIN conti c ON c.id = g.id WHERE g.gioco = ?1 ORDER BY g.d').bind(gioco + CARTE).all();
    const out = classificaDa(results, q.get('id'));
    const t = Number(q.get('t')), giuste = Number(q.get('giuste'));
    if (Number(q.get('carte')) === CARTE && t >= MIN_T) out.confronto = confrontoDa(results, q.get('id'), { t, giuste });
    return rispondi(out);
  }
  let dati;
  try {
    const corpo = await req.text();
    if (corpo.length > 30000) return rispondi({ errore: 'troppi dati' }, 413);
    dati = JSON.parse(corpo);
  } catch (e) { return rispondi({ errore: 'richiesta non valida' }, 400); }
  const nome = String(dati?.nome ?? '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 16);
  const id = await idDiSessione(env.DB, dati?.sessione);
  if (!id) return rispondi({ errore: 'entra con Google' }, 401);
  if (!nome) {
    await env.DB.batch([env.DB.prepare('DELETE FROM giri WHERE id = ?1').bind(id), env.DB.prepare('DELETE FROM giocatori WHERE id = ?1').bind(id)]);
    return rispondi({ ok: true });
  }
  const c = await env.DB.prepare('SELECT COUNT(*) AS n, SUM(id = ?1) AS io FROM giocatori WHERE id = ?1 OR id IN (SELECT id FROM conti)').bind(id).first();
  if (!c.io && c.n >= MAX_GIOCATORI) return rispondi({ errore: 'classifica piena' }, 429);
  const lavori = [env.DB.prepare('INSERT INTO giocatori (id, nome) VALUES (?1, ?2) ON CONFLICT(id) DO UPDATE SET nome = ?2').bind(id, nome)];
  const gioco = dati.gioco;
  if (GIOCHI.includes(gioco) && Array.isArray(dati.giri)) {
    for (const r of dati.giri.slice(0, MAX_GIRI)) {
      const d = Date.parse(r?.d), t = Number(r?.t), giuste = gioco === 'modi' ? Number(r?.giuste) : 0;
      if (!(d <= Date.now() + 86_400_000) || !(t >= MIN_T && t <= 86400) || r.carte !== CARTE || !Number.isInteger(giuste) || giuste < 0 || giuste > CARTE) continue;
      if (gioco === 'figure' && !(Number.isInteger(r.rapide) && r.rapide >= 0 && r.rapide <= MAX_RAPIDE)) continue;
      lavori.push(env.DB.prepare('INSERT OR IGNORE INTO giri (id, gioco, d, t, giuste) VALUES (?1, ?2, ?3, ?4, ?5)').bind(id, gioco + CARTE, new Date(d).toISOString(), t, giuste));
    }
  }
  await env.DB.batch(lavori);
  return rispondi({ ok: true });
}
