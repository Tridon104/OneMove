import {workshops} from "./workshops";
import { Chess } from "chess.js";
import { chapters, type Lesson } from "./lessons";

type Pair = [string,string];
export type Study = {
  id:string; title:Pair; tip:Pair; goal:Pair; setup:string; line:string;
  fen?:string; source?:string;
};
type Unit = { title:Pair; lessons:Study[] };
type Band = { rating:string; title:Pair; units:Unit[] };

function study(id:string,it:string,en:string,setup:string,line:string,questionIt:string,questionEn:string,
  whyIt:string,whyEn:string,source?:string):Study {
  const fen=setup.includes("/")?setup:undefined;
  return {id,title:[it,en],setup:fen?"":setup,line,fen,goal:[questionIt,questionEn],tip:[whyIt,whyEn],source};
}
function original(...ids:string[]) {
  return ids.map(id=>{
    const l:Lesson = chapters.flatMap(c=>c.lessons).find(item=>item.id===id)!;
    const moves=l.moves.split(" ");
    const line=moves.pop()!;
    return {...l,setup:moves.join(" "),line};
  });
}
function unit(it:string,en:string,...lessons:Study[]):Unit {return {title:[it,en],lessons};}

const tactics="https://lichess.org/practice";
const rook="https://lichess.org/practice/rook-endgames/basic-rook-endgames/pqUSUw8Y";
const capa="d4 e6 Nf3 f5 c4 Nf6 Bg5 Be7 Nc3 O-O e3 b6 Bd3 Bb7 O-O Qe8 Qe2 Ne4 Bxe7 Nxc3 bxc3 Qxe7 a4 Bxf3 Qxf3 Nc6 Rfb1 Rae8 Qh3 Rf6 f4 Na5 Qf3 d6 Re1 Qd7 e4 fxe4 Qxe4 g6 g3 Kf8 Kg2 Rf7 h4 d5 cxd5 exd5 Qxe8+ Qxe8 Rxe8+ Kxe8 h5 Rf6 hxg6 hxg6 Rh1 Kf8 Rh7 Rc6 g4 Nc4 g5 Ne3+ Kf3 Nf5 Bxf5 gxf5";
const capSource="https://www.historicchessgames.com/games/new-york-1924-capablanca-tartakower-89/";
const fischer="Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5";
const fischerSource="https://www.chess.com/article/view/game-of-the-century-chess";
const reti="https://www.greychess.com/chess-lessons/endgames/reti-manoeuvre";
const carlsbad="https://www.chess.com/terms/carlsbad-pawn-structure-chess";
const qgd="d4 d5 c4 e6 Nc3 Nf6";

