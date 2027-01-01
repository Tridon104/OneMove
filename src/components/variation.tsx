import {useMemo,useState} from "react";
import {Chess,type Color,type Move,type Square} from "chess.js";
import {ArrowLeft,RotateCcw,Undo2} from "lucide-react";
import {replies} from "@/lib/workshop-replies";
import {labels} from "@/lib/language";
import type {Progress} from "@/lib/progress";
import {ChessBoard} from "./chess-board";
import {ChessPiece} from "./chess-piece";

// The sandbox has its own game history. It never advances a lesson or records a result.
export function Variation({progress,fen,orientation,initial,studyId,step,back}:{
  progress:Progress;fen:string;orientation:Color;initial:Move|null;studyId:string;step:number;back:()=>void;
}){
  const t=labels(progress.language);
  const [history,set]=useState<Move[]>(initial?[initial]:[]);
  const [selected,select]=useState<string|null>(null);
  const [promotions,promote]=useState<Move[]>([]);
  const last=history.at(-1);
  const {board,moves,end}=useMemo(()=>{
    const board=new Chess(fen);
    for(const m of history)board.move(m);
    return {board,moves:board.moves({verbose:true}),end:board.isGameOver()};
  },[history,fen]);
  const sample=history.length===1&&last&&replies[studyId]?.[step]?.[last.lan];
  const response=sample&&moves.find(m=>m.lan===sample);
  const reply=last&&moves.find(m=>m.to===last.to&&m.captured);
  const notation=(m:Move)=>progress.language==="it"?m.san.replace(/[KQRBN]/g,p=>"RDTAC"["KQRBN".indexOf(p)]):m.san;
  function replace(next:Move[]){
    select(null);promote([]);set(next);
  }
  function move(to:string|null,from=selected){
    if(!to||end){select(null);return;}
    if(board.get(to as Square)?.color===board.turn()){select(to===selected?null:to);return;}
    select(null);
    const options=moves.filter(m=>m.from===from&&m.to===to);
    if(options.length===1)replace([...history,options[0]]);
    else if(options.length)promote(options);
  }
  return <div className="exercise study sandbox">
    <div className="study-meter"><strong>{t("Prova libera","Free play")}</strong>
      <b>{end?t("Fine","Game over"):board.turn()==="w"?t("Tocca al Bianco","White to move"):t("Tocca al Nero","Black to move")}</b>
    </div>
    <div className="study-board">
      <ChessBoard language={progress.language} fen={board.fen()} orientation={orientation} movableColor={board.turn()}
        selected={selected} lastMove={last??null} themeId={progress.activeTheme} locked={end||!!promotions.length} onSquare={move}/>
    </div>
    <div className="study-coach">
      <div role="status"><strong>{board.isCheckmate()?t("Scacco matto","Checkmate"):board.isStalemate()?t("Stallo","Stalemate"):
        end?t("Patta","Draw"):board.inCheck()?t("Scacco","Check"):t("Muovi tu per entrambi","You control both sides")}</strong>
        { !end&&<p>{reply?t("Puoi catturare in ","You can capture on ")+reply.to+t(" partendo da "," from ")+reply.from+".":
          response?t("Gioca una risposta o guarda quella di Pico.","Play a reply or watch Pico’s example."):
          t("Puoi tornare all’esercizio in qualsiasi momento.","You can return to the exercise at any time.")}</p>}
        {!!history.length&&<small>{t("Ultime mosse","Recent moves")} · {history.slice(-3).map(m=>m.from+" → "+m.to+(m.promotion?" ("+notation(m)+")":"")).join(" · ")}</small>}
      </div>
      {promotions.length>0&&<div className="choose-piece">{promotions.map(m=><button key={m.san} aria-label={notation(m)} onClick={()=>replace([...history,m])}>
        <ChessPiece type={m.promotion!} color={board.turn()}/></button>)}</div>}
      {response&&!promotions.length&&<button className="action sample-reply" onClick={()=>replace([...history,response])}>
        {t("Guarda la risposta di Pico","Watch Pico’s reply")}
      </button>}
      <div className="lab-buttons">
        <button className="action light" disabled={!history.length&&!promotions.length} onClick={()=>replace(promotions.length?history:history.slice(0,-1))}><Undo2 size={17}/>{t("Annulla","Undo")}</button>
        <button className="action light" onClick={()=>replace([])}><RotateCcw size={17}/>{t("Ricomincia","Reset")}</button>
      </div>
      <button className="action exit-lab" onClick={back}><ArrowLeft size={18}/>{t("Torna all’esercizio","Back to exercise")}</button>
    </div>
  </div>;
}
