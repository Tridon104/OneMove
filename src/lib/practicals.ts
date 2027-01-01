import {fieldTests} from "./workshops";
import type {Study} from "./course";

type Text = Study["title"];
type Decision = {prompt:Text; hint:Text; explanation:Text};
export type Practical = Pick<Study,"id"|"title"|"setup"|"fen"|"line"> & {decisions:Decision[]};

function problem(id:string,title:Text,start:string,line:string,decisions:Decision[]):Practical {
  const fen=start.includes("/")?start:undefined;
  return {id:"test-"+id,title,setup:fen?"":start,fen,line,decisions};
}

// Each reference line models one opponent response, not every possible defence.
// Key by the first lesson's stable ID so old saves and deep links remain valid.
export const practicals:Record<string,Practical>={
  ...fieldTests,
  "lab-00cfq":problem("lab-00cfq",["Apri la strada alla donna","Make way for the queen"],
    "3br1kr/7p/4p1pQ/P5P1/1B5P/P6q/5R2/6K1 w - - 2 36","Rf8+ Rxf8 Qxf8#",[
    {"prompt":["Quale scacco attira una torre avversaria sulla stessa casa dove vuoi dare matto?","Which check lures an enemy rook onto the square where you want to mate?"],"hint":["Segui la colonna f fino in fondo.","Follow the f-file to the very end."],"explanation":["La torre in f8 dà scacco. Se la torre da e8 cattura, la donna può raggiungere la stessa casa.","The rook on f8 checks. If the rook from e8 captures, the queen can reach that same square."]},
    {"prompt":["Concludi il matto sostituendo la torre sacrificata.","Replace the sacrificed rook and deliver mate."],"hint":["Guarda la diagonale che parte da h6.","Look along the diagonal from h6."],"explanation":["La donna su f8 controlla anche g7. La torre nera in h8 toglie al suo re l’ultima via di fuga.","The queen on f8 also covers g7. The black rook on h8 blocks its own king’s last escape."]}
  ]), // lichess.org/training/009uB
  "lab-008p4":problem("lab-008p4",["Un attacco alla donna","A threat to the queen"],
    "r2qr1k1/ppp2ppp/4P3/8/1nP2Q2/2N2N1P/PP3KP1/R4R2 b - - 0 15","Nd3+ Kg1 Nxf4",[
    {"prompt":["Trova il salto che dà scacco e attacca la donna bianca.","Find a jump that checks the king and attacks the white queen."],"hint":["Il cavallo in b4 può entrare in una casa della terza traversa vicino al centro.","The knight on b4 can land on the third rank near the centre."],"explanation":["Da d3 il cavallo attacca f2 e f4. Il re bianco deve muoversi.","From d3 the knight attacks f2 and f4. The white king must move."]},
    {"prompt":["Incassa il vantaggio prima che la donna possa fuggire.","Collect the material before the queen escapes."],"hint":["Il secondo bersaglio è ancora in f4.","The second target is still on f4."],"explanation":["Il cavallo cattura la donna. Lo scacco precedente ha impedito al Bianco di salvarla.","The knight takes the queen. The previous check stopped White from saving her."]}
  ]), // lichess.org/training/003r5
  "lab-008y3":problem("lab-008y3",["Il re davanti alla donna","King in front of queen"],
    "8/4R3/p4kpp/3B4/5q2/8/5P1P/6K1 w - - 6 41","Rf7+ Ke5 Rxf4",[
    {"prompt":["Dai scacco lungo la colonna che contiene anche la donna nera.","Check along the file that also holds the black queen."],"hint":["La torre può dare scacco dalla settima traversa su una casa protetta dall’alfiere.","Check from a square on the seventh rank covered by your bishop."],"explanation":["La torre su f7 è difesa dall’alfiere d5. Il re nero deve lasciare libera la linea verso la donna.","The bishop on d5 protects f7. The black king has to clear the line towards the queen."]},
    {"prompt":["Ora trasforma l’infilata in un guadagno di materiale.","Now turn the skewer into a material gain."],"hint":["Segui la colonna f fino alla quarta traversa.","Follow the f-file down to the fourth rank."],"explanation":["Hai preso la donna. Anche se il re cattura la torre in f4, resta al Bianco un alfiere in più.","You took the queen. Even if the king captures the rook on f4, White has an extra bishop."]}
  ]), // lichess.org/training/001xl
  "lab-00jr7":problem("lab-00jr7",["Due alfieri e un sacrificio","Two bishops and a sacrifice"],
    "r2q3k/5P2/2n3Bp/3p2pP/pp1b2Q1/6B1/1PP5/6K1 w - - 0 40","Qxd4+ Nxd4 Be5+ Qf6 Bxf6#",[
    {"prompt":["Elimina con scacco il pezzo nero che controlla e5.","Capture the black piece controlling e5 with check."],"hint":["La donna può raggiungere d4 sulla quarta traversa.","The queen can reach d4 along the fourth rank."],"explanation":["Dopo la ripresa del cavallo l’alfiere nero non può più impedire l’ingresso in e5.","Once the knight recaptures, the black bishop can no longer cover e5."]},
    {"prompt":["Dai scacco sfruttando la diagonale verso h8.","Check along the diagonal towards h8."],"hint":["L’alfiere in g3 può raggiungere la casa appena liberata dal controllo nemico.","The bishop on g3 can reach the square you just cleared of enemy control."],"explanation":["L’alfiere da e5 punta verso h8. Il Nero interpone la donna.","The bishop on e5 aims at h8. Black blocks with the queen."]},
    {"prompt":["Rimuovi l’ultimo ostacolo con matto.","Remove the final obstacle with mate."],"hint":["Il pezzo che dà scacco può prendere in f6.","The checking piece can capture on f6."],"explanation":["L’alfiere f6 dà matto. L’altro alfiere in g6 controlla h7 e il pedone f7 controlla g8.","The f6 bishop mates. The other bishop on g6 covers h7 and the f7 pawn covers g8."]}
  ]), // lichess.org/training/00rw0
  "lab-04ndo":problem("lab-04ndo",["L’ingresso dalla prima","Enter from the first rank"],
    "r1bq1r1k/2p1b2p/p1np2p1/1p4P1/n3Pp2/P1PP1Q2/BP3P2/RNB1K2R w KQ - 0 16","Rxh7+ Kxh7 Qh1+ Bh3 Qxh3+ Kg7 Qh6#",[
    {"prompt":["Apri la colonna del re avversario con un sacrificio.","Open the enemy king’s file with a sacrifice."],"hint":["Guarda il pedone davanti al re in h8.","Look at the pawn in front of the king on h8."],"explanation":["Dopo la cattura della torre il re è esposto. La torre ha liberato anche la casa h1.","After taking the rook the king is exposed. The rook has also cleared h1."]},
    {"prompt":["Quale scacco sfrutta entrambe le case liberate?","Which check takes advantage of both cleared squares?"],"hint":["Raggiungi la prima traversa con la donna.","Bring the queen to the first rank."],"explanation":["La donna entra da h1 con scacco. Il Nero può cercare riparo interponendo l’alfiere.","The queen checks from h1. Black can try to shelter behind the bishop."]},
    {"prompt":["Elimina il blocco con scacco.","Eliminate the blockade with check."],"hint":["La donna può raggiungere h3.","Your queen can reach h3."],"explanation":["Il re deve abbandonare la colonna h. Ora diventa importante il pedone bianco in g5.","The king has to leave the h-file. The white pawn on g5 now matters."]},
    {"prompt":["Dai matto su una casa difesa dal pedone.","Mate on a square guarded by the pawn."],"hint":["Cerca la casa sulla sesta traversa.","Look on the sixth rank."],"explanation":["Il pedone protegge h6. L’alfiere in a2 controlla g8, quindi il re non può risalire.","The pawn guards h6. The bishop on a2 covers g8, preventing the king from escaping."]}
  ]), // lichess.org/training/03CZE
  "lab-037d4":problem("lab-037d4",["La cattura invisibile","The hidden capture"],
    "8/4R1pp/5pk1/1p1b4/2p2PPP/8/2r2B2/6K1 w - - 0 38","f5+ Kh6 Be3+ g5 fxg6+ Kxg6 h5#",[
    {"prompt":["Dai scacco con il pedone che libera la diagonale di un alfiere.","Check with the pawn that clears a bishop’s diagonal."],"hint":["Il pedone della colonna f può attaccare il re in g6.","The f-pawn can attack the king on g6."],"explanation":["La spinta in f5 fa arretrare il re verso h6 e libera f4 per la diagonale dell’alfiere.","Pushing to f5 drives the king to h6 and clears f4 for the bishop’s diagonal."]},
    {"prompt":["Attiva l’alfiere dando un nuovo scacco sulla diagonale.","Activate the bishop with another diagonal check."],"hint":["Da e3 puoi raggiungere h6 attraverso f4 e g5.","From e3 you can reach h6 through f4 and g5."],"explanation":["Il Nero chiude la diagonale con una spinta di due case. La risposta speciale è possibile solo ora.","Black blocks the diagonal with a double pawn push. Your special reply is only available now."]},
    {"prompt":["Come riapri la diagonale dando scacco di scoperta?","How can you reopen the diagonal with discovered check?"],"hint":["Pensa alla cattura en passant con il pedone in f5.","Consider an en passant capture with the f5 pawn."],"explanation":["La cattura in g6 rimuove il pedone da g5. Lo scacco viene dall’alfiere e3.","Capturing on g6 removes the pawn on g5. The bishop on e3 gives check."]},
    {"prompt":["Dai matto con un altro pedone.","Use another pawn to deliver mate."],"hint":["Il re in g6 è a un passo dalla colonna h.","The king on g6 is one file away from the h-pawn."],"explanation":["Il pedone h5 dà matto, protetto dal pedone g4. La torre in e7 impedisce al re di risalire.","The pawn on h5 mates, guarded by g4. The rook on e7 cuts off the king’s retreat."]}
  ]), // lichess.org/training/062e9
  "pawn":problem("pawn",["Il salto giusto","Find the jump"],
    "7k/8/8/8/4r3/2N5/8/6K1 w - - 0 1","Nxe4",[
    {prompt:["Cattura la torre in una mossa.","Capture the rook in one move."],
     hint:["Dal cavallo conta due case a destra e una in alto.","Count two squares right and one up from the knight."],
     explanation:["Il cavallo salta da c3 a e4. Per catturare deve atterrare sulla casa occupata dalla torre.","The knight jumps from c3 to e4. To capture the rook it must land on the square the rook occupies."]}
  ]),
  "pawn-takes":problem("pawn-takes",["Difesa attiva","An active defence"],
    "k3r3/8/8/8/8/5P2/2B5/4K3 w - - 0 1","Be4+ Rxe4+ fxe4",[
    {prompt:["Sei sotto scacco. Puoi rispondere dando scacco a tua volta?","You are in check. Can you answer with a check of your own?"],
     hint:["Incrocia la colonna della torre con la diagonale che arriva in a8.","Find where the rook’s file crosses the diagonal to a8."],
     explanation:["L’alfiere blocca la torre e dà scacco lungo la diagonale. Il pedone f3 protegge il blocco.","The bishop blocks the e-file and checks along the diagonal. The f3 pawn covers the blocking square."]},
    {prompt:["La torre ha preso l’alfiere. Elimina lo scacco senza spostare il re.","The rook took your bishop. Get out of check without moving the king."],
     hint:["Il pedone cattura in diagonale, anche quando il re è sotto scacco.","A pawn captures diagonally, even when your king is in check."],
     explanation:["Hai scambiato un alfiere per una torre. Prima di interporre un pezzo, verifica sempre chi può riprendere.","You traded a bishop for a rook. Before you block, check which piece can recapture."]}
  ]),
  "centre":problem("centre",["Arrocco con il Nero","Castle as Black"],
    "e4 e5 Nf3 Nc6 Bc4 Nf6 d3","Bc5 c3 O-O",[
    {prompt:["Libera l’ultima casa tra il re e la torre di h8 mirando al punto debole f2.","Clear the last square between your king and the h8 rook while aiming at f2."],
     hint:["Trova sulla diagonale di f2 una casa raggiungibile dall’alfiere di f8.","Find a square on the f2 diagonal that the f8 bishop can reach."],
     explanation:["Da c5 l’alfiere attacca f2. Sviluppi un pezzo e prepari l’arrocco con lo stesso tempo.","On c5 the bishop attacks f2. One move develops a piece and prepares castling."]},
    {prompt:["Il Bianco prepara una spinta al centro. Metti il re al sicuro.","White is preparing a central push. Get your king to safety."],
     hint:["Muovi il re di due case verso la torre più vicina.","Move your king two squares towards the nearer rook."],
     explanation:["Re in g8, torre in f8. Prima di arroccare controlla che il re non sia sotto scacco e non attraversi né raggiunga case attaccate.","King on g8, rook on f8. You cannot castle out of, through or into check."]}
  ]),
  "fork":problem("fork",["Due bersagli","Two targets"],
    "8/7k/8/8/1n6/8/1Q6/4K3 b - - 0 1","Nd3+ Kf1 Nxb2",[
    {prompt:["Attacca la donna con scacco. Guarda la posizione dal lato del Nero.","Attack the queen with check. You are playing Black."],
     hint:["Cerca una casa da cui il cavallo raggiunge sia e1 sia b2.","Find a square from which the knight reaches both e1 and b2."],
     explanation:["Il cavallo in d3 attacca re e donna. Lo scacco obbliga il Bianco a occuparsi del re.","On d3 the knight attacks king and queen. White has to deal with the check first."]},
    {prompt:["Il re è fuggito. Trasforma il doppio in materiale.","The king has escaped. Cash in the fork."],
     hint:["Segui il secondo ramo del doppio.","Follow the second arm of the fork."],
     explanation:["La donna in b2 era indifesa. Una volta forzata la risposta, controlla il bersaglio prima di cercare altri scacchi.","The queen on b2 was loose. After forcing the reply, check your target before hunting for more checks."]}
  ]),
  "promotion":problem("promotion",["La scelta in ottava","The eighth rank"],
    "8/q1P1k3/8/8/8/8/7P/7K w - - 0 1","c8=N+ Kd7 Nxa7",[
    {prompt:["Promuovi con scacco e attacca la donna nello stesso tempo.","Promote with check while attacking the queen."],
     hint:["Quale pezzo attaccherebbe sia e7 sia a7 dalla casa di promozione?","Which piece would attack both e7 and a7 from the promotion square?"],
     explanation:["La donna in c8 non darebbe scacco. Il cavallo obbliga il re a muoversi prima che la donna nera possa fuggire.","A queen on c8 would not give check. A knight forces the king to move before Black can save the queen."]},
    {prompt:["Ora elimina il pezzo più forte del Nero.","Now remove Black’s strongest piece."],
     hint:["Dalla casa c8 il cavallo arriva sul bordo della scacchiera.","From c8 the knight can jump to the edge of the board."],
     explanation:["La sottopromozione ha eliminato la donna e hai ancora il pedone h2. Senza quel pedone, re e cavallo non basterebbero per il matto.","The underpromotion removed the queen and you still have the h2 pawn. Without it, king and knight alone cannot mate."]}
  ]),
  "italian":problem("italian",["Italiana a centro aperto","Open Italian"],
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6","d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2",[
    {prompt:["Nella lezione hai giocato d3. Ora sfrutta c3 per aprire subito il centro contro l’alfiere c5.","You played d3 in the lesson. Now use c3 to open the centre immediately against the c5 bishop."],
     hint:["Quale spinta di due case attacca sia e5 sia c5?","Which two-square pawn push attacks both e5 and c5?"],
     explanation:["La spinta d4 attacca due bersagli. Rispetto a d3 guadagni spazio subito, ma il re è ancora al centro.","The d4 push attacks two targets. Compared with d3 you gain space at once, but your king is still in the centre."]},
    {prompt:["Riprendi conservando due pedoni affiancati al centro.","Recapture with two pawns side by side in the centre."],
     hint:["Quale pedone avevi preparato per lo scambio?","Which pawn did you prepare for this exchange?"],
     explanation:["I pedoni d4 ed e4 controllano quattro case della quinta traversa. Lasciando c3 libera, però, hai aperto una diagonale verso il re.","The d4 and e4 pawns control four squares on the fifth rank. Vacating c3 also opened a diagonal towards your king."]},
    {prompt:["Neutralizza lo scacco proponendo il cambio degli alfieri.","Meet the check by offering a bishop trade."],
     hint:["Interponi l’alfiere che deve ancora uscire.","Block with the bishop that has yet to develop."],
     explanation:["In d2 l’alfiere para lo scacco e sfida quello in b4. Bloccare col cavallo in c3 porterebbe a una variante più tattica.","On d2 your bishop blocks the check and challenges the one on b4. Blocking with the knight on c3 leads to a sharper line."]},
    {prompt:["Riprendi sviluppando un pezzo che non hai ancora mosso.","Recapture while developing a piece you have not moved yet."],
     hint:["Lascia in f3 il cavallo che protegge d4.","Leave the knight that guards d4 on f3."],
     explanation:["Il cavallo b1 entra in gioco e difende e4. Il prossimo obiettivo è arroccare prima che il Nero attacchi il centro.","The b1 knight develops and defends e4. Your next task is to castle before Black challenges the centre."]}
  ]),
  "sicilian":problem("sicilian",["Drago accelerato","Accelerated Dragon"],
    "e4 c5 Nf3 Nc6 d4","cxd4 Nxd4 g6 Nc3 Bg7",[
    {prompt:["Gioca la Siciliana con il Nero. Cedi un pedone laterale per un pedone centrale.","Play the Sicilian as Black. Exchange a flank pawn for a central pawn."],
     hint:["Il pedone in c5 può togliere al Bianco il controllo di e5.","The c5 pawn can take away White’s control of e5."],
     explanation:["Il cambio in d4 apre la colonna c per la torre nera. Il Bianco ottiene in cambio un cavallo attivo.","The exchange on d4 opens the c-file for a black rook. In return White gets an active knight."]},
    {prompt:["Prepara il fianchetto senza muovere il pedone d7.","Prepare a fianchetto without moving your d7 pawn."],
     hint:["Fai spazio all’alfiere sulla diagonale h8–a1.","Make room for the bishop on the h8–a1 diagonal."],
     explanation:["Con g6 prepari il Drago accelerato. Risparmi il tempo di d6 per poter spingere in d5 in una volta sola se la posizione lo permette.","With g6 you prepare the Accelerated Dragon. Skipping d6 keeps the option of playing d5 in one go when the position allows."]},
    {prompt:["Completa il fianchetto e metti pressione al centro.","Complete the fianchetto and put pressure on the centre."],
     hint:["Quale casa permette di puntare al cavallo d4 da lontano?","Which square lets you target the d4 knight from a distance?"],
     explanation:["Da g7 l’alfiere guarda d4 e, dietro il cavallo, c3. Prima di aprire il centro valuta cosa cambierebbe su questa diagonale.","From g7 the bishop eyes d4 and, beyond it, c3. Before opening the centre, assess what would change on this diagonal."]}
  ]),
  "opposition":problem("opposition",["Il re fa strada","Lead with the king"],
    "8/4k3/8/3K4/4P3/8/8/8 w - - 0 1","Ke5 Kd7 Kf6 Ke8 e5",[
    {prompt:["Conquista l’opposizione davanti al pedone. Tocca al Bianco.","Take the opposition in front of your pawn. White to move."],
     hint:["Allinea i re sulla stessa colonna con una sola casa fra loro.","Put the kings on the same file with just one square between them."],
     explanation:["Il Nero deve cedere terreno. Con il pedone in e4 le case chiave sono d6, e6 e f6.","Black must yield ground. With the pawn on e4 the key squares are d6, e6 and f6."]},
    {prompt:["Il re nero è andato a sinistra. Entra dal lato opposto.","Black’s king went left. Enter on the opposite side."],
     hint:["Quale casa chiave ha appena smesso di controllare?","Which key square did Black just stop covering?"],
     explanation:["Il re in f6 protegge e5, e6 ed e7. Hai guadagnato spazio prima di impegnare il pedone.","Your king on f6 covers e5, e6 and e7. You gained space before committing the pawn."]},
    {prompt:["Ora accorcia la distanza tra re e pedone.","Now close the gap between your king and pawn."],
     hint:["Il re protegge già la prossima casa del pedone.","Your king already guards the pawn’s next square."],
     explanation:["Il pedone avanza sotto scorta. Con il re davanti puoi usare le spinte successive come tempi di riserva.","The pawn advances under escort. Keeping your king ahead lets you use later pawn moves as spare tempi."]}
  ]),
  "evans":problem("evans",["Il gambetto danese","Danish Gambit"],
    "e4 e5 d4 exd4","c3 dxc3 Bc4 cxb2 Bxb2",[
    {prompt:["Offri un secondo pedone per deviare quello in d4 e liberare la diagonale della donna verso a4.","Offer another pawn to lure the d4 pawn away and clear the queen’s diagonal to a4."],
     hint:["Quale pedone può sfidare d4 senza muovere un pezzo?","Which pawn can challenge d4 without moving a piece?"],
     explanation:["Dopo c3 il Nero può accettare o restituire il materiale. Qui studiamo cosa succede se continua a prendere.","After c3 Black can accept or return the material. We will examine what happens if Black keeps taking."]},
    {prompt:["Invece di riprendere, offri anche b2 e sviluppa l’alfiere contro f7.","Instead of recapturing, offer b2 as well and develop a bishop against f7."],
     hint:["La diagonale a2–g8 è libera.","The a2–g8 diagonal is open."],
     explanation:["L’alfiere c4 prende di mira f7. Il prezzo per sviluppare entrambi gli alfieri sarà di due pedoni netti.","The c4 bishop targets f7. Developing both bishops this quickly will cost two pawns in total."]},
    {prompt:["Togli il pedone prima che prenda la torre. Apri una seconda diagonale contro il re.","Remove the pawn before it takes your rook. Open a second diagonal towards the king."],
     hint:["Quale pezzo di c1 guadagna una diagonale lunga?","Which piece on c1 gains a long diagonal?"],
     explanation:["Gli alfieri puntano su f7 e g7. Sei sotto di due pedoni, quindi ogni cambio che spegne l’attacco favorisce il difensore.","Your bishops target f7 and g7. You are down two pawns, so trades that blunt the attack favour the defender."]}
  ]),
  "discovery":problem("discovery",["La ripresa avvelenata","The poisoned recapture"],
    "3r2k1/3q1ppp/8/8/6B1/8/8/4R1K1 w - - 0 1","Bxd7 Rxd7 Re8#",[
    {prompt:["Il Nero conta sulla torre per difendere la donna. Cattura la donna dopo aver calcolato la ripresa.","Black relies on the rook to defend the queen. Calculate the recapture, then take the queen."],
     hint:["Se la torre lascia l’ottava traversa, quale scacco diventa decisivo?","If the rook leaves the back rank, which check becomes decisive?"],
     explanation:["L’alfiere in d7 attira la torre lontano dalla difesa di e8. Il Nero farebbe meglio a rinunciare alla ripresa.","The bishop on d7 lures the rook away from e8. Black would be better off declining the recapture."]},
    {prompt:["Il Nero ha ripreso. Trova il matto in una.","Black recaptured. Find mate in one."],
     hint:["I tre pedoni impediscono al re di scendere.","The three pawns stop the king from stepping down."],
     explanation:["La torre d7 non può tornare in tempo. La ripresa apparentemente naturale ha tolto al re la sua unica difesa.","The d7 rook cannot get back in time. A natural recapture cost the king its only defender."]}
  ]),
  "breakthrough":problem("breakthrough",["Il diversivo lontano","The distant decoy"],
    "8/8/4k1p1/5p2/P2K1P2/6P1/8/8 w - - 0 1","a5 Kd6 a6 Kc6 Ke5 Kb6 Kf6",[
    {prompt:["Crea una minaccia sull’ala di donna per allontanare il re dai pedoni f5 e g6.","Create a queenside threat to draw the king away from f5 and g6."],
     hint:["Il pedone più lontano ha già la strada libera.","Your most distant pawn already has a clear path."],
     explanation:["Il passato a5 vale per il tempo che costa fermarlo. Il tuo obiettivo reale è entrare sull’altra ala.","The a5 passer is valuable because it takes time to stop. Your real target is the other wing."]},
    {prompt:["Costringi il re a fare un altro passo verso il bordo.","Force the king another step towards the edge."],
     hint:["Porta il passato a due mosse dalla promozione.","Bring the passer within two moves of promotion."],
     explanation:["Se il re lascia correre il pedone, promuovi. Se lo insegue, abbandona la difesa di e5.","If the king ignores your pawn, you promote. If it gives chase, it gives up control of e5."]},
    {prompt:["Il Nero raggiunge il passato. Cambia fronte e attacca f5 con il re.","Black can catch the passer. Switch wings and attack f5 with your king."],
     hint:["Occupa la casa che il re nero ha appena ceduto.","Occupy the square Black’s king just gave up."],
     explanation:["In e5 il re attacca f5 e si prepara ad aggirarlo. Il pedone g6 per ora difende f5.","On e5 your king attacks f5 and prepares to go around it. The g6 pawn still defends f5."]},
    {prompt:["Attacca la base della catena di pedoni.","Attack the base of the pawn chain."],
     hint:["Avvicinati al pedone che difende f5.","Approach the pawn that guards f5."],
     explanation:["Il re entra in f6 per prendere g6 e poi f5. Hai scambiato un passato lontano per l’accesso a due pedoni.","The king enters f6 to take g6 and then f5. You traded a distant passer for access to two pawns."]}
  ]),
  "minority":problem("minority",["Il bloccatore","The blockader"],
    "r2q1rk1/pp1bnppp/4p3/8/3P4/3B1N2/PP3PPP/R2Q1RK1 b - - 0 1","Nd5",[
    {prompt:["Il Bianco vorrebbe liberarsi del pedone isolato spingendolo. Bloccalo con un pezzo leggero difeso.","White wants to liquidate the isolated pawn by advancing it. Block it with a protected minor piece."],
     hint:["Un cavallo resta attivo anche se il pedone davanti a lui non si muove.","A knight remains active even when the pawn in front cannot move."],
     explanation:["Il cavallo d5 blocca d4 e controlla c3 ed e3. Il pedone e6 lo sostiene. Senza pedoni c ed e, il Bianco non può scacciarlo con un pedone vicino.","The d5 knight blocks d4 and controls c3 and e3. The e6 pawn supports it. With no c- or e-pawn, White cannot drive it away with a neighbouring pawn."]}
  ]),
  "opera":problem("opera",["La trappola di Légal","Légal’s trap"],
    "e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6","Nxe5 Bxd1 Bxf7+ Ke7 Nd5#",[
    {prompt:["Il cavallo f3 sembra inchiodato. Sacrifica la donna solo dopo aver calcolato il matto se il Nero la prende.","The f3 knight looks pinned. Offer your queen only after calculating mate if Black takes it."],
     hint:["Quale cattura del cavallo apre la diagonale g4–d1 e aggiunge pressione a f7?","Which knight capture opens g4–d1 and adds pressure to f7?"],
     explanation:["Il cavallo in e5 rinforza l’attacco a f7. Il Nero può limitare i danni ritirando l’alfiere, ma nella nostra linea accetta la donna.","The e5 knight reinforces the attack on f7. Black can limit the damage by retreating the bishop, but accepts the queen in this line."]},
    {prompt:["Ora il re deve uscire. Dai scacco sulla casa protetta dal cavallo e5.","Draw the king out. Check on the square protected by the e5 knight."],
     hint:["Usa l’alfiere sulla diagonale a2–g8.","Use the bishop on the a2–g8 diagonal."],
     explanation:["Il re non può prendere l’alfiere in f7. La casa e7 è la sua unica uscita.","The king cannot capture the f7 bishop. Its only exit is e7."]},
    {prompt:["Chiudi la rete con il pezzo che finora non ha partecipato all’attacco.","Finish with the piece that has yet to join the attack."],
     hint:["Il cavallo c3 può dare scacco controllando anche e7 dalla quinta traversa.","The c3 knight can check from the fifth rank."],
     explanation:["I due cavalli e l’alfiere coprono le fughe. Il sacrificio funziona contro la cattura della donna, non contro ogni difesa.","The two knights and bishop cover the escapes. The sacrifice leads to mate against the queen capture, not against every defence."]}
  ]),
  "lucena":problem("lucena",["Taglia fuori il re","Cut off the king"],
    "4K3/4P1k1/8/8/8/8/3r4/R7 w - - 0 1","Rg1+ Kf6 Kf8 Re2 e8=Q Rxe8+ Kxe8",[
    {prompt:["Dai scacco dalla prima traversa per liberare f8 al tuo re.","Check from the first rank to make f8 available to your king."],
     hint:["La torre può allontanare il re nero dalla settima traversa o costringerlo sul bordo.","Your rook can drive the king off the seventh rank or push it to the edge."],
     explanation:["Lo scacco sulla colonna g cambia la geometria. Nella variante il re si avvicina al pedone, ma perde il controllo di f8.","Checking on the g-file changes the geometry. In this line the king approaches the pawn but gives up control of f8."]},
    {prompt:["Libera la casa di promozione restando a contatto con il pedone sul lato della tua torre.","Clear the promotion square while staying beside your pawn on your rook’s side."],
     hint:["Sposta il re di una casa verso la colonna g.","Step one square towards the g-file."],
     explanation:["Da f8 proteggi e7 ed e8. Anche se la torre si porta dietro il pedone, puoi cambiare il pedone per la torre.","From f8 you cover e7 and e8. Even if the rook gets behind your pawn, you can trade the pawn for the rook."]},
    {prompt:["La torre si è messa dietro il pedone. Promuovi al pezzo più potente.","The rook is behind the pawn. Promote to the most powerful piece."],
     hint:["Conta il materiale che rimarrebbe dopo lo scambio in e8.","Count the material left after a trade on e8."],
     explanation:["La nuova donna è difesa dal re. Se il Nero la cattura, resta la tua torre contro il re solo.","The new queen is defended by your king. If Black takes it you keep a rook against a bare king."]},
    {prompt:["Elimina lo scacco e passa al finale elementare.","End the check and reach the basic ending."],
     hint:["Il re può riprendere in e8.","The king can recapture on e8."],
     explanation:["Hai convertito il vantaggio in un finale di re e torre contro re. Ora restringi lo spazio del re avversario una traversa alla volta.","You converted to king and rook against king. Now restrict the enemy king one rank at a time."]}
  ]),
  "reti-chase":problem("reti-chase",["La strada diagonale","The diagonal route"],
    "8/8/4k3/2K2p2/P7/8/8/8 w - - 0 1","Kd4 f4 Ke4 f3 Kxf3",[
    {prompt:["Evita una corsa fra due donne. Inizia ad avvicinarti al pedone nero e alla prima traversa con un solo passo.","Avoid a two-queen race. Get closer to the black pawn and the first rank in a single step."],
     hint:["Confronta d5 e d4. Quale delle due è legale e si avvicina anche alla prima traversa?","Compare d5 and d4. Which is legal and also gets closer to the first rank?"],
     explanation:["Il re nero controlla d5. In d4 il tuo re resta nel quadrato del pedone anche dopo la spinta in f4.","Black’s king controls d5. On d4 your king stays inside the pawn’s square even after the push to f4."]},
    {prompt:["Attacca il pedone da una casa che si oppone al re nero sulla stessa colonna.","Attack the pawn from a square that also takes vertical opposition."],
     hint:["Fra i due re deve rimanere una sola casa.","Leave exactly one square between the kings."],
     explanation:["Il re in e4 attacca il pedone e controlla la sua prossima casa. Il Nero non può affiancarlo con il re.","On e4 your king attacks the pawn and covers its next square. Black cannot bring the king alongside it."]},
    {prompt:["Ferma il passato prima che arrivi in seconda traversa.","Stop the passer before it reaches the second rank."],
     hint:["Controlla se il re nero difende f3.","Check whether Black’s king protects f3."],
     explanation:["Hai fermato la promozione. Il Nero può ancora raggiungere il pedone a4. Intercettare un passato non garantisce di vincere il finale.","You stopped promotion. Black can still catch the a4 pawn. Intercepting a passer does not guarantee a win."]}
  ]),
  "evergreen":problem("evergreen",["La rete di Anastasia","Anastasia’s net"],
    "5rk1/5ppp/8/R2N4/8/3Q4/8/2K5 w - - 0 1","Ne7+ Kh8 Qxh7+ Kxh7 Rh5#",[
    {prompt:["Calcola un matto in tre. Prima restringi il re con uno scacco che libera anche la quinta traversa.","Calculate mate in three. Start with a check that also clears the fifth rank."],
     hint:["Dove può andare il cavallo per controllare g8 e g6?","Where can the knight control both g8 and g6?"],
     explanation:["Il cavallo in e7 forza il re in h8 e libera il passaggio alla torre. Il pedone g7 diventerà un ostacolo per il proprio re.","The knight on e7 forces the king to h8 and clears the rook’s path. The g7 pawn will block its own king."]},
    {prompt:["Rimuovi l’ultimo ostacolo sulla colonna h con scacco.","Remove the last obstacle on the h-file with check."],
     hint:["Cerca un sacrificio che obblighi il re a scendere di una traversa.","Find a sacrifice that forces the king down one rank."],
     explanation:["Il re deve accettare la donna. Il cavallo copre le due case di fuga ai lati del pedone g7.","The king must take the queen. Your knight covers both escape squares beside the g7 pawn."]},
    {prompt:["Sfrutta la traversa che hai liberato alla prima mossa.","Use the rank cleared on your first move."],
     hint:["La colonna h è aperta.","The h-file is open."],
     explanation:["La torre chiude la colonna, il cavallo controlla g6 e g8, il pedone nero occupa g7. Verificare tutte e tre le case rende possibile il sacrificio.","The rook closes the file, the knight covers g6 and g8, and Black’s pawn occupies g7. Accounting for all three squares justifies the sacrifice."]}
  ]),
  "byrne-opening":problem("byrne-opening",["Il mulinello","The windmill"],
    "5nk1/1p3pp1/7p/1q4BQ/8/6R1/5P1P/6K1 w - - 0 1","Bf6 Qxh5 Rxg7+ Kh8 Rxf7+ Kg8 Rg7+ Kh8 Rxb7+ Kg8 Rg7+ Kh8 Rg5+ Kh7 Rxh5",[
    {prompt:["La donna bianca è schermata dall’alfiere. Offrila per preparare uno scacco di scoperta sulla grande diagonale.","Your bishop shields the white queen. Offer her to set up a discovered check on the long diagonal."],
     hint:["Cerca una casa da cui l’alfiere difenda l’ingresso della torre in g7 e punti verso h8.","Find a square from which the bishop guards the rook’s entry on g7 and aims at h8."],
     explanation:["In f6 l’alfiere protegge g7. Se la donna nera prende in h5, la torre entra con guadagno di tempo.","On f6 the bishop protects g7. If Black takes on h5 your rook gets in with tempo."]},
    {prompt:["Guadagna l’accesso alla settima traversa con scacco.","Enter the seventh rank with check."],
     hint:["L’alfiere protegge la casa davanti al re.","The bishop guards the square in front of the king."],
     explanation:["Il re in h8 sarà sulla diagonale dell’alfiere. Ogni volta che la torre lascia g7, si riapre lo scacco.","On h8 the king will be on the bishop’s diagonal. Every time your rook leaves g7 it uncovers check."]},
    {prompt:["Apri la diagonale eliminando il primo pedone sulla settima.","Open the diagonal by removing the first pawn on the seventh rank."],
     hint:["Puoi catturare in f7 senza perdere il tempo di scacco.","You can take on f7 without losing the check."],
     explanation:["Lo scacco viene dall’alfiere f6. Il re è obbligato a tornare in g8.","The bishop on f6 gives the check. The king must return to g8."]},
    {prompt:["Riporta il re nell’angolo prima di cercare altro materiale.","Drive the king back to the corner before taking more material."],
     hint:["Ripristina lo scacco diretto della torre.","Restore the direct rook check."],
     explanation:["La torre torna in g7. Il pedone f7 è sparito e la settima traversa è aperta fino a b7.","Your rook returns to g7. With the f7 pawn gone, the seventh rank is open all the way to b7."]},
    {prompt:["Raccogli il pedone lontano dando un nuovo scacco di scoperta.","Take the distant pawn with another discovered check."],
     hint:["Segui la settima traversa fino all’ala di donna.","Follow the seventh rank to the queenside."],
     explanation:["In b7 la torre riapre la diagonale. Sulla settima traversa controlla anche h7. Il re deve tornare in g8.","On b7 your rook clears the diagonal. The rook also keeps h7 under control. The king must return to g8."]},
    {prompt:["Ripeti lo scacco diretto per preparare l’uscita dal mulinello.","Repeat the direct check to prepare an exit from the windmill."],
     hint:["Il punto di ritorno è ancora difeso dall’alfiere.","The return square is still covered by the bishop."],
     explanation:["Adesso cerca un ultimo scacco di scoperta che attacchi anche la donna in h5.","Now look for one last discovered check that also attacks the queen on h5."]},
    {prompt:["Apri la diagonale e attacca la donna sulla quinta traversa.","Open the diagonal and attack the queen on the fifth rank."],
     hint:["Scendi di due case senza cambiare colonna.","Move down two squares on the same file."],
     explanation:["Da g5 la torre attacca la donna. Il Nero deve prima rispondere allo scacco dell’alfiere.","From g5 the rook attacks the queen. Black must first answer the bishop check."]},
    {prompt:["Concludi recuperando la donna.","Finish by regaining the queen."],
     hint:["La torre è a una casa dal bersaglio.","Your rook is one square from the target."],
     explanation:["Hai recuperato la donna e tolto tre pedoni. La risorsa decisiva era poter scegliere dove fermare la torre durante ogni scacco di scoperta.","You won back the queen and removed three pawns. The key was choosing where to stop the rook on each discovered check."]}
  ]),
  "capa-king":problem("capa-king",["Promozione di precisione","Precision promotion"],
    "8/k1P5/8/2K5/8/8/8/8 w - - 0 1","c8=R Kb7 Rc6 Ka7 Rb6 Ka8 Kc6 Ka7 Kc7 Ka8 Ra6#",[
    {prompt:["Promuovi subito. Conserva abbastanza materiale per il matto, ma lascia al re almeno una casa.","Promote now. Keep enough material to mate while leaving the king at least one move."],
     hint:["Conta le fughe del re a7 dopo una promozione a donna. Quali case copre in più rispetto alla torre?","Count the a7 king’s escapes after queening. Which extra squares does a queen cover compared with a rook?"],
     explanation:["La donna coprirebbe a6 e b7 causando stallo. La torre lascia entrambe le case e può dare matto con il re.","A queen would cover a6 and b7, causing stalemate. A rook leaves both squares and can mate with the king."]},
    {prompt:["Il re minaccia la torre. Mantienila sulla colonna c sotto la protezione del tuo re.","The king threatens your rook. Keep it on the c-file under the protection of your king."],
     hint:["Scendi sulla traversa appena sopra il re bianco.","Drop to the rank just above the white king."],
     explanation:["Da c6 la torre taglia la sesta traversa. Il re c5 la difende e impedisce al re nero di scendere.","The c6 rook cuts off the sixth rank. The c5 king protects it and stops Black from stepping down."]},
    {prompt:["Restringi la gabbia a due case adiacenti sulla colonna a.","Shrink the box to two adjacent squares on the a-file."],
     hint:["Sposta la torre sulla colonna b restando sotto la protezione del re.","Move the rook to the b-file while keeping it protected."],
     explanation:["La torre in b6 impedisce al re di lasciare la colonna a. Ora è il re bianco a dover progredire.","The b6 rook keeps the king on the a-file. Now the white king needs to advance."]},
    {prompt:["Avvicina il re di una traversa lungo la colonna c.","Bring your king one rank closer along the c-file."],
     hint:["Non muovere la torre che taglia le fughe.","Keep the rook on its restricting square."],
     explanation:["Il re in c6 protegge b6 e b7. Il Nero è costretto a tornare in a7.","Your king on c6 covers b6 and b7. Black has to return to a7."]},
    {prompt:["Prendi l’opposizione orizzontale, lasciando a8 libera.","Take horizontal opposition while leaving a8 open."],
     hint:["Metti il re sulla stessa traversa del re nero.","Put the kings on the same rank."],
     explanation:["Da c7 il re controlla b6, b7 e b8. La torre può ora lasciare la colonna b senza aprire una fuga.","On c7 your king covers b6, b7 and b8. The rook can leave the b-file without opening an escape."]},
    {prompt:["Dai matto sulla colonna a.","Deliver mate on the a-file."],
     hint:["La torre deve controllare sia a8 sia a7.","Your rook must cover both a8 and a7."],
     explanation:["La torre dà scacco e il re chiude b7 e b8. Hai trasformato una possibile patta per stallo in un matto elementare.","The rook gives check and your king covers b7 and b8. You turned a potential stalemate into a basic mate."]}
  ]),
};
