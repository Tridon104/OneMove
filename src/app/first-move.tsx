"use client";
import {useState} from "react";
import {Chess,type Square} from "chess.js";
import {Lightbulb,RotateCcw} from "lucide-react";
import {ChessBoard} from "@/components/chess-board";
import {labels,type Language} from "@/lib/language";
import {measure} from "@/lib/metrics";
import {StartLink} from "./start-link";

const fen="6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1";
const position=new Chess(fen);
const answer={from:"e1",to:"e8"};
const solved=new Chess(fen).move(answer).after;

export function FirstMove({language}:{language:Language}){
  const t=labels(language);
  const [selected,select]=useState<string|null>(null);
  const [won,win]=useState(false);
  const [hint,show]=useState(false);
  const [message,tell]=useState("");
  function move(square:string|null,from=selected){
    if(won)return;
    tell("");
    if(!square||position.get(square as Square)?.color==="w"){
      select(selected===square?null:square);
      return;
    }
    if(!from)return;
    select(null);
    const legal=position.moves({square:from as Square,verbose:true}).find(m=>m.to===square);
    if(!legal){tell(t("Prova con la torre in e1. Muovila in linea retta.","Try the rook on e1. Move it in a straight line."));return;}
    measure("demoMove");
    if(legal.san.endsWith("#")){
      win(true);show(false);measure("demoWin");
    }else{
      tell(t("Il re può ancora salvarsi. Cerca lo scacco sull’ultima traversa.","The king can still escape. Look for a check on the back rank."));
      show(true);
    }
  }
  return <section className={"cf-intro instant"+(won?" demo-win":"")}>
    <div className="demo-heading">
      <strong>{t("BIANCO · MATTO IN UNA","WHITE · MATE IN ONE")}</strong>
      <h1>{won?t("Scacco matto!","Checkmate!"):t("Trovi la mossa vincente?","Can you find the winning move?")}</h1>
    </div>
    <div className="demo-board">
      <ChessBoard language={language} fen={won?solved:fen} themeId="walnut" orientation="w" selected={selected}
        lastMove={won?answer:null} hint={hint?answer:null} locked={won} flash={won} onSquare={move}/>
    </div>
    <div className="demo-footer">
      <p role="status">{won?t("La torre chiude l’ultima traversa. I pedoni bloccano il re nero. Ora prova i cinque di oggi!","The rook covers the back rank. The pawns trap the king. Ready for today’s five?"):
        message||(hint?t("Muovi la torre da e1 a e8.","Move the rook from e1 to e8."):t("Tocca la torre bianca, poi la casa di arrivo.","Tap the white rook, then its destination."))}</p>
      <div className="demo-actions">
        <StartLink language={language} solved={won}/>
        <button type="button" className="demo-help" onClick={()=>{
          if(won){win(false);select(null);return;}
          tell("");show(!hint);if(!hint)measure("demoHint");
        }}>{won?<RotateCcw size={19}/>:<Lightbulb size={19}/>}{won?t("Ripeti","Retry"):hint?t("Nascondi","Hide"):t("Aiuto","Hint")}</button>
      </div>
      <small>{t("5 quesiti al giorno · 2 minuti · Nessuna registrazione","5 daily puzzles · 2 minutes · No sign-up")}</small>
    </div>
  </section>;
}
