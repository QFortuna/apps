// Conto: /conto sullo stesso Worker "makebreak". Accesso facoltativo con Google per passare studio e partite
// da un apparecchio all'altro. Tabelle conti e sessioni (schema.sql). Dell'account si salva solo il codice "sub":
// né email né nome. Il telefono riceve un codice di sessione; qui ne resta solo l'impronta.
// POST { azione: 'entra', idToken } -> { sessione }
// POST { azione: 'salva', sessione, id, dati } -> { id, dati } uniti (vedi ../unisci.js)
// POST { azione: 'esci', sessione }
import '../unisci.js';

const CLIENT = '133652854927-9c5g9c8chspgk5r9nip0ou897n8d2f9u.apps.googleusercontent.com'; // lo stesso di Fortuna
const MAX_CORPO = 1_900_000, MAX_DATI = 1_900_000, MAX_CONTI = 1000, MAX_SESSIONI = 10;

const esadecimale = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const aCaso = n => esadecimale(crypto.getRandomValues(new Uint8Array(n)));
const impronta = async t => esadecimale(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));

// Google controlla firma e scadenza; qui si controlla che il token sia stato dato a questa app.
export async function chiGoogle(idToken) {
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken));
  if (!r.ok) return '';
  const t = await r.json();
  const buono = t.aud === CLIENT && ['accounts.google.com', 'https://accounts.google.com'].includes(t.iss) && Number(t.exp) * 1000 > Date.now();
  return buono ? String(t.sub || '') : '';
}

// Il codice di classifica dell'account che ha questa sessione ('' se non c'è o non ha ancora salvato).
export async function idDiSessione(db, sessione) {
  const c = await db.prepare('SELECT c.id FROM sessioni s JOIN conti c ON c.sub = s.sub WHERE s.h = ?1').bind(await impronta(String(sessione || ''))).first();
  return c?.id || '';
}

export async function conto(req, env, rispondi, chi = chiGoogle) {
  let q;
  try {
    const corpo = await req.text();
    if (corpo.length > MAX_CORPO) return rispondi({ errore: 'troppi dati' }, 413);
    q = JSON.parse(corpo);
  } catch (e) { return rispondi({ errore: 'richiesta non valida' }, 400); }
  const db = env.DB, adesso = new Date().toISOString();

  if (q?.azione === 'entra') {
    const sub = await chi(String(q.idToken || ''));
    if (!sub) return rispondi({ errore: 'accesso non riuscito' }, 401);
    const c = await db.prepare('SELECT COUNT(*) AS n, SUM(sub = ?1) AS io FROM conti').bind(sub).first();
    if (!c.io && c.n >= MAX_CONTI) return rispondi({ errore: 'non c\u2019\u00e8 pi\u00f9 posto' }, 429);
    const sessione = aCaso(32);
    await db.batch([
      db.prepare('INSERT OR IGNORE INTO conti (sub, id, dati, quando) VALUES (?1, \'\', \'{}\', ?2)').bind(sub, adesso),
      db.prepare('INSERT INTO sessioni (h, sub, quando) VALUES (?1, ?2, ?3)').bind(await impronta(sessione), sub, adesso),
      db.prepare('DELETE FROM sessioni WHERE sub = ?1 AND h NOT IN (SELECT h FROM sessioni WHERE sub = ?1 ORDER BY quando DESC LIMIT ?2)').bind(sub, MAX_SESSIONI),
    ]);
    return rispondi({ sessione });
  }

  const h = await impronta(String(q?.sessione || ''));
  if (q?.azione === 'esci') {
    await db.prepare('DELETE FROM sessioni WHERE h = ?1').bind(h).run();
    return rispondi({ ok: true });
  }
  if (q?.azione !== 'salva') return rispondi({ errore: 'richiesta non valida' }, 400);
  const c = await db.prepare('SELECT c.sub, c.id, c.dati FROM sessioni s JOIN conti c ON c.sub = s.sub WHERE s.h = ?1').bind(h).first();
  if (!c) return rispondi({ errore: 'entra di nuovo' }, 401);

  // Un codice solo per account, così in classifica si è una persona sola su tutti gli apparecchi.
  const suo = /^[0-9a-f]{32}$/.test(q.id) ? q.id : '';
  const altrui = suo && await db.prepare('SELECT 1 AS si FROM conti WHERE id = ?1 AND sub <> ?2').bind(suo, c.sub).first();
  const id = c.id || (suo && !altrui ? suo : aCaso(16));

  const dati = globalThis.UNISCI(JSON.parse(c.dati), q.dati);
  const testo = JSON.stringify(dati);
  if (testo.length > MAX_DATI) return rispondi({ errore: 'troppi dati' }, 413);
  const lavori = [db.prepare('UPDATE conti SET id = ?2, dati = ?3, quando = ?4 WHERE sub = ?1').bind(c.sub, id, testo, adesso)];
  if (suo && suo !== id && !altrui) { // i risultati già in classifica di questo telefono passano all'account
    lavori.push(db.prepare('UPDATE OR IGNORE giri SET id = ?2 WHERE id = ?1').bind(suo, id),
      db.prepare('DELETE FROM giri WHERE id = ?1').bind(suo), db.prepare('DELETE FROM giocatori WHERE id = ?1').bind(suo));
  }
  await db.batch(lavori);
  return rispondi({ id, dati });
}
