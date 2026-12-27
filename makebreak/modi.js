// Modi di dire del gioco: una parola per blocco ("l'ora" conta come una parola).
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
  // Altri ordini che un italiano direbbe davvero (con le stesse parole). Solo quelli sicuri.
  const VARIANTI = {
    'avere le idee chiare': ['avere chiare le idee'],
    'avere le mani legate': ['avere legate le mani'],
    'andare a gonfie vele': ['andare a vele gonfie'],
    'essere tra l\u2019incudine e il martello': ['essere tra il martello e l\u2019incudine'],
    'piove sul bagnato': ['sul bagnato piove']
  };
  const giusta = (modo, parole) => { const frase = modo.join(' '), t = parole.join(' '); return t === frase || (VARIANTI[frase] || []).includes(t); };

  // La frase detta a voce: in che ordine sono state dette le parole della carta? Restituisce i posti (come i tocchi),
  // la frase giusta se è stata detta per intero anche con altre parole attorno, o null se non si capisce.
  const CIFRE = { 1: 'uno', 2: 'due', 3: 'tre', 4: 'quattro', 7: 'sette' };
  const ESITAZIONI = /^(e+h+m*|m+h*m*|uh+m*|u+m+|a+h+|beh)$/;
  const pezzi = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[0-9]+/g, n => CIFRE[n] || n).split(/[^a-z0-9]+/).filter(x => x && !ESITAZIONI.test(x));
  function ordine(modo, parole, testo) {
    const detto = pezzi(testo), carta = parole.map(pezzi), qui = (w, i) => w.every((x, j) => detto[i + j] === x);
    const posti = frase => { // i posti sulla carta di una frase scritta con le parole della carta
      const usati = [];
      frase.forEach(w => usati.push(parole.findIndex((p, i) => p === w && !usati.includes(i))));
      return usati.includes(-1) ? null : usati;
    };
    const tutta = [modo.join(' '), ...(VARIANTI[modo.join(' ')] || [])];
    for (const f of tutta) {
      const w = pezzi(f);
      if (detto.some((_, i) => qui(w, i))) return posti(f.split(' '));
    }
    const piene = carta.map((w, i) => w.length ? i : -1).filter(i => i >= 0);
    const cerca = (i, usati) => {
      if (usati.length === piene.length) return i === detto.length ? usati : null;
      for (const p of piene) {
        if (usati.includes(p) || !qui(carta[p], i)) continue;
        const r = cerca(i + carta[p].length, usati.concat(p));
        if (r) return r;
      }
      return null;
    };
    return cerca(0, []);
  }

  const api = { MODI, VARIANTI, giusta, ordine };
  if (typeof module !== 'undefined') module.exports = api; else root.MODI = api;
})(typeof window !== 'undefined' ? window : globalThis);
