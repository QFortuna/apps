// Spiegazione dettagliata di ogni modo di dire, una riga ciascuno:
// modo di dire | spiegazione | esempio | esempio
// La legge la carta (pulsante «Spiegazione») e la legge il Worker per giudicare le risposte a voce.
(function (root) {
  const TESTO = `
non vedere l'ora | Aspetti qualcosa di bello con tanta impazienza: il tempo ti sembra troppo lento. Spesso è seguito da «di» o «che». | Non vedo l'ora di andare in vacanza. | Non vedo l'ora che arrivi sabato.
farcela | Riuscire a fare qualcosa che non è facile, o arrivare in tempo. Si coniuga: ce la faccio, ce l'ho fatta. | È tardi, ma se corriamo ce la facciamo. | Dopo tre tentativi ce l'ho fatta a superare l'esame.
dare una mano | Aiutare qualcuno, di solito in una cosa pratica. | Mi dai una mano con le valigie? | Il mio vicino mi ha dato una mano a montare l'armadio.
prendersela | Offendersi o arrabbiarsi per qualcosa, spesso per poco. «Prendersela con qualcuno» è dare la colpa a lui. | Era uno scherzo, non te la prendere! | Se l'è presa perché non l'hanno invitato.
fare finta di niente | Comportarti come se non avessi visto, sentito o capito, per evitare un problema o un imbarazzo. | Mi ha visto, ma ha fatto finta di niente. | Ho sbagliato il suo nome e lui ha fatto finta di niente.
in bocca al lupo | È l'augurio di buona fortuna prima di un esame, un colloquio o una prova. Si risponde «crepi!» o «viva il lupo!». | Domani hai il colloquio? In bocca al lupo! | In bocca al lupo per l'esame! Crepi!
avere voglia di | Desiderare di fare o di avere qualcosa in questo momento. | Ho voglia di un gelato. | Stasera non ho voglia di uscire.
valere la pena | Qualcosa merita la fatica, il tempo o i soldi che costa. | La salita è lunga, ma ne vale la pena. | Non vale la pena arrabbiarsi per così poco.
meno male | Si dice con sollievo: per fortuna è andata bene, o non è andata peggio. | Meno male che hai portato l'ombrello! | Il treno è in ritardo: meno male, così non lo perdo.
fare bella figura | Dare agli altri una buona impressione di te. | Con quel vestito farai bella figura. | Ha portato dei fiori per fare bella figura.
andarsene | Lasciare un posto, andare via. Si coniuga: me ne vado, te ne vai, se n'è andato. | Sono stanco, me ne vado a casa. | Se n'è andato senza salutare.
cavarsela | Riuscire a superare una difficoltà, o sapersi arrangiare abbastanza bene. | Con l'italiano me la cavo. | È stato un brutto incidente, ma se l'è cavata con un graffio.
mettercela tutta | Usare tutte le tue forze e il tuo impegno per riuscire. | Ce l'ho messa tutta, ma non ho vinto. | Se ce la metti tutta, puoi farcela.
avercela con qualcuno | Essere arrabbiato con una persona, spesso da un po' di tempo. | Perché non mi parli? Ce l'hai con me? | Ce l'ha con suo fratello per una vecchia storia.
non poterne più | Non riuscire più a sopportare una situazione o una persona: sei al limite. | Non ne posso più di questo rumore! | Dopo dieci ore di lavoro non ne potevo più.
fare brutta figura | Dare una cattiva impressione, fare qualcosa di cui poi ti vergogni. | Sono arrivato a mani vuote e ho fatto brutta figura. | Non voglio fare brutta figura davanti ai tuoi genitori.
tenerci | Dare molta importanza a qualcosa o a qualcuno. | Vieni alla mia festa, ci tengo! | Ci tiene molto alla sua bicicletta.
fregarsene | Non dare nessuna importanza a qualcosa. È molto informale e può sembrare maleducato. | Se ne frega di quello che dice la gente. | Me ne frego del calcio.
sentirsela | Avere il coraggio, la forza o la voglia di fare qualcosa. Spesso si usa con «non». | Non me la sento di guidare di notte. | Te la senti di parlare in pubblico?
darsi da fare | Muoversi e impegnarsi per ottenere un risultato, senza aspettare. | Se cerchi lavoro, devi darti da fare. | Ci siamo dati da fare e la casa è pronta.
in un batter d'occhio | In un tempo brevissimo, quasi subito. L'immagine è il tempo di chiudere e aprire gli occhi. | Ha finito i compiti in un batter d'occhio. | I biglietti sono finiti in un batter d'occhio.
ogni tanto | Qualche volta, non spesso e non con regolarità. | Ogni tanto vado al cinema da solo. | Chiamami ogni tanto!
una volta ogni morte di papa | Rarissimamente: un Papa di solito resta in carica molti anni. | Mi telefona una volta ogni morte di papa. | Lui cucina una volta ogni morte di papa.
alla lunga | Dopo molto tempo, quando una cosa continua. | Alla lunga questo lavoro stanca. | Studiare un po' ogni giorno alla lunga funziona.
da un momento all'altro | Può succedere subito, in qualsiasi istante; oppure succede all'improvviso. | Il treno può arrivare da un momento all'altro. | Da un momento all'altro ha cambiato idea.
all'ultimo momento | Proprio alla fine, quando non c'è quasi più tempo. | Studia sempre all'ultimo momento. | Ha annullato la cena all'ultimo momento.
fare le ore piccole | Andare a dormire molto tardi: le ore «piccole» sono l'una, le due, le tre. | Sabato abbiamo fatto le ore piccole. | Se faccio le ore piccole, domani sono uno straccio.
ammazzare il tempo | Fare qualcosa, anche inutile, solo per far passare il tempo mentre aspetti o ti annoi. | Faccio le parole crociate per ammazzare il tempo. | In aeroporto ho ammazzato il tempo guardando le vetrine.
fare in tempo | Riuscire a fare qualcosa prima che sia troppo tardi. | Se usciamo ora, facciamo in tempo a prendere il treno. | Non ho fatto in tempo a salutarlo.
prendersela comoda | Fare le cose con calma, senza fretta, a volte troppo lentamente. | Siamo in ritardo e tu te la prendi comoda! | La domenica me la prendo comoda.
essere giù di morale | Essere triste, scoraggiato, senza energia. | Da quando ha perso il lavoro è giù di morale. | Sei giù di morale? Usciamo un po'.
essere al settimo cielo | Essere felicissimo. L'immagine viene dai cieli dell'astronomia antica: il settimo è altissimo. | Ha avuto il posto ed è al settimo cielo. | Quando è nata la bambina eravamo al settimo cielo.
avere la luna storta | Essere di cattivo umore senza un motivo chiaro. | Oggi ha la luna storta, meglio non parlargli. | Scusami, stamattina avevo la luna storta.
perdere la testa | Non ragionare più, per rabbia o paura; oppure innamorarsi follemente. | Nel traffico ha perso la testa e ha cominciato a urlare. | Ha perso la testa per una ragazza di Napoli.
perdere le staffe | Perdere il controllo e arrabbiarsi. Le staffe sono dove il cavaliere appoggia i piedi: senza, perde l'equilibrio. | È una persona calma, ma ieri ha perso le staffe. | Non perdere le staffe per una sciocchezza.
andare su tutte le furie | Arrabbiarsi moltissimo, di colpo. | Quando ha visto la macchina graffiata è andato su tutte le furie. | Il capo va su tutte le furie se arrivi tardi.
avere il cuore in gola | Essere molto spaventato, agitato o senza fiato: il cuore batte forte. | Ho aspettato il risultato con il cuore in gola. | Ho corso per le scale e sono arrivato con il cuore in gola.
avere la pelle d'oca | Avere la pelle con tanti puntini per freddo, paura o forte emozione. | Fa freddo, ho la pelle d'oca. | Quella canzone mi fa venire la pelle d'oca.
rompersi le scatole | Annoiarsi o essere molto infastidito da qualcosa. È informale. | Mi sono rotto le scatole di aspettare. | A questa riunione ci si rompe le scatole.
restare a bocca aperta | Restare molto stupito, senza parole. | Quando ho visto il prezzo sono restato a bocca aperta. | Il mago ha lasciato tutti e il bambino è restato a bocca aperta.
prendere in giro | Scherzare su qualcuno, ridere di lui; a volte anche ingannarlo. | I compagni lo prendono in giro per gli occhiali. | Davvero hai vinto? Non mi prendere in giro!
acqua in bocca | È un invito a mantenere il segreto: non dire niente a nessuno. Con l'acqua in bocca non puoi parlare. | È una sorpresa per Marco: acqua in bocca! | Te lo dico, ma mi raccomando, acqua in bocca.
vuotare il sacco | Confessare, raccontare tutto quello che sai e che tenevi nascosto. | Dopo due ore il ladro ha vuotato il sacco. | Dai, vuota il sacco: chi ti ha chiamato?
non avere peli sulla lingua | Dire quello che pensi in modo diretto, senza paura di offendere. | Mia nonna non ha peli sulla lingua. | Non ha peli sulla lingua e l'ha detto anche al direttore.
parlare del più e del meno | Chiacchierare di cose poco importanti, di un po' di tutto. | Abbiamo preso un caffè parlando del più e del meno. | In treno ho parlato del più e del meno con un signore.
in parole povere | Detto in modo semplice e chiaro, andando al sodo. | In parole povere, non abbiamo più soldi. | Il contratto è lungo: in parole povere, paghi tu.
avere sulla punta della lingua | Sapere una parola o un nome ma non riuscire a ricordarlo in quel momento. | Come si chiama quell'attore? Ce l'ho sulla punta della lingua. | Aveva il titolo sulla punta della lingua.
cambiare discorso | Passare a un altro argomento, spesso per evitare una domanda scomoda. | Quando parlo di soldi, lui cambia discorso. | Lasciamo stare, cambiamo discorso.
parlare a vanvera | Parlare senza riflettere, dire cose senza senso o senza sapere. | Non sai niente di questa storia, non parlare a vanvera. | Parla sempre a vanvera e nessuno lo ascolta.
attaccare bottone | Cominciare a parlare con qualcuno, spesso uno sconosciuto; anche trattenerlo a lungo con chiacchiere. | Al bar ha attaccato bottone con una turista. | La signora del terzo piano mi ha attaccato bottone per un'ora.
essere in gamba | Essere bravo, capace, sveglio. È un complimento. | Tua sorella è proprio in gamba. | Abbiamo un medico molto in gamba.
fare il furbo | Cercare un vantaggio con un trucco, a spese degli altri. | Non fare il furbo, c'è la fila! | Ha fatto il furbo e non ha pagato il biglietto.
essere alla mano | Essere semplice e cordiale con tutti, senza darsi arie. | Il professore è famoso ma molto alla mano. | I miei suoceri sono persone alla mano.
essere un pezzo di pane | Essere una persona molto buona e gentile. | Sembra burbero, ma è un pezzo di pane. | Il tuo cane è un pezzo di pane.
avere la testa tra le nuvole | Essere distratto, pensare ad altro. | Hai la testa tra le nuvole: ti ho chiamato tre volte. | Da quando è innamorato ha la testa tra le nuvole.
avere la testa dura | Essere testardo: non cambiare idea. A volte anche fare fatica a capire. | Ha la testa dura, non ascolta nessuno. | Con la testa dura che ho, ci riprovo finché riesco.
essere una testa calda | Essere una persona impulsiva, che si arrabbia facilmente e cerca guai. | Da giovane era una testa calda. | Non provocarlo, è una testa calda.
essere un pesce fuor d'acqua | Sentirsi a disagio in un ambiente che non è il tuo. | Alla festa dei suoi colleghi ero un pesce fuor d'acqua. | In città mio nonno è un pesce fuor d'acqua.
essere in forma | Stare bene, fisicamente o di testa, e rendere bene. | Corro tre volte a settimana e sono in forma. | Oggi sei in forma: hai fatto ridere tutti.
avere la faccia tosta | Essere sfacciato: fare o chiedere cose senza nessuna vergogna. | Ha la faccia tosta di chiedermi altri soldi! | Ci vuole una bella faccia tosta per presentarsi così.
essere al verde | Non avere soldi, di solito per un periodo. | Non posso venire al ristorante, sono al verde. | A fine mese sono sempre al verde.
costare un occhio della testa | Essere carissimo: come pagare con una parte preziosa di te. | Quella borsa costa un occhio della testa. | Il dentista mi è costato un occhio della testa.
arrivare a fine mese | Avere soldi abbastanza fino allo stipendio successivo. Spesso: «non arrivare», «fare fatica ad arrivare». | Con l'affitto così alto non arrivo a fine mese. | Molte famiglie fanno fatica ad arrivare a fine mese.
avere le mani bucate | Spendere troppo e senza pensare: i soldi cadono dalle mani. | Ha le mani bucate, lo stipendio dura una settimana. | Non dargli la carta: ha le mani bucate.
avere il braccino corto | Essere tirchio: il braccio non arriva mai al portafoglio. È scherzoso. | Paga lui? Impossibile, ha il braccino corto. | Non fare il braccino corto, offri almeno il caffè.
fare un affare | Comprare o concludere qualcosa a condizioni molto vantaggiose. | Ho pagato la bici la metà: ho fatto un affare. | Vendere adesso è fare un affare.
a buon mercato | A un prezzo basso. | Qui la frutta si compra a buon mercato. | Hanno trovato una casa a buon mercato.
pagare alla romana | Dividere il conto: ognuno paga la sua parte, di solito in parti uguali. | Siamo in sei, paghiamo alla romana. | Niente regali: stasera si fa alla romana e ognuno paga per sé.
sbarcare il lunario | Riuscire a fatica a guadagnare quanto basta per vivere. Il lunario è il calendario: arrivare in fondo all'anno. | Fa due lavori per sbarcare il lunario. | Da studente davo lezioni per sbarcare il lunario.
mettere da parte | Risparmiare o conservare qualcosa per dopo. | Ogni mese metto da parte cento euro. | Ti ho messo da parte una fetta di torta.
rimboccarsi le maniche | Cominciare a lavorare con impegno per risolvere qualcosa: come alzare le maniche della camicia. | C'è molto da fare: rimbocchiamoci le maniche. | Dopo l'alluvione tutti si sono rimboccati le maniche.
battere la fiacca | Lavorare poco e svogliatamente, fare il pigro. | Il lunedì in ufficio si batte la fiacca. | Smettila di battere la fiacca e aiutami.
farsi in quattro | Impegnarsi moltissimo, soprattutto per aiutare qualcuno. | Mia madre si fa in quattro per i figli. | Si sono fatti in quattro per organizzare la festa.
avere le mani in pasta | Essere dentro molti affari o attività e avere influenza. | In paese ha le mani in pasta dappertutto. | Chiedi a lui: in comune ha le mani in pasta.
essere sotto pressione | Essere stressato, con molte richieste e poco tempo. | Questa settimana sono sotto pressione per le scadenze. | Il portiere era sotto pressione dopo due errori.
fare gavetta | Fare un periodo duro in basso, per imparare il mestiere. La gavetta è la ciotola di metallo dei soldati. | Prima di diventare chef ha fatto molta gavetta. | Tutti devono fare un po' di gavetta.
portare a termine | Finire un lavoro o un compito fino in fondo. | Ha portato a termine il progetto in tempo. | Inizia molte cose ma non ne porta a termine nessuna.
lavorare in nero | Lavorare senza contratto e senza pagare le tasse. | In estate ha lavorato in nero in un bar. | Se lavori in nero non hai nessuna protezione.
staccare la spina | Riposarsi e non pensare più al lavoro per un po', come un apparecchio senza corrente. | Ho bisogno di una settimana al mare per staccare la spina. | Il sabato stacco la spina e spengo il telefono.
avere le carte in regola | Avere tutti i requisiti, tutto quello che serve per qualcosa. Le «carte» sono i documenti, non quelle da gioco. | Ha le carte in regola per diventare un ottimo medico. | La squadra ha le carte in regola per vincere.
mettersi nei guai | Fare qualcosa che ti crea problemi seri. | Se firmi senza leggere, ti metti nei guai. | Si è messo nei guai con la polizia.
piove sul bagnato | A una disgrazia se ne aggiunge un'altra. Si dice anche, con ironia, quando ha fortuna chi ne ha già. | Ha perso il lavoro e gli si è rotta l'auto: piove sul bagnato. | Il milionario ha vinto alla lotteria: piove sul bagnato.
essere in alto mare | Essere ancora molto lontano dalla fine o dalla soluzione. | La tesi è in alto mare. | Per il matrimonio siamo ancora in alto mare.
essere nei pasticci | Essere in difficoltà, in una situazione complicata. | Ho perso le chiavi: sono nei pasticci. | Se il capo lo scopre, sei nei pasticci.
toccare il fondo | Arrivare al punto peggiore possibile. Dopo si può solo risalire. | L'anno scorso ho toccato il fondo, ora va meglio. | Con questo scandalo il partito ha toccato il fondo.
essere tra l'incudine e il martello | Essere stretto tra due pericoli o due persone: qualunque cosa fai, ti va male. | Tra mia moglie e mia madre sono tra l'incudine e il martello. | Il capoufficio è tra l'incudine e il martello: direttore e impiegati.
cadere dalla padella nella brace | Scappare da una situazione brutta e finire in una peggiore. | Ha cambiato lavoro ed è caduto dalla padella nella brace. | Per evitare la coda ho preso la strada chiusa: dalla padella nella brace.
la goccia che fa traboccare il vaso | Un piccolo fatto, l'ultimo, che fa esplodere una pazienza già al limite. | Il suo ritardo di oggi è stata la goccia che ha fatto traboccare il vaso. | La bolletta è stata la goccia che fa traboccare il vaso.
andare a rotoli | Andare in rovina, finire male. | Il loro matrimonio è andato a rotoli. | Senza di lui l'azienda va a rotoli.
non esserci verso | Non riuscire in nessun modo, nonostante i tentativi. | Non c'è verso di farlo alzare presto. | Ho provato tutto, ma non c'è stato verso.
andare a gonfie vele | Andare benissimo, come una nave con il vento favorevole. | Gli affari vanno a gonfie vele. | Con la nuova scuola va tutto a gonfie vele.
filare liscio | Procedere senza problemi. | Il viaggio è filato liscio. | Se tutto fila liscio, finiamo alle sei.
andare in porto | Concludersi con successo, di un progetto o un accordo. | La trattativa è andata in porto. | Speriamo che il progetto vada in porto.
toccare ferro | È il gesto, o la frase, contro la sfortuna. In inglese si tocca il legno. | Finora niente incidenti, tocchiamo ferro! | Ha sentito parlare di malattie e ha toccato ferro.
avere un colpo di fortuna | Essere fortunato all'improvviso, in una occasione. | Ho avuto un colpo di fortuna: ho trovato subito parcheggio. | Con un colpo di fortuna ha trovato casa in centro.
nascere con la camicia | Essere molto fortunato nella vita, fin dall'inizio. | Vince sempre lui: è nato con la camicia. | Non tutti nascono con la camicia.
cogliere la palla al balzo | Approfittare subito di un'occasione, prima che passi. | Mi hanno offerto il posto e ho colto la palla al balzo. | Ha parlato di vacanze e io ho colto la palla al balzo.
prendere due piccioni con una fava | Ottenere due risultati con una sola azione. La fava era l'esca per gli uccelli. | Vado in bici al lavoro e prendo due piccioni con una fava. | Visito il museo con un amico italiano: due piccioni con una fava.
fare centro | Colpire l'obiettivo, indovinare o riuscire perfettamente. | Con quel regalo hai fatto centro. | La sua risposta ha fatto centro.
farla franca | Non essere scoperto o punito dopo aver fatto qualcosa di sbagliato. | Ha rubato per anni e l'ha fatta franca. | Stavolta non la farai franca.
a occhio e croce | Più o meno, secondo una stima fatta senza misurare. | A occhio e croce ci vogliono due ore. | Avrà, a occhio e croce, quarant'anni.
non capire un'acca | Non capire niente. L'acca (H) in italiano è muta: non vale niente. | Ha parlato in dialetto e non ho capito un'acca. | Di matematica non capisco un'acca.
cadere dalle nuvole | Restare sorpreso perché non sapevi niente di una cosa. | Quando gli ho detto dello sciopero è caduto dalle nuvole. | Non fare quello che cade dalle nuvole.
rendersi conto | Accorgersi, capire bene una situazione. | Mi sono reso conto di aver sbagliato. | Ti rendi conto di che ora è?
fare mente locale | Concentrarti per ricordare o per chiarirti le idee. | Aspetta, faccio mente locale: dove ho messo le chiavi? | Fai mente locale: che cosa ha detto esattamente?
mangiare la foglia | Intuire un inganno o quello che qualcuno nasconde. | Volevano fargli una sorpresa, ma ha mangiato la foglia. | Ha mangiato la foglia e non ha firmato.
prendere un granchio | Sbagliarsi di grosso, capire una cosa per un'altra. | Credevo fosse suo padre, invece era il marito: ho preso un granchio. | La polizia ha preso un granchio e ha arrestato un innocente.
rompersi la testa | Pensare a lungo e con fatica per risolvere un problema. | Mi sono rotto la testa tutta la sera su questo esercizio. | Non romperti la testa, chiediamo a qualcuno.
sapere a memoria | Conoscere qualcosa perfettamente, senza bisogno di leggerlo. | So a memoria il suo numero. | I bambini sanno a memoria la poesia.
avere le idee chiare | Sapere bene che cosa vuoi o che cosa pensi. | A sedici anni aveva già le idee chiare sul futuro. | Sul viaggio non ho ancora le idee chiare.
andare d'accordo | Avere rapporti sereni con qualcuno, capirsi bene. | Vado d'accordo con i miei colleghi. | Il gatto e il cane non vanno d'accordo.
voler bene | Provare affetto per qualcuno: famiglia, amici, anche partner. È meno passionale di «ti amo». | Ti voglio bene, nonna. | Si vogliono bene come fratelli.
rompere il ghiaccio | Superare l'imbarazzo iniziale tra persone che non si conoscono. | Ho fatto una battuta per rompere il ghiaccio. | Un gioco aiuta a rompere il ghiaccio.
tirare il pacco | Non presentarsi o non mantenere un impegno all'ultimo momento. È informale. | Doveva venire a cena ma mi ha tirato il pacco. | Non tirarmi il pacco anche stavolta!
chiudere un occhio | Fingere di non vedere un piccolo errore, perdonare. | Sei in ritardo, ma per oggi chiudo un occhio. | Il vigile ha chiuso un occhio e non mi ha multato.
metterci una pietra sopra | Decidere di dimenticare un torto o una brutta storia e non parlarne più. | Abbiamo litigato, ma ormai ci abbiamo messo una pietra sopra. | È passato tanto tempo: mettiamoci una pietra sopra.
piantare in asso | Abbandonare qualcuno all'improvviso, nel momento in cui conta su di te. | Mi ha piantato in asso a metà del lavoro. | L'ha piantata in asso il giorno prima della partenza.
essere culo e camicia | Essere amici inseparabili. È molto informale e un po' volgare. | Quei due sono culo e camicia. | Alle medie eravamo culo e camicia.
fare pace | Riconciliarsi dopo un litigio. | Dai, facciamo pace. | I due fratelli hanno fatto pace dopo un anno.
mettersi nei panni di qualcuno | Immaginare di essere al posto di un altro per capire che cosa prova. | Mettiti nei miei panni: che cosa faresti? | Prima di giudicarlo, mettiti nei suoi panni.
prendere per il naso | Ingannare qualcuno, fargli credere quello che vuoi. | Ti promette tutto e non fa niente: ti prende per il naso. | Non mi faccio prendere per il naso.
fare il doppio gioco | Fingere di stare dalla parte di qualcuno e aiutare di nascosto anche il suo avversario. | La spia faceva il doppio gioco. | Parla bene con me e male di me con lui: fa il doppio gioco.
mettere i bastoni tra le ruote | Ostacolare qualcuno, creargli apposta difficoltà. | Il collega mi mette sempre i bastoni tra le ruote. | La burocrazia mette i bastoni tra le ruote a chi apre un negozio.
voltare le spalle | Abbandonare o tradire qualcuno che aveva bisogno di te. | Nel momento difficile gli amici gli hanno voltato le spalle. | Non voltarmi le spalle proprio adesso.
dare buca | Non presentarsi a un appuntamento. È informale. | L'ho aspettata un'ora, ma mi ha dato buca. | Scusa se ieri ti ho dato buca.
cercare il pelo nell'uovo | Essere troppo pignoli, cercare difetti anche dove non ce ne sono. | Il lavoro è ottimo, non cercare il pelo nell'uovo. | Il mio capo cerca sempre il pelo nell'uovo.
avere il coltello dalla parte del manico | Essere in posizione di vantaggio e poter decidere tu. | Il proprietario ha il coltello dalla parte del manico. | Ora che ho un'altra offerta, ho io il coltello dalla parte del manico.
rendere pan per focaccia | Rispondere a un torto con un torto uguale, vendicarsi allo stesso modo. | Non mi ha invitato, e io gli ho reso pan per focaccia. | Attento: ti renderà pan per focaccia.
fare orecchie da mercante | Fingere di non sentire o non capire una richiesta che non ti conviene. | Quando si parla di pulire, fa orecchie da mercante. | Gli ho chiesto i soldi, ma ha fatto orecchie da mercante.
lavarsene le mani | Rifiutare ogni responsabilità, come Pilato. | Il problema è suo, io me ne lavo le mani. | L'azienda se n'è lavata le mani.
prendere una decisione | Decidere che cosa fare. In italiano la decisione si «prende», non si «fa». | È ora di prendere una decisione. | Ha preso la decisione di trasferirsi.
dormirci sopra | Rimandare la decisione al giorno dopo per pensarci con calma. | Non rispondere subito, dormici sopra. | Ci ho dormito sopra e ho deciso di accettare.
fare di testa propria | Decidere da solo, senza ascoltare i consigli. | Fa sempre di testa sua e poi si pente. | Questa volta faccio di testa mia.
cambiare idea | Modificare la propria opinione o decisione. | Volevo il mare, poi ho cambiato idea. | Solo gli sciocchi non cambiano mai idea.
tirarsi indietro | Rinunciare a un impegno o a un progetto, spesso per paura. | Aveva promesso di aiutare, poi si è tirato indietro. | Ormai è tardi per tirarsi indietro.
darci un taglio | Smettere subito con qualcosa che è durato troppo. È informale. | Fumi troppo, dacci un taglio! | Diamoci un taglio con queste discussioni.
gettare la spugna | Arrendersi. Viene dalla boxe: l'allenatore getta la spugna per fermare l'incontro. | Dopo mesi di tentativi ha gettato la spugna. | Non gettare la spugna proprio adesso.
tenere duro | Resistere e non mollare nelle difficoltà. | Tieni duro, mancano solo due esami. | Abbiamo tenuto duro e l'inverno è passato.
fare un passo indietro | Rinunciare a una posizione o a un ruolo, o ritirare in parte quello che volevi. | Per fare pace, qualcuno deve fare un passo indietro. | Il presidente ha fatto un passo indietro.
prendere il toro per le corna | Affrontare un problema difficile direttamente e con decisione. | Basta rimandare: prendiamo il toro per le corna. | Ha preso il toro per le corna e ha parlato con il capo.
essere buono come il pane | Essere una persona di grande bontà. | Mio zio è buono come il pane. | È buona come il pane, aiuta tutti.
avere l'acquolina in bocca | Avere molta voglia di mangiare una cosa che vedi o di cui senti il profumo. | Che profumo! Ho l'acquolina in bocca. | Parlando di lasagne mi viene l'acquolina in bocca.
avere una fame da lupi | Avere moltissima fame. | Non ho pranzato: ho una fame da lupi. | Dopo la piscina i bambini hanno una fame da lupi.
fare la scarpetta | Pulire il sugo dal piatto con un pezzo di pane. A casa è normale, in un ristorante elegante meno. | Il ragù era così buono che ho fatto la scarpetta. | Fai la scarpetta, non lasciare quel sugo!
essere pieno come un uovo | Aver mangiato tantissimo; si dice anche di un posto pienissimo. | Niente dolce, sono pieno come un uovo. | L'autobus era pieno come un uovo.
non è pane per i miei denti | È una cosa troppo difficile per me, o che non fa per me. | La fisica non è pane per i miei denti. | Scalare il Monte Bianco non è pane per i miei denti.
tutto fa brodo | Ogni cosa, anche piccola, può essere utile. | Anche dieci euro: tutto fa brodo. | Leggi fumetti in italiano, tutto fa brodo.
alla frutta | Essere alla fine delle forze, delle risorse o delle idee. La frutta è l'ultimo piatto del pasto. | Dopo dodici ore di lavoro sono alla frutta. | Se copiano le nostre idee, sono alla frutta.
la ciliegina sulla torta | L'ultimo dettaglio che completa una cosa bella; con ironia, l'ultimo guaio che peggiora tutto. | Il concerto finale è stato la ciliegina sulla torta. | Pioggia, ritardo e, ciliegina sulla torta, valigia persa.
dire pane al pane | Parlare chiaro, chiamare le cose con il loro nome. Spesso: «dire pane al pane e vino al vino». | È uno che dice pane al pane e vino al vino. | Diciamo pane al pane: è stato un errore.
avere le mani legate | Non poter agire come vorresti, per regole o per altri. | Vorrei aiutarti, ma ho le mani legate. | Senza la firma del direttore ho le mani legate.
alzare il gomito | Bere troppo alcol: il gomito si alza con il bicchiere. | Ieri alla festa ha alzato il gomito. | È simpatico, ma quando alza il gomito esagera.
essere tutto orecchi | Ascoltare con grande attenzione e curiosità. | Racconta, sono tutto orecchi. | Quando parla di soldi è tutta orecchi.
costare caro | Avere un prezzo alto, anche nel senso di conseguenze gravi. | Quell'errore gli è costato caro. | Vivere in centro costa caro.
avere fegato | Avere coraggio. | Ci vuole fegato per cambiare lavoro a cinquant'anni. | Non ha avuto il fegato di dirglielo.
stare con le mani in mano | Non fare niente, restare inattivo mentre ci sarebbe da fare. | Non stare con le mani in mano, apparecchia! | Non è uno che sta con le mani in mano.
mettere il naso | Impicciarsi, interessarsi di cose che non ti riguardano. | Mette sempre il naso negli affari degli altri. | Non mettere il naso nelle mie cose.
a quattr'occhi | In privato, solo tu e un'altra persona. | Possiamo parlare a quattr'occhi? | Glielo dirò a quattr'occhi.
in carne e ossa | Di persona, realmente presente, non in foto o in video. | Ho visto il cantante in carne e ossa. | Dopo mesi di chiamate ci vediamo in carne e ossa.
avere occhio | Saper valutare bene le cose a colpo d'occhio, avere gusto o intuito. | Hai occhio per i vestiti. | Per gli affari ha occhio.
in quattro gatti | In pochissime persone. | Alla conferenza eravamo in quattro gatti. | D'agosto in ufficio siamo in quattro gatti.
avere una febbre da cavallo | Avere la febbre altissima. | Sto a letto, ho una febbre da cavallo. | Con quella febbre da cavallo non puoi uscire.
fare la parte del leone | Prendersi la parte più grande o il ruolo principale. | Nella spesa l'affitto fa la parte del leone. | Alla riunione lui ha fatto la parte del leone.
sputare il rospo | Dire finalmente una cosa che tenevi dentro e che ti pesava. | Dai, sputa il rospo: che cosa è successo? | Dopo cena ha sputato il rospo.
avere un cervello di gallina | Essere poco intelligente o molto smemorato. È offensivo, o scherzoso tra amici. | Ho dimenticato di nuovo: ho un cervello di gallina. | Non dargli retta, ha un cervello di gallina.
essere sano come un pesce | Essere in ottima salute. | Ha ottant'anni ed è sano come un pesce. | Il medico dice che sono sano come un pesce.
a passo di lumaca | Lentissimamente. | Il traffico va a passo di lumaca. | I lavori procedono a passo di lumaca.
piangere lacrime di coccodrillo | Mostrare un pentimento o un dolore falso, o troppo tardi, per un danno che hai fatto tu. | L'ha licenziato e ora piange lacrime di coccodrillo. | Non piangere lacrime di coccodrillo: potevi studiare.
solo come un cane | Completamente solo, senza nessuno. | A Natale è rimasto solo come un cane. | In quella città mi sentivo solo come un cane.
menare il can per l'aia | Girare intorno all'argomento senza arrivare al punto, per perdere tempo o evitare di rispondere. | Smettila di menare il can per l'aia e dimmi sì o no. | Il ministro ha menato il can per l'aia.
dormire come un ghiro | Dormire profondamente e a lungo. Il ghiro è un animaletto che va in letargo. | Ho dormito come un ghiro fino a mezzogiorno. | Il bambino dorme come un ghiro.
non chiudere occhio | Non riuscire a dormire per niente. | Stanotte non ho chiuso occhio. | Con quel caldo non si chiude occhio.
fare un pisolino | Dormire per poco tempo, di giorno. | Dopo pranzo faccio un pisolino. | Il nonno sta facendo un pisolino sul divano.
schiacciare un sonnellino | Fare un breve sonno, di solito di giorno. | In treno ho schiacciato un sonnellino. | Schiaccio un sonnellino di venti minuti.
piovere a catinelle | Piovere fortissimo, come se rovesciassero bacinelle d'acqua. | Piove a catinelle, prendi l'ombrello. | Ha piovuto a catinelle tutto il giorno.
un freddo cane | Un freddo molto intenso. | Fuori fa un freddo cane. | In montagna c'era un freddo cane.
fare due passi | Fare una breve passeggiata. | Dopo cena facciamo due passi? | Esco a fare due passi.
fare un salto | Passare brevemente in un posto. | Faccio un salto al supermercato. | Fai un salto da me stasera.
a due passi | Molto vicino. | La scuola è a due passi da casa. | Abitiamo a due passi dal mare.
in capo al mondo | Lontanissimo. Anche: andare ovunque pur di fare una cosa. | Si è trasferito in capo al mondo. | Per te andrei in capo al mondo.
un sacco di | Una grande quantità di qualcosa. È informale. | Ho un sacco di cose da fare. | C'era un sacco di gente.
a bizzeffe | In grandissima abbondanza. | In quel mercato ci sono occasioni a bizzeffe. | Ha soldi a bizzeffe.
per filo e per segno | In tutti i dettagli, senza saltare niente. | Raccontami tutto per filo e per segno. | Ha spiegato le regole per filo e per segno.
a più non posso | Con tutte le forze, il più possibile. | Correva a più non posso. | Ridevamo a più non posso.
alla buona | In modo semplice, senza formalità e senza grandi preparativi. | Vieni a cena, una cosa alla buona. | È gente alla buona.
a caso | Senza criterio, senza scegliere, come capita. | Ho scelto un libro a caso. | Non parlare a caso, informati.
per un pelo | Per pochissimo: quasi non succedeva, o quasi succedeva. | Ho preso il treno per un pelo. | Per un pelo non cadevo.
fuori mano | In un posto lontano o scomodo da raggiungere. | L'albergo è un po' fuori mano. | Non passo mai di lì, è fuori mano per me.
di punto in bianco | All'improvviso, senza preavviso e senza motivo apparente. | Di punto in bianco ha deciso di partire. | Mi ha chiamato di punto in bianco dopo anni.
in fretta e furia | Di corsa, con grande fretta e un po' di confusione. | Ho fatto la valigia in fretta e furia. | Sono usciti in fretta e furia.
avere la coda di paglia | Sapere di avere una colpa e sentirsi subito accusato, anche se nessuno ti accusa. | Non parlavo di te: hai la coda di paglia? | Si difende prima ancora della domanda: ha la coda di paglia.
fare il passo più lungo della gamba | Tentare più di quello che puoi, soprattutto con i soldi. | Con quel mutuo ha fatto il passo più lungo della gamba. | Apri un negozio piccolo, non fare il passo più lungo della gamba.
piangersi addosso | Lamentarsi e compatire se stessi invece di reagire. | Smettila di piangerti addosso e fai qualcosa. | Si piange sempre addosso.
salvare capra e cavoli | Trovare una soluzione che soddisfa due esigenze opposte, senza perdere niente. Viene dall'indovinello del lupo, la capra e i cavoli. | Lavoro da casa al mattino e salvo capra e cavoli. | Con quel compromesso ha salvato capra e cavoli.
tirare l'acqua al proprio mulino | Fare e dire cose che convengono a te. | Ognuno tira l'acqua al suo mulino. | Il venditore consiglia quello caro: tira l'acqua al suo mulino.
cavalcare l'onda | Sfruttare una moda o un momento favorevole. | Il film è piaciuto e hanno cavalcato l'onda con un gioco. | I politici cavalcano l'onda delle proteste.
essere agli sgoccioli | Essere quasi alla fine: restano le ultime gocce. | Le vacanze sono agli sgoccioli. | La mia pazienza è agli sgoccioli.
darsi la zappa sui piedi | Farsi del male da soli, dire o fare una cosa contro il proprio interesse. | Dicendo che non ami viaggiare al colloquio ti sei dato la zappa sui piedi. | Criticando il capo si è dato la zappa sui piedi.
scoprire l'acqua calda | Presentare come una grande novità una cosa che tutti sanno già. | Dormire fa bene? Hai scoperto l'acqua calda. | Lo studio scopre l'acqua calda.
avere uno scheletro nell'armadio | Avere un segreto del passato che ti potrebbe rovinare. | Ogni famiglia ha uno scheletro nell'armadio. | Il candidato ha uno scheletro nell'armadio.
`.trim().split('\n');
  const SPIEGAZIONI = {};
  TESTO.forEach(r => { const c = r.split('|').map(t => t.trim().replace(/'/g, '\u2019')); SPIEGAZIONI[c[0]] = { testo: c[1], esempi: c.slice(2) }; });
  if (typeof module !== 'undefined') module.exports = SPIEGAZIONI; else root.SPIEGAZIONI = SPIEGAZIONI;
})(typeof window !== 'undefined' ? window : globalThis);
