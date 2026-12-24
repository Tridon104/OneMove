import { useEffect, useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import { ArrowLeft, BookOpen, Check, ChevronRight, Lightbulb } from "lucide-react";
import { example } from "@/lib/lessons";
import { labels } from "@/lib/language";
import { loadProgress, saveProgress, type Progress } from "@/lib/progress";
import { ChessBoard } from "./chess-board";
import { Modal } from "./modal";

import { course, steps, type Study } from "@/lib/course";
import { ChessPiece } from "./chess-piece";

export function Exercise({position,goal,tip,progress,complete,next,nextLabel}:{
  position:ReturnType<typeof example>; goal:string; tip:string; progress:Progress;
  complete:()=>void; next:()=>void; nextLabel:string;
}) {
  const {fen,orientation,answer,after} = position;
  const chess = useMemo(()=>new Chess(fen),[fen]);
  const [selected,select] = useState<string|null>(null);
  const [hint,show] = useState(false);
  const [miss,retry] = useState(false);
  const [won,win] = useState(false);
  const t = labels(progress.language);
  function move(square:string,from=selected) {
    if (won) return;
    if (chess.get(square as Square)?.color === orientation) {
      select(square === selected ? null : square);
      retry(false);
    } else if (from === answer.from && square === answer.to) {
      select(null);
      win(true);
      complete();
    } else {
      retry(true);
      select(null);
    }
  }
  return <div className="exercise">
    <p>{tip}</p>
    <strong aria-live="polite">{won ? t("Ottima mossa!","Great move!") :
      (orientation==="w"?t("Bianco","White"):t("Nero","Black"))+" · "+goal}</strong>
    <ChessBoard language={progress.language} fen={won?after:fen} orientation={orientation}
      selected={selected} lastMove={won?answer:null} hint={hint&&!won?answer:null}
      themeId={progress.activeTheme} locked={won} flash={won} onSquare={move}/>
    {won ? <button className="action" onClick={next}>{nextLabel}<ChevronRight/></button> :
      <button className="action light" onClick={()=>show(!hint)}>
        <Lightbulb/>{hint ? answer.from+" → "+answer.to : miss ? t("Riprova o mostra la mossa","Try again or show move") : t("Mostra la mossa","Show move")}
      </button>}
  </div>;
}

function StudyBoard({lesson,progress,complete,next,nextLabel}:{
  lesson:Study; progress:Progress; complete:()=>void; next:()=>void; nextLabel:string;
}) {
  const t = labels(progress.language);
  const line = useMemo(()=>steps(lesson),[lesson]);
  const [index,setIndex] = useState(0);
  const [selected,select] = useState<string|null>(null);
  const [hint,show] = useState(false);
  const [message,setMessage] = useState("");
  const [promoting,promote] = useState(false);
  const [played,setPlayed] = useState(false);
  const {fen,orientation,answer,after,reply} = line[index];
  const chess = useMemo(()=>new Chess(fen),[fen]);
  const finished = played && !reply;
  const previous = line[index-1]?.reply;

  useEffect(()=>{
    if (!played || !reply) return;
    const timer = setTimeout(()=>{
      setPlayed(false);
      setIndex(n=>n+1);
    },650);
    return ()=>clearTimeout(timer);
  },[played,reply]);

  function solve() {
    show(false);
    promote(false);
    setMessage("");
    setPlayed(true);
    if (!reply) complete();
  }
  function move(square:string,from=selected) {
    if (played || promoting) return;
    setMessage("");
    if (chess.get(square as Square)?.color === orientation) {
      select(square === selected ? null : square);
      return;
    }
    if (!from) return;
    select(null);
    if (from===answer.from && square===answer.to) {
      if (answer.promotion) promote(true);
      else solve();
    } else {
      const legal = chess.moves({square:from as Square,verbose:true}).some(m=>m.to===square);
      setMessage(legal ? t("Mossa legale. Cerca la variante della lezione.","Legal move. Look for the study line.")
        : t("Mossa non consentita. Riprova.","Illegal move. Try again."));
    }
  }
  return <div className="exercise study">
    <strong aria-live="polite">{finished ? t("Lezione completata!","Lesson complete!") :
      played ? t("Ottima mossa!","Great move!") : <>
        {orientation==="w"?t("Bianco","White"):t("Nero","Black")} · {index+1}/{line.length}
        {previous && " · "+t("Risposta","Reply")+" "+previous.san}
      </>}</strong>
    <p>{finished?t(...lesson.tip):t(...lesson.goal)}</p>
    <ChessBoard language={progress.language} fen={played?after:fen} orientation={orientation}
      selected={selected} lastMove={played?answer:previous??null} hint={hint?answer:null}
      themeId={progress.activeTheme} locked={played||promoting} flash={played} onSquare={move}/>
    {message && <small role="status">{message}</small>}
    {promoting && <div className="choose-piece">
      {(["q","r","b","n"] as const).map((piece,i)=>
        <button key={piece} data-promo={piece} aria-label={t(["Donna","Torre","Alfiere","Cavallo"][i],["Queen","Rook","Bishop","Knight"][i])}
          onClick={()=>{
            if(piece===answer.promotion) solve();
            else setMessage(lesson.id==="saavedra"&&piece==="q"
              ? t("…Tc4+ e Dxc4 porta allo stallo. Lascia libera a2.","…Rc4+ and Qxc4 is stalemate. Leave a2 free.")
              : t("Prova un altro pezzo.","Try another piece."));
          }}><ChessPiece type={piece} color={orientation}/></button>)}
    </div>}
    {finished ? <>
      <button className="action" onClick={next}>{nextLabel}<ChevronRight/></button>
      <div className="study-links">
        <button onClick={()=>{setIndex(0);setPlayed(false)}}>{t("Ripeti","Replay")}</button>
        {lesson.source && <a href={lesson.source} target="_blank" rel="noreferrer">{t("Approfondisci","Further reading")} ↗</a>}
      </div>
    </> : <button className="action light" disabled={played} onClick={()=>show(!hint)}>
      <Lightbulb/>{hint ? answer.from+" → "+answer.to+(answer.promotion?" · "+answer.san:"") : t("Mostra la mossa","Show move")}
    </button>}
  </div>;
}

export function Chapters({progress,close,training}:{progress:Progress;close:()=>void;training:()=>void}) {
  const [band,setBand] = useState<typeof course[number]>();
  const [lesson,setLesson] = useState<Study>();
  const [chapter,setChapter] = useState(0);
  const t = labels(progress.language);
  const done = progress.lessons ?? [];
  const count = (items:Study[])=>items.filter(l=>done.includes(l.id)).length;
  const list = band?.units.flatMap(u=>u.lessons)??[];
  const target = lesson ? list[list.indexOf(lesson)+1] : undefined;
  function complete() {
    const draft = loadProgress();
    if (!lesson || draft.lessons?.includes(lesson.id)) return;
    draft.lessons = [...draft.lessons??[],lesson.id];
    saveProgress(draft);
  }
  function next() {
    if (target && band) setChapter(band.units.findIndex(u=>u.lessons.includes(target)));
    setLesson(target);
  }
  return <Modal key={lesson?.id??band?.rating??"ratings"}
    title={lesson?t(...lesson.title):band?band.rating:t("Capitoli","Chapters")}
    closeLabel={t("Chiudi","Close")} onClose={close}>
    {lesson ? <>
      <StudyBoard lesson={lesson} progress={progress} complete={complete} next={next}
        nextLabel={target?t("Prossima lezione","Next lesson"):t("Torna alle lezioni","Back to lessons")}/>
      <button className="plain-btn book-back" onClick={()=>setLesson(undefined)}><ArrowLeft size={18}/>{t("Lezioni","Lessons")} · {band?.rating}</button>
    </> : band ? <>
      <button className="plain-btn book-back" onClick={()=>setBand(undefined)}><ArrowLeft size={18}/>{t("Tutte le fasce","All ratings")}</button>
      <div className="book-progress"><BookOpen/>{t(...band.title)} · {count(list)}/{list.length}</div>
      <div className="book">
        {band.units.map((unit,i)=><section key={i}>
          <button aria-expanded={chapter===i} onClick={()=>setChapter(chapter===i?-1:i)}>
            <b>{i+1}</b>{t(...unit.title)}<small>{count(unit.lessons)}/{unit.lessons.length}</small>
          </button>
          {chapter===i && unit.lessons.map((l,n)=><button key={l.id} data-study={l.id} onClick={()=>setLesson(l)}>
            <span>{i+1}.{n+1}</span>{t(...l.title)}{done.includes(l.id)?<Check color="#008568"/>:<ChevronRight/>}
          </button>)}
        </section>)}
      </div>
    </> : <>
      <p>{t("Scegli il tuo punteggio indicativo. Puoi cambiare fascia quando vuoi.","Choose your approximate rating. Switch levels anytime.")}</p>
      <div className="ratings">
        {course.map((b,i)=>{
          const items=b.units.flatMap(u=>u.lessons);
          const solved=count(items);
          return <button key={b.rating} onClick={()=>{setBand(b);setChapter(0)}}>
            <span><ChessPiece type={(["p","n","b","r","q","k"] as const)[i]} color="w"/></span>
            <div><b>{b.rating}</b><small>{t(...b.title)}</small>
              <progress max={items.length} value={solved} aria-label={t(...b.title)}/>
            </div>
            <strong>{solved}/{items.length}</strong><ChevronRight size={18}/>
          </button>;
        })}
      </div>
      <button className="action cup-link" onClick={training}>{t("Allenamento libero","Practice & Smart Training")}</button>
    </>}
  </Modal>;
}
