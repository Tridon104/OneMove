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
 {piece:"p",name:["Pedone","Pawn"],rule:["Avanza di una casa, o di due alla prima mossa. Cattura in diagonale.","Moves one square forward, or two from its starting square. Captures diagonally."],task:["Avanza da e2 a e4.","Move from e2 to e4."],fen:"7k/8/8/8/8/8/4P3/K7 w - - 0 1",from:"e2",to:"e4"},
 {piece:"r",name:["Torre","Rook"],rule:["Si muove in orizzontale o verticale, finché la strada è libera.","Moves horizontally or vertically along a clear path."],task:["Porta la torre da d4 a d7.","Move the rook from d4 to d7."],fen:"7k/8/8/8/3R4/8/8/K7 w - - 0 1",from:"d4",to:"d7"},
 {piece:"b",name:["Alfiere","Bishop"],rule:["Si muove in diagonale. Rimane sempre sulle case dello stesso colore.","Moves diagonally and always stays on the same square colour."],task:["Porta l’alfiere da d4 a g7.","Move the bishop from d4 to g7."],fen:"k7/8/8/8/3B4/8/8/K7 w - - 0 1",from:"d4",to:"g7"},
 {piece:"n",name:["Cavallo","Knight"],rule:["Si muove a L, due case in una direzione e una di lato. Può saltare i pezzi.","Moves in an L: two squares in one direction, one perpendicular. Can jump other pieces."],task:["Porta il cavallo da d4 a f5.","Move the knight from d4 to f5."],fen:"7k/8/8/8/3N4/8/8/K7 w - - 0 1",from:"d4",to:"f5"},
 {piece:"q",name:["Donna","Queen"],rule:["Si muove come la torre e l’alfiere, in linea retta o in diagonale.","Combines rook and bishop movement: horizontal, vertical and diagonal."],task:["Porta la donna da d4 a d7.","Move the queen from d4 to d7."],fen:"k7/8/8/8/3Q4/8/8/K7 w - - 0 1",from:"d4",to:"d7"},
 {piece:"k",name:["Re","King"],rule:["Muovi il re di una casa, fuori pericolo. Se è sotto scacco e non puoi difenderlo, è matto.","Moves one square in any direction, never into attack. Check threatens the king; checkmate ends the game."],task:["Sposta il re da e2 a e3.","Move the king from e2 to e3."],fen:"7k/8/8/8/8/8/4K3/8 w - - 0 1",from:"e2",to:"e3"},
 {piece:"r",name:["Catturare","Capturing"],rule:["Per catturare un pezzo avversario, prendi il suo posto. Non puoi catturare i tuoi pezzi.","Capture an opposing piece by moving onto its square. You cannot capture your own pieces."],task:["Con la torre in e3 cattura l’alfiere in b3.","Capture the black bishop on b3 with the rook on e3."],fen:"8/8/5k2/8/8/1b2R3/5K2/8 w - - 0 1",from:"e3",to:"b3"}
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
   if(source===step.from&&square===step.to){setSelected(null);setDone(true);setMessage(t("Mossa corretta!","Correct move!"));}
   else setMessage(t("Riprova seguendo la freccia.","Try again. Follow the arrow."));
 }
 function complete(toChapters=false){saveProgress({...loadProgress(),seenTutorial:true});if(toChapters)chapters();else finish();}
 return <div className="basics-tutorial">
   <div className="basics-piece">
     <ChessPiece type={step.piece} color="w"/><h3>{t(...step.name)}</h3>
     <strong>{index+1} / {steps.length}</strong>
   </div>
   <div className="track" role="progressbar" aria-label={t("Lezioni completate in questa sessione","Lessons completed this session")} aria-valuenow={index+Number(done)} aria-valuemax={steps.length}>
     <span style={{width:100*(index+Number(done))/steps.length+"%"}}/>
   </div>
   <p>{t(...step.rule)}</p>
   <div className="tutorial-task" role="status" data-error={!!message&&!done}>
     {done?<Check size={20}/>:<Pico mood="idle"/>}{message||t(...step.task)}
   </div>
   <div className="basics-board"><ChessBoard key={index} fen={position} language={progress.language} orientation="w" themeId={progress.activeTheme} selected={selected} lastMove={done?{from:step.from,to:step.to}:null} hint={done?null:{from:step.from,to:step.to}} flash={done} locked={done} onSquare={move}/></div>
   <div className="tutorial-controls"><button className="action light" disabled={index===0} onClick={()=>reset(index-1)} aria-label={t("Lezione precedente","Previous lesson")}><ArrowLeft/></button>
   <button className="action" disabled={!done} onClick={()=>index===steps.length-1?complete():reset(index+1)}>{index===steps.length-1?t("Completa tutorial","Finish tutorial"):t("Prossimo pezzo","Next piece")}<ArrowRight/></button></div>
   {done&&index===steps.length-1&&<button className="action light" onClick={()=>complete(true)}>{t("Continua nei Capitoli","Continue to Chapters")}</button>}
   <details className="tutorial-note">
     <summary>{t("Come si gioca?","How do I play?")}</summary>
     <p>{t("Giochi con il Bianco. Tocca o trascina un pezzo e segui la freccia. I puntini indicano dove puoi muoverti. Puoi ripetere gli esercizi senza guadagnare XP.","Play White. Tap or drag a piece and follow the arrow. Dots show legal moves. You can repeat these exercises. They do not award XP.")}</p>
   </details>
 </div>;
}
