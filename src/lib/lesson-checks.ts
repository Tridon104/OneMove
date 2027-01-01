import {fieldChecks} from "./workshops";
// Each question tests the reason for a decision, independently of move notation.
type Check = [question:string, answer:string, distractor:string];
export const checks:Record<string,{it:Check; en:Check}> = {
  ...fieldChecks,
  "lab-00cfq":{
    it:["Chi controlla la casa h7?","Il cavallo in g5","La torre in d8"],
    en:["Which piece controls h7?","The knight on g5","The rook on d8"]},
  "lab-005n7":{
    it:["Perché il re non scende in h7?","La casa è occupata da un suo pedone","La torre controlla la colonna h"],
    en:["Why can’t the king step down to h7?","One of its own pawns occupies it","The rook covers the h-file"]},
  "lab-008p4":{
    it:["Quali case attaccava insieme il cavallo in b3?","La casa d2 e la casa a1","La casa d2 e la casa b1"],
    en:["Which squares did the knight on b3 attack together?","The squares d2 and a1","The squares d2 and b1"]},
  "lab-003jb":{
    it:["Quale pezzo era il secondo bersaglio dello scacco in g5?","La torre in h6","L’alfiere in b3"],
    en:["What was the second target of the check on g5?","The rook on h6","The bishop on b3"]},
  "lab-008y3":{
    it:["Perché il cavallo doveva lasciare d5?","Per liberare la colonna della torre","Per impedire l’arrocco corto"],
    en:["Why did the knight need to leave d5?","To clear the rook’s file","To prevent short castling"]},
  "lab-0068b":{
    it:["Che cosa ha perso la torre a8 dopo la ripresa in d7?","La difesa della donna","La protezione di un pedone"],
    en:["What did the rook on a8 lose after the recapture on d7?","Protection from the queen","Protection from a pawn"]},
  "lab-00jr7":{
    it:["Chi protegge la donna quando arriva in h7?","L’alfiere in c2","Il pedone in h5"],
    en:["Who protects the queen when she reaches h7?","The bishop on c2","The pawn on h5"]},
  "lab-00nhk":{
    it:["Che cosa rende sicura la casa h7 per la donna?","Il pedone bianco in g6","La torre bianca in a1"],
    en:["What makes h7 safe for the queen?","The white pawn on g6","The white rook on a1"]},
  "lab-04ndo":{
    it:["Perché era importante eliminare l’alfiere g7?","Poteva catturare il cavallo in f6","Poteva bloccare lo scacco di cavallo"],
    en:["Why remove the bishop on g7?","It could capture the knight on f6","It could block the knight check"]},
  "lab-08gve":{
    it:["Quale obbligo ha costretto la torre a lasciare f8?","Rispondere allo scacco in f6","Proteggere il pedone h7"],
    en:["What forced the rook to leave f8?","Answering the check on f6","Protecting the h7 pawn"]},
  "lab-037d4":{
    it:["Perché non spostare la torre da f8 alla fine?","Deve controllare l’ottava traversa","Deve proteggere il pedone h2"],
    en:["Why leave the f8 rook in place at the end?","It must guard the back rank","It must guard the pawn on h2"]},
  "lab-07llu":{
    it:["Che cosa impedisce al re di catturare la torre h5?","Il pedone nero in g6","Il cavallo nero in h2"],
    en:["What keeps the king from capturing the rook on h5?","The black pawn on g6","The black knight on h2"]},
  pawn:{
    it:["Quando può avanzare di due case un pedone?","Alla prima mossa, se entrambe le case sono libere","Ogni volta che entrambe le case sono libere"],
    en:["When can a pawn advance two squares?","On its first move if both squares are clear","Whenever both squares are clear"]},
  knight:{
    it:["Dopo un salto, su quale colore atterra il cavallo?","Sul colore opposto","Sullo stesso colore"],
    en:["Which colour does a knight land on after a jump?","The opposite colour","The same colour"]},
  bishop:{
    it:["Che cosa apre la strada all’alfiere in f1?","Il pedone libera e2","Il cavallo libera g1"],
    en:["What opens the way for the bishop on f1?","The pawn clears e2","The knight clears g1"]},
  rook:{
    it:["Da b7, quale casa raggiungi con la torre in una mossa?","La casa b8, lungo la colonna","La casa c8, lungo la diagonale"],
    en:["Which square can the rook reach from b7 in one move?","b8, along the file","c8, along the diagonal"]},
  queen:{
    it:["Quali movimenti combina la donna?","Torre e alfiere","Torre e cavallo"],
    en:["Which moves does the queen combine?","Rook and bishop","Rook and knight"]},
  king:{
    it:["Quando può il re catturare la torre che dà scacco in e2?","Se nessun avversario controlla e2","Anche se un pedone avversario controlla e2"],
    en:["When can the king take the checking rook on e2?","If no opponent guards e2","Even if an enemy pawn guards e2"]},
  "pawn-takes":{
    it:["Da e4, dove può catturare il pedone bianco?","In d5 o f5","In e5 o e6"],
    en:["Where can a white pawn on e4 capture?","On d5 or f5","On e5 or e6"]},
  block:{
    it:["Quale scacco puoi bloccare interponendo un pezzo?","Quello di una torre lontana","Quello di un cavallo"],
    en:["Which check can you block with another piece?","A distant rook’s check","A knight’s check"]},
  hanging:{
    it:["Prima di prendere in b3, che cosa devi controllare?","Se un avversario può riprendere in b3","Se la torre parte da una casa protetta"],
    en:["What should you check before capturing on b3?","Can the opponent recapture on b3?","Is the rook’s starting square defended?"]},
  centre:{
    it:["Quale casa centrale controlla il pedone bianco in d4?","e5","d5"],
    en:["Which central square does the white pawn on d4 control?","e5","d5"]},
  develop:{
    it:["Quale minaccia crei sviluppando il cavallo in f3?","Attacchi e5","Attacchi f7"],
    en:["What does developing the knight to f3 threaten?","An attack on e5","An attack on f7"]},
  castle:{
    it:["Il re bianco può arroccare corto se f1 è attaccata?","No, il re deve attraversare f1","Sì, se g1 è sicura"],
    en:["Can White castle kingside if f1 is attacked?","No, the king must cross f1","Yes, if g1 is safe"]},
  fianchetto:{
    it:["Chi limita per ora il raggio dell’alfiere in g2?","Il tuo cavallo in f3","Il tuo pedone in g3"],
    en:["What limits the bishop on g2 for now?","Your knight on f3","Your pawn on g3"]},
  fork:{
    it:["Perché il cavallo ha tempo di prendere la torre in a8?","Il Nero deve prima parare lo scacco","Il cavallo blocca la colonna a"],
    en:["Why is there time to take the rook on a8?","Black must first answer the check","The knight blocks the a-file"]},
  mate:{
    it:["Che cosa chiude le vie di fuga davanti al re nero?","I suoi stessi pedoni","La torre bianca in ottava"],
    en:["What blocks the escape squares in front of Black’s king?","Its own pawns","The white rook on the eighth rank"]},
  pin:{
    it:["Perché il cavallo in d7 è inchiodato prima che il re si sposti?","Muovendosi lascerebbe il re sotto scacco","Muovendosi perderebbe la donna"],
    en:["Why is the d7 knight pinned before the king moves?","Moving it would expose the king to check","Moving it would lose the queen"]},
  skewer:{
    it:["Come liberi la strada della torre verso e8?","Con uno scacco che sposta il re","Con un cambio di torri in e1"],
    en:["How do you clear the rook’s path to e8?","Check to force the king away","Trade rooks on e1"]},
  promotion:{
    it:["A quale pezzo puoi promuovere anche se hai già una donna?","A una seconda donna","A un secondo re"],
    en:["What may you promote to if you already have a queen?","A second queen","A second king"]},
  ep:{
    it:["Quanto dura la possibilità di catturare en passant?","Solo la mossa subito dopo la spinta doppia","Finché i due pedoni sono affiancati"],
    en:["How long does the en passant opportunity last?","Only the move immediately after the double push","As long as the pawns stay side by side"]},
  italian:{
    it:["A cosa serve il pedone in c3 nell’Italiana?","A sostenere la futura spinta d4","A difendere direttamente e4"],
    en:["What is the c3 pawn for in the Italian?","To support a later d4 push","To defend e4 directly"]},
  spanish:{
    it:["Quale difensore di e5 prende di mira l’alfiere in b5?","Il cavallo in c6","Il cavallo in f6"],
    en:["Which defender of e5 does the bishop on b5 target?","The knight on c6","The knight on f6"]},
  scotch:{
    it:["Perché riprendere in d4 col cavallo?","Eviti che il cavallo nero attacchi la donna","Il cavallo dà subito scacco"],
    en:["Why recapture on d4 with the knight?","The queen stays safe from attacks that gain time","The knight gives immediate check"]},
  sicilian:{
    it:["Con quale pedone il Nero contrasta d4 nella Siciliana?","Il pedone c","Il pedone g"],
    en:["Which pawn does Black use to challenge d4 in the Sicilian?","The c-pawn","The g-pawn"]},
  gambit:{
    it:["Perché offrire il pedone c4?","Per trascinare il pedone d5 lontano dal centro","Per allontanare il cavallo da f6"],
    en:["Why offer the c4 pawn?","To draw the d5 pawn away from the centre","To draw the knight away from f6"]},
  caro:{
    it:["Quale vantaggio ha sostenere d5 con c6 invece di e6?","L’alfiere in c8 può uscire","Il cavallo in b8 può andare subito in c6"],
    en:["Why support d5 with c6 instead of e6?","The c8 bishop can develop","The b8 knight can go straight to c6"]},
  french:{
    it:["Qual è la base della catena bianca che attacchi con c5?","d4","e5"],
    en:["Which base of White’s pawn chain do you attack with c5?","d4","e5"]},
  opposition:{
    it:["I due re si fronteggiano a una casa di distanza. Chi cede spazio se può muovere solo il re?","Chi ha la mossa","Chi ha appena mosso"],
    en:["The kings face each other one square apart. If only kings can move, who yields ground?","The side to move","The side that just moved"]},
  square:{
    it:["Come misuri la distanza del re da h1?","Conti anche i passi diagonali","Sommi tutti i passi orizzontali e verticali"],
    en:["How do you measure the king’s distance to h1?","Include diagonal steps","Add all horizontal and vertical steps"]},
  ladder:{
    it:["Mentre una torre dà matto in a8, cosa fa l’altra?","Impedisce la fuga in settima","Difende la torre in a8"],
    en:["While one rook mates on a8, what does the other do?","Cuts off the seventh rank","Defends the rook on a8"]},
  evans:{
    it:["Dopo aver attaccato l’alfiere con c3, come occupi il centro?","Spingi il pedone in d4","Cerchi subito di riprendere il pedone b"],
    en:["After attacking the bishop with c3, how do you claim the centre?","Push the pawn to d4","Try to recover the b-pawn immediately"]},
  "sicilian-open":{
    it:["Quale colonna si apre per il Bianco dopo lo scambio in d4?","La d, verso il pedone d6","La c, verso la casa c7"],
    en:["Which file becomes half-open for White after the trade on d4?","The d-file, facing d6","The c-file, facing c7"]},
  qgd:{
    it:["Perché portare l’alfiere in g5 prima di e3?","Il pedone in e3 gli chiuderebbe la diagonale","Da g5 l’alfiere difende c3"],
    en:["Why develop the bishop to g5 before e3?","A pawn on e3 would block its diagonal","From g5 the bishop defends c3"]},
  discovery:{
    it:["Chi dà scacco quando l’alfiere si sposta in b7?","La torre dietro l’alfiere","L’alfiere che attacca la donna"],
    en:["Who gives check when the bishop moves to b7?","The rook behind the bishop","The bishop attacking the queen"]},
  remove:{
    it:["Quale pezzo protegge la donna quando dà matto in h7?","L’alfiere in d3","L’alfiere che ha preso in f6"],
    en:["Which piece protects the queen when she mates on h7?","The bishop on d3","The bishop that captured on f6"]},
  "back-deflect":{
    it:["Dopo il sacrificio di donna, come sfrutti l’ottava traversa?","Riprendi in e8 con la torre","Porti la torre in settima"],
    en:["How do you exploit the back rank after the queen sacrifice?","Recapture on e8 with the rook","Move the rook to the seventh"]},
  breakthrough:{
    it:["Dopo le spinte di sacrificio in b6 e c6, quale pedone passa?","Il pedone a","Il pedone c"],
    en:["After the sacrifices on b6 and c6, which pawn gets through?","The a-pawn","The c-pawn"]},
  "rook-behind":{
    it:["Da dove la torre sostiene il pedone senza ostacolarne la promozione?","Da dietro, in a1","Davanti, in a8"],
    en:["Where can the rook support the pawn without blocking promotion?","Behind it on a1","In front of it on a8"]},
  minority:{
    it:["Quale debolezza attacchi con la torre in c1?","Il pedone arretrato in c6","Il pedone avanzato in d5"],
    en:["Which weakness do you target with the rook on c1?","The backward pawn on c6","The advanced pawn on d5"]},
  isolani:{
    it:["Che cosa ottieni spingendo il pedone isolato in d5?","Apri la colonna e e attivi il cavallo","Crei una coppia di pedoni uniti"],
    en:["What does pushing the isolated pawn to d5 achieve?","It opens the e-file and activates the knight","It creates two connected pawns"]},
  opera:{
    it:["Perché sacrificare la donna in b8 nella partita dell’Opera?","Per allontanare il cavallo da d7","Per allontanare il re da e8"],
    en:["Why sacrifice the queen on b8 in the Opera Game?","To draw the knight off d7","To draw the king off e8"]},
  smother:{
    it:["Qual è lo scopo del sacrificio in g8?","La torre nera toglie al re l’ultima fuga","Il re nero è costretto a prendere la donna"],
    en:["What is the point of sacrificing on g8?","Black’s rook blocks the king’s last escape","Black’s king is forced to take the queen"]},
  lucena:{
    it:["Perché il ponte in c4 funziona quando il re è in c5?","Il re protegge la torre che blocca lo scacco","La torre dà scacco al re nero"],
    en:["Why does the bridge on c4 work once the king reaches c5?","The king guards the rook that blocks the check","The rook checks the black king"]},
  philidor:{
    it:["Quando passi dalla difesa sulla sesta agli scacchi da dietro?","Quando il pedone avanza in e6","Appena il re avversario arriva in quinta"],
    en:["When do you switch from sixth-rank defence to rear checks?","When the pawn advances to e6","As soon as the enemy king reaches the fifth rank"]},
  "reti-chase":{
    it:["Quale deviazione dà al re bianco il tempo di fermare il pedone h?","Il re nero va a prendere in c6","Il re nero corre verso h1"],
    en:["Which detour gives White time to stop the h-pawn?","The black king goes to capture on c6","The black king runs towards h1"]},
  "reti-race":{
    it:["Perché porti il re in d7 se il pedone nero è già in h2?","Per proteggere c7 e c8 e promuovere a tua volta","Per entrare nel quadrato del pedone h"],
    en:["Why go to d7 with Black’s pawn already on h2?","To guard c7 and c8 and promote in return","To enter the h-pawn’s square"]},
  evergreen:{
    it:["Perché l’alfiere torna in d7 con scacco?","Per togliere al re la fuga in e8","Per impedire la cattura della donna in d7"],
    en:["Why does the bishop return to d7 with check?","To take away the e8 escape square","To prevent the queen’s capture on d7"]},
  lasker:{
    it:["Dopo i due sacrifici di alfiere, dove vuole arrivare la torre in f3?","In h3, per attaccare il re","In f1, per difendere la prima traversa"],
    en:["After both bishop sacrifices, where is the f3 rook heading?","To h3 to attack the king","To f1 to defend the back rank"]},
  thomas:{
    it:["Quale pezzo dà matto quando il re bianco sale in d2?","La torre in a1","Il re bianco in d2"],
    en:["Which piece delivers mate when White’s king moves to d2?","The rook on a1","The white king on d2"]},
  "byrne-opening":{
    it:["Che cosa attacca il cavallo nero quando arriva in e4?","c3 e f2","d4 e f3"],
    en:["What does Black’s knight attack when it reaches e4?","c3 and f2","d4 and f3"]},
  "byrne-windmill":{
    it:["Che cosa rende possibile la serie di scacchi del cavallo e dell’alfiere?","Il cavallo libera a più riprese la diagonale dell’alfiere","L’alfiere cambia diagonale a ogni scacco"],
    en:["What makes the repeated checks possible?","The knight repeatedly clears the bishop’s diagonal","The bishop changes diagonals with each check"]},
  "byrne-net":{
    it:["Chi protegge la torre quando dà matto in c2?","L’alfiere in b3","Il cavallo in c3"],
    en:["Who guards the rook when it mates on c2?","The bishop on b3","The knight on c3"]},
  "capa-king":{
    it:["Perché il re bianco marcia fino in f6?","Per sostenere il pedone in g6","Per difendere la prima traversa"],
    en:["Why does White’s king march to f6?","To support the pawn on g6","To defend the first rank"]},
  "capa-switch":{
    it:["Quale vantaggio conserva la torre prendendo in c7?","Resta attiva sulla settima traversa","Si mette dietro il pedone g"],
    en:["What does the rook retain by capturing on c7?","Activity on the seventh rank","A position behind the g-pawn"]},
  saavedra:{
    it:["Perché promuovere a torre anziché a donna?","Lasci al re nero la casa a2 ed eviti lo stallo","Solo la torre può catturare in c4"],
    en:["Why promote to a rook instead of a queen?","Leave a2 free for Black’s king and avoid stalemate","Only the rook can capture on c4"]},
};
