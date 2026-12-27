// Accesso facoltativo con Google: studio, partite e scelte passano da un apparecchio all'altro.
// Senza accesso non parte niente. L'unione dei dati è in unisci.js; il server è worker/conto.js.
// CONTO.avvia({ raccogli, applica, lascia }) -> { salva(), mostra() }
(function (root) {
  const SERVER = 'https://makebreak.qfortuna-quiz.workers.dev/conto';
  const CLIENT = '133652854927-9c5g9c8chspgk5r9nip0ou897n8d2f9u.apps.googleusercontent.com';
  const K = 'mb-sessione', K_MAIL = 'mb-mail';
  const leggi = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const scrivi = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} };

  function avvia(app) {
    const dove = document.getElementById('conto');
    let timer = 0, inVolo = null, ancora = false, primo = false, stato = '';
    const manda = async corpo => {
      const r = await fetch(SERVER, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(j.errore || r.status), { status: r.status });
      return j;
    };
    function sincronizza() {
      const sessione = leggi(K);
      if (!sessione) return Promise.resolve();
      if (inVolo) { ancora = true; return inVolo; } // qualcosa è cambiato mentre si salvava: si ripete dopo
      const { id, dati } = app.raccogli();
      inVolo = manda({ azione: 'salva', sessione, id, dati })
        .then(j => {
          if (leggi(K) !== sessione) return; // nel frattempo si è usciti
          const p = primo; primo = false;
          app.applica(j, p); stato = 'Salvato.';
        })
        .catch(e => {
          if (e.status === 401) { scrivi(K, ''); stato = 'La sessione \u00e8 scaduta: entra di nuovo.'; disegna(); app.accesso(); }
          else stato = 'Non salvato: controlla la rete. Riprovo pi\u00f9 tardi.';
        })
        .then(() => {
          inVolo = null; scriviStato();
          if (ancora) { ancora = false; salva(); }
        });
      return inVolo;
    }
    function salva() { clearTimeout(timer); if (leggi(K)) timer = setTimeout(sincronizza, 2000); }

    const nodo = (tag, classe, testo) => { const e = document.createElement(tag); e.className = classe; if (testo !== undefined) e.textContent = testo; return e; };
    const scriviStato = () => { const e = dove.querySelector('.stato'); if (e) e.textContent = stato; };
    let google = null;
    const caricaGoogle = () => google || (google = new Promise((si, no) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => {
        root.google.accounts.id.initialize({ client_id: CLIENT, callback: entra });
        si();
      };
      s.onerror = () => { google = null; s.remove(); no(); };
      document.head.appendChild(s);
    }));
    function entra(resp) {
      stato = 'Entro\u2026'; scriviStato();
      manda({ azione: 'entra', idToken: resp.credential }).then(j => {
        let mail = '';
        try { mail = JSON.parse(atob(resp.credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email || ''; } catch (e) {}
        scrivi(K, j.sessione); scrivi(K_MAIL, mail); // l'indirizzo resta solo su questo apparecchio
        stato = 'Salvo\u2026'; primo = true; disegna(); app.accesso();
        return sincronizza();
      }).catch(e => { stato = e.status ? e.message : 'Accesso non riuscito: controlla la rete.'; scriviStato(); });
    }
    function esci() {
      const sessione = leggi(K);
      clearTimeout(timer);
      scrivi(K, ''); scrivi(K_MAIL, '');
      manda({ azione: 'esci', sessione }).catch(() => {});
      app.lascia();
      stato = ''; disegna();
    }
    // il pulsante «Accedi con Google» dentro un elemento qualsiasi
    function pulsante(posto) {
      caricaGoogle().then(() => {
        if (posto.isConnected) root.google.accounts.id.renderButton(posto, { theme: 'filled_blue', size: 'large', text: 'signin_with', locale: 'it' });
      }).catch(() => { stato = 'Non riesco a caricare Google: controlla la rete.'; scriviStato(); posto.textContent = stato; });
    }
    function disegna() {
      const dentro = !!leggi(K);
      const titolo = nodo('h2', '', 'Il tuo account');
      const riga = nodo('div', 'stato dim', stato);
      if (dentro) {
        const b = nodo('button', 'esci', 'Esci'); b.type = 'button'; b.addEventListener('click', esci);
        dove.replaceChildren(titolo, nodo('div', 'dim', 'Sei entrato' + (leggi(K_MAIL) ? ' come ' + leggi(K_MAIL) : '') +
          '. Studio e statistiche ti seguono: entra con lo stesso account sull\u2019altro apparecchio.'), b, riga);
        return;
      }
      const posto = nodo('div', 'google');
      dove.replaceChildren(titolo, nodo('div', 'dim', 'Entra con Google per salvare studio e statistiche e ritrovarli su un altro apparecchio. Senza accesso restano solo qui.'), posto, riga);
      pulsante(posto);
    }
    // chiudendo o tornando sull'app: si manda e si riceve
    document.addEventListener('visibilitychange', () => { clearTimeout(timer); sincronizza(); });
    window.addEventListener('online', sincronizza);
    sincronizza();
    return { salva, pulsante, sessione: () => leggi(K), mostra: () => { disegna(); sincronizza(); } };
  }
  root.CONTO = { avvia };
})(window);
