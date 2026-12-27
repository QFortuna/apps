// Richieste di nuovi modi di dire: /richieste sullo stesso Worker "makebreak". Senza account.
// POST { testo } salva la richiesta (testo facoltativo). GET le ridà: le legge il flusso
// .github/workflows/richieste.yml, che ne fa una issue pubblica a nome di github-actions e avvisa l'autore per email.
// Quello che si scrive qui diventa quindi pubblico. Nessun cookie; limite al giorno per indirizzo e in tutto.

const MAX_TESTO = 300, A_INDIRIZZO = 2, AL_GIORNO = 5, GIORNI = 14;

async function conta(db, voce) {
  return (await db.prepare('INSERT INTO uso (giorno, n) VALUES (?1, 1) ON CONFLICT(giorno) DO UPDATE SET n = n + 1 RETURNING n').bind(voce).first()).n;
}

export async function richieste(req, env, rispondi, origine) {
  if (req.method === 'GET') {
    const da = new Date(Date.now() - GIORNI * 86_400_000).toISOString();
    const { results } = await env.DB.prepare('SELECT id, quando, testo FROM richieste WHERE quando > ?1 ORDER BY id').bind(da).all();
    return rispondi({ richieste: results });
  }
  if (req.method !== 'POST' || req.headers.get('origin') !== origine) return rispondi({ errore: 'non ammesso' }, 403);
  let testo;
  try {
    const corpo = await req.text();
    if (corpo.length > 2000) return rispondi({ errore: 'testo troppo lungo' }, 413);
    testo = String(JSON.parse(corpo).testo || '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, MAX_TESTO);
  } catch (e) { return rispondi({ errore: 'richiesta non valida' }, 400); }
  const oggi = new Date().toISOString().slice(0, 10);
  // l'indirizzo IP si salva solo come impronta, diversa ogni giorno
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(oggi + (req.headers.get('cf-connecting-ip') || '')));
  const ip = [...new Uint8Array(h)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
  if (await conta(env.DB, oggi + '|r|ip|' + ip) > A_INDIRIZZO) return rispondi({ errore: 'Hai gi\u00e0 chiesto oggi.' }, 429);
  if (await conta(env.DB, oggi + '|r') > AL_GIORNO) return rispondi({ errore: 'Per oggi ci sono gi\u00e0 troppe richieste: riprova domani.' }, 429);
  await env.DB.prepare('INSERT INTO richieste (quando, testo) VALUES (?1, ?2)').bind(new Date().toISOString(), testo).run();
  return rispondi({ ok: true });
}
