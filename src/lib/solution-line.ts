import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import { labels, type Language } from "./language";
import type { Puzzle } from "./puzzles";
import { loadPuzzle, parseMove, type MoveAttempt } from "./rules";

type Arrow = {from:Square; to:Square};
type Note = {text:string; arrows:Arrow[]};
const values = {k:0, q:9, r:5, b:3, n:3, p:1};
const it = {k:"il re", q:"la donna", r:"la torre", b:"l’alfiere", n:"il cavallo", p:"il pedone"};
const en = {k:"king", q:"queen", r:"rook", b:"bishop", n:"knight", p:"pawn"};
const upper = (s:string) => s[0].toUpperCase()+s.slice(1);
const arrow = (from:Square,to:Square) => ({from,to});
const note = (text:string,...arrows:Arrow[]):Note => ({text,arrows});

// Count exchanges in this continuation only. This is not a position evaluation or XP.
function exchange(moves:Move[],lang:Language) {
  const t=labels(lang);
  const taken:PieceSymbol[]=[], given:PieceSymbol[]=[];
  let balance=0;
  moves.forEach((move,i)=>{
    if(move.captured)(i%2?given:taken).push(move.captured);
    const gain=(move.captured?values[move.captured]:0)+(move.promotion?values[move.promotion]-1:0);
    balance+=i%2?-gain:gain;
  });
  const units=(pieces:PieceSymbol[])=>{
    const names={q:["una donna","due donne","a queen","two queens"],r:["una torre","due torri","a rook","two rooks"],
      b:["un alfiere","due alfieri","a bishop","two bishops"],n:["un cavallo","due cavalli","a knight","two knights"],
      p:["un pedone","due pedoni","a pawn","two pawns"]};
    const parts=[];
    for(const key of ["q","r","b","n","p"] as const){
      const count=pieces.filter(p=>p===key).length;
      if(count>2)return "";
      if(count)parts.push(names[key][count-1+(lang==="it"?0:2)]);
    }
    return new Intl.ListFormat(lang).format(parts);
  };
  const gain=units(taken), cost=units(given);
  if(gain&&(!given.length||cost)&&!moves.some(m=>m.promotion)&&taken.length+given.length<=5){
    if(!given.length)return t(`Guadagni ${gain} senza perdere pezzi in questa sequenza.`,`You take ${gain} without losing a piece in this line.`);
    return t(`Prendi ${gain}. In cambio cedi ${cost}.`,`You take ${gain} in exchange for ${cost}.`);
  }
  return t(`Tra catture e promozioni guadagni ${balance} punti di materiale in questa sequenza.`,
    `The captures and promotions in this line give you a net material gain of ${balance}.`);
}

