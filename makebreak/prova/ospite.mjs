// L'ospite di prova: apre il gioco in un browser nascosto, già entrato con un account finto.
// Niente arriva ai server veri: classifica, conto e voce vanno a server.mjs, il resto è bloccato.
// Uso:  node makebreak/prova/ospite.mjs            i file di questa cartella
//       node makebreak/prova/ospite.mjs --online   la versione pubblicata (stesso server finto)
// Nelle altre prove:  const { page, finto, sql, chiudi } = await apri();
import { createRequire } from 'node:module';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { server } from './server.mjs';

const require = createRequire(import.meta.url);
const APP = 'https://qfortuna.github.io/apps/makebreak/';
const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
export const NOME = 'Ospite';

// Al posto del pulsante di Google: un pulsante che entra con un account inventato.
const GOOGLE_FINTO = `(() => { let entra;
  const b64 = o => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\\+/g, '-').replace(/\\//g, '_');
  window.google = { accounts: { id: {
    initialize: o => { entra = o.callback; },
    renderButton: posto => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ospite'; b.textContent = 'Entra come ospite di prova';
      b.onclick = () => entra({ credential: 'x.' + b64({ sub: 'ospite', email: 'ospite@prova.invalid', exp: Math.floor(Date.now() / 1000) + 3600 }) + '.x' });
      posto.replaceChildren(b); },
  } } };
})();`;

export async function apri({ online = false, entrato = true, viewport = { width: 390, height: 844 } } = {}) {
  const s = await server();
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const context = await browser.newContext({ viewport, hasTouch: true, serviceWorkers: 'block', permissions: ['microphone'] });
  const bloccate = [];
  await context.route('**/*', async route => {
    const r = route.request(), u = new URL(r.url());
    if (r.url().startsWith(APP)) {
      if (online) return route.continue();
      let f = new URL('../' + u.pathname.slice(new URL(APP).pathname.length), import.meta.url);
      if (existsSync(f) && statSync(f).isDirectory()) f = new URL('index.html', f);
      if (!existsSync(f)) return route.fulfill({ status: 404 });
      return route.fulfill({ body: readFileSync(f), contentType: TIPI[extname(fileURLToPath(f))] || 'application/octet-stream' });
    }
    if (u.host === 'makebreak.qfortuna-quiz.workers.dev') {
      const origin = 'https://qfortuna.github.io';
      const res = await s.rispondi(new Request(r.url(), { method: r.method(), headers: { ...r.headers(), origin }, body: r.postDataBuffer() ?? undefined }));
      return route.fulfill({ status: res.status, headers: { ...Object.fromEntries(res.headers), 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type' }, body: Buffer.from(await res.arrayBuffer()) });
    }
    // immagini: in prova non se ne disegnano
    if (u.host === 'makebreak-immagini.qfortuna-quiz.workers.dev')
      return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }, contentType: 'application/json', body: '{"finite":true}' });
    if (r.url().startsWith('https://accounts.google.com/gsi/client')) return route.fulfill({ contentType: 'text/javascript', body: GOOGLE_FINTO });
    bloccate.push(r.url());
    return route.abort();
  });
  const page = await context.newPage();
  const errori = [];
  page.on('pageerror', e => errori.push(e.message));
  await page.goto(APP, { waitUntil: 'load' });
  const chiudi = () => browser.close();
  if (entrato) {
    await page.locator('#ingranaggio, #tempo').first().waitFor({ state: 'attached' });
    await impostazioni(page);
    await page.locator('#conto button.ospite').click();
    await page.getByText('Salvato.').waitFor();
  }
  return { page, context, finto: s.finto, sql: s.sql, errori, bloccate, chiudi };
}

async function impostazioni(page) { await page.locator('#tempo').click(); await page.locator('#conto').waitFor(); }

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { page, sql, errori, chiudi } = await apri({ online: process.argv.includes('--online') });
  try {
    await page.locator('#nome').fill(NOME);
    await page.locator('#nome').blur();
    for (let i = 0; i < 50 && !sql.prepare('SELECT 1 FROM giocatori').get(); i++) await page.waitForTimeout(100);
    assert.equal(sql.prepare('SELECT nome FROM giocatori').get()?.nome, NOME, 'il nome non è arrivato in classifica');
    assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM conti').get().n, 1);
    assert.deepEqual(errori, []);
    const foto = process.argv.find(a => a.endsWith('.png'));
    if (foto) await page.screenshot({ path: foto });
    console.log('OK: ospite entrato, studio salvato, nome in classifica; ai server veri non è arrivato niente.');
  } finally { await chiudi(); }
}
