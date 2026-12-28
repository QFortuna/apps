# Ospite di prova

Per provare il gioco come chi è entrato con Google, senza toccare gli account e la classifica veri.

```
node makebreak/prova/ospite.mjs            # i file di questa cartella
node makebreak/prova/ospite.mjs --online   # la versione pubblicata
```

Serve Node 22 e Playwright. Il browser è nascosto e ha un server finto: il codice vero di `worker/` con un database
vuoto in memoria, Google, voce e giudice finti, immagini spente. Tutto il resto è bloccato. Alla fine sparisce tutto.

Non prova: l'accesso vero con Google, la qualità di trascrizione e giudizio, il Worker e il database su Cloudflare.
