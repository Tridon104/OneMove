import { Chess, type Move, type Square } from "chess.js";

type Arrow = {from:Square; to:Square};
type Diagram = {arrows:Arrow[]; caption:[string,string]};

// Show the consequence only after the learner has played the move.
export function studyDiagram(id:string, move:Move):Diagram|undefined {
  const {to,color,lan} = move;
  const board = new Chess(move.after);
  const from = (origin:Square,targets:Square[],it:string,en:string):Diagram =>
    ({arrows:targets.map(target=>({from:origin,to:target})),caption:[it,en]});
  const focus = (targets:Square[],it:string,en:string) => from(to,targets,it,en);

  if(id==="field-00vt0"&&to==="d7")return focus(["b8","e5"],"Il cavallo punta al re e alla donna.","The knight forks king and queen.");
  if(id==="field-00qoa"&&to==="d6")return focus(["g3","c7"],"Due minacce su diagonali diverse.","Two threats on different diagonals.");
  if(id==="field-00ugj"&&to==="g5")return focus(["c1","g6"],"Una minaccia per linea.","One threat on each line.");
  if(id==="field-005bm"&&to==="g6")return focus(["f8","h8"],"Il cavallo prepara il matto.","The knight sets up mate.");
  if(id==="field-run"&&to==="f2")return focus(["f3"],"Il re attacca il cavallo.","The king attacks the knight.");
  if(id==="field-00yyg"&&to==="e5")return focus(["d5"],"Il re attacca il pedone.","The king attacks the pawn.");
  if(id==="field-block"&&to==="e2"&&move.piece==="r")return from("e1",["e2"],"Il re sostiene la torre.","The king defends the rook.");
  if(id==="field-009bh"&&to==="h6")return {arrows:[{from:"e5",to:"g7"},{from:"h6",to:"h8"}],caption:["Il pedone è inchiodato.","The pawn is pinned."]};
  if (id==="fork" && to==="c7") return focus(["e8","a8"],
    "Il cavallo attacca re e torre insieme. Il Nero deve prima parare lo scacco.",
    "The knight attacks both king and rook. Black must deal with the check first.");
  if (id==="discovery" && to==="b7") {
    const king = board.findPiece({type:"k",color:"b"})[0];
    const rook = board.attackers(king,color)[0];
    return {arrows:[{from:rook,to:king},{from:to,to:"a8"}],
      caption:["La torre dà scacco e l’alfiere attacca la donna. Il Nero deve salvare il re.",
        "The rook gives check and the bishop attacks the queen. Black must save the king."]};
  }
  if (board.inCheck()) {
    const king = board.findPiece({type:"k",color:board.turn()})[0];
    const arrows = board.attackers(king,color).map(origin=>({from:origin,to:king}));
    return {arrows,caption:board.isCheckmate()
      ? ["Scacco matto! Il re non ha più difese.","Checkmate! The king has no defence left."]
      : arrows.length>1 ? ["Scacco doppio. Solo il re può muoversi.","Double check. Only the king can move."]
      : [`Scacco! Il re in ${king} è sotto attacco.`,`Check! The king on ${king} is under attack.`]};
  }
  if (lan==="e2e4") return focus(["d5","f5"],
    "Il pedone avanza diritto, ma controlla le due diagonali in d5 e f5.",
    "The pawn moves straight ahead but controls d5 and f5 diagonally.");
  if (lan==="e4e5") return focus(["d6","f6"],
    "Ora il pedone controlla d6 e f6. Può catturare su queste due case.",
    "The pawn now controls d6 and f6. These are its two capture squares.");
  if (lan==="g1f3") return focus(["e5","d4"],
    "Da f3 il cavallo controlla due case centrali, e5 e d4.",
    "From f3 the knight controls two central squares, e5 and d4.");
  if (id==="knight" && to==="e5") return focus(["f7"],
    "Con il secondo salto il cavallo attacca il pedone in f7.",
    "The second jump attacks the pawn on f7.");
  if (lan==="f1c4" || lan==="c4b3") return focus(["f7"],
    "Segui la diagonale fino a f7. Solo il re nero difende il pedone.",
    "Follow the diagonal to f7. Only the black king protects that pawn.");
  if (id==="evans" && to==="b4") return focus(["c5"],
    "Il pedone in b4 attacca l’alfiere in c5. Se l’alfiere cattura, potrai attaccarlo con il pedone in c3.",
    "The pawn on b4 attacks the bishop on c5. If the bishop takes, you can attack it with the pawn on c3.");
  if (id==="evans" && to==="c3") return focus(["b4","d4"],
    "Il pedone in c3 fa due cose. Attacca l’alfiere in b4 e sostiene la spinta in d4.",
    "The c3 pawn does two things. It attacks the bishop on b4 and supports a push to d4.");
  if (lan==="d2d4") return focus(["c5","e5"],
    "Il pedone in d4 controlla c5 ed e5.","The pawn on d4 controls c5 and e5.");
  if (id==="spanish" && move.piece==="b") return focus(["c6"],
    "L’alfiere tiene sotto pressione il cavallo che difende e5.",
    "The bishop puts pressure on the knight that guards e5.");
  if (id==="italian" && to==="c3") return focus(["d4"],
    "Il pedone in c3 sostiene la futura spinta in d4.","The c3 pawn supports a later push to d4.");
  if (id==="italian" && to==="d3") return focus(["e4"],
    "Il pedone in d3 difende e4 dal cavallo nero.","The d3 pawn guards e4 against the black knight.");
  if (id==="pin" && to==="b5") return focus(["d7"],
    "Il cavallo in d7 fa da scudo al re in e8. Se si sposta, il re resta sotto scacco.",
    "The knight on d7 shields the king on e8. Moving would expose its king.");
  if (id==="centre" && to==="c3") return focus(["d5"],
    "Il cavallo e il pedone in c4 ora controllano entrambi d5.",
    "The knight and the pawn on c4 now both control d5.");
  if (id==="sicilian" && to==="c5") return focus(["d4"],
    "Il pedone laterale controlla d4 senza occupare il centro.",
    "Your flank pawn controls d4 without occupying the centre.");
  if (id==="sicilian" && to==="d6") return focus(["c5"],
    "Il pedone in d6 protegge c5.","The pawn on d6 protects c5.");
  if (id==="french" && (to==="c5" || to==="c6")) return focus(["d4"],
    "La pressione si concentra sulla base della catena bianca in d4.",
    "The pressure is on d4, the base of White’s pawn chain.");
  if (id==="caro" && to==="c6") return focus(["d5"],
    "Il pedone in c6 prepara la spinta in d5.","The pawn on c6 supports the push to d5.");
  if (id==="byrne-opening" && to==="e4") return focus(["c3","f2"],
    "Da e4 il cavallo crea due minacce, una in c3 e una in f2.",
    "From e4 the knight creates two threats, one on c3 and one on f2.");
  if (id==="lucena" && to==="c4") return from("c5",["c4"],
    "Il re protegge la torre in c4. Il ponte è completo.",
    "Your king guards the rook on c4. The bridge is complete.");
}
