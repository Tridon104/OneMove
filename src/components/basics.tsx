"use client";
import {useMemo,useState} from "react";
import {Chess,type PieceSymbol,type Square} from "chess.js";
import {ArrowLeft,ArrowRight,Check} from "lucide-react";
import {ChessBoard} from "./chess-board";
import {ChessPiece} from "./chess-piece";
import {Pico} from "./art/pico";
import {labels} from "@/lib/language";
import {loadProgress,saveProgress,type Progress} from "@/lib/progress";

type Pair=[string,string];
type Step={piece:PieceSymbol;name:Pair;rule:Pair;task:Pair;fen:string;from:Square;to:Square};
const steps:Step[]=[
 {piece:"p",name:["Pedone","Pawn"],rule:["Avanza di una casa; dalla posizione iniziale può avanzare di due. Cattura solo in diagonale.","Moves one square forward, or two from its starting square. Captures diagonally."],task:["Avanza da e2 a e4.","Move from e2 to e4."],fen:"7k/8/8/8/8/8/4P3/K7 w - - 0 1",from:"e2",to:"e4"},
 {piece:"r",name:["Torre","Rook"],rule:["Si muove in orizzontale o verticale, finché la strada è libera.","Moves horizontally or vertically along a clear path."],task:["Porta la torre da d4 a d7.","Move the rook from d4 to d7."],fen:"7k/8/8/8/3R4/8/8/K7 w - - 0 1",from:"d4",to:"d7"},
 {piece:"b",name:["Alfiere","Bishop"],rule:["Si muove in diagonale. Rimane sempre sulle case dello stesso colore.","Moves diagonally and always stays on the same square colour."],task:["Porta l’alfiere da d4 a g7.","Move the bishop from d4 to g7."],fen:"k7/8/8/8/3B4/8/8/K7 w - - 0 1",from:"d4",to:"g7"},
 {piece:"n",name:["Cavallo","Knight"],rule:["Fa una L: due case in una direzione e una perpendicolare. Può saltare altri pezzi.","Moves in an L: two squares in one direction, one perpendicular. Can jump other pieces."],task:["Porta il cavallo da d4 a f5.","Move the knight from d4 to f5."],fen:"7k/8/8/8/3N4/8/8/K7 w - - 0 1",from:"d4",to:"f5"},
 {piece:"q",name:["Donna","Queen"],rule:["Combina i movimenti di torre e alfiere: orizzontali, verticali e diagonali.","Combines rook and bishop movement: horizontal, vertical and diagonal."],task:["Porta la donna da d4 a d7.","Move the queen from d4 to d7."],fen:"k7/8/8/8/3Q4/8/8/K7 w - - 0 1",from:"d4",to:"d7"},
 {piece:"k",name:["Re","King"],rule:["Si muove di una casa in ogni direzione, mai su una casa attaccata. Lo scacco è una minaccia al re; lo scacco matto termina la partita.","Moves one square in any direction, never into attack. Check threatens the king; checkmate ends the game."],task:["Sposta il re da e2 a e3.","Move the king from e2 to e3."],fen:"7k/8/8/8/8/8/4K3/8 w - - 0 1",from:"e2",to:"e3"},
 {piece:"r",name:["Catturare","Capturing"],rule:["Puoi catturare un pezzo avversario arrivando sulla sua casa. Non puoi catturare i tuoi pezzi. L’obiettivo di OneMove è trovare la mossa migliore.","Capture an opposing piece by moving onto its square. You cannot capture your own pieces. OneMove asks for the best move."],task:["Cattura l’alfiere nero in b3 con la torre in e3.","Capture the black bishop on b3 with the rook on e3."],fen:"8/8/5k2/8/8/1b2R3/5K2/8 w - - 0 1",from:"e3",to:"b3"}
];
export function Basics({progress,finish,chapters}:{progress:Progress;finish:()=>void;chapters:()=>void}) {
 const t=labels(progress.language);
 const [index,setIndex]=useState(0);
 const [selected,setSelected]=useState<string|null>(null);
 const [done,setDone]=useState(false);
 const [message,setMessage]=useState("");
 const step=steps[index];
 const board=useMemo(()=>new Chess(step.fen),[step]);
 const position=useMemo(()=>{const chess=new Chess(step.fen);if(done)chess.move({from:step.from,to:step.to});return chess.fen();},[step,done]);
 function reset(i:number){setIndex(i);setSelected(null);setDone(false);setMessage("");}
 function move(square:string|null,source=selected){
   if(done)return;
   if(!square){setSelected(null);return;}
   if(board.get(square as Square)?.color==="w"){setSelected(square);setMessage("");return;}
   if(source===step.from&&square===step.to){setSelected(null);setDone(true);setMessage(t("Perfetto! Hai completato questo esercizio.","Great! You completed this exercise."));}
   else setMessage(t("Segui la freccia: seleziona il pezzo e raggiungi la casella indicata.","Follow the arrow: select the piece and move to the marked square."));
 }
 function complete(toChapters=false){saveProgress({...loadProgress(),seenTutorial:true});if(toChapters)chapters();else finish();}
 return <div className="basics-tutorial">
   <div className="basics-intro"><Pico mood="idle"/><p>{t("Impara un pezzo alla volta. Giochi con il bianco, dal lato in basso. Tocca o trascina i pezzi: i puntini mostrano le mosse legali.","Learn one piece at a time. You play White, from the bottom. Tap or drag pieces: dots show legal moves.")}</p></div>
   <div className="basics-progress"><strong>{t("Lezione","Lesson")} {index+1}/{steps.length}</strong><div className="track"><span style={{width:100*(index+Number(done))/steps.length+"%"}}/></div></div>
   <div className="basics-piece"><ChessPiece type={step.piece} color="w"/><h3>{t(...step.name)}</h3></div><p>{t(...step.rule)}</p>
   <div className="tutorial-task">{t(...step.task)}</div>
   <ChessBoard key={index} fen={position} language={progress.language} orientation="w" themeId={progress.activeTheme} selected={selected} lastMove={done?{from:step.from,to:step.to}:null} hint={done?null:{from:step.from,to:step.to}} flash={done} locked={done} onSquare={move}/>
   <p role="status" className={done?"tutorial-success":""}>{done&&<Check size={18}/>} {message}</p>
   <div className="tutorial-controls"><button className="action light" disabled={index===0} onClick={()=>reset(index-1)} aria-label={t("Lezione precedente","Previous lesson")}><ArrowLeft/></button>
   <button className="action" disabled={!done} onClick={()=>index===steps.length-1?complete():reset(index+1)}>{index===steps.length-1?t("Completa tutorial","Finish tutorial"):t("Prossimo pezzo","Next piece")}<ArrowRight/></button></div>
   {done&&index===steps.length-1&&<button className="action light" onClick={()=>complete(true)}>{t("Continua nei Capitoli","Continue to Chapters")}</button>}
   <p className="tutorial-note">{t("Questi esercizi non assegnano XP e puoi ripeterli quando vuoi.","These exercises do not award XP and can be repeated anytime.")}</p>
 </div>;
}
