import { useEffect, useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import { ArrowLeft, BookOpen, Check, ChevronRight, Lightbulb } from "lucide-react";
import { example } from "@/lib/lessons";
import { labels } from "@/lib/language";
import { loadProgress, saveProgress, type Progress } from "@/lib/progress";
import { ChessBoard } from "./chess-board";
import { Modal } from "./modal";

import { course, steps, type Study } from "@/lib/course";
import { cues } from "@/lib/study-coach";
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
  const [theory,setTheory] = useState(true);
  const [recall,setRecall] = useState(false);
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
    if (played || promoting || theory) return;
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
  function revisit(n:number) {
    setIndex(n);
    setPlayed(false);
    select(null);
    setMessage("");
    promote(false);
    show(false);
    setTheory(false);
  }
  const notation = (san:string)=>progress.language==="it"
    ? san.replace(/[KQRBN]/g,p=>"RDTAC"["KQRBN".indexOf(p)])
    : san;
  const side = orientation==="w"?t("Bianco","White"):t("Nero","Black");
  const intro = lesson.id==="italian"
    ? t("Nell’Italiana il Bianco occupa il centro, sviluppa cavallo e alfiere e prepara l’arrocco. L’alfiere punta su f7. In questa variante prepari d4 con calma, senza lasciare e4 indifeso.",
        "In the Italian Game, White takes the centre, develops a knight and bishop and prepares to castle. The bishop targets f7. In this quiet line you prepare d4 without leaving e4 unprotected.")
    : t(...lesson.tip);
  const summary = lesson.id==="italian"
    ? t("Hai giocato il Giuoco Pianissimo. Con c3 hai preparato d4, con d3 hai difeso e4. Ora che il re è al sicuro puoi preparare Te1 e d4.",
        "You played the Giuoco Pianissimo. Your c3 prepares d4 and d3 protects e4. With the king safe you can work towards Re1 and d4.")
    : t(...lesson.tip);
  return <div className="exercise study">
    <div className="study-meter">
      <strong>{side}</strong>
      <div className="track"><span style={{width:((index+Number(played))/line.length*100)+"%"}}/></div>
      <b>{theory?line.length+t(" mosse"," moves"):(index+1)+" / "+line.length}</b>
    </div>
    <div className="study-board">
      <ChessBoard language={progress.language} fen={played?after:fen} orientation={orientation}
        selected={selected} lastMove={played?answer:previous??null} hint={hint&&!theory?answer:null}
        themeId={progress.activeTheme} locked={played||promoting||theory} flash={played} onSquare={move}/>
    </div>
    <div className="study-coach">
      <div aria-live="polite">
        <strong>{finished?t("Lezione completata!","Lesson complete!"):theory?t("L’idea","The idea"):
          played?notation(answer.san)+" · "+t("Ottima mossa!","Great move!"):
          promoting?t("Scegli il pezzo","Choose a piece"):
          previous?notation(line[index-1].answer.san)+"  ·  "+t("Risposta","Reply")+" "+notation(previous.san):t("Tocca a te","Your move")}</strong>
        <p>{finished?summary:theory?intro:recall&&!hint?t("Ricostruisci la variante a memoria.","Reconstruct the line from memory."):t(...cues[lesson.id][index])}</p>
        {message && !theory && <small role="status">{message}</small>}
      </div>
    {promoting && <div className="choose-piece">
      {(["q","r","b","n"] as const).map((piece,i)=>
        <button key={piece} data-promo={piece} aria-label={t(["Donna","Torre","Alfiere","Cavallo"][i],["Queen","Rook","Bishop","Knight"][i])}
          onClick={()=>{
            if(piece===answer.promotion) solve();
            else setMessage(lesson.id==="saavedra"&&piece==="q"
              ? t("…Tc4+ e Dxc4 porta allo stallo. Lascia libera a2.","…Rc4+ and Qxc4 is stalemate. Leave a2 free.")
              : t("Prova un altro pezzo.","Try another piece."));
          }}><ChessPiece type={piece} color={orientation}/></button>)}
      <button aria-label={t("Aiuto","Hint")} onClick={()=>setMessage(notation(answer.san))}><Lightbulb/></button>
    </div>}
    {finished ? <>
      <button className="action" onClick={next}>{nextLabel}<ChevronRight/></button>
      <b className="review-label">{t("Tocca una mossa per ripartire da lì","Tap a move to replay from there")}</b>
      <div className="variation" aria-label={t("Riparti da una mossa","Replay from a move")}>
        {line.map(({answer,reply},n)=><button key={n} onClick={()=>{revisit(n);setRecall(false)}}>
          {notation(answer.san)} {reply && notation(reply.san)}
        </button>)}
      </div>
      <div className="study-links">
        <button onClick={()=>{revisit(0);setRecall(true)}}>{t("Prova a memoria","Try from memory")}</button>
        {lesson.source && <a href={lesson.source} target="_blank" rel="noreferrer">{t("Approfondisci","Further reading")} ↗</a>}
      </div>
    </> : theory ? <button className="action start-study" onClick={()=>setTheory(false)}>
      {index?t("Riprendi","Resume"):t("Gioca la variante","Play the line")}<ChevronRight/>
    </button> : !promoting && <div className="study-controls">
      <button className="action light" disabled={played} aria-label={t("Mossa precedente","Previous move")}
        onClick={()=>index?revisit(index-1):setTheory(true)}><ArrowLeft size={20}/></button>
      <button className="action light" disabled={played} aria-label={t("Teoria","Theory")} onClick={()=>setTheory(true)}><BookOpen size={20}/></button>
      <button className="action light" disabled={played} onClick={()=>show(!hint)}>
        <Lightbulb size={19}/>{hint ? answer.from+" → "+answer.to+(answer.promotion?" · "+notation(answer.san):"") : t("Aiuto","Hint")}
      </button>
    </div>}
    </div>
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
      <button aria-label={t("Lezioni","Lessons")} className="book-back exit-study" onClick={()=>setLesson(undefined)}><ArrowLeft size={22}/></button>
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
