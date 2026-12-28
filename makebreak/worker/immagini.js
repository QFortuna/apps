// Worker "makebreak-immagini": un'immagine mnemonica per i modi di dire, in uno stile a caso, con il voto.
// Binding: AI (Workers AI), IMAGES (conversione in WebP), KV (le immagini), DB (D1 "makebreak"; tabelle in schema.sql), SCENA (servizio "makebreak", classe Scene).
// Il telefono manda solo il modo di dire: scena e stile si decidono qui, nessuno può far disegnare altro.
// Ogni volta la scena la inventa Gemini (Worker "makebreak", collegamento SCENA); quella di scene.js è la riserva.
//   POST /scegli { modo, no: [id scartati], viste: [id già mostrati] } -> { id }: a ogni risposta giusta un disegno nuovo
//   finiti quelli di oggi: { id vecchia, finite: true }
//   GET  /i/<id>  -> l'immagine
//   POST /voto   { id, v: 1 | -1 }
//   POST /carica?b=&modo=&stile=  (corpo: PNG o WebP; x-chiave di Tampermonkey o biglietto b) un'immagine fatta fuori, con un biglietto usa e getta
//   POST /tieni  { id }  qualcuno l'ha vinta: il file non si cancella più
//   di notte (cron "30-59 23 * * *", ora UTC) la quota rimasta riempie i modi di dire senza un'immagine pronta
// Chi vota meno non la rivede (lo ricorda il telefono); con due meno più dei più sparisce per tutti.

// Variabile BASE: cartella pubblica da cui si leggono worker/scene.js e worker/stili.js (come fa il Worker "makebreak").

const ORIGINE = 'https://qfortuna.github.io';
// I 10000 "neuroni" gratis al giorno sono per tutto l'account. FLUX.2 klein ne usa circa 100 a immagine (misurati; sotto
// 1 megapixel il prezzo non scende). FLUX.1 schnell ne usava 115, quindi non si usa. Il resto serve al giudizio di riserva e al quiz.
const AL_GIORNO = 90;
const PER_MODO = 15;    // immagini tenute per ogni modo di dire
const A_PERSONA = 90;   // disegni al giorno per indirizzo
const A_CASO = a => a[Math.floor(Math.random() * a.length)];