const syllabus:Band[]=[
 {rating:"0–399",title:["Fondamenti","Fundamentals"],units:[
  unit("Conosci i pezzi","Meet the pieces",...original("pawn","knight","bishop","rook","queen","king")),
  unit("Catture e scacco","Captures & check",
    study("pawn-takes","La cattura diagonale","Diagonal capture","e4 d5","exd5","Cattura il pedone che attacca e4.","Capture the pawn attacking e4.","Il pedone avanza diritto, ma cattura una casa in diagonale. Da e4 raggiunge d5.","Pawns advance straight but capture diagonally. From e4 the pawn can take on d5."),
    study("block","Interporre un pezzo","Block a check","4r2k/8/3B4/8/5P2/8/8/4K3 w - - 0 1","Be5+","Ferma la torre senza muovere il re. Blocca in e5.","Stop the rook without moving the king. Block on e5.","L’alfiere interrompe la colonna e. Puoi parare così uno scacco a distanza, ma non quello di un cavallo.","The bishop interrupts the e-file. This works against a sliding piece, never against a knight."),
    ...original("hanging")),
  unit("La torre in ottava","The back rank",
    study("lab-00cfq","La fila chiusa","The sealed rank","6k1/ppR2pp1/4p1p1/4P1N1/3r2P1/1P4K1/P3r3/8 w - - 6 31","Rc8+ Rd8 Rxd8#","Riconoscere una torre che può dare matto.","Spot a rook that can deliver mate.","Quando i pedoni bloccano il re, una torre può controllare da sola tutta la traversa. Guarda anche chi può interporsi.","When pawns box in a king, a single rook can cover the entire rank. Check which defenders could block it.","https://lichess.org/training/00Cfq"),
    study("lab-005n7","Due catture di fila","Two captures in a row","r6k/2q3pp/8/2p5/R1np4/7P/2PB1PP1/6K1 w - - 0 33","Rxa8+ Qb8 Rxb8#","Seguire uno scacco anche dopo un blocco.","Follow a check through an interposition.","Una torre può cambiare direzione tra una mossa e la successiva. Cerca il punto in cui la colonna incontra la traversa del re.","A rook can change direction between moves. Find the point where its file meets the king’s rank.","https://lichess.org/training/005N7"))
 ]},
 {rating:"400–799",title:["Tattica di base","Basic tactics"],units:[
  unit("Dall’apertura all’arrocco","From opening to castling",...original("centre","develop","castle"),
    study("fianchetto","Fianchetto","Fianchetto","Nf3 d5","g3 Nf6 Bg2","Libera la diagonale lunga e sviluppa l’alfiere in g2.","Clear the long diagonal and develop the bishop to g2.","Il pedone g apre g2. L’alfiere punta verso il centro, ma finché il cavallo è in f3 la sua azione è limitata.","The g-pawn clears g2. The bishop points towards the centre but its reach is limited while the knight sits on f3.")),
  unit("Vincere materiale","Winning material",...original("fork","mate"),
    study("pin","Inchiodatura assoluta","Absolute pin","4k3/3n4/8/8/2B5/8/8/6K1 w - - 0 1","Bb5","Allinea alfiere, cavallo d7 e re nero.","Line up the bishop, d7 knight and black king.","Il cavallo non può lasciare d7 perché esporrebbe il re. Prima di attaccarlo ancora, verifica se l’avversario può spezzare il vincolo.","The knight cannot leave d7 without exposing its king. Before piling on, check whether Black can break the pin."),
    study("skewer","Infilata","Skewer","4q3/8/4k3/8/8/8/8/R5K1 w - - 0 1","Re1+ Kf5 Rxe8","Dai scacco sulla colonna della donna e poi catturala.","Check on the queen’s file, then capture her.","Il re è davanti al pezzo prezioso. Lo scacco lo sposta e libera la strada della torre.","The king stands in front of the valuable piece. Check drives it away and clears the rook’s path.")),
  unit("Regole speciali","Special rules",...original("promotion"),
    study("ep","En passant","En passant","e4 a6 e5 d5","exd6","Cattura il pedone che ha appena fatto due passi.","Capture the pawn that just advanced two squares.","Il pedone in e5 cattura come se il pedone nero si fosse fermato in d6. Puoi farlo solo subito dopo la spinta doppia.","The e5 pawn captures as though the black pawn had stopped on d6. You only get this chance immediately after the double push.")),
  unit("Doppi con il Nero","Forks as Black",
    study("lab-008p4","Il salto con scacco","A jump with check","8/4k3/1p1p4/rP2p1p1/P2nP1P1/3B4/3K4/R7 b - - 1 35","Nb3+ Kc3 Nxa1","Colpire una torre mentre il re deve muoversi.","Attack a rook while the king must move.","Per trovare un doppio di cavallo, cerca una casa raggiungibile da cui attaccare sia il re sia un pezzo di valore.","For a knight fork, look for a reachable square attacking both the king and a valuable piece.","https://lichess.org/training/008P4"),
    study("lab-003jb","Due diagonali","Two diagonals","6k1/Q2bqr1p/2rpp1pR/p7/Pp2P3/1B3P2/1PP3P1/2KR4 b - - 7 22","Qg5+ Kb1 Qxh6","Usare la donna per dare scacco e vincere una torre.","Check with the queen and win a rook.","La donna può minacciare in due direzioni. Cerca un incrocio fra la diagonale del re e quella di una torre lontana.","The queen can attack in two directions. Find where the king’s diagonal crosses the diagonal of a distant rook.","https://lichess.org/training/003Jb"))
 ]},
 {rating:"800–1199",title:["Aperture e finali","Openings & endgames"],units:[
  unit("Aperture aperte","Open games",...original("italian","spanish"),
    study("scotch","Partita scozzese","Scotch Game","e4 e5 Nf3 Nc6","d4 exd4 Nxd4","Apri subito il centro e riprendi con un cavallo.","Open the centre immediately and recapture with a knight.","Il pedone in d4 attacca e5. Se il Nero cattura in d4, riprendi con il cavallo. Se riprendessi con la donna, il cavallo nero potrebbe attaccarla.","The d4 break challenges e5. Recapturing with the knight avoids exposing your queen to a developing move.")),
  unit("Risposte asimmetriche","Asymmetric replies",...original("sicilian","gambit"),
    study("caro","Caro-Kann","Caro-Kann","e4","c6 d4 d5","Prepara la spinta d5 con il pedone c e poi attacca e4.","Prepare d5 with the c-pawn, then challenge e4.","Il pedone in c6 difende d5 e lascia libera la diagonale dell’alfiere in c8. Per ora il cavallo in b8 deve cercare un’altra casa.","The c6 pawn supports d5 without blocking the c8 bishop. In return, the b8 knight temporarily loses c6."),
    study("french","Francese di spinta","Advance French","e4 e6 d4 d5 e5","c5 c3 Nc6","Attacca la base della catena bianca due volte.","Attack the base of White’s chain twice.","Il pedone e5 guadagna spazio ma dipende da d4. Il pedone in c5 e il cavallo in c6 attaccano la base della catena.","The e5 pawn gains space but relies on d4. The pawn on c5 and the knight on c6 attack the base of the chain.")),
  unit("Tecnica di finale","Endgame technique",...original("opposition"),
    study("square","Il quadrato del pedone","Rule of the square","8/8/8/7p/8/3K4/8/k7 w - - 0 1","Ke3 h4 Kf3 h3 Kg3 h2 Kxh2","Insegui il pedone lungo la terza traversa e fermalo.","Chase along the third rank and stop the pawn.","Il pedone dista quattro mosse dalla promozione. Conta la distanza del re da h1, includendo i passi diagonali.","The pawn is four moves from promotion. Count your king’s distance to h1, including diagonal steps."),
    study("ladder","Matto a scaletta","Ladder mate","8/4k3/R7/8/1R6/8/8/6K1 w - - 0 1","Rb7+ Ke8 Ra8#","Restringi il re con la torre b, poi chiudi con l’altra.","Restrict the king with the b-rook, then finish with the other.","Una torre controlla la traversa di fuga, l’altra dà scacco. Tienile lontane dal re avversario.","One rook guards the escape rank while the other checks. Keep both away from the enemy king.")),
  unit("Aprire una linea","Opening a line",
    study("lab-008y3","Cavallo di passaggio","Clear the file","r5k1/1p1r1pp1/p3pnp1/2qN4/8/1Q5P/PP3PP1/3RR1K1 w - - 0 25","Nxf6+ gxf6 Rxd7","Liberare una colonna con una cattura forzante.","Clear a file with a forcing capture.","Un tuo pezzo può ostacolare una torre. Spostalo con scacco per dare poco tempo alla difesa.","One of your pieces may obstruct a rook. Move it with check to give the defence little time.","https://lichess.org/training/008Y3"),
    study("lab-0068b","Deviare la difesa","Deflect a defender","r1q3k1/3nbppp/pp2p3/4B3/8/2N2Q2/PPPR1PPP/6K1 w - - 1 19","Rxd7 Qxd7 Qxa8+","Allontanare la donna dalla difesa di una torre.","Draw the queen away from a rook.","Prima di scambiare materiale, guarda quali pezzi difende l’avversario con la stessa donna.","Before exchanging material, look at the pieces defended by the same queen.","https://lichess.org/training/0068B"))
 ]},
 {rating:"1200–1599",title:["Calcolo","Calculation"],units:[
  unit("Iniziativa","Initiative",
    study("evans","Gambetto Evans","Evans Gambit","e4 e5 Nf3 Nc6 Bc4 Bc5","b4 Bxb4 c3 Ba5 d4","Devia l’alfiere, guadagna un tempo e crea un centro di pedoni.","Deflect the bishop, gain a tempo and build a pawn centre.","Il Bianco offre il pedone in b4 per allontanare l’alfiere da c5. Se il Nero lo prende, il Bianco può attaccare l’alfiere con c3 e occupare il centro con d4.","White offers the pawn on b4 to draw the bishop away from c5. If Black takes it, White can attack the bishop with c3 and claim the centre with d4."),
    study("sicilian-open","Siciliana aperta","Open Sicilian","e4 c5 Nf3 d6","d4 cxd4 Nxd4 Nf6 Nc3","Apri la colonna d e sviluppa entrambi i cavalli difendendo e4.","Open the d-file and develop both knights while defending e4.","Il Nero cambia un pedone laterale per uno centrale. Il Bianco ottiene sviluppo rapido e una colonna semiaperta contro d6.","Black trades a flank pawn for a central one. White gets rapid development and a half-open file pointing at d6."),
    study("qgd","Cambio in d5","Exchange on d5",qgd,"cxd5 exd5 Bg5","Crea la struttura di Carlsbad e inchioda il cavallo alla donna.","Reach the Carlsbad structure and pin the knight to the queen.","Il cambio lascia due pedoni bianchi contro tre sul lato di donna. L’alfiere esce prima che e3 ne limiti il raggio.","The exchange leaves White with two queenside pawns against three. Develop the bishop before e3 limits its reach.",carlsbad)),
  unit("Mosse forzanti","Forcing moves",
    study("discovery","Scacco di scoperta","Discovered check","q3k3/8/8/8/4B3/8/8/4R1K1 w - - 0 1","Bb7+ Kf8 Bxa8","Libera la torre e attacca la donna a8 da b7.","Uncover the rook and attack the queen on a8 from b7.","L’alfiere attacca la donna mentre la torre dà scacco. Dopo la fuga del re hai tempo per catturare.","The bishop attacks the queen while the rook gives check. Once the king steps away you have time to capture.",tactics),
    study("remove","Eliminare il difensore","Remove the guard","5rk1/5ppp/5n2/6BQ/8/3B4/8/6K1 w - - 0 1","Bxf6 gxf6 Qxh7#","Il cavallo impedisce il matto in h7. Eliminalo con l’alfiere.","The knight prevents mate on h7. Remove it with the bishop.","La donna deve restare sulla colonna h. Dopo la ricattura, l’alfiere d3 protegge l’ingresso in h7.","The queen needs to stay on the h-file. After the recapture, the d3 bishop guards the entry square on h7.",tactics),
    study("back-deflect","Sacrificio in ottava","Back-rank sacrifice","3r2k1/5ppp/8/8/8/8/4Q3/4R1K1 w - - 0 1","Qe8+ Rxe8 Rxe8#","Forza la torre a spostarsi sulla colonna e, poi dai matto.","Force the rook onto the e-file and deliver mate.","Prima sacrifica la donna. La torre dietro di lei riprende sulla stessa casa, mentre i pedoni neri bloccano le fughe.","Offer the queen first. The rook behind her recaptures on the same square while Black’s pawns block the exits.",tactics)),
  unit("Pedoni passati","Passed pawns",
    study("breakthrough","Sfondamento tre contro tre","Three-pawn breakthrough","8/ppp5/8/PPP5/8/8/7k/5K2 w - - 0 1","b6 axb6 c6 bxc6 a6","Crea un pedone passato con due sacrifici.","Create a passer by giving up two pawns.","La prima spinta devia il pedone a. La seconda trascina il pedone b fuori dalla strada del pedone a. Se il Nero prende inizialmente con c, inverti i lati.","The first push diverts the a-pawn. The second drags the b-pawn away from the a-pawn’s route. Mirror the idea if Black takes with the c-pawn first."),
    study("rook-behind","La torre dietro il passato","Behind the passer","6k1/8/P7/8/8/8/7K/4R3 w - - 0 1","Ra1 Kf7 a7 Ke7 a8=Q","Sostieni il pedone senza occuparne la casa di promozione.","Support the pawn without blocking its promotion square.","Da dietro, la torre acquista spazio a ogni passo del pedone. Davanti, dovrebbe spostarsi per farlo promuovere.","From behind, the rook gains space with every advance. In front, it would have to move again to allow promotion.",rook)),
  unit("Reti di matto","Mating nets",
    study("lab-00jr7","La batteria in diagonale","A diagonal battery","r5k1/pp2q1p1/2p1p2p/3nP1pP/3P2P1/2PQ1r2/PPB5/R5K1 w - - 0 24","Qh7+ Kf7 Bg6+ Kf8 Qh8#","Coordinare donna e alfiere per restringere le fughe.","Coordinate queen and bishop to cut off escapes.","Due pezzi sulla stessa diagonale possono alternarsi. Quando la donna avanza, la sua vecchia casa si libera per l’alfiere.","Two pieces on one diagonal can take turns. When the queen moves forward she clears a path for the bishop.","https://lichess.org/training/00JR7"),
    study("lab-00nhk","Attirare il re","Lure the king","r1b2rk1/1p2b1p1/pq2p1P1/3pn3/1P1P4/P1N1P3/6P1/R2QK2R w KQ - 0 18","Rh8+ Kxh8 Qh5+ Kg8 Qh7#","Aprire la colonna h per la donna.","Open the h-file for the queen.","Un sacrificio ha senso se sai già come continuare. Prima di offrire la torre, segui la diagonale della donna verso h5.","Before sacrificing the rook, check how the attack continues. Trace the queen’s diagonal towards h5.","https://lichess.org/training/00NHK"))
 ]},
 {rating:"1600–1999",title:["Strategia e finali","Strategy & endgames"],units:[
  unit("Strutture di pedoni","Pawn structures",
    study("minority","Attacco di minoranza","Minority attack","r4rk1/pp3ppp/2p5/3p4/1P1P4/P3P3/5PPP/R4RK1 w - - 0 1","b5 a6 bxc6 bxc6 Rac1","Usa la minoranza sul lato di donna per lasciare un bersaglio in c6.","Use your queenside minority to leave a target on c6.","Dopo i cambi il pedone c6 è arretrato rispetto a d5. Puoi raddoppiare le torri sulla colonna c prima di cercare una seconda debolezza.","After the exchanges c6 is backward relative to d5. Double rooks on the c-file before seeking a second weakness.",carlsbad),
    study("isolani","Il pedone isolato","The isolated pawn","r2q1rk1/pp3ppp/2n1pn2/8/2BP4/2N2N2/PP3PPP/R2QR1K1 w - - 0 1","d5 exd5 Nxd5","Liquida l’isolano. Riprendi con il cavallo di donna per attivarlo.","Liquidate the isolated pawn. Recapture with the queenside knight to activate it.","La spinta apre la colonna e alla torre e porta il cavallo in d5 con pressione su f6. Nei finali il pedone potrebbe invece diventare un bersaglio.","The break opens the e-file for the rook and brings a knight to d5 with pressure on f6. In an endgame the pawn could become a target.")),
  unit("Reti di matto","Mating nets",
    study("opera","Morphy · Ultima deviazione","Morphy · Final deflection","e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8","Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#","Sovraccarica la colonna d. Quale difensore deve abbandonarla?","Overload the d-file. Which defender must leave it?","Parigi, 1858. La seconda torre entra in gioco prima del sacrificio di donna. La donna attira in b8 il cavallo che blocca la colonna d.","Paris, 1858. Bring in the second rook before the queen sacrifice. The queen lures the knight blocking the d-file to b8."),
    study("smother","Matto affogato","Smothered mate","5r1k/6pp/8/3Q2N1/8/8/8/6K1 w - - 0 1","Nf7+ Kg8 Nh6+ Kh8 Qg8+ Rxg8 Nf7#","Guida il re all’angolo con uno scacco doppio e togli la sua ultima fuga.","Drive the king into the corner with a double check and remove its final escape.","La mossa in h6 scopre la diagonale della donna e protegge g8. Sacrificandola lì, costringi la torre a imprigionare il proprio re.","The move to h6 uncovers the queen’s diagonal and guards g8. Offering the queen there forces the rook to trap its own king.",tactics)),
  unit("Finali di torre","Rook endings",
    study("lucena","Lucena · Il ponte","Lucena · The bridge","2K5/2P2k2/8/8/8/8/r7/3R4 w - - 0 1","Rd4 Kf6 Kb7 Rb2+ Kc6 Rc2+ Kb6 Rb2+ Kc5 Rc2+ Rc4","Prepara una copertura sulla quarta traversa prima di liberare c8.","Prepare shelter on the fourth rank before clearing c8.","La torre aspetta sulla quarta traversa. Quando il re arriva in c5, difende c4. La torre può allora mettersi in c4 fra il re e la torre avversaria.","The rook waits on the fourth while the king walks down. From c5 the king protects c4, allowing the rook to block without being lost.",rook),
    study("philidor","Philidor · Cambiare lato","Philidor · Switch sides","4k3/8/r7/4PK2/8/8/8/7R b - - 0 1","Rb6 e6 Rb2 Rh7 Rf2+","Tieni la sesta traversa fino alla spinta del pedone, poi dai scacco da dietro.","Hold the sixth rank until the pawn pushes, then check from behind.","La torre taglia fuori il re. Quando il pedone avanza non può più fare da riparo sulla sesta, così gli scacchi da dietro diventano efficaci.","The rook cuts the king off. Once the pawn advances it can no longer shelter the king on the sixth, making rear checks effective.",rook)),
  unit("Geometria del re","King geometry",
    study("reti-chase","Réti · Due obiettivi","Réti · Two targets","7K/8/k1P5/7p/8/8/8/8 w - - 0 1","Kg7 h4 Kf6 Kb6 Ke5 Kxc6 Kf4 h3 Kg3","Patta. Avvicinati contemporaneamente al tuo pedone e a quello avversario.","Draw. Move closer to your pawn and the opposing pawn at the same time.","Ogni passo in diagonale avvicina il re bianco a entrambi i pedoni. Quando il Nero cattura in c6, il Bianco ha il tempo di fermare il pedone sulla colonna h.","The diagonal costs no extra moves. When Black detours to capture on c6, White enters the square of the h-pawn.",reti),
    study("reti-race","Réti · Se il Nero spinge","Réti · If Black pushes","8/6K1/k1P5/8/7p/8/8/8 w - - 0 1","Kf6 h3 Ke7 h2 c7 Kb7 Kd7","Il Nero ignora il pedone c. Cambia obiettivo e garantisci la promozione.","Black ignores the c-pawn. Switch targets and secure promotion.","Il re non raggiunge più h2. Da d7 protegge sia c7 sia c8, così il Nero non può impedire la contro-promozione.","The king can no longer catch h2. From d7 it guards c7 and c8, ensuring White can promote too.",reti)),
  unit("Sacrifici in sequenza","Successive sacrifices",
    study("lab-04ndo","Le due torri in h8","Both rooks on h8","2rr2k1/2q2pb1/p3p1p1/1p6/4N1P1/5P2/PPPQ3R/2K4R w - - 3 24","Rh8+ Bxh8 Rxh8+ Kxh8 Qh6+ Kg8 Nf6#","Eliminare il difensore prima di far entrare il cavallo.","Remove the defender before the knight enters.","Le torri raddoppiate possono sacrificarsi sulla stessa casa. Devi prevedere quale pezzo darà l’ultimo scacco.","Doubled rooks can sacrifice on the same square. Work out which remaining piece will give the final check.","https://lichess.org/training/04nDo"),
    study("lab-08gve","Una torre sovraccarica","An overloaded rook","4rr1k/4b2p/p2pQnpP/6B1/1p3P2/8/PPq3P1/K2RR3 w - - 2 24","Bxf6+ Bxf6 Qxf6+ Rxf6 Rxe8+ Rf8 Rxf8#","Deviare una torre con un sacrificio di donna.","Deflect a rook with a queen sacrifice.","Il pezzo che protegge l’ultima traversa deve restarci. Attiralo altrove con una minaccia che non possa ignorare.","Draw the rook guarding the last rank away from its post by making a threat it cannot ignore.","https://lichess.org/training/08Gve"))
 ]},
 {rating:"2000+",title:["Partite e studi","Games & studies"],units:[
  unit("Sacrifici e calcolo","Sacrifice & calculation",
    study("evergreen","Anderssen · Scacco doppio","Anderssen · Double check","e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7","Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#","Berlino, 1852. Il Nero minaccia matto. Calcola quattro scacchi consecutivi sfruttando la torre d1.","Berlin, 1852. Black threatens mate. Calculate four consecutive checks using the d1 rook.","La donna attira il re in d7. L’alfiere libera la colonna con scacco doppio, poi torna in d7 per controllare e8. L’altro alfiere conclude.","The queen draws the king to d7. The bishop clears the file with double check, then returns to d7 to cover e8. The other bishop finishes.","https://arcadematechess.com/videos/anderssen-vs-dufresne-1852-evergreen-game/"),
    study("lasker","Lasker · Il secondo alfiere","Lasker · The second bishop","f4 d5 e3 Nf6 b3 e6 Bb2 Be7 Bd3 b6 Nf3 Bb7 Nc3 Nbd7 O-O O-O Ne2 c5 Ng3 Qc7 Ne5 Nxe5 Bxe5 Qc6 Qe2 a6 Nh5 Nxh5","Bxh7+ Kxh7 Qxh5+ Kg8 Bxg7 Kxg7 Qg4+ Kh7 Rf3","Amsterdam, 1889. Prima di riprendere il cavallo calcola come aprire entrambe le colonne contro il re.","Amsterdam, 1889. Before recapturing the knight, calculate how to open both files against the king.","Il primo sacrificio attira il re fuori dal suo riparo. Il secondo elimina il pedone in g7. La torre passa da f3 per attaccare il re da h3.","The first sacrifice drags the king out with tempo. The second strips away g7. The rook lifts to the third rank to reach h3.","https://www.greychess.com/chess-lessons/famous-games/laskers-double-bishop-sacrifice"),
    study("thomas","Edward Lasker · Caccia al re","Edward Lasker · King hunt","d4 e6 Nf3 f5 Nc3 Nf6 Bg5 Be7 Bxf6 Bxf6 e4 fxe4 Nxe4 b6 Ne5 O-O Bd3 Bb7 Qh5 Qe7","Qxh7+ Kxh7 Nxf6+ Kh6 Neg4+ Kg5 h4+ Kf4 g3+ Kf3 Be2+ Kg2 Rh2+ Kg1 Kd2#","Londra, 1912. Guida il re fino alla prima traversa. Chiudi come in partita, muovendo il re bianco.","London, 1912. Drive the king to the first rank. Finish as played, moving the white king.","Il cavallo in f6 apre la diagonale d3–h7. I pedoni tolgono le fughe una alla volta. Alla fine il re libera la linea della torre a1.","The knight on f6 opens the d3–h7 diagonal. Pawn checks take away exits one by one. Finally the king frees the a1 rook.","https://www.scchess.com/rank_and_file_issues/R%26F-2021-spring-summer.pdf")),
  unit("Iniziativa contro materiale","Initiative over material",
    study("byrne-opening","Fischer · Il cavallo in presa","Fischer · The loose knight",fischer,"Na4 Qa3 Nxc3 bxc3 Nxe4","New York, 1956. Attacca la donna con il cavallo sul bordo. Poi demolisci il centro.","New York, 1956. Attack the queen with a knight on the rim. Then dismantle the centre.","L’attacco costringe la donna a spostarsi. Dopo lo scambio dei cavalli in c3, il pedone bianco lascia la colonna b. Da e4 il cavallo nero minaccia c3 e f2.","Attacking the queen buys time to trade off the c3 knight. The exchange displaces the b-pawn and the knight on e4 attacks c3 and f2.",fischerSource),
    study("byrne-windmill","Fischer · Il mulinello","Fischer · Windmill",fischer+" Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1","Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6","La donna b6 è attaccata. Riproduci la combinazione che alterna scacchi di cavallo e di scoperta.","The b6 queen is attacked. Recreate the combination alternating knight checks with discovered checks.","L’alfiere dà scacco da c4. Ogni volta che il cavallo libera quella diagonale, il Bianco deve rispondere allo scacco. Il Nero può così catturare in d4 e infine in b6.","The bishop reaches c4 with check. The knight then opens and closes that diagonal, earning time to capture on d4 and finally b6.",fischerSource),
    study("byrne-net","Fischer · La rete finale","Fischer · Final net",fischer+" Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1 Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1 h3 Rxa2 Kh2 Nxf2 Re1 Rxe1 Qd8+ Bf8 Nxe1 Bd5 Nf3 Ne4 Qb8 b5 h4 h5 Ne5 Kg7 Kg1 Bc5+ Kf1","Ng3+ Ke1 Bb4+ Kd1 Bb3+ Kc1 Ne2+ Kb1 Nc3+ Kc1 Rc2#","Conduci il re verso l’ala di donna. Conserva la torre per l’ultimo scacco.","Herd the king to the queenside. Save the rook for the final check.","L’alfiere b3 controlla d1 e sostiene c2. Il cavallo da c3 copre b1 e d1. La torre chiude la rete in c2.","The b3 bishop guards d1 and supports c2. From c3 the knight covers b1 and d1. The rook closes the net on c2.",fischerSource)),
  unit("Conversione e studi","Conversion & studies",
    study("capa-king","Capablanca · Re attivo","Capablanca · Active king",capa,"Kg3 Rxc3+ Kh4 Rf3 g6 Rxf4+ Kg5 Re4 Kf6","New York, 1924. Lascia in presa i pedoni c3 e f4 per portare il re davanti al passato.","New York, 1924. Leave c3 and f4 en prise to get your king in front of the passer.","Il re nero è confinato dalla torre in settima. Il re bianco usa gli scacchi per raggiungere f6 e sostenere g6 senza rallentare.","The seventh-rank rook confines Black’s king. White uses the checks to reach f6 and support g6 without losing time.",capSource),
    study("capa-switch","Capablanca · Secondo fronte","Capablanca · Second front",capa+" Kg3 Rxc3+ Kh4 Rf3 g6 Rxf4+ Kg5 Re4 Kf6 Kg8","Rg7+ Kh8 Rxc7 Re8 Kxf5 Re4 Kf6 Rf4+ Ke5 Rg4 g7+","Respingi il re nell’angolo, colpisci sull’altra ala e spingi con scacco solo dopo aver attivato il re.","Drive the king to the corner, raid the other wing and push with check only after activating your king.","La torre cattura in c7 restando sulla settima. Il re elimina f5 e si avvicina al pedone d. Il pedone g ora tiene occupato il re nero.","The rook takes on c7 while keeping the seventh. The king eliminates f5 and approaches the d-pawn. The g-pawn now ties down Black’s king.",capSource),
    study("saavedra","Saavedra · Evita lo stallo","Saavedra · Avoid stalemate","8/8/1KP5/3r4/8/8/8/k7 w - - 0 1","c7 Rd6+ Kb5 Rd5+ Kb4 Rd4+ Kb3 Rd3+ Kc2 Rd4 c8=R Ra4 Kb3","Vinci contro gli scacchi laterali. Prima di promuovere calcola la risorsa di stallo in c4.","Win against side checks. Before promoting, calculate the stalemate resource on c4.","Se promuovi a donna e catturi la torre in c4, è stallo. La torre bianca lascia libera a2. Da b3 il tuo re attacca la torre nera e minaccia matto in c1.","If you promote to a queen and take the rook on c4, it is stalemate. A rook leaves a2 free. From b3 your king attacks the black rook and threatens mate on c1.","https://www.puzzleprime.com/puzzles/brain-teasers/chess/saavedra-position/")),
  unit("Calcolo forzato","Forcing lines",
    study("lab-037d4","La torre arretrata","The rear rook","r1b2rk1/4Qppp/p2p4/1p1P4/5R2/3q4/P5PP/5R1K w - - 0 23","Qxf8+ Kxf8 Rxf7+ Ke8 Rf8+ Kd7 R1f7#","Distinguere due mosse di torre sulla stessa casa.","Choose which rook should reach the same square.","In una batteria di torri, scegliere quella sbagliata può aprire al re una casa di fuga. Calcola prima la posizione finale.","Choosing the wrong rook can open an escape square. Picture the final position before you start.","https://lichess.org/training/037D4"),
    study("lab-07llu","Il re in campo aperto","A king in the open","4r3/6k1/6p1/3p1p2/1p4n1/1P1BbK2/2P1R1P1/R7 b - - 1 35","Nh2+ Kg3 f4+ Kh4 Rh8+ Kg5 Rh5#","Sospingere il re con tre tipi di pezzi.","Drive the king with three kinds of pieces.","Ogni scacco deve limitare le risposte al successivo. Segui il re dalla terza alla quinta traversa e conserva la torre per la fine.","Each check should narrow the replies to the next. Follow the king from the third to the fifth rank and save the rook for last.","https://lichess.org/training/07LLu"))
 ]},
];

