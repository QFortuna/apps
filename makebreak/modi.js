// Modi di dire scritti sui blocchi: una parola per blocco ("l'ora" conta come una parola).
// 200 in 20 passi da 10, dai più utili ai meno urgenti.
(function (root) {
  const MODI = `
non vedere l'ora; farcela; dare una mano; prendersela; fare finta di niente; in bocca al lupo; avere voglia di; valere la pena; meno male; fare bella figura
andarsene; cavarsela; mettercela tutta; avercela con qualcuno; non poterne più; fare brutta figura; tenerci; fregarsene; sentirsela; darsi da fare
in un batter d'occhio; ogni tanto; una volta ogni morte di papa; alla lunga; da un momento all'altro; all'ultimo momento; fare le ore piccole; ammazzare il tempo; fare in tempo; prendersela comoda
essere giù di morale; essere al settimo cielo; avere la luna storta; perdere la testa; perdere le staffe; andare su tutte le furie; avere il cuore in gola; avere la pelle d'oca; rompersi le scatole; restare a bocca aperta
prendere in giro; acqua in bocca; vuotare il sacco; non avere peli sulla lingua; parlare del più e del meno; in parole povere; avere sulla punta della lingua; cambiare discorso; parlare a vanvera; attaccare bottone
essere in gamba; fare il furbo; essere alla mano; essere un pezzo di pane; avere la testa tra le nuvole; avere la testa dura; essere una testa calda; essere un pesce fuor d'acqua; essere in forma; avere la faccia tosta
essere al verde; costare un occhio della testa; arrivare a fine mese; avere le mani bucate; avere il braccino corto; fare un affare; a buon mercato; pagare alla romana; sbarcare il lunario; mettere da parte
rimboccarsi le maniche; battere la fiacca; farsi in quattro; avere le mani in pasta; essere sotto pressione; fare gavetta; portare a termine; lavorare in nero; staccare la spina; avere le carte in regola
mettersi nei guai; piove sul bagnato; essere in alto mare; essere nei pasticci; toccare il fondo; essere tra l'incudine e il martello; cadere dalla padella nella brace; la goccia che fa traboccare il vaso; andare a rotoli; non esserci verso
andare a gonfie vele; filare liscio; andare in porto; toccare ferro; avere un colpo di fortuna; nascere con la camicia; cogliere la palla al balzo; prendere due piccioni con una fava; fare centro; farla franca
a occhio e croce; non capire un'acca; cadere dalle nuvole; rendersi conto; fare mente locale; mangiare la foglia; prendere un granchio; rompersi la testa; sapere a memoria; avere le idee chiare
andare d'accordo; voler bene; rompere il ghiaccio; tirare il pacco; chiudere un occhio; metterci una pietra sopra; piantare in asso; essere culo e camicia; fare pace; mettersi nei panni di qualcuno
prendere per il naso; fare il doppio gioco; mettere i bastoni tra le ruote; voltare le spalle; dare buca; cercare il pelo nell'uovo; avere il coltello dalla parte del manico; rendere pan per focaccia; fare orecchie da mercante; lavarsene le mani
prendere una decisione; dormirci sopra; fare di testa propria; cambiare idea; tirarsi indietro; darci un taglio; gettare la spugna; tenere duro; fare un passo indietro; prendere il toro per le corna
essere buono come il pane; avere l'acquolina in bocca; avere una fame da lupi; fare la scarpetta; essere pieno come un uovo; non è pane per i miei denti; tutto fa brodo; alla frutta; la ciliegina sulla torta; dire pane al pane
avere le mani legate; alzare il gomito; essere tutto orecchi; costare caro; avere fegato; stare con le mani in mano; mettere il naso; a quattr'occhi; in carne e ossa; avere occhio
in quattro gatti; avere una febbre da cavallo; fare la parte del leone; sputare il rospo; avere un cervello di gallina; essere sano come un pesce; a passo di lumaca; piangere lacrime di coccodrillo; solo come un cane; menare il can per l'aia
dormire come un ghiro; non chiudere occhio; fare un pisolino; schiacciare un sonnellino; piovere a catinelle; un freddo cane; fare due passi; fare un salto; a due passi; in capo al mondo
un sacco di; a bizzeffe; per filo e per segno; a più non posso; alla buona; a caso; per un pelo; fuori mano; di punto in bianco; in fretta e furia
avere la coda di paglia; fare il passo più lungo della gamba; piangersi addosso; salvare capra e cavoli; tirare l'acqua al proprio mulino; cavalcare l'onda; essere agli sgoccioli; darsi la zappa sui piedi; scoprire l'acqua calda; avere uno scheletro nell'armadio
`.trim().split(/[;\n]/).map(t => t.trim().replace(/'/g, '\u2019').split(' '));
  // Per ogni carta tante parole quanti sono i blocchi: un modo di dire della lunghezza giusta oppure,
  // se non ce n'è (per 8 blocchi mai), due insieme. In un giro nessun modo di dire si ripete.
  function distribuisci(blocchi) {
    const liberi = MODI.slice();
    for (let i = liberi.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [liberi[i], liberi[j]] = [liberi[j], liberi[i]]; }
    const prendi = n => { const i = liberi.findIndex(m => m.length === n); return i < 0 ? null : liberi.splice(i, 1)[0]; };
    return blocchi.map(n => {
      const uno = prendi(n);
      if (uno) return uno;
      for (let i = 0; i < liberi.length; i++) {
        const a = liberi[i];
        if (a.length >= n) continue;
        const j = liberi.findIndex(b => b !== a && b.length === n - a.length);
        if (j < 0) continue;
        const b = liberi[j];
        liberi.splice(liberi.indexOf(b), 1); liberi.splice(liberi.indexOf(a), 1);
        return a.concat(b);
      }
      return [];
    });
  }

  const api = { MODI, distribuisci };
  if (typeof module !== 'undefined') module.exports = api; else root.MODI = api;
})(typeof window !== 'undefined' ? window : globalThis);