function explain(moves:Move[],i:number,puzzle:Puzzle,lang:Language):Note {
  const t=labels(lang);
  const move=moves[i], next=moves[i+1], follow=moves[i+2];
  const board=new Chess(move.after);
  const check=move.san.endsWith("+");
  const side=move.color==="w"?t("il Bianco","White"):t("il Nero","Black");
  const piece=upper(it[move.piece]);
  const enemy=board.turn();
  const king=board.findPiece({color:enemy,type:"k"})[0];
  const checks=board.attackers(king,move.color).map(sq=>arrow(sq,king));

  if(move.san.endsWith("#")){
    return note(t(`Il re in ${king} non può fuggire, catturare chi dà scacco o bloccare l’attacco.`,
      `The king on ${king} cannot escape, capture the attacker or block the check.`),...checks);
  }
  if(!next)return note(exchange(moves,lang));

  // Follow the captured piece back to this frame. Only draw an attack that
  // already exists now, never one created by the opponent's next move.
  if(follow?.captured&&next.to!==follow.to&&board.get(follow.to)?.color===enemy&&
      board.attackers(follow.to,move.color).includes(follow.from)){
    const target=follow.to, source=follow.from;
    const threat=arrow(source,target);
    const before=new Chess(move.before);
    const opened=source!==move.to&&before.get(source)?.type===follow.piece&&
      !before.attackers(target,move.color).includes(source);
    if(opened){
      const path=source[0]===target[0]?t("la colonna "+source[0],"the "+source[0]+"-file"):
        source[1]===target[1]?t("la traversa "+source[1],"rank "+source[1]):t("la diagonale","the diagonal");
      const action=check?t(`dà scacco in ${move.to} e libera`,`checks on ${move.to} and opens`):t("libera","opens");
      return note(t(`${piece} ${action} ${path}. Ora ${it[follow.piece]} in ${source} attacca ${target}.`,
        `The ${en[move.piece]} ${action} ${path}. Your ${en[follow.piece]} on ${source} now attacks ${target}.`),threat);
    }
    if(source===move.to&&check&&checks.some(a=>a.from===source)){
      return note(t(`${piece} dà scacco e attacca anche ${it[follow.captured]} in ${target}. Prima va salvato il re.`,
        `The ${en[move.piece]} gives check and attacks the ${en[follow.captured]} on ${target}. The king must be saved first.`),...checks,threat);
    }
    if(source===move.to){
      const other=board.board().flat().find(p=>p&&p.color===enemy&&p.square!==target&&p.type!=="p"&&
        board.attackers(p.square,move.color).includes(source));
      if(other&&puzzle.tactic?.motif==="fork")
        return note(t(`Da ${source} attacchi ${other.square} e ${target} insieme. Nella sequenza cade ${it[follow.captured]} in ${target}.`,
          `From ${source} you attack ${other.square} and ${target} at once. In this line the ${en[follow.captured]} on ${target} falls.`),threat,arrow(source,other.square));
    }
  }

  if(check&&checks.length>1)return note(t("È uno scacco doppio. Solo una mossa del re può neutralizzare entrambi gli attacchi.",
    "Double check. Only moving the king can deal with both attacks."),...checks);
  if(move.promotion)return note(t(`Il pedone diventa ${it[move.promotion]} in ${move.to}.`,`The pawn promotes to a ${en[move.promotion]} on ${move.to}.`),...checks);
  if(i%2===1){
    if(next.san.endsWith("#"))return note(t(`Dopo questa risposta puoi dare matto in ${next.to}. Controlla le fughe del re in ${board.findPiece({type:"k",color:move.color})[0]}.`,
      `After this reply you can mate on ${next.to}. Check the escape squares of the king on ${board.findPiece({type:"k",color:move.color})[0]}.`),...checks);
    if(next.captured&&board.get(next.to)?.color===move.color&&board.attackers(next.to,enemy).includes(next.from)){
      const attack=arrow(next.from,next.to);
      if(move.captured&&next.to===move.to&&moves[i-1].captured&&moves[i-1].to===move.to){
        return note(t(`${upper(side)} riprende in ${move.to}, ma ${it[next.piece]} in ${next.from} può catturare di nuovo.`,
          `${side} takes back on ${move.to}, but your ${en[next.piece]} on ${next.from} can recapture.`),attack);
      }
      const reply=move.captured?t(`${piece} prende ${it[move.captured]}.`,`The ${en[move.piece]} takes your ${en[move.captured]}.`):
        t(`${piece} va in ${move.to}.`,`The ${en[move.piece]} moves to ${move.to}.`);
      return note(t(`${reply} Ora ${it[next.piece]} in ${next.from} può catturare ${it[next.captured]} in ${next.to}.`,
        `${reply} Your ${en[next.piece]} on ${next.from} can now take the ${en[next.captured]} on ${next.to}.`),attack);
    }
    if(check)return note(t(`${upper(side)} risponde con uno scacco. Prima di proseguire devi proteggere il tuo re.`,
      `${side} replies with check. You need to make your king safe first.`),...checks);
    return note(t(`Dopo la risposta in ${move.to}, cerca ${next.san.endsWith("+")?"uno scacco":"la continuazione"} con ${it[next.piece]} in ${next.from}.`,
      `After the reply on ${move.to}, look for ${next.san.endsWith("+")?"a check":"a follow-up"} with your ${en[next.piece]} on ${next.from}.`));
  }
  if(next.to===move.to&&next.captured&&follow?.captured&&follow.to===move.to&&board.attackers(move.to,move.color).includes(follow.from)){
    return note(t(`${upper(it[follow.piece])} in ${follow.from} protegge ${move.to}. Se ${it[next.piece]} riprende, puoi catturare di nuovo.`,
      `Your ${en[follow.piece]} on ${follow.from} guards ${move.to}. If the ${en[next.piece]} takes back, you can recapture.`),arrow(follow.from,move.to));
  }
  if(moves.at(-1)!.san.endsWith("#")){
    const left=(moves.length-i-1)/2;
    const tactic=check?t("Lo scacco obbliga a difendersi.","The check forces a response."):t("Prepari la rete di matto.","You set up a mating net.");
    return note(t(`${tactic} In questa sequenza dai matto in ${moves.at(-1)!.to} ${left===1?"alla tua prossima mossa":"fra "+left+" tue mosse"}.`,
      `${tactic} In this line you mate on ${moves.at(-1)!.to} ${left===1?"on your next move":"in "+left+" more moves"}.`),...checks);
  }
  if(check&&follow?.captured)return note(t(`Lo scacco ti fa guadagnare un tempo. Dopo la risposta, puoi prendere ${it[follow.captured]} in ${follow.to}.`,
    `Check gains time. After the reply you can take the ${en[follow.captured]} on ${follow.to}.`),...checks);
  if(i>0&&move.captured)return note(t(`Prendi ${it[move.captured]} in ${move.to}. Osserva come cambia il bilancio dopo la risposta.`,
    `You take the ${en[move.captured]} on ${move.to}. Watch how the exchange changes after the reply.`),...checks);
  // A motif can occur late in a line. Tie the explanation to the actual
  // sequence instead of claiming the first move already executes that motif.
  const payoff=moves.slice(i+2).findLast(m=>m.color===move.color&&m.captured);
  if(payoff?.captured){
    const target=it[payoff.captured]+" in "+payoff.to;
    const goal="the "+en[payoff.captured]+" on "+payoff.to;
    if(next.captured&&next.to===move.to)
      return note(t(`Se ${it[next.piece]} prende in ${move.to}, nella sequenza puoi catturare ${target}.`,
        `If the ${en[next.piece]} takes on ${move.to}, this line lets you take ${goal}.`),...checks);
    if(check)
      return note(t(`Lo scacco in ${move.to} dà il tempo di preparare la cattura. Segui come cade ${target}.`,
        `Check on ${move.to} buys time. See how you win ${goal}.`),...checks);
    if(move.captured)
      return note(t(`Prendi ${it[move.captured]} in ${move.to}. Nella sequenza catturi anche ${target}.`,
        `You take the ${en[move.captured]} on ${move.to}. Follow the line to see how you also take ${goal}.`),...checks);
    return note(t(`La mossa in ${move.to} prepara una cattura. Dopo la risposta in ${next.to}, segui come cade ${target}.`,
      `The move to ${move.to} sets up a capture. After the reply on ${next.to}, see how you take ${goal}.`),...checks);
  }
  return note(t(`Dopo la risposta in ${next.to}, prosegui con ${it[follow.piece]} in ${follow.to} per conservare il vantaggio.`,
    `After the reply on ${next.to}, move your ${en[follow.piece]} to ${follow.to} to keep the advantage.`),...checks);
}

export function hasContinuation(puzzle:Puzzle,played?:MoveAttempt) {
  if(!played||!puzzle.tactic?.line.includes(" "))return false;
  const first=parseMove(puzzle.tactic.line.split(" ")[0]);
  return played.from===first.from&&played.to===first.to&&(!first.promotion||first.promotion===played.promotion);
}

export function solutionFrames(puzzle:Puzzle,lang:Language){
  const board=loadPuzzle(puzzle);
  const moves=puzzle.tactic?.line.split(" ").map(uci=>board.move(parseMove(uci)))??[];
  return moves.map((move,i)=>({move,fen:move.after,...explain(moves,i,puzzle,lang)}));
}
