import { useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import { ArrowLeft, BookOpen, Check, ChevronRight, Lightbulb } from "lucide-react";
import { chapters, example, type Lesson } from "@/lib/lessons";
import { labels } from "@/lib/language";
import { loadProgress, saveProgress, type Progress } from "@/lib/progress";
import { ChessBoard } from "./chess-board";
import { Modal } from "./modal";

const all = chapters.flatMap(c=>c.lessons);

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

export function Chapters({progress,close,training}:{progress:Progress;close:()=>void;training:()=>void}) {
  const [lesson,setLesson] = useState<Lesson>();
  const [chapter,setChapter] = useState(0);
  const t = labels(progress.language);
  const done = progress.lessons ?? [];
  const index = lesson ? all.indexOf(lesson) : -1;
  function complete() {
    const draft = loadProgress();
    if (!lesson || draft.lessons?.includes(lesson.id)) return;
    draft.lessons = [...draft.lessons??[],lesson.id];
    saveProgress(draft);
  }
  function next() {
    const target = all[index+1];
    if (target) setChapter(chapters.findIndex(c=>c.lessons.includes(target)));
    setLesson(target);
  }
  return <Modal key={lesson?.id??"list"} title={lesson?t(...lesson.title):t("Capitoli","Chapters")}
    closeLabel={t("Chiudi","Close")} onClose={close}>
    {lesson ? <>
      <Exercise position={example(lesson)} goal={t(...lesson.goal)} tip={t(...lesson.tip)} progress={progress}
        complete={complete} next={next} nextLabel={all[index+1]?t("Prossima lezione","Next lesson"):t("Torna ai capitoli","Back to chapters")}/>
      <button className="plain-btn book-back" onClick={()=>setLesson(undefined)}><ArrowLeft size={18}/>{t("Tutti i capitoli","All chapters")}</button>
    </> : <>
      <div className="book-progress"><BookOpen/>{done.length}/{all.length} {t("lezioni completate","lessons complete")}</div>
      <div className="book">
        {chapters.map((c,i)=><section key={i}>
          <button aria-expanded={chapter===i} onClick={()=>setChapter(chapter===i?-1:i)}>
            <b>{i+1}</b>{t(...c.title)}<small>{c.lessons.filter(l=>done.includes(l.id)).length}/{c.lessons.length}</small>
          </button>
          {chapter===i && c.lessons.map((l,n)=><button key={l.id} onClick={()=>setLesson(l)}>
            <span>{i+1}.{n+1}</span>{t(...l.title)}{done.includes(l.id)?<Check color="#008568"/>:<ChevronRight/>}
          </button>)}
        </section>)}
      </div>
      <button className="action cup-link" onClick={training}>{t("Allenamento libero","Practice & Smart Training")}</button>
    </>}
  </Modal>;
}
