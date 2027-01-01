import {fieldNotes} from "./workshops";
// Explanations for quiet moves and transitions that a check or an attack
// arrow alone does not explain. Move keys include the promotion piece.
type Pair=[string,string];
export const notes:Record<string,Record<string,Pair>>={
  ...fieldNotes,
  "lab-00cfq":{
    c7c8:["La torre taglia l’ottava traversa. Il Nero può solo mettere la sua torre in d8.","Your rook covers the back rank. Black can only block with the rook on d8."],
    c8d8:["Il re non ha vie di fuga. I pedoni occupano f7 e g7, il cavallo bianco controlla h7.","The king has no escape. Pawns occupy f7 and g7, and the white knight covers h7."]
  },
  "lab-005n7":{
    a4a8:["La torre attacca il re in h8. La donna nera deve lasciare c7 per chiudere la strada.","The rook attacks the king on h8. The black queen must leave c7 to block the attack."],
    a8b8:["I pedoni g7 e h7 impediscono al re di scendere. La torre sorveglia g8 e dà matto.","The pawns on g7 and h7 stop the king from stepping down. The rook covers g8 and delivers mate."]
  },
  "lab-008p4":{
    d4b3:["Il cavallo dà scacco al re d2 e attacca la torre a1. Il re deve rispondere per primo.","The knight checks the king on d2 and attacks the rook on a1. White must deal with the check first."],
    b3a1:["La torre cade perché il re non poteva salvarla e uscire dallo scacco con la stessa mossa.","The rook falls because the king could not save it and escape check with a single move."]
  },
  "lab-003jb":{
    e7g5:["Lo scacco passa per f4, e3 e d2. Nella direzione opposta la donna punta alla torre in h6.","The check runs through f4, e3 and d2. In the opposite direction the queen targets the rook on h6."],
    g5h6:["Hai guadagnato la torre senza esporre la donna a una ripresa immediata.","You won the rook without exposing your queen to an immediate recapture."]
  },
  "lab-008y3":{
    d5f6:["Lo scacco costringe il Nero a reagire. La torre in d1 ora vede la torre in d7.","Black must answer the check. Your rook on d1 now has a clear line to d7."],
    d1d7:["Lo scambio dei cavalli ha liberato la colonna d con guadagno di tempo.","The knight exchange cleared the d-file with tempo."]
  },
  "lab-0068b":{
    d2d7:["La donna in c8 difende la torre a8. Se riprende in d7, smette di proteggerla.","The queen on c8 guards the rook on a8. Recapturing on d7 abandons that duty."],
    f3a8:["La donna cattura la torre con scacco. Per una torre hai ottenuto un cavallo e una torre.","The queen captures the rook with check. You traded a rook for a knight and a rook."]
  },
  "lab-00jr7":{
    d3h7:["L’alfiere c2 protegge h7 lungo la diagonale appena liberata. Il re si sposta verso il centro.","The bishop on c2 protects h7 along the newly opened diagonal. The king steps towards the centre."],
    c2g6:["La donna protegge g6 e l’alfiere toglie al re la casa f7.","The queen covers g6 and the bishop takes f7 away from the king."],
    h7h8:["La donna controlla l’ottava traversa e l’alfiere impedisce la fuga in f7.","The queen controls the back rank while the bishop prevents an escape to f7."]
  },
  "lab-00nhk":{
    h1h8:["La torre costringe il re ad andare nell’angolo e lascia aperta la colonna h.","The rook draws the king into the corner and clears the h-file."],
    d1h5:["Il re deve lasciare h8. Il pedone in g6 controlla già h7.","The king must leave h8. The pawn on g6 already controls h7."],
    h5h7:["Il re non può prendere la donna. La torre in f8 e il pedone in g7 ostacolano la fuga.","The king cannot capture the queen. His own rook on f8 and pawn on g7 block the escape."]
  },
  "lab-04ndo":{
    h2h8:["L’alfiere viene attirato in h8. La seconda torre ora ha tutta la colonna libera.","The bishop is drawn to h8. The second rook now has a clear file."],
    h1h8:["Il re prende la seconda torre. Ora nessun alfiere può catturare un cavallo in f6.","The king takes the second rook. There is no longer a bishop that can take a knight on f6."],
    d2h6:["La donna scaccia il re dall’angolo e copre la casa g7.","The queen drives the king out of the corner and covers g7."],
    e4f6:["Il cavallo dà uno scacco che non si può bloccare. La donna chiude l’uscita sul lato h.","The knight gives a check that cannot be blocked. The queen closes the h-file exits."]
  },
  "lab-08gve":{
    g5f6:["Il cavallo è sparito. L’alfiere nero deve sostituirlo in f6 per fermare lo scacco.","The knight is gone. Black’s bishop takes its place on f6 to stop the check."],
    e6f6:["La torre nera da f8 è costretta a riprendere. La torre e8 ha perso la sua difesa.","The rook on f8 has to recapture. The e8 rook has lost its defender."],
    e1e8:["La torre superstite torna in f8, ma deve bloccare lo scacco davanti al proprio re.","The surviving rook returns to f8, forced to interpose in front of its king."],
    e8f8:["Il pedone h6 chiude g7. La torre bianca ha l’ultima traversa tutta per sé.","The h6 pawn covers g7. The white rook has the back rank to itself."]
  },
  "lab-037d4":{
    e7f8:["Il re entra sulla colonna delle due torri. Il pedone in f7 diventa il prossimo bersaglio.","The king steps onto the file of the doubled rooks. The pawn on f7 becomes the next target."],
    f4f7:["La torre in f1 sostiene l’attaccante. Il re deve spostarsi in e8.","The rook on f1 supports the attacker. The king moves to e8."],
    f7f8:["Ora la torre controlla l’ottava traversa. Il re scende in d7.","The rook now controls the back rank. The king steps down to d7."],
    f1f7:["Le due torri chiudono due traverse diverse. Il pedone d5 copre anche c6 ed e6.","The rooks seal two different ranks. The pawn on d5 also covers c6 and e6."]
  },
  "lab-07llu":{
    g4h2:["Il cavallo apre la strada al re verso g3, ma gli vieta il ritorno in f3.","The knight lets the king reach g3 but denies a retreat to f3."],
    f5f4:["Il pedone controlla g3. Il re si espone sulla colonna h.","The pawn covers g3. The king is exposed on the h-file."],
    e8h8:["La torre scaccia il re dalla colonna h. Il re bianco avanza in g5.","The rook drives the king off the h-file. White steps to g5."],
    h8h5:["Il pedone in g6 protegge la torre. Il cavallo in h2 impedisce la fuga in g4.","The pawn on g6 guards the rook. The knight on h2 prevents an escape to g4."]
  },
  rook:{
    a1a7:["La torre controlla tutta la settima traversa. Il re nero può muoversi solo sull’ottava.","The rook controls the entire seventh rank. Black’s king can only move along the eighth."],
    a7b7:["Cambiando colonna mantieni la barriera. Aspetta che il re si allontani dalla casa in cui darai scacco.","Switching files preserves the barrier. Wait until the king is far from the square where you plan to check."]
  },
  queen:{d1h5:["La strada passa per e2, f3 e g4. In h5 la donna può cambiare direzione alla prossima mossa.","The path runs through e2, f3 and g4. On h5 your queen can change direction on her next move."]},
  king:{e1f2:["La torre attacca tutta la colonna e. Ora il tuo re è fuori pericolo e controlla e2.","The rook attacks the entire e-file. Your king is now safe and controls e2."]},
  "pawn-takes":{e4d5:["Il pedone cambia colonna quando cattura. Se la donna lo riprende, potrai sviluppare un pezzo attaccandola.","A pawn changes files when it captures. If the queen takes it back, you can develop a piece while attacking her."]},
  hanging:{e3b3:["Il re in f6 è troppo lontano per riprendere in b3. La torre resta libera di dare scacco a distanza.","The king on f6 is too far away to recapture on b3. Your rook remains free to check from a distance."]},
  centre:{c2c4:["Il pedone c4 controlla d5 e b5. Il cavallo in f6 contesta d5, quindi servirà un secondo attaccante.","The c4 pawn controls d5 and b5. The f6 knight also covers d5, so you need a second attacker."]},
  fianchetto:{g2g3:["Il pedone libera g2 per l’alfiere. In cambio f3 e h3 perdono la protezione del pedone.","The pawn frees g2 for the bishop. In return f3 and h3 lose the pawn’s protection."]},
  mate:{a2a1:["Hai parato lo scacco. Ora la torre ha la colonna a libera e i pedoni neri impediscono al re di scendere.","You met the check. Your rook has a clear a-file and Black’s pawns prevent the king from escaping down the board."]},
  sicilian:{c5d4:["Lo scambio elimina il pedone centrale del Bianco e lascia al Nero la colonna c semiaperta.","The exchange removes White’s central pawn and gives Black a half-open c-file."]},
  gambit:{
    c2c4:["Se il Nero accetta, il pedone d5 abbandona il centro. Il Bianco potrà riprenderlo sviluppando un pezzo.","If Black accepts, the d5 pawn leaves the centre. White can later regain it while developing."],
    e2e3:["Ora l’alfiere f1 vede c4 attraverso e2 e d3. La spinta sostiene anche il pedone d4.","The f1 bishop now sees c4 through e2 and d3. The push also supports your d4 pawn."]
  },
  caro:{
    d7d5:["Il pedone c6 sostiene la spinta. Il pedone e4 è attaccato e l’alfiere c8 ha la diagonale libera.","The c6 pawn supports the push. You attack e4 and keep the c8 bishop’s diagonal open."],
    d5e4:["Dopo lo scambio il cavallo bianco dovrà esporsi in e4 per recuperare il pedone. Potrai svilupparti attaccandolo.","To recover the pawn White’s knight must come out to e4. You can develop with tempo by attacking it."]
  },
  french:{
    e7e6:["Il pedone e6 sosterrà d5 ma chiude la diagonale dell’alfiere c8. Per questo il momento della rottura centrale conta.","The e6 pawn will support d5 but shuts in the c8 bishop. This makes the timing of your central break important."],
    d7d5:["Il pedone e4 è sotto attacco. Se avanza, la sua difesa dipenderà dal pedone d4.","The e4 pawn is under attack. If it advances it will depend on the d4 pawn for support."]
  },
  opposition:{e3e4:["La casa e5 separa i re. Tocca al Nero e ogni spostamento laterale ti apre un ingresso sul lato opposto.","Only e5 separates the kings. Black has to move and a sidestep gives you a way in on the other side."]},
  square:{
    d3e3:["Il bordo del quadrato del pedone arriva fino alla colonna d. Avvicinandoti di una colonna resti in gara dopo la spinta.","The pawn’s square extends to the d-file. Moving one file closer keeps you in the race after the push."],
    e3f3:["Dopo la prossima spinta il pedone sarà a due passi dalla promozione. Da f3 il re può ancora raggiungerlo.","After the next push the pawn will be two steps from promotion. From f3 your king can still catch it."],
    f3g3:["Il re attacca h3 e controlla h2. Il pedone non può sfuggire avanzando.","The king attacks h3 and covers h2. The pawn cannot escape by advancing."]
  },
  "sicilian-open":{f3d4:["Da d4 il cavallo controlla c6 ed e6. Osserva però se il Nero può attaccare il pedone e4 rimasto indietro.","On d4 the knight controls c6 and e6. Watch for an attack against the pawn left on e4."]},
  qgd:{
    c2c4:["Il Nero deve scegliere se cedere il centro o sostenere il pedone d5. In questa variante sceglie di sostenerlo.","Black must choose between giving up the centre and supporting the d5 pawn. In this line Black supports it."],
    b1c3:["Il cavallo aumenta la pressione in d5 e controlla e4. Il Nero può rafforzare d5 sviluppando il cavallo g8.","The knight adds pressure on d5 and controls e4. Black can reinforce d5 by developing the g8 knight."],
    c4d5:["Se il Nero riprende con il pedone e, la colonna c diventa semiaperta per il Bianco. È la struttura di Carlsbad.","If Black recaptures with the e-pawn, White gets a half-open c-file. This is the Carlsbad structure."]
  },
  remove:{g5f6:["Senza il cavallo f6, h7 perde il suo difensore. L’alfiere d3 continua a proteggere l’ingresso della donna.","Without the f6 knight, h7 loses its defender. The d3 bishop still guards the queen’s entry square."]},
  breakthrough:{
    b5b6:["Entrambi i pedoni esterni possono catturare in b6. Osserva quale colonna abbandona il Nero.","Either outside pawn can capture on b6. Watch which file Black leaves."],
    c5c6:["La colonna a è già libera. Il secondo sacrificio allontana da b7 il pedone che potrebbe ancora prendere in a6.","The a-file is already clear. The second sacrifice draws away the b7 pawn that could still capture on a6."]
  },
  "rook-behind":{
    e1a1:["Da dietro la torre sostiene il pedone per tutta la corsa. Davanti, dovrebbe spostarsi per lasciarlo passare.","From behind, your rook supports the pawn throughout its run. In front, it would have to move out of the way."],
    a6a7:["Ora la torre protegge il pedone in a7 e il re avversario è troppo lontano per arrivare in a8.","Your rook protects the pawn on a7 and the enemy king is too far away to reach a8."]
  },
  minority:{
    b4b5:["Stai usando due pedoni per creare una debolezza fra tre. Il bersaglio è c6, non una promozione immediata.","You are using two pawns to create a weakness among three. The target is c6, not an immediate promotion."],
    b5c6:["Dopo la ripresa del pedone b7, il nuovo pedone c6 non potrà più essere difeso da un altro pedone.","After the b7 pawn recaptures, no other pawn will be able to defend the new c6 pawn."]
  },
  isolani:{d4d5:["Il pedone isolato attacca c6. Se il Nero cambia in d5, libera la colonna e davanti alla tua torre.","Your isolated pawn attacks c6. If Black exchanges on d5, the e-file opens in front of your rook."]},
  opera:{
    d1d7:["Il cavallo d7 è eliminato. Se la torre nera riprende, si mette sulla diagonale dell’alfiere b5.","The d7 knight is gone. If Black’s rook recaptures, it lands on the b5 bishop’s diagonal."],
    h1d1:["La seconda torre riprende il controllo della colonna d. Il re in e8 rende vulnerabile qualunque pezzo si metta in d7.","The second rook takes over the d-file. The king on e8 makes any piece on d7 vulnerable."],
    b3b8:["La donna si offre in b8 con scacco. Il cavallo deve lasciare la colonna d e la torre troverà la strada libera.","The queen offers herself on b8 with check. The knight must leave the d-file, clearing a path for the rook."]
  },
  lucena:{
    d1d4:["La quarta traversa servirà da riparo. Prepararla adesso evita di dover trovare il tempo più tardi, sotto scacco.","The fourth rank will shelter your king. Preparing it now saves having to find a spare move under check later."],
    c8b7:["Il pedone ha la strada libera. Il Nero deve cercare scacchi laterali o da dietro per tenere occupato il re.","Your pawn has a clear path. Black needs checks from the side or rear to keep your king busy."],
    b7c6:["Il re scende verso la torre senza abbandonare il pedone c7. Ogni scacco lo avvicina al riparo.","The king approaches the rook without abandoning c7. Each check brings it nearer to shelter."],
    c6b6:["Il pedone è ancora difeso. Per continuare gli scacchi da dietro il Nero deve cambiare colonna.","The pawn is still defended. Black must switch files to keep checking from behind."],
    b6c5:["Ora il re difende c4. Al prossimo scacco la torre potrà interporsi senza essere persa.","Your king now guards c4. On the next check your rook can block safely."]
  },
  philidor:{
    a6b6:["Finché la torre controlla la sesta traversa, il re bianco non può avanzare. Il Bianco dovrà spingere prima il pedone.","As long as the rook controls the sixth rank, White’s king cannot advance. White will have to push the pawn first."],
    b6b2:["Il pedone ha occupato e6, quindi il re non può ripararsi lì. La torre si tiene lontana per dare scacchi da dietro.","The pawn now occupies e6, denying its king shelter there. The rook keeps its distance to check from behind."]
  },
  "reti-chase":{
    h8g7:["Il passo diagonale avvicina il re a entrambi i pedoni. Scendendo solo sulla colonna h arriveresti troppo tardi.","A diagonal step brings the king closer to both pawns. A straight run down the h-file would be too slow."],
    g7f6:["Il Nero deve scegliere se spingere ancora o avvicinarsi a c6. Ogni mossa del suo re rallenta il pedone h.","Black must choose between pushing again and approaching c6. Each king move delays the h-pawn."],
    f6e5:["Il re minaccia di sostenere c6 passando per d6. Se il Nero cattura, ti regala il tempo che mancava per tornare indietro.","Your king threatens to support c6 via d6. If Black captures, you gain the tempo you needed to turn back."],
    e5f4:["Il pedone c6 è caduto, ma il re ora entra nel quadrato del pedone h. La diagonale verso g3 salva la patta.","The c6 pawn has fallen but your king is now inside the h-pawn’s square. The diagonal towards g3 saves the draw."]
  },
  "reti-race":{
    g7f6:["Il re mantiene due possibilità. Se il Nero corre lungo la colonna h, resterà lontano da c6.","Your king keeps both options open. If Black rushes the h-pawn, the black king will stay far from c6."],
    f6e7:["Ora inseguire h3 sarebbe troppo lento. In e7 il re si prepara a proteggere la casa di promozione in c8.","Chasing h3 would now be too slow. On e7 the king prepares to support the promotion square on c8."],
    c6c7:["Anche il tuo pedone è a un passo dalla promozione. Se il re nero lo attacca, conta chi può difendere c7 e c8.","Your pawn is also one move from promotion. If Black’s king attacks it, look for a way to guard both c7 and c8."]
  },
  lasker:{e5g7:["Il secondo sacrificio abbatte l’ultimo riparo di pedoni. Dopo la presa del re, la donna potrà dare scacco sulla colonna g.","The second sacrifice tears down the last pawn cover. After the king takes, the queen can give check on the g-file."]},
  "byrne-opening":{
    b6a4:["Il cavallo in a4 attacca la donna c5 e prepara la presa in c3. Il tempo guadagnato giustifica il salto sul bordo.","On a4 the knight attacks the c5 queen and prepares to take on c3. The tempo gained justifies a trip to the rim."],
    a4c3:["La cattura elimina il cavallo che difendeva e4. Dopo la ripresa, il pedone centrale resta esposto.","The capture removes the knight that defended e4. After the recapture the central pawn is exposed."]
  },
  "byrne-windmill":{
    g4e6:["Il Bianco può prendere la donna in b6, ma l’alfiere e6 entrerà in c4 con scacco. Conta gli scacchi prima del materiale.","White can take the queen on b6, but the e6 bishop will enter c4 with check. Count the checks before counting material."],
    c3e2:["Con lo scacco di cavallo riporti il re sulla diagonale dell’alfiere e prepari uno scacco di scoperta.","The knight’s check draws the king back onto the bishop’s diagonal for the next discovered check."],
    e2d4:["Il cavallo prende il pedone d4 e riapre la diagonale c4–f1. La cattura avviene con tempo perché è l’alfiere a dare scacco.","The knight takes d4 and reopens the c4–f1 diagonal. The capture gains time because the bishop gives check."]
  },
  "capa-king":{
    f3g3:["Il re si allontana da c3 per avvicinarsi al pedone passato. Per fermarlo, la torre nera dovrà rinunciare alla caccia ai pedoni.","The king leaves c3 behind to approach the passer. To stop it, the black rook will need to stop hunting pawns."],
    g3h4:["Il re esce dallo scacco e protegge g5. La torre nera ha vinto un pedone, ma ora è lontana dalla casa di promozione.","The king escapes check and guards g5. The black rook has won a pawn but is far from the promotion square."],
    g5g6:["Il passato è a due passi dalla promozione. Se la torre prende f4 con scacco, il re avanza ancora con un guadagno di tempo.","Your passer is two steps from promotion. If the rook captures f4 with check, your king advances again with tempo."],
    h4g5:["Da g5 il re attacca la torre in f4 e protegge g6. La torre deve spostarsi invece di continuare a dare scacco da f4.","On g5 your king attacks the rook on f4 and protects g6. The rook must move instead of continuing to check from f4."]
  },
  "capa-switch":{
    g7c7:["Il passato immobilizza il re in h8. La torre può prendere c7 e restare sulla settima traversa, pronta a tornare.","The passer ties the king to h8. The rook takes c7 and stays on the seventh rank, ready to return."],
    f6f5:["Il re raccoglie un secondo pedone. Il passato g6 è ancora intatto e la torre nera deve sorvegliare la prima minaccia.","Your king picks up a second pawn. The g6 passer remains intact and the black rook must still watch the original threat."],
    f5f6:["Il re torna accanto a g6. Con la minaccia di avanzare, obblighi la torre a cercare uno scacco da dietro.","The king returns alongside g6. The threat to advance prompts the rook to seek a rear check."],
    f6e5:["Il re evita lo scacco attaccando la torre in f4. Se la torre va dietro al passato, la spinta in g7 arriva con scacco.","Your king escapes check while attacking the rook on f4. If the rook gets behind your passer, the push to g7 comes with check."]
  },
  saavedra:{
    c6c7:["Il pedone minaccia la promozione ma il re in b6 offre alla torre bersagli per gli scacchi laterali.","The pawn threatens promotion, but the king on b6 gives the rook a target for side checks."],
    b6b5:["Il re esce dallo scacco. Da b5 controlla c6, così la torre non può occupare quella casa in sicurezza.","The king escapes check. From b5 it covers c6, stopping the rook from occupying that square safely."],
    b5b4:["Il re continua a scendere lungo la colonna b. L’obiettivo è avvicinarsi alla torre quando esaurirà lo spazio per gli scacchi.","The king keeps moving down the b-file. The aim is to approach the rook as it runs out of room for checks."],
    b4b3:["Ora puoi passare in c2 se la torre scende in d3. Da lì il re la attaccherà direttamente.","If the rook drops to d3 you can now step to c2. From there your king will attack it directly."],
    b3c2:["Il re attacca la torre d3. La torre non può dare scacco in d2 senza farsi prendere. Cerca invece una risorsa di stallo.","Your king attacks the d3 rook. A check on d2 would lose the rook. Black looks for a stalemate trick instead."],
    c7c8r:["Con la donna seguirebbe lo scacco in c4 e, dopo la presa, lo stallo. La torre lascia libera a2 e minaccia matto in a8.","After queening, a rook check on c4 and a recapture would leave stalemate. A rook leaves a2 free and threatens mate on a8."]
  },
  smother:{
    f7h6:["Lo scacco doppio costringe il re a muoversi. Il cavallo in h6 protegge anche g8, la futura casa del sacrificio.","Double check forces the king to move. The h6 knight also covers g8, the square for the coming sacrifice."],
    d5g8:["Il re non può prendere la donna perché il cavallo difende g8. Deve farlo la torre, che bloccherà il proprio re.","The king cannot take the queen because the knight guards g8. The rook must capture, trapping its own king."]
  }
};
