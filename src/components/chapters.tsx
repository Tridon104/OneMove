import { useEffect, useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import { ArrowLeft, BookOpen, Check, ChevronRight, Lightbulb, Brain, RotateCcw } from "lucide-react";
import { labels } from "@/lib/language";
import { loadProgress, saveProgress, type Progress } from "@/lib/progress";
import { ChessBoard } from "./chess-board";
import { Modal } from "./modal";

import { course, steps, type Study } from "@/lib/course";
import { studyDiagram } from "@/lib/study-arrows";
import { cues } from "@/lib/study-coach";
import { pieceLabel } from "@/lib/coach";
import { checks } from "@/lib/lesson-checks";
import { scheduleLesson } from "@/lib/lesson-review";
import { todayKey } from "@/lib/schedule";
import { ChessPiece } from "./chess-piece";

function squareParts(text:string) {
  return text.split(/(\b[a-h][1-8]\b)/g);
}

function Squares({text}:{text:string}) {
  return squareParts(text).map((part,i)=>i%2?<mark key={i}>{part}</mark>:part);
}

function StudyBoard({lesson,progress,complete,next,nextLabel,review}:{
  lesson:Study; progress:Progress; complete:(remembered:boolean)=>void; review:boolean; next:()=>void; nextLabel:string;
}) {
  const t = labels(progress.language);
  const line = useMemo(()=>steps(lesson),[lesson]);
  const [index,setIndex] = useState(0);
  const [theory,setTheory] = useState(!review);
  const [recall,setRecall] = useState(review);
  const [clean,setClean] = useState(true);
  const [quiz,setQuiz] = useState(false);
  const [choice,choose] = useState<string>();
  const [selected,select] = useState<string|null>(null);
  const [reference,setReference] = useState<{position:string; square:string}|null>(null);
  const [hint,show] = useState(false);
  const [arrows,setArrows] = useState(true);
  const [message,setMessage] = useState("");
  const [promoting,promote] = useState(false);
  const [played,setPlayed] = useState(false);
  const {fen,orientation,answer,after,reply} = line[index];
  const chess = useMemo(()=>new Chess(fen),[fen]);
  const finished = played && !reply;
  const previous = line[index-1]?.reply;
  const diagram = useMemo(()=>played && !recall ? studyDiagram(lesson.id,answer) : undefined,
    [played,recall,lesson.id,answer]);
  const guiding = recall ? hint : arrows;

  useEffect(()=>{
    if (!recall || !played || !reply) return;
    const timer = setTimeout(()=>{
      setPlayed(false);
      setIndex(n=>n+1);
    },650);
    return ()=>clearTimeout(timer);
  },[played,reply,recall]);

  function solve() {
    show(false);
    promote(false);
    setMessage("");
    setPlayed(true);
    if (!reply) complete(recall && clean);
  }
  function move(square:string | null,from=selected) {
    setReference(null);
    if (played || promoting || theory) return;
    setMessage("");
    if (square === null) { select(null); return; }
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
      setClean(false);
      const legal = chess.moves({square:from as Square,verbose:true}).some(m=>m.to===square);
      setMessage(legal ? t("Mossa valida, ma la variante segue un altro piano. Riprova.","Legal move. Look for the study line.")
        : t("Mossa non consentita. Tocca il pezzo e segui i puntini.","Illegal move. Try again."));
    }
  }
  function revisit(n:number) {
    setQuiz(false);
    choose(undefined);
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
    ? t("Hai giocato il Giuoco Pianissimo. Con c3 hai preparato d4, con d3 hai difeso e4. Ora puoi portare la torre in e1 e spingere il pedone in d4.",
        "You played the Giuoco Pianissimo. Your c3 prepares d4 and d3 protects e4. With the king safe you can bring the rook to e1 and push the pawn to d4.")
    : t(...lesson.tip);
  const [question,correct,other] = checks[lesson.id][progress.language];
  const options = lesson.id.charCodeAt(lesson.id.length-1)%2 ? [correct,other] : [other,correct];
  if (quiz) return <div className="exercise study recap">
    <section>
      <strong><Brain size={22}/> {t("Ricordi perché?","Remember why?")}</strong>
      <h3><Squares text={question}/></h3>
      {options.map((option,i)=><button key={i} className="check-option"
        aria-pressed={choice===option} disabled={choice===correct}
        data-right={option===correct && choice===correct} onClick={()=>choose(option)}>
        <b>{choice===option ? option===correct ? "✓" : "×" : i?"B":"A"}</b>{option}
      </button>)}
      <div role="status">{choice && <>
        <strong>{choice===correct?t("Esatto!","Correct!"):t("Rileggi e riprova","Read the tip and try again")}</strong>
        <p><Squares text={summary}/></p>
      </>}</div>
      <button className="action" onClick={()=>{revisit(0);setClean(true);setRecall(true)}}>
        <RotateCcw size={20}/>{t("Prova a memoria","Try from memory")}
      </button>
      <button className="action light" onClick={next}>{nextLabel}<ChevronRight/></button>
      <details>
        <summary>{t("Riparti da una mossa","Replay from a move")}</summary>
        <div className="variation">
          {line.map(({answer,reply},n)=><button key={n} onClick={()=>{revisit(n);setRecall(false)}}>
            {notation(answer.san)} {reply && notation(reply.san)}
          </button>)}
        </div>
      </details>
      {lesson.source && <a href={lesson.source} target="_blank" rel="noreferrer">{t("Approfondisci","Further reading")} ↗</a>}
    </section>
  </div>;
  const interval = Math.max(1,((progress.lessonReviews?.[lesson.id]?.due ?? 0)-Date.parse(todayKey()))/86400000);
  const reminder = interval===1 ? t("Ripasso domani nei Capitoli.","Review tomorrow in Chapters.") :
    t(`Ripasso tra ${interval} giorni nei Capitoli.`,`Review in ${interval} days in Chapters.`);
  const memory = recall && !hint;
  const opponent = previous && pieceLabel(previous.piece,previous.color,progress.language);
  const opponentLabel = opponent && opponent.charAt(0).toUpperCase()+opponent.slice(1);
  const piece = pieceLabel(answer.piece,orientation,progress.language);
  const moveLabel = piece.charAt(0).toUpperCase()+piece.slice(1);
  const recap = diagram ? t(...diagram.caption) : answer.isKingsideCastle() ?
    t("Il re è al sicuro in g1 e la torre è entrata in gioco in f1.","Your king is safe on g1 and your rook is active on f1.") :
    t(`${moveLabel} da ${answer.from} a ${answer.to}.`,`${moveLabel} from ${answer.from} to ${answer.to}.`);
  const guideText = theory ? intro : played ? recap : t(...cues[lesson.id][index]);
  const recallText = theory ? intro : finished ? reminder : played ?
    t("Ora tocca all’avversario.","Your opponent moves next.") :
    previous ? t("Ultima mossa","Last move")+" · "+opponentLabel+" "+previous.from+" → "+previous.to :
    t("Gioca la prima mossa senza aiuti.","Play the first move without hints.");
  const coachText = memory ? recallText : guideText;
  const position = played ? after : fen;
  const referenceKey = position + coachText;
  // References follow the visible explanation. Recall never marks the answer.
  const parts = squareParts(coachText);
  const references = memory ? [] : parts.filter((_,i)=>i%2);
  const focused = reference?.position===referenceKey && references.includes(reference.square)
    ? reference.square : null;
  return <div className="exercise study">
    <div className="study-meter">
      <strong>{side} · {recall?t("A memoria","Recall"):t("Guida","Guided")}</strong>
      <div className="track"><span style={{width:((index+Number(played))/line.length*100)+"%"}}/></div>
      <b>{theory?line.length+t(" mosse"," moves"):(index+1)+" / "+line.length}</b>
    </div>
    <div className="study-board">
      <ChessBoard language={progress.language} fen={position} orientation={orientation}
        selected={selected} lastMove={played?answer:previous??null} hint={guiding && !theory && !played && !promoting ? answer : null}
        lessonArrows={arrows && diagram ? diagram.arrows : []}
        references={references} focusedReference={focused}
        themeId={progress.activeTheme} locked={played||promoting||theory} flash={played} onSquare={move}/>
    </div>
    <div className="study-coach">
      <div aria-live="polite">
        <strong>{finished ? recall && clean ? t("A memoria, senza aiuti!","Perfect recall!") : t("Lezione completata!","Lesson complete!") :
          theory?t("L’idea","The idea"):played?t("Ottima mossa!","Great move!"):
          promoting?t("Scegli il pezzo","Choose a piece"):memory?t("Tocca a te","Your move"):
          <span className="move-chip"><ChessPiece type={answer.piece} color={orientation}/>
            {moveLabel} {answer.from} {answer.captured?"×":"→"} {answer.to}
          </span>}</strong>
        <p>{memory ? <Squares text={coachText}/> : parts.map((part,i)=>i%2?
          <button type="button" className="study-reference" key={i} aria-pressed={focused===part}
            aria-label={t(`Evidenzia ${part}`,`Highlight ${part}`)}
            onClick={()=>setReference(focused===part?null:{position:referenceKey,square:part})}>{part}</button>
          : part)}</p>
        {finished && !recall && <span className="study-reminder">{reminder}</span>}
        {message && !theory && <small role="status">{message}</small>}
      </div>
    {promoting && <div className="choose-piece">
      {(["q","r","b","n"] as const).map((piece,i)=>
        <button key={piece} data-promo={piece} aria-label={t(["Donna","Torre","Alfiere","Cavallo"][i],["Queen","Rook","Bishop","Knight"][i])}
          onClick={()=>{
            if(piece===answer.promotion) solve();
            else {setClean(false);setMessage(lesson.id==="saavedra"&&piece==="q"
              ? t("Se la donna prende la torre in c4, è stallo. Lascia libera a2.","Taking the rook on c4 with a queen leads to stalemate. Leave a2 free.")
              : t("Prova un altro pezzo.","Try another piece."));}
          }}><ChessPiece type={piece} color={orientation}/></button>)}
      <button aria-label={t("Aiuto","Hint")} onClick={()=>{setClean(false);setMessage(notation(answer.san))}}><Lightbulb/></button>
    </div>}
    {finished ? <button className="action" onClick={()=>setQuiz(true)}>
      <Brain size={20}/>{t("Verifica cosa ricordi","Check your understanding")}
    </button> : theory ? <button className="action start-study" onClick={()=>setTheory(false)}>
      {index?t("Riprendi","Resume"):t("Gioca la variante","Play the line")}<ChevronRight/>
    </button> : played && !recall ? <button className="action see-reply" onClick={()=>revisit(index+1)}>
      {t("Vedi la risposta","See the reply")}<ChevronRight/>
    </button> : !promoting && <div className="study-controls">
      <button className="action light" disabled={played} aria-label={t("Mossa precedente","Previous move")}
        onClick={()=>{setClean(false);if(index) revisit(index-1);else setTheory(true)}}><ArrowLeft size={20}/></button>
      <button className="action light" disabled={played} aria-label={t("Teoria","Theory")} onClick={()=>{setClean(false);setTheory(true)}}><BookOpen size={20}/></button>
      <button className="action light" disabled={played} aria-pressed={guiding} onClick={()=>{
        if (recall) { setClean(false); show(!hint); }
        else setArrows(!arrows);
      }}>
        <Lightbulb size={19}/>{guiding ? t("Nascondi frecce","Hide arrows") : recall?t("Aiuto","Hint"):t("Mostra frecce","Show arrows")}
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
  const [review,setReview] = useState(false);
  const due = Object.entries(progress.lessonReviews??{}).filter(([,r])=>r.due<=Date.parse(todayKey()))
    .sort((a,b)=>a[1].due-b[1].due);
  const reviewBand = course.find(b=>b.units.some(u=>u.lessons.some(l=>l.id===due[0]?.[0])));
  const reviewLesson = reviewBand?.units.flatMap(u=>u.lessons).find(l=>l.id===due[0]?.[0]);
  function complete(remembered:boolean) {
    const draft = loadProgress();
    if (!lesson) return;
    if (!draft.lessons?.includes(lesson.id)) draft.lessons = [...draft.lessons??[],lesson.id];
    const reviews = draft.lessonReviews ??= {};
    reviews[lesson.id] = scheduleLesson(reviews[lesson.id],todayKey(),remembered);
    saveProgress(draft);
  }
  function next() {
    if (target && band) setChapter(band.units.findIndex(u=>u.lessons.includes(target)));
    setReview(false);
    setLesson(target);
  }
  return <Modal key={lesson?.id??band?.rating??"ratings"}
    title={lesson?t(...lesson.title):band?band.rating:t("Capitoli","Chapters")}
    closeLabel={t("Chiudi","Close")} onClose={close}>
    {lesson ? <>
      <StudyBoard review={review} lesson={lesson} progress={progress} complete={complete} next={next}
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
          {chapter===i && unit.lessons.map((l,n)=><button key={l.id} data-study={l.id} onClick={()=>{setReview(false);setLesson(l)}}>
            <span>{i+1}.{n+1}</span>{t(...l.title)}{done.includes(l.id)?<Check color="#008568"/>:<ChevronRight/>}
          </button>)}
        </section>)}
      </div>
    </> : <>
      {reviewLesson && reviewBand && <button className="action review-due" onClick={()=>{
        setReview(true);
        setBand(reviewBand);
        setChapter(reviewBand.units.findIndex(u=>u.lessons.includes(reviewLesson)));
        setLesson(reviewLesson);
      }}><Brain/>{t("Ripassa a memoria","Recall practice")} · {t(...reviewLesson.title)}</button>}
      <p>{t("Scegli il tuo livello. Segui le mosse, rispondi a una domanda e riprova a memoria.","Choose a level. Follow the moves, answer a question and try again from memory.")}</p>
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
