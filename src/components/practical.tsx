import {useMemo, useState} from "react";
import {Chess, type Square} from "chess.js";
import {ArrowRight, Lightbulb, RotateCcw} from "lucide-react";
import {labels} from "@/lib/language";
import {steps} from "@/lib/course";
import type {Practical} from "@/lib/practicals";
import {loadProgress, saveProgress, type Progress} from "@/lib/progress";
import {ChessBoard} from "./chess-board";
import {ChessPiece} from "./chess-piece";

export function PracticalBoard({task,progress,back}:{task:Practical;progress:Progress;back:()=>void}){
  const t=labels(progress.language);
  const line=useMemo(()=>steps(task),[task]);
  const [index,setIndex]=useState(0);
  const [selected,select]=useState<string|null>(null);
  const [played,play]=useState(false);
  const [promotion,promote]=useState(false);
  const [clean,setClean]=useState(true);
  const [help,setHelp]=useState(0);
  const [error,setError]=useState("");
  const {fen,orientation,answer,after,reply}=line[index];
  const previous=line[index-1]?.reply;
  const decision=task.decisions[index];
  const position=useMemo(()=>new Chess(fen),[fen]);
  const finished=played&&!reply;
  const notation=(san:string)=>progress.language==="it"?san.replace(/[KQRBN]/g,p=>"RDTAC"["KQRBN".indexOf(p)]):san;
  function reset(next:number){
    setIndex(next);play(false);promote(false);select(null);setError("");setHelp(0);
    if(next===0)setClean(true);
  }
  function solve(){
    play(true);promote(false);setError("");
    if(reply)return;
    const draft=loadProgress();
    const results=draft.unitResults??={};
    results[task.id]=clean||results[task.id]===2?2:1;
    saveProgress(draft);
  }
  function tryMove(to:string|null,from=selected){
    if(played||promotion)return;
    setError("");
    if(!to){select(null);return;}
    if(position.get(to as Square)?.color===orientation){
      select(to===selected?null:to);return;
    }
    if(!from)return;
    select(null);
    if(from===answer.from&&to===answer.to){
      if(answer.promotion)promote(true);
      else solve();
      return;
    }
    setClean(false);
    const legal=position.moves({square:from as Square,verbose:true}).some(m=>m.to===to);
    setError(legal?t("Mossa legale. Cerca un’altra via per realizzare il piano della prova.","Legal move. Look for another way to carry out the plan."):
      position.inCheck()?t("Il re deve uscire dallo scacco.","Your king must escape check."):t("Mossa non consentita. Controlla le case disponibili.","Illegal move. Check the available squares."));
  }
  const side=orientation==="w"?t("Bianco","White"):t("Nero","Black");
  return <div className="exercise study practical">
    <div className="study-meter">
      <strong>{side} · {t("Prova","Test")}</strong>
      <div className="track"><span style={{width:(index+Number(played))/line.length*100+"%"}}/></div>
      <b>{index+1} / {line.length}</b>
    </div>
    <div className="study-board">
      <ChessBoard language={progress.language} fen={played?after:fen} themeId={progress.activeTheme}
        orientation={orientation} selected={selected} lastMove={played?answer:previous??null}
        hint={help===2&&!played&&!promotion?answer:null} locked={played||promotion} flash={played} onSquare={tryMove}/>
    </div>
    <div className="study-coach">
      <div aria-live="polite" data-solved={played}>
        <strong>{finished?clean?t("Senza errori né aiuti","No mistakes or hints"):t("Prova completata","Test complete"):
          played?notation(answer.san)+" · "+t("Perché funziona","Why it works"):
          promotion?t("Scegli la promozione","Choose a promotion"):
          previous?t("Risposta","Reply")+" · "+notation(previous.san):t("Tocca a te","Your move")}</strong>
        <p>{t(...(played?decision.explanation:decision.prompt))}</p>
        {!played&&help>0&&<small className="test-clue">{help===2?notation(answer.san):t(...decision.hint)}</small>}
        {error&&<small className="test-error">{error}</small>}
      </div>
      {promotion&&<div className="choose-piece">
        {(["q","r","b","n"] as const).map((piece,i)=>
          <button key={piece} data-promo={piece} aria-label={t(["Donna","Torre","Alfiere","Cavallo"][i],["Queen","Rook","Bishop","Knight"][i])}
            onClick={()=>{
              if(piece===answer.promotion){solve();return;}
              setClean(false);
              const variation=new Chess(fen);
              variation.move({from:answer.from,to:answer.to,promotion:piece});
              setError(variation.isStalemate()?t("Stallo. Il re non è sotto scacco e non ha mosse legali.","Stalemate. The king is not in check and has no legal moves."):
                variation.isInsufficientMaterial()?t("Materiale insufficiente per dare matto.","Insufficient material for mate."):t(...decision.hint));
            }}><ChessPiece type={piece} color={orientation}/></button>)}
        <button aria-label={t("Soluzione","Solution")} onClick={()=>{setClean(false);setError("");setHelp(2)}}><Lightbulb/></button>
      </div>}
      {finished?<div className="test-finish">
        <button className="action light" onClick={()=>reset(0)}><RotateCcw size={17}/>{t("Riprova","Retry")}</button>
        <button className="action" onClick={back}>{t("Lezioni","Lessons")}<ArrowRight size={17}/></button>
      </div>:played?<button className="action see-reply" onClick={()=>reset(index+1)}>
        {t("Vedi la risposta","See the reply")}<ArrowRight size={18}/></button>:
        !promotion&&help<2&&<button className="action light test-help" onClick={()=>{setClean(false);setError("");setHelp(help+1)}}>
          <Lightbulb size={18}/>{help===0?t("Dammi un indizio","Give me a hint"):t("Mostra la mossa","Show the move")}
        </button>}
    </div>
  </div>;
}
