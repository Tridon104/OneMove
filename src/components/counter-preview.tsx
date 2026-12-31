import {useEffect, useState} from "react";
import {ChevronLeft, ChevronRight} from "lucide-react";
import {labels} from "@/lib/language";
import type {Progress} from "@/lib/progress";
import type {Miss, MoveAttempt} from "@/lib/rules";
import {pieceSound} from "@/lib/sound";
import {counterCaption} from "@/lib/coach";
import {ChessBoard} from "./chess-board";
import {Pico} from "./art/pico";

type Counter = Extract<Miss,{kind:"counter"}>;

// A local, read-only replay. Neither step goes through the scoring handler.
export function CounterPreview({attempt,reply,side,progress,paused,mateInOne}:{
  attempt:MoveAttempt;reply:Counter;side:"w"|"b";progress:Progress;paused:boolean;mateInOne:boolean
}){
  const [step,show]=useState<"auto"|"mine"|"theirs">("auto");
  const t=labels(progress.language);
  const theirs=step==="theirs";
  const {muted,reducedMotion}=progress;
  useEffect(()=>{
    if(step!=="auto"||paused||reducedMotion||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const timer=setTimeout(()=>{
      if(document.hidden)return;
      show("theirs");
      if(!muted)pieceSound(reply.captured?"capture":"move");
    },950);
    return ()=>clearTimeout(timer);
  },[step,paused,reducedMotion,muted,reply]);
  return <>
    <ChessBoard language={progress.language} fen={theirs?reply.after:reply.before} orientation={side}
      themeId={progress.activeTheme} selected={null} lastMove={theirs?reply:attempt}
      references={theirs?[reply.to]:[attempt.to]} focusedReference={theirs?reply.to:attempt.to}
      lessonArrows={[]} locked onSquare={()=>{}}/>
    <div className="solution-line pico-counter" role="group" aria-label="Pico Coach">
      <button className="icon-btn" disabled={!theirs} onClick={()=>show("mine")} aria-label={t("La tua mossa","Your move")}><ChevronLeft/></button>
      <div className="line-caption" aria-live="polite">
        <small>{theirs?t("Possibile risposta","Possible reply"):t("La tua mossa","Your move")} · {theirs?2:1}/2</small>
        <b>{theirs?reply.from:attempt.from} {theirs&&reply.captured?"×":"→"} {theirs?reply.to:attempt.to}</b>
      </div>
      <button className="icon-btn line-next" disabled={theirs} onClick={()=>{show("theirs");if(!muted)pieceSound(reply.captured?"capture":"move");}} aria-label={t("Vedi la risposta","See reply")}><ChevronRight/></button>
      <div className="line-note" role="status"><span><Pico mood="think"/></span>
        {theirs?counterCaption(reply,progress.language,mateInOne):t("Come può rispondere l’avversario?","How could your opponent respond?")}</div>
    </div>
  </>;
}