// Short demonstrations start earlier or continue through the payoff.
// Keep the original lesson IDs for progress saved on older devices.
const extended: Record<string,string> = {
  "pawn": "e4 a6 e5",
  "knight": "Nf3 d5 Ne5",
  "bishop": "e4 e5 Bc4 Nf6 Bb3",
  "rook": "Ra7 Kf8 Rb7 Ke8 Rb8+",
  "queen": "Qh5 Kg7 Qg5+",
  "king": "Kf2 Re2+ Kxe2",
  "pawn-takes": "e4 d5 exd5 Qxd5 Nc3",
  "block": "Be5+ Kh7 Kf2",
  "hanging": "Rxb3 Ke5 Rb5+",
  "centre": "d4 Nf6 c4 e6 Nc3",
  "develop": "e4 e5 Nf3 Nc6 Bc4",
  "castle": "e4 e5 Nf3 Nc6 Bc4 Bc5 O-O",
  "fianchetto": "Nf3 d5 g3 Nf6 Bg2",
  "fork": "Nc7+ Kd7 Nxa8",
  "mate": "Rxa1 Kg8 Ra8#",
  "pin": "Bb5 Kf7 Bxd7",
  "promotion": "a8=Q+ Kg7 Qe4",
  "ep": "e4 a6 e5 d5 exd6",
  "italian": "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O",
  "spanish": "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O",
  "scotch": "e4 e5 Nf3 Nc6 d4 exd4 Nxd4",
  "sicilian": "c5 Nf3 d6 d4 cxd4 Nxd4 Nf6",
  "gambit": "d4 d5 c4 dxc4 e3 Nf6 Bxc4",
  "caro": "c6 d4 d5 Nc3 dxe4 Nxe4 Bf5",
  "french": "e6 d4 d5 e5 c5 c3 Nc6",
  "opposition": "Ke4 Kd6 Kf5",
  "evans": "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4",
  "sicilian-open": "Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3",
  "qgd": "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5"
};

function expand(item:Study):Study {
  if (!extended[item.id]) return item;
  const setup = ["caro","sicilian","french"].includes(item.id) ? "e4" :
    item.id==="sicilian-open" ? "e4 c5" : "";
  const fen = item.id==="mate" ? "7k/5ppp/8/8/8/8/R7/r5K1 w - - 0 1" : item.fen;
  return {...item,setup,fen,line:extended[item.id]};
}

export const course:Band[] = syllabus.map((b,i)=>({...b,units:[
  ...b.units.map(u=>({...u, lessons:u.lessons.map(expand)})),
  {title:workshops[i].title,lessons:workshops[i].lessons}
]}));

export function steps(study:Pick<Study,"setup"|"line"|"fen">) {
  const board = new Chess(study.fen);
  if(study.setup) for(const san of study.setup.split(" ")) board.move(san);
  const moves = study.line.split(" ");
  const result=[];
  for(let i=0;i<moves.length;i+=2) {
    const fen=board.fen(), orientation=board.turn();
    const answer=board.move(moves[i]);
    const after=board.fen();
    const reply=moves[i+1]?board.move(moves[i+1]):null;
    result.push({fen,orientation,answer,after,reply});
  }
  return result;
}
