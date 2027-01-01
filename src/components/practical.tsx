import {Pico} from "./art/pico";
import {Variation} from "./variation";
import {Compass} from "lucide-react";
import type {Move} from "chess.js";
import {useMemo, useState} from "react";
import {Chess, type Square} from "chess.js";
import {ArrowRight, Lightbulb, RotateCcw} from "lucide-react";
import {labels} from "@/lib/language";
import {steps} from "@/lib/course";
import type {Practical} from "@/lib/practicals";
import {loadProgress, saveProgress, type Progress} from "@/lib/progress";
import {ChessBoard} from "./chess-board";
import {ChessPiece} from "./chess-piece";

export function PracticalBoard({task,progress,back,returnLabel}:{returnLabel:string;task:Practical;progress:Progress;back:()=>void}){
  const t=labels(progress.language);
  const line=useMemo(()=>steps(task),[task]);
  const [index,setIndex]=useState(0);
  const [selected,select]=useState<string|null>(null);
  const [played,play]=useState(false);
  const [promotion,promote]=useState(false);
  const [clean,setClean]=useState(true);
  const [help,setHelp]=useState(0);
  const [error,setError]=useState("");
  const [alternative,offer]=useState<Move|null>(null);
  const [explore,exploring]=useState(false);
  const [mate,setMate]=useState<Move|null>(null);
  const {fen,orientation,answer,after,reply} = line[index];
  const previous=line[index-1]?.reply;
  const decision=task.decisions[index];
  const position=useMemo(()=>new Chess(fen),[fen]);
  const finished=played&&!reply;
  function reset(next:number){
    setMate(null);offer(null);
    setIndex(next);play(false);promote(false);select(null);setError("");setHelp(0);
    if(next===0)setClean(true);
  }
  function solve(){
    offer(null);
    play(true);promote(false);setError("");
    if(reply)return;
    const draft=loadProgress();
    const results=draft.unitResults??={};
    results[task.id]=clean||results[task.id]===2?2:1;
    saveProgress(draft);
  }
  function tryMove(to:string|null,from=selected){
    if(played||promotion)return;
    setError("");offer(null);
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
    const legal=position.moves({square:from as Square,verbose:true}).find(m=>m.to===to);
    if(!reply&&answer.san.endsWith("#")&&legal?.san.endsWith("#")){
      setMate(legal);solve();return;
    }
    setClean(false);
    offer(legal??null);
    setError(legal?t("Mossa possibile. Prova a seguirla o cerca un’altra soluzione.","Legal move. Explore it or find another solution."):
      position.inCheck()?t("Il re deve uscire dallo scacco.","Your king must escape check."):t("Mossa non consentita. Controlla le case disponibili.","Illegal move. Check the available squares."));
  }
  if(explore)return <Variation progress={progress} fen={fen} orientation={orientation} initial={alternative} studyId={task.id} step={index}
    back={()=>{exploring(false);offer(null);setError("");}}/>;
  const side=orientation==="w"?t("Bianco","White"):t("Nero","Black");
  return <div className="exercise study practical">
    <div className="study-meter">
      <strong><i data-color={orientation}/>{t("Giochi col ","You play ")}{side}</strong>
      <div className="track"><span style={{width:(index+Number(played))/line.length*100+"%"}}/></div>
      <b>{t("Mossa","Move")} {index+1}/{line.length}</b>
    </div>
    <div className="study-board">
      <ChessBoard language={progress.language} fen={played?mate?.after??after:fen} themeId={progress.activeTheme}
        orientation={orientation} selected={selected} lastMove={played?mate??answer:previous??null}
        hint={help===2&&!played&&!promotion?answer:null} locked={played||promotion} flash={played} onSquare={tryMove}/>
    </div>
    <div className="study-coach">
      <div aria-live="polite" data-solved={played} className="coach-note">
        <span className="coach-portrait" aria-hidden="true"><Pico mood={played?"cheer":"think"}/></span>
        <strong>{finished?clean?t("Senza errori né aiuti","No mistakes or hints"):t("Prova completata","Test complete"):
          played?t("Perché funziona","Why it works"):
          promotion?t("Scegli la promozione","Choose a promotion"):
          previous?t("Ultima mossa","Last move")+" · "+previous.from+" → "+previous.to:t("Tocca a te","Your move")}</strong>
        <p>{mate?t("Anche questa mossa dà matto.","This move also mates."):t(...(played?decision.explanation:decision.prompt))}</p>
        {!played&&help>0&&<small className="test-clue">{help===2?answer.from+" → "+answer.to:t(...decision.hint)}</small>}
        {error&&<small className="test-error">{error}</small>}
      </div>
      {promotion&&<div className="choose-piece">
        {(["q","r","b","n"] as const).map((piece,i)=>
          <button key={piece} data-promo={piece} aria-label={t(["Donna","Torre","Alfiere","Cavallo"][i],["Queen","Rook","Bishop","Knight"][i])}
            onClick={()=>{
              if(piece===answer.promotion){solve();return;}
              const variation=new Chess(fen);
              const alt=variation.move({from:answer.from,to:answer.to,promotion:piece});
              if(!reply&&answer.san.endsWith("#")&&alt.san.endsWith("#")){setMate(alt);solve();return;}
              setClean(false);
              setError(variation.isStalemate()?t("Stallo. Il re non è sotto scacco e non ha mosse legali.","Stalemate. The king is not in check and has no legal moves."):
                variation.isInsufficientMaterial()?t("Materiale insufficiente per dare matto.","Insufficient material for mate."):t(...decision.hint));
            }}><ChessPiece type={piece} color={orientation}/></button>)}
        <button aria-label={t("Soluzione","Solution")} onClick={()=>{setClean(false);setError("");setHelp(2)}}><Lightbulb/></button>
      </div>}
      {finished?<div className="test-finish">
        <button className="action light" onClick={()=>reset(0)}><RotateCcw size={17}/>{t("Riprova","Retry")}</button>
        <button className="action" onClick={back}>{returnLabel}<ArrowRight size={17}/></button>
      </div>:played?<button className="action see-reply" onClick={()=>reset(index+1)}>
        {orientation==="w"?t("Vedi la mossa del Nero","See Black’s reply"):t("Vedi la mossa del Bianco","See White’s reply")}<ArrowRight size={18}/></button>:
        !promotion&&help<2&&<button className="action light test-help" onClick={()=>{setClean(false);setError("");setHelp(help+1)}}>
          <Lightbulb size={18}/>{help===0?t("Dammi un indizio","Give me a hint"):t("Mostra la mossa","Show the move")}
        </button>}
      {!played&&!promotion&&<button className="explore-line" data-offer={!!alternative}
        onClick={()=>{select(null);setClean(false);exploring(true)}}>
        <Compass size={18}/>{alternative?t("Esplora","Explore")+" · "+alternative.from+" → "+alternative.to:t("Prova altre mosse","Explore other moves")}
      </button>}
    </div>
  </div>;
}
