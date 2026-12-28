// Il server finto per le prove: esegue il codice vero di ../worker/worker.js (classifica, conto, giudizio)
// con un database vuoto in memoria al posto di D1. Google, ElevenLabs e Gemini rispondono per finta.
import { DatabaseSync } from 'node:sqlite';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';

// worker.js importa «cloudflare:workers», che fuori da Cloudflare non c'è
register('data:text/javascript,' + encodeURIComponent(`export function resolve(s, c, next) {
  return s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class WorkerEntrypoint {}', shortCircuit: true } : next(s, c);
}`));

const qui = f => new URL('../' + f, import.meta.url);
const BASE = 'https://sito.prova/';
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } });

export async function server() {
  // che cosa «sente» e come «giudica»: la prova li cambia quando vuole
  const finto = { sentito: 'vuol dire una cosa', verdetto: { giusto: true, vicino: false, motivo: 'Risposta di prova.' } };
  globalThis.fetch = async url => { // il Worker da qui non raggiunge niente di vero
    url = String(url);
    if (url.startsWith(BASE)) return new Response(readFileSync(qui(url.slice(BASE.length)), 'utf8'));
    if (url.startsWith('https://oauth2.googleapis.com/tokeninfo')) {
      const token = new URL(url).searchParams.get('id_token');
      const dati = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
      return json({ sub: dati.sub, aud: '133652854927-9c5g9c8chspgk5r9nip0ou897n8d2f9u.apps.googleusercontent.com', iss: 'accounts.google.com', exp: dati.exp });
    }
    if (url.startsWith('https://api.elevenlabs.io/')) return json({ text: finto.sentito });
    if (url.startsWith('https://generativelanguage.googleapis.com/'))
      return json({ candidates: [{ content: { parts: [{ text: JSON.stringify(finto.verdetto) }] } }] });
    throw new Error('prova: richiesta non prevista ' + url);
  };

  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(qui('worker/schema.sql'), 'utf8'));
  const prepara = (testo, valori = []) => ({
    bind: (...v) => prepara(testo, v),
    first: async () => sql.prepare(testo).get(...valori) ?? null,
    all: async () => ({ results: sql.prepare(testo).all(...valori) }),
    run: async () => sql.prepare(testo).run(...valori),
  });
  const DB = { prepare: prepara, batch: async lavori => { for (const l of lavori) await l.run(); } };
  const env = { DB, BASE, ELEVEN_KEY: 'finta', GEMINI_KEY_FREE1: 'finta', AI: { run: async () => ({ response: finto.verdetto }) } };
  const worker = (await import(qui('worker/worker.js'))).default;
  return { finto, sql, rispondi: req => worker.fetch(req, env) };
}
