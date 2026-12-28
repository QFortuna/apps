// ==UserScript==
// @name         Make 'n' Break: картинка з ChatGPT у гру
// @namespace    https://qfortuna.github.io/apps/makebreak/
// @version      1.0
// @description  Кнопка на згенерованій картинці: надіслати оригінал у гру для вибраного виразу.
// @match        https://chatgpt.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @connect      makebreak-immagini.qfortuna-quiz.workers.dev
// @updateURL    https://qfortuna.github.io/apps/makebreak/mnb-chatgpt.user.js
// @downloadURL  https://qfortuna.github.io/apps/makebreak/mnb-chatgpt.user.js
// ==/UserScript==
// Скрипт нічого не пише в чат і нічого не генерує: лише надсилає картинку після твого натискання.
(() => {
  'use strict';
  const SERVER = 'https://makebreak-immagini.qfortuna-quiz.workers.dev';

  // Свій ключ скрипт створює сам і тримає в Tampermonkey. Сервер знає тільки його відбиток.
  let chiave = GM_getValue('chiave');
  if (!chiave) {
    chiave = [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join('');
    GM_setValue('chiave', chiave);
  }
  const impronta = async () => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(chiave)))]
    .map(x => x.toString(16).padStart(2, '0')).join('');

  const chiedi = o => new Promise((ok, no) => GM_xmlhttpRequest({ timeout: 60000, ...o, onload: ok, onerror: () => no(new Error('немає зв’язку')), ontimeout: () => no(new Error('сервер не відповів')) }));

  const el = (tag, style, text) => { const e = document.createElement(tag); e.style.cssText = style || ''; if (text) e.textContent = text; return e; };
  const PULSANTE = 'font:600 13px system-ui;background:#ffd54a;color:#222;border:0;border-radius:8px;padding:7px 10px;cursor:pointer;';

  let pannello = null;
  async function apri(img) {
    pannello?.remove();
    pannello = el('div', 'position:fixed;right:16px;bottom:90px;z-index:2147483647;width:300px;background:#222;color:#fff;border:1px solid #666;border-radius:12px;padding:12px;font:13px system-ui;display:flex;flex-direction:column;gap:8px;');
    const titolo = el('div', '', 'Для якого виразу ця картинка?');
    const campo = el('input', 'font:14px system-ui;padding:7px;border-radius:8px;border:0;background:#fff;color:#000;');
    campo.id = 'mnb-modo';
    campo.setAttribute('list', 'mnb-elenco');
    campo.placeholder = 'почни писати вираз';
    const elenco = el('datalist'); elenco.id = 'mnb-elenco';
    const invia = el('button', PULSANTE, 'Надіслати в гру');
    const chiudi = el('button', 'background:none;border:0;color:#bbb;cursor:pointer;', 'Закрити');
    const esito = el('div', 'word-break:break-all;', 'Завантажую список…');
    chiudi.onclick = () => pannello.remove();
    pannello.append(titolo, campo, elenco, invia, chiudi, esito);
    document.body.append(pannello);

    let mancano = [];
    try {
      mancano = JSON.parse((await chiedi({ method: 'GET', url: SERVER + '/mancano' })).responseText).mancano;
      for (const m of mancano) { const o = el('option'); o.value = m; elenco.append(o); }
      esito.textContent = 'Без картинки: ' + mancano.length;
    } catch (e) { esito.textContent = 'Список не завантажився: ' + e.message; }

    invia.onclick = async () => {
      const modo = campo.value.trim().replace(/'/g, '’');
      if (!mancano.includes(modo)) { esito.textContent = 'Вибери вираз зі списку.'; return; }
      invia.disabled = true; esito.textContent = 'Надсилаю…';
      try {
        const file = await (await fetch(img.src)).blob(); // оригінальний файл, не зменшений
        const r = await chiedi({ method: 'POST', url: SERVER + '/carica?' + new URLSearchParams({ modo, stile: 'ChatGPT' }), headers: { 'x-chiave': chiave }, data: file });
        if (r.status === 200) { esito.textContent = 'Додано: ' + modo; campo.value = ''; }
        else if (r.status === 403) {
          esito.textContent = 'Скрипт ще не підключений. Надішли Claude цей код: ';
          const codice = await impronta();
          const copia = el('button', PULSANTE, 'Копіювати код');
          copia.onclick = () => navigator.clipboard.writeText('MNB ' + codice);
          esito.append('MNB ' + codice, el('br'), copia);
        } else esito.textContent = 'Помилка ' + r.status;
      } catch (e) { esito.textContent = 'Не вийшло: ' + e.message; }
      invia.disabled = false;
    };
  }

  // Кнопка на кожній великій згенерованій картинці.
  setInterval(() => {
    for (const img of document.querySelectorAll('img')) {
      if (img.naturalWidth < 1000 || !img.parentElement || img.parentElement.querySelector(':scope > .mnb-invia')) continue;
      const b = el('button', PULSANTE + 'position:absolute;top:8px;left:8px;z-index:60;', 'У гру');
      b.className = 'mnb-invia';
      b.onclick = e => { e.preventDefault(); e.stopPropagation(); apri(img); };
      if (getComputedStyle(img.parentElement).position === 'static') img.parentElement.style.position = 'relative';
      img.parentElement.append(b);
    }
  }, 2000);
})();