let elenchi = null, letto = 0; // scene e stili, tenuti in memoria per 10 minuti
async function leggi(base) {
  if (elenchi && Date.now() - letto < 600_000) return elenchi;
  const voci = async f => {
    const r = await fetch(base + 'worker/' + f, { cf: { cacheTtl: 60 } });
    if (!r.ok) throw new Error(f + ' ' + r.status);
    return (await r.text()).split('`')[1].trim();
  };
  const [scene, stili] = await Promise.all([voci('scene.js'), voci('stili.js')]);
  letto = Date.now();
  return (elenchi = {
    scene: new Map(scene.split('\n').map(x => x.split('|').map(t => t.trim().replace(/'/g, '\u2019')))),
    stili: stili.split(/[;\n]/).map(t => t.trim()).filter(Boolean)
  });
}

const rispondi = (dati, status = 200) => new Response(JSON.stringify(dati), { status, headers: {
  'content-type': 'application/json', 'access-control-allow-origin': ORIGINE, 'vary': 'origin' } });

async function conta(db, voce) {
  return (await db.prepare('INSERT INTO uso (giorno, n) VALUES (?1, 1) ON CONFLICT(giorno) DO UPDATE SET n = n + 1 RETURNING n').bind(voce).first()).n;
}

// In AVIF occupa meno di tutto (binding IMAGES: 5000 conversioni gratis al mese). Se non va, WebP; se no resta com'è.
const tipo = dati => { const b = new Uint8Array(dati, 0, 12); return b[0] === 0x89 ? 'image/png' : b[0] === 0x52 ? 'image/webp' : String.fromCharCode(...b.slice(4, 12)) === 'ftypavif' ? 'image/avif' : 'image/jpeg'; };
async function converti(env, dati, format, quality) {
  const out = await env.IMAGES.input(new Blob([dati]).stream()).output({ format, quality });
  return await out.response().arrayBuffer();
}
async function leggera(env, jpeg, q = 65) {
  for (const [formato, qualita] of [['image/avif', q], ['image/webp', Math.max(q, 80)]]) {
    try {
      const nuova = await converti(env, jpeg, formato, qualita);
      if (nuova.byteLength && nuova.byteLength < jpeg.byteLength) return new Uint8Array(nuova);
    } catch (e) { console.error(formato, e && e.message || e); }
  }
  return jpeg;
}
// Chi non legge AVIF riceve un WebP fatto sul momento.
async function immagine(req, env, v) {
  let t = tipo(v);
  if (t === 'image/avif' && !(req.headers.get('accept') || '').includes('image/avif')) {
    try { v = await converti(env, v, 'image/webp', 80); t = tipo(v); }
    catch (e) { console.error('webp', e && e.message || e); }
  }
  return new Response(v, { headers: { 'content-type': t, 'cache-control': 'public, max-age=86400', vary: 'accept', 'access-control-allow-origin': ORIGINE } });
}

async function disegna(env, modo, soloGratis = false) {
  const { scene, stili } = await leggi(env.BASE);
  const usate = (await env.DB.prepare('SELECT scena FROM immagini WHERE modo = ?1 AND scena IS NOT NULL ORDER BY quando DESC LIMIT 9').bind(modo).all()).results.map(r => r.scena);
  // il filtro a volte rifiuta scene innocenti: si riprova una volta con un altro stile e la scena di riserva
  for (let giro = 0; giro < 2; giro++) {
    if (await conta(env.DB, new Date().toISOString().slice(0, 10) + '|img') > AL_GIORNO) return null;
    const stile = A_CASO(stili);
    let scena = '';
    if (!giro) {
      try { scena = await env.SCENA.scena(modo, stile, [scene.get(modo), ...usate], soloGratis); }
      catch (e) { console.error(modo, e && e.message || e); }
    }
    scena = scena || scene.get(modo);
    try {
      const prompt = scena.replace(/\.$/, '') + '. Rendered in this style: ' + stile + '. One clear focal action, bold readable composition. No text, no letters, no words, no captions, no logos.';
      const f = new FormData();
      f.append('prompt', prompt); f.append('width', '512'); f.append('height', '512');
      const q = new Response(f);
      const r = await env.AI.run('@cf/black-forest-labs/flux-2-klein-4b', { multipart: { body: q.body, contentType: q.headers.get('content-type') } });
      const id = crypto.randomUUID();
      await env.KV.put(id, await leggera(env, Uint8Array.from(atob(r.image), c => c.charCodeAt(0))));
      await env.DB.prepare('INSERT INTO immagini (id, modo, stile, quando, scena) VALUES (?1, ?2, ?3, ?4, ?5)').bind(id, modo, stile, new Date().toISOString(), scena).run();
      return id;
    } catch (e) {
      console.error(modo, stile, e && e.message || e);
      // quota gratuita di Cloudflare finita (errore 4006): per oggi è inutile riprovare
      if (/4006|neurons/.test(String(e && e.message || e))) { await conta(env.DB, new Date().toISOString().slice(0, 10) + '|finita'); return null; }
    }
  }
  return null;
}

// dell'indirizzo resta solo un'impronta
async function sha256(testo) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(testo));
  return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function impronta(testo) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(testo));
  return [...new Uint8Array(h)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
}

// Chi l'ha vinta la tiene: il file resta, l'immagine solo non esce più agli altri.
async function cancella(env, id) {
  const r = await env.DB.prepare('UPDATE immagini SET nascosta = 1 WHERE id = ?1 AND tenute = 1 RETURNING id').bind(id).first();
  if (r) return;
  await env.DB.batch([env.DB.prepare('DELETE FROM immagini WHERE id = ?1').bind(id), env.DB.prepare('DELETE FROM voti WHERE id = ?1').bind(id)]);
  await env.KV.delete(id);
}

// Un disegno nuovo sul momento. Se la raccolta è piena escono quelle con meno voti, le più vecchie per prime.
async function nuovoDisegno(req, env, modo) {
  const oggi = new Date().toISOString().slice(0, 10);
  const chi = await impronta(oggi + (req.headers.get('cf-connecting-ip') || ''));
  if (await conta(env.DB, oggi + '|img|ip|' + chi) > A_PERSONA) return null;
  const id = await disegna(env, modo);
  if (!id) return null;
  await sfoltisci(env, modo, id);
  return id;
}
async function sfoltisci(env, modo, id) {
  const altre = (await env.DB.prepare('SELECT id FROM immagini WHERE modo = ?1 AND id != ?2 AND nascosta = 0 ORDER BY su - giu, quando').bind(modo, id).all()).results;
  for (const r of altre.slice(0, Math.max(0, altre.length + 1 - PER_MODO))) await cancella(env, r.id);
}

// Di notte, nell'ultima mezz'ora della quota: fino a 3 al minuto, per i modi di dire senza un'immagine mai mostrata.
// Solo chiavi Gemini gratuite. In uso "giorno|mancano" (giorno UTC) resta quanti ne mancano: lo legge chi riempie il resto.
async function colma(env) {
  const oggi = new Date().toISOString().slice(0, 10);
  const scrivi = n => env.DB.prepare('INSERT INTO uso (giorno, n) VALUES (?1, ?2) ON CONFLICT(giorno) DO UPDATE SET n = ?2').bind(oggi + '|mancano', n).run();
  const finita = () => env.DB.prepare('SELECT n FROM uso WHERE giorno = ?1').bind(oggi + '|finita').first();
  const pronte = new Set((await env.DB.prepare('SELECT DISTINCT modo FROM immagini WHERE nascosta = 0 AND tenute = 0').all()).results.map(r => r.modo));
  const mancano = [...(await leggi(env.BASE)).scene.keys()].filter(m => !pronte.has(m));
  await scrivi(mancano.length);
  for (let k = 0; k < 3 && mancano.length && !(await finita()); k++) {
    const modo = A_CASO(mancano), id = await disegna(env, modo, true);
    if (!id) continue;
    mancano.splice(mancano.indexOf(modo), 1);
    await scrivi(mancano.length);
    await sfoltisci(env, modo, id);
  }
}

// Immagini fatte fuori dal Worker (ChatGPT, al massimo 5 al giorno): arrivano una alla volta dalla pagina carica.html, alla grandezza originale.
// Passa solo chi ha un biglietto, scritto a mano in D1 (uso: giorno "big|<caso>", n = scadenza in secondi): vale una volta.
async function carica(env, q, byte, chiave) {
  const modo = q.get('modo') || '';
  if (byte.byteLength < 12 || byte.byteLength > 8_000_000) return null;
  const testa = String.fromCharCode(...new Uint8Array(byte, 0, 12));
  if (!(testa.startsWith('\x89PNG') || (testa.startsWith('RIFF') && testa.endsWith('WEBP'))) || !(await leggi(env.BASE)).scene.has(modo)) return null;
  const ammesso = chiave
    ? await env.DB.prepare('SELECT n FROM uso WHERE giorno = ?1').bind('chiave|' + await sha256(chiave)).first()
    : await env.DB.prepare('DELETE FROM uso WHERE giorno = ?1 AND n > ?2 RETURNING n').bind('big|' + q.get('b'), Math.floor(Date.now() / 1000)).first();
  if (!ammesso) return null;
  const id = crypto.randomUUID();
  await env.KV.put(id, await leggera(env, new Uint8Array(byte), 80));
  await env.DB.prepare('INSERT INTO immagini (id, modo, stile, quando) VALUES (?1, ?2, ?3, ?4)').bind(id, modo, (q.get('stile') || '').slice(0, 200), new Date().toISOString()).run();
  await sfoltisci(env, modo, id);
  return id;
}

// I modi di dire senza un'immagine pronta.
async function mancanti(env) {
  const pronte = new Set((await env.DB.prepare('SELECT DISTINCT modo FROM immagini WHERE nascosta = 0 AND tenute = 0').all()).results.map(r => r.modo));
  return [...(await leggi(env.BASE)).scene.keys()].filter(m => !pronte.has(m));
}

// A sorte, più spesso quelle con più voti.
export function scegli(righe, caso = Math.random) {
  if (!righe.length) return null;
  const peso = r => Math.max(0.25, 1 + 2 * (r.su - r.giu));
  let x = caso() * righe.reduce((s, r) => s + peso(r), 0);
  for (const r of righe) if ((x -= peso(r)) < 0) return r.id;
  return righe[righe.length - 1].id;
}

export default {
  async scheduled(evento, env) { await colma(env); },
  async fetch(req, env) {
    const via = new URL(req.url).pathname;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: {
      'access-control-allow-origin': ORIGINE, 'access-control-allow-methods': 'GET, POST',
      'access-control-allow-headers': 'content-type, x-chiave', 'access-control-max-age': '86400' } });
    try {
      if (req.method === 'GET' && via.startsWith('/i/')) {
        const v = await env.KV.get(via.slice(3), 'arrayBuffer');
        if (!v) return new Response('non trovata', { status: 404 });
        return immagine(req, env, v);
      }
      if (req.method === 'GET' && via === '/mancano') return rispondi({ mancano: await mancanti(env) });
      // /carica non guarda l'origine (lo script di Tampermonkey non è il sito): vale la chiave o il biglietto
      if (req.method === 'POST' && via === '/carica') {
        const id = await carica(env, new URL(req.url).searchParams, await req.arrayBuffer(), req.headers.get('x-chiave'));
        return id ? rispondi({ id }) : rispondi({ errore: 'non ammesso' }, 403);
      }
      if (req.method !== 'POST' || req.headers.get('origin') !== ORIGINE) return rispondi({ errore: 'non ammesso' }, 403);
      const corpo = await req.text();
      if (corpo.length > 30000) return rispondi({ errore: 'richiesta non valida' }, 400);
      const dati = JSON.parse(corpo);
      if (via === '/scegli') {
        const modo = String(dati.modo || '');
        if (!(await leggi(env.BASE)).scene.has(modo)) return rispondi({ errore: 'richiesta non valida' }, 400);
        const no = new Set(Array.isArray(dati.no) ? dati.no : []), viste = new Set(Array.isArray(dati.viste) ? dati.viste : []);
        const tutte = async () => (await env.DB.prepare('SELECT id, su, giu, viste FROM immagini WHERE modo = ?1 AND nascosta = 0 ORDER BY quando DESC').bind(modo).all()).results.filter(r => !no.has(r.id));
        // una già disegnata che questo telefono non ha mai mostrato (per esempio dopo una risposta sbagliata) si usa prima
        if (dati.nuova !== true) {
          const pronta = (await tutte()).find(r => !r.viste && !viste.has(r.id));
          if (pronta) return rispondi({ id: pronta.id });
        }
        const id = await nuovoDisegno(req, env, modo);
        if (id) return rispondi({ id });
        // finiti i disegni di oggi: solo una che questa persona non ha mai visto, se no nessuna
        const scelta = scegli((await tutte()).filter(r => !viste.has(r.id)));
        return rispondi(scelta ? { id: scelta, finite: true } : { finite: true });
      }
      if (via === '/tieni') {
        await env.DB.prepare('UPDATE immagini SET tenute = 1 WHERE id = ?1').bind(String(dati.id || '')).run();
        return rispondi({ ok: true });
      }
      if (via === '/voto') {
        const id = String(dati.id || ''), v = dati.v === 1 ? 1 : dati.v === -1 ? -1 : 0;
        if (!v || !(await env.DB.prepare('SELECT 1 FROM immagini WHERE id = ?1').bind(id).first())) return rispondi({ errore: 'richiesta non valida' }, 400);
        // un voto per indirizzo e immagine
        const chi = await impronta(id + (req.headers.get('cf-connecting-ip') || ''));
        await env.DB.prepare('INSERT INTO voti (id, chi, v) VALUES (?1, ?2, ?3) ON CONFLICT(id, chi) DO UPDATE SET v = ?3').bind(id, chi, v).run();
        const r = await env.DB.prepare('UPDATE immagini SET su = (SELECT COUNT(*) FROM voti WHERE id = ?1 AND v = 1), giu = (SELECT COUNT(*) FROM voti WHERE id = ?1 AND v = -1) WHERE id = ?1 RETURNING su, giu').bind(id).first();
        if (r.giu - r.su >= 2) await cancella(env, id);
        return rispondi({ ok: true });
      }
      return rispondi({ errore: 'non ammesso' }, 404);
    } catch (e) {
      console.error(e && e.stack || e);
      return rispondi({ errore: 'immagine non disponibile' }, 502);
    }
  }
};
