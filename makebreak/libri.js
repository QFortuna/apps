// «Nei libri»: la ricerca su Google Libri per ogni modo di dire. Nei libri il verbo è quasi sempre coniugato,
// quindi per ognuno ci sono le forme da cercare (una qualsiasi), o il pezzo che non cambia.
// Formato: modo di dire | forma | forma…
(function (root) {
  const TESTO = `
non vedere l'ora|non vedo l'ora|non vedeva l'ora|non vede l'ora
farcela|ce la faccio|ce l'ha fatta|ce la faceva|non ce la fa
dare una mano|dare una mano|dato una mano|dammi una mano|dava una mano
prendersela|se l'è presa|non te la prendere|se la prese|se la prende
fare finta di niente|finta di niente|finta di nulla
in bocca al lupo|in bocca al lupo
avere voglia di|avevo voglia di|ho voglia di|aveva voglia di
valere la pena|vale la pena|valeva la pena|ne è valsa la pena
meno male|meno male che
fare bella figura|fare bella figura|fatto bella figura|fare una bella figura
andarsene|se ne andò|se n'è andato|me ne vado|se ne andava
cavarsela|se la cava|se l'è cavata|cavarsela|se la cavava
mettercela tutta|ce la metto tutta|ce l'ha messa tutta|mettercela tutta
avercela con qualcuno|ce l'ha con me|ce l'aveva con|ce l'hai con me
non poterne più|non ne posso più|non ne poteva più
fare brutta figura|fare brutta figura|fatto una brutta figura|fare una brutta figura
tenerci|ci tengo molto|ci teneva molto|ci tiene tanto|ci tengo a
fregarsene|me ne frego|se ne frega|se ne fregava
sentirsela|non me la sento|non se la sentiva|te la senti
darsi da fare|darsi da fare|si dava da fare|diamoci da fare
in un batter d'occhio|in un batter d'occhio
ogni tanto|ogni tanto
una volta ogni morte di papa|a ogni morte di papa|ogni morte di papa
alla lunga|alla lunga però|alla lunga si
da un momento all'altro|da un momento all'altro
all'ultimo momento|all'ultimo momento
fare le ore piccole|le ore piccole
ammazzare il tempo|ammazzare il tempo|ingannare il tempo|ammazzava il tempo
fare in tempo|ho fatto in tempo|fece in tempo|non faccio in tempo
prendersela comoda|prendersela comoda|se la prende comoda|se la prese comoda
essere giù di morale|giù di morale
essere al settimo cielo|al settimo cielo
avere la luna storta|la luna storta
perdere la testa|perso la testa|perse la testa|perdere la testa
perdere le staffe|perso le staffe|perse le staffe|perdere le staffe
andare su tutte le furie|su tutte le furie
avere il cuore in gola|il cuore in gola
avere la pelle d'oca|la pelle d'oca
rompersi le scatole|mi sono rotto le scatole|non rompere le scatole|rompersi le scatole
restare a bocca aperta|a bocca aperta
prendere in giro|mi prendi in giro|preso in giro|prendeva in giro
acqua in bocca|acqua in bocca
vuotare il sacco|vuotare il sacco|vuotato il sacco|vuota il sacco
non avere peli sulla lingua|peli sulla lingua
parlare del più e del meno|del più e del meno
in parole povere|in parole povere
avere sulla punta della lingua|sulla punta della lingua
cambiare discorso|cambiare discorso|cambiò discorso|cambiamo discorso
parlare a vanvera|a vanvera
attaccare bottone|attaccare bottone|attaccato bottone|attacca bottone
essere in gamba|uno in gamba|una ragazza in gamba|è in gamba
fare il furbo|fare il furbo|fai il furbo|faceva il furbo
essere alla mano|molto alla mano|persona alla mano|tipo alla mano
essere un pezzo di pane|un pezzo di pane d'uomo|è un pezzo di pane|era un pezzo di pane
avere la testa tra le nuvole|la testa tra le nuvole|la testa fra le nuvole
avere la testa dura|la testa dura
essere una testa calda|una testa calda
essere un pesce fuor d'acqua|un pesce fuor d'acqua
essere in forma|sono in forma|era in forma|in gran forma
avere la faccia tosta|la faccia tosta
essere al verde|sono al verde|era al verde|rimasto al verde
costare un occhio della testa|un occhio della testa
arrivare a fine mese|arrivare a fine mese|arrivare alla fine del mese
avere le mani bucate|le mani bucate
avere il braccino corto|il braccino corto
fare un affare|ho fatto un affare|fatto un buon affare|fare un affare
a buon mercato|a buon mercato
pagare alla romana|alla romana|fare alla romana
sbarcare il lunario|sbarcare il lunario|sbarcava il lunario
mettere da parte|messo da parte|mettere da parte dei soldi|metteva da parte
rimboccarsi le maniche|rimboccarsi le maniche|si rimboccò le maniche|rimbocchiamoci le maniche
battere la fiacca|battere la fiacca|batte la fiacca|batteva la fiacca
farsi in quattro|farsi in quattro|si è fatto in quattro|si faceva in quattro
avere le mani in pasta|le mani in pasta
essere sotto pressione|sono sotto pressione|era sotto pressione
fare gavetta|fare la gavetta|fatto la gavetta|fatto gavetta
portare a termine|portare a termine|portato a termine|portò a termine
lavorare in nero|lavorare in nero|lavora in nero|lavorava in nero
staccare la spina|staccare la spina|staccato la spina
avere le carte in regola|le carte in regola
mettersi nei guai|si è messo nei guai|mettersi nei guai|si mise nei guai
piove sul bagnato|piove sul bagnato
essere in alto mare|in alto mare
essere nei pasticci|nei pasticci
toccare il fondo|toccato il fondo|toccare il fondo|tocca il fondo
essere tra l'incudine e il martello|tra l'incudine e il martello
cadere dalla padella nella brace|dalla padella nella brace|dalla padella alla brace
la goccia che fa traboccare il vaso|la goccia che fa traboccare il vaso|la goccia che ha fatto traboccare il vaso
andare a rotoli|andare a rotoli|andato a rotoli|andava a rotoli
non esserci verso|non c'è verso|non c'era verso
andare a gonfie vele|a gonfie vele
filare liscio|filato liscio|filava liscio|fila liscio
andare in porto|andare in porto|andato in porto
toccare ferro|toccare ferro|tocca ferro|toccò ferro
avere un colpo di fortuna|un colpo di fortuna
nascere con la camicia|nato con la camicia|nata con la camicia
cogliere la palla al balzo|la palla al balzo
prendere due piccioni con una fava|due piccioni con una fava
fare centro|ha fatto centro|fece centro|hai fatto centro
farla franca|farla franca|l'ha fatta franca|la fece franca
a occhio e croce|a occhio e croce
non capire un'acca|non capisco un'acca|non capiva un'acca|non ci capisco un'acca
cadere dalle nuvole|cadde dalle nuvole|cado dalle nuvole|cadere dalle nuvole
rendersi conto|si rese conto|mi rendo conto|rendersi conto
fare mente locale|fare mente locale|feci mente locale
mangiare la foglia|mangiato la foglia|mangiò la foglia|mangiare la foglia
prendere un granchio|preso un granchio|prendere un granchio
rompersi la testa|rompersi la testa|mi rompo la testa|si rompeva la testa
sapere a memoria|sapeva a memoria|so a memoria|sapere a memoria
avere le idee chiare|le idee chiare
andare d'accordo|andare d'accordo|vanno d'accordo|andavano d'accordo
voler bene|ti voglio bene|gli voleva bene|voler bene
rompere il ghiaccio|rompere il ghiaccio|rotto il ghiaccio|ruppe il ghiaccio
tirare il pacco|tirato il pacco|tirare il pacco|mi ha tirato un pacco
chiudere un occhio|chiudere un occhio|chiuso un occhio|chiudeva un occhio
metterci una pietra sopra|una pietra sopra
piantare in asso|piantato in asso|piantare in asso|piantò in asso
essere culo e camicia|culo e camicia
fare pace|fare pace|fatto pace|fecero pace
mettersi nei panni di qualcuno|nei miei panni|nei suoi panni|mettersi nei panni di
prendere per il naso|preso per il naso|prendere per il naso|prende per il naso
fare il doppio gioco|il doppio gioco
mettere i bastoni tra le ruote|i bastoni tra le ruote|i bastoni fra le ruote
voltare le spalle|voltato le spalle|voltò le spalle|voltare le spalle
dare buca|mi ha dato buca|dare buca|dato buca
cercare il pelo nell'uovo|il pelo nell'uovo
avere il coltello dalla parte del manico|il coltello dalla parte del manico
rendere pan per focaccia|pan per focaccia
fare orecchie da mercante|orecchie da mercante
lavarsene le mani|me ne lavo le mani|se ne lavò le mani|lavarsene le mani
prendere una decisione|prendere una decisione|preso una decisione|prese una decisione
dormirci sopra|dormirci sopra|dormici sopra|ci dormo sopra
fare di testa propria|di testa sua|di testa mia|di testa propria
cambiare idea|cambiato idea|cambiare idea|cambiò idea
tirarsi indietro|tirarsi indietro|si tirò indietro|mi tiro indietro
darci un taglio|dacci un taglio|darci un taglio|diamoci un taglio
gettare la spugna|gettare la spugna|gettato la spugna|gettò la spugna
tenere duro|tieni duro|tenere duro|tenne duro
fare un passo indietro|un passo indietro
prendere il toro per le corna|il toro per le corna
essere buono come il pane|buono come il pane|buona come il pane
avere l'acquolina in bocca|l'acquolina in bocca
avere una fame da lupi|una fame da lupi|una fame da lupo
fare la scarpetta|fare la scarpetta|fatto la scarpetta|faceva la scarpetta
essere pieno come un uovo|pieno come un uovo|piena come un uovo
non è pane per i miei denti|pane per i miei denti|pane per i suoi denti
tutto fa brodo|tutto fa brodo
alla frutta|siamo alla frutta|ormai alla frutta|arrivati alla frutta
la ciliegina sulla torta|la ciliegina sulla torta
dire pane al pane|pane al pane
avere le mani legate|le mani legate
alzare il gomito|alzare il gomito|alzato il gomito|alzava il gomito
essere tutto orecchi|sono tutto orecchi|era tutto orecchi|tutta orecchi
costare caro|costare caro|costato caro|costò caro
avere fegato|avere fegato|ha fegato|aveva fegato
stare con le mani in mano|con le mani in mano
mettere il naso|mettere il naso|ficcare il naso|metteva il naso
a quattr'occhi|a quattr'occhi
in carne e ossa|in carne e ossa|in carne ed ossa
avere occhio|avere occhio per|ha occhio per|aveva occhio per
in quattro gatti|in quattro gatti|quattro gatti
avere una febbre da cavallo|febbre da cavallo
fare la parte del leone|la parte del leone
sputare il rospo|sputare il rospo|sputa il rospo|sputato il rospo
avere un cervello di gallina|cervello di gallina
essere sano come un pesce|sano come un pesce|sana come un pesce
a passo di lumaca|a passo di lumaca
piangere lacrime di coccodrillo|lacrime di coccodrillo
solo come un cane|solo come un cane|sola come un cane
menare il can per l'aia|il can per l'aia
dormire come un ghiro|come un ghiro
non chiudere occhio|non ho chiuso occhio|non chiuse occhio|senza chiudere occhio
fare un pisolino|un pisolino
schiacciare un sonnellino|schiacciare un sonnellino|schiacciato un sonnellino|schiacciare un pisolino
piovere a catinelle|a catinelle
un freddo cane|un freddo cane
fare due passi|fare due passi|fatto due passi|facciamo due passi
fare un salto|faccio un salto da|fare un salto a|ho fatto un salto
a due passi|a due passi da
in capo al mondo|in capo al mondo
un sacco di|un sacco di
a bizzeffe|a bizzeffe
per filo e per segno|per filo e per segno
a più non posso|a più non posso
alla buona|alla buona
a caso|così a caso|parole a caso
per un pelo|per un pelo
fuori mano|un po' fuori mano|troppo fuori mano
di punto in bianco|di punto in bianco
in fretta e furia|in fretta e furia
avere la coda di paglia|la coda di paglia
fare il passo più lungo della gamba|il passo più lungo della gamba
piangersi addosso|piangersi addosso|si piange addosso|piangeva addosso
salvare capra e cavoli|capra e cavoli
tirare l'acqua al proprio mulino|acqua al proprio mulino|acqua al suo mulino
cavalcare l'onda|cavalcare l'onda|cavalcato l'onda|cavalca l'onda
essere agli sgoccioli|agli sgoccioli
darsi la zappa sui piedi|la zappa sui piedi
scoprire l'acqua calda|scoperto l'acqua calda|scoprire l'acqua calda|la scoperta dell'acqua calda
avere uno scheletro nell'armadio|scheletro nell'armadio|scheletri nell'armadio
`;
  const FORME = {};
  TESTO.trim().split('\n').forEach(r => { const [modo, ...forme] = r.split('|'); FORME[modo.replace(/'/g, '\u2019')] = forme; });
  // udm=36 è la ricerca nei libri; lr e hl la tengono in italiano
  const indirizzo = frase => 'https://www.google.com/search?udm=36&lr=lang_it&hl=it&q=' +
    encodeURIComponent((FORME[frase] || [frase]).map(f => '"' + f + '"').join(' OR '));
  const api = { FORME, indirizzo };
  if (typeof module !== 'undefined') module.exports = api; else root.LIBRI = api;
})(typeof window !== 'undefined' ? window : globalThis);
