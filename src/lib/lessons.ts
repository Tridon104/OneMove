import { Chess } from "chess.js";

type Pair = [string,string];
export type Lesson = {
  id:string; title:Pair; tip:Pair; goal:Pair; moves:string; fen?:string;
};
type Chapter = { title:Pair; lessons:Lesson[] };

export const chapters:Chapter[] = [
  { title:["Le basi","Basics"], lessons:[
    { id:"pawn",title:["Il pedone","The pawn"],moves:"e4",
      tip:["Un pedone avanza di una casa. Alla prima mossa può farne due se il percorso è libero. Cattura solo in diagonale.",
        "A pawn advances one square. On its first move it can go two if both squares are clear. It captures diagonally."],
      goal:["Porta il pedone di re da e2 a e4.","Move the king’s pawn from e2 to e4."] },
    { id:"knight",title:["Il cavallo","The knight"],moves:"Nf3",
      tip:["Il cavallo salta i pezzi. Conta due case in una direzione e una di lato. Atterra sempre sul colore opposto.",
        "Knights jump over pieces. Count two squares in one direction and one sideways. You always land on the opposite colour."],
      goal:["Salta da g1 a f3 per controllare e5.","Jump from g1 to f3 to control e5."] },
    { id:"bishop",title:["L’alfiere","The bishop"],moves:"e4 e5 Bc4",
      tip:["L’alfiere si sposta sulle diagonali libere e resta sul colore di partenza. Dopo e4 la diagonale del tuo alfiere è aperta.",
        "A bishop follows open diagonals and stays on its starting colour. The e4 pawn move has opened a path for yours."],
      goal:["Da f1 raggiungi c4 e punta su f7.","Go from f1 to c4 and target f7."] },
    { id:"rook",title:["La torre","The rook"],moves:"Ra7",fen:"6k1/8/8/8/8/8/8/R5K1 w - - 0 1",
      tip:["La torre corre in linea retta su righe e colonne. Dalla settima traversa controlla le case davanti al re avversario.",
        "Rooks move straight along ranks and files. From the seventh rank a rook can cut off squares in front of the enemy king."],
      goal:["Porta la torre sulla settima traversa.","Move the rook to the seventh rank."] },
    { id:"queen",title:["La donna","The queen"],moves:"Qh5",fen:"6k1/8/8/8/8/8/8/3Q2K1 w - - 0 1",
      tip:["La donna unisce i movimenti di torre e alfiere. Non può saltare pezzi.",
        "The queen combines rook and bishop movement. It cannot jump over pieces."],
      goal:["Segui la diagonale da d1 a h5.","Follow the diagonal from d1 to h5."] },
    { id:"king",title:["Il re e lo scacco","The king in check"],moves:"Kf2",fen:"4r1k1/8/8/8/8/8/8/4K3 w - - 0 1",
      tip:["Il re fa un passo in qualsiasi direzione, ma non può entrare in una casa attaccata. Qui la torre controlla la colonna e.",
        "The king takes one step in any direction but cannot enter an attacked square. Here the rook controls the e-file."],
      goal:["Esci dallo scacco andando in f2.","Escape check by moving to f2."] },
  ]},
  { title:["Teoria e strategia","Theory & strategy"],lessons:[
    { id:"centre",title:["Il centro","The centre"],moves:"d4",
      tip:["Le case d4, e4, d5 ed e5 sono il centro. Un pedone in d4 controlla e5 e libera la diagonale dell’alfiere c1.",
        "The centre is d4, e4, d5 and e5. A pawn on d4 controls e5 and opens the diagonal for the c1 bishop."],
      goal:["Occupa d4 con un pedone.","Occupy d4 with a pawn."] },
    { id:"develop",title:["Sviluppo con tempo","Develop with tempo"],moves:"e4 e5 Nf3",
      tip:["Sviluppa un pezzo creando una minaccia. Il cavallo in f3 attacca il pedone e5 e prepara l’arrocco.",
        "Develop a piece with a threat. A knight on f3 attacks the e5 pawn and helps prepare castling."],
      goal:["Attacca e5 con il cavallo di re.","Attack e5 with your kingside knight."] },
    { id:"castle",title:["Arrocco corto","Kingside castling"],moves:"e4 e5 Nf3 Nc6 Bc4 Bc5 O-O",
      tip:["Re e torre non devono essersi mossi. Le case tra loro devono essere libere. Il re non può essere sotto scacco né attraversare o raggiungere una casa attaccata.",
        "King and rook must be unmoved with empty squares between them. The king cannot castle out of, through or into check."],
      goal:["Sposta il re da e1 a g1. La torre andrà in f1.","Move the king from e1 to g1. The rook follows to f1."] },
  ]},
  { title:["Aperture","Openings"],lessons:[
    { id:"italian",title:["Partita italiana","Italian Game"],moves:"e4 e5 Nf3 Nc6 Bc4",
      tip:["Dopo 1.e4 e5 2.Cf3 Cc6, l’alfiere in c4 punta su f7, difesa solo dal re. Ora puoi preparare l’arrocco.",
        "After 1.e4 e5 2.Nf3 Nc6, the bishop on c4 targets f7, guarded only by the king. Castling is now within reach."],
      goal:["Sviluppa l’alfiere verso f7.","Develop your bishop towards f7."] },
    { id:"spanish",title:["Partita spagnola","Ruy Lopez"],moves:"e4 e5 Nf3 Nc6 Bb5",
      tip:["Come nell’italiana, ma l’alfiere va in b5 e mette pressione al cavallo che difende e5. Catturare subito non garantisce un pedone.",
        "From the same position as the Italian, Bb5 pressures the knight defending e5. Trading immediately does not guarantee a pawn."],
      goal:["Attacca il cavallo c6 con l’alfiere.","Attack the c6 knight with your bishop."] },
    { id:"sicilian",title:["Difesa siciliana","Sicilian Defence"],moves:"e4 c5",
      tip:["Con il Nero, rispondi a e4 controllando d4 con un pedone laterale. Le strutture asimmetriche creano piani diversi per i due colori.",
        "As Black, answer e4 by controlling d4 with a flank pawn. The asymmetric structure gives each side different plans."],
      goal:["Gioca il pedone da c7 a c5.","Play the pawn from c7 to c5."] },
    { id:"gambit",title:["Gambetto di donna","Queen’s Gambit"],moves:"d4 d5 c4",
      tip:["Offri il pedone c per deviare il pedone d5. Se il Nero cattura, puoi costruire un centro con e4.",
        "Offer your c-pawn to draw the d5 pawn away. If Black captures, you can build a centre with e4."],
      goal:["Attacca d5 con il pedone c.","Challenge d5 with your c-pawn."] },
  ]},
  { title:["Tattica","Tactics"],lessons:[
    { id:"hanging",title:["Pezzi indifesi","Loose pieces"],fen:"8/8/5k2/8/8/1b2R3/5K2/8 w - - 0 1",moves:"Rxb3",
      tip:["Prima di catturare, guarda la casa di arrivo. Quale avversario potrebbe riprendere? Il re nero è troppo lontano da b3.",
        "Before capturing, examine the landing square. Who can take you back? The black king is too far from b3."],
      goal:["Cattura l’alfiere con la torre.","Take the bishop with your rook."] },
    { id:"fork",title:["Doppio di cavallo","Knight fork"],fen:"r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1",moves:"Nc7+",
      tip:["Cerca una casa da cui il cavallo attacchi due bersagli. Lo scacco costringe il re a reagire e lascia la torre in presa.",
        "Look for a square from which your knight attacks two targets. Check forces the king to respond, leaving the rook exposed."],
      goal:["Attacca insieme re e torre.","Attack both king and rook."] },
    { id:"mate",title:["Matto del corridoio","Back-rank mate"],fen:"6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1",moves:"Ra8#",
      tip:["I pedoni del Nero bloccano le fughe del re. Se la torre dà scacco in ottava, il Nero non può catturarla né bloccarla.",
        "Black’s own pawns block the king’s exits. A rook check on the eighth rank cannot be captured or blocked."],
      goal:["Dai matto con la torre.","Deliver mate with the rook."] },
  ]},
  { title:["Finali","Endgames"],lessons:[
    { id:"promotion",title:["Promozione","Promotion"],fen:"7k/P7/8/8/8/8/8/6K1 w - - 0 1",moves:"a8=Q+",
      tip:["Sull’ultima traversa il pedone diventa donna, torre, alfiere o cavallo. In questa posizione la donna dà subito scacco.",
        "On the last rank a pawn becomes a queen, rook, bishop or knight. Here a queen gives immediate check."],
      goal:["Promuovi in a8. Qui la donna è automatica.","Promote on a8. This exercise selects a queen."] },
    { id:"opposition",title:["Opposizione","Opposition"],fen:"8/8/4k3/8/8/4K3/4P3/8 w - - 0 1",moves:"Ke4",
      tip:["Con i re sulla stessa colonna e una casa tra loro, chi deve muovere il re è costretto a cedere spazio. Avanza prima col re.",
        "With the kings on one file and one square between them, the side forced to move its king gives ground. Lead with your king."],
      goal:["Prendi l’opposizione sulla colonna e.","Take the opposition on the e-file."] },
  ]},
];

export function example(lesson:Lesson) {
  const chess = new Chess(lesson.fen);
  const moves = lesson.moves.split(" ");
  const last = moves.pop()!;
  for (const move of moves) chess.move(move);
  const fen = chess.fen();
  const orientation = chess.turn();
  const {from,to} = chess.move(last);
  return {fen,orientation,answer:{from,to},after:chess.fen()};
}
