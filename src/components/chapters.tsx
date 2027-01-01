import {Variation} from "./variation";
import {Compass, CheckCircle2, ExternalLink} from "lucide-react";
import {Pico} from "./art/pico";
import {Icon} from "./art/icon";
import type {Move} from "chess.js";
import { useEffect, useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import { ArrowLeft, BookOpen, ChevronRight, Lightbulb, Brain, RotateCcw } from "lucide-react";
import { labels } from "@/lib/language";
import { loadProgress, saveProgress, type Progress } from "@/lib/progress";
import { ChessBoard } from "./chess-board";
import {Sponsor} from "./sponsor";
import { Modal } from "./modal";

import { course, steps, type Study } from "@/lib/course";
import { studyDiagram } from "@/lib/study-arrows";
import { cues } from "@/lib/study-coach";
import { pieceLabel } from "@/lib/coach";
import { checks } from "@/lib/lesson-checks";
import { scheduleLesson } from "@/lib/lesson-review";
import { todayKey } from "@/lib/schedule";
import { practicals } from "@/lib/practicals";
import { outcomes, plan } from "@/lib/academy";
import { notes } from "@/lib/study-notes";
import { PracticalBoard } from "./practical";
import { Academy,type CourseView } from "./academy";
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
  const [alternative,offer]=useState<Move|null>(null);
  const [explore,exploring]=useState(false);
  const [mate,setMate]=useState<Move|null>(null);
  const {fen,orientation,answer,after,reply} = line[index];
  const chess = useMemo(()=>new Chess(fen),[fen]);
  const finished = played && !reply;
  const previous = line[index-1]?.reply;
  const diagram = useMemo(()=>played && !recall ? studyDiagram(lesson.id,mate??answer) : undefined,
    [played,recall,lesson.id,answer,mate]);
  const guiding = recall ? hint : arrows;

  useEffect(()=>{
    if (!recall || !played || !reply) return;
    const timer = setTimeout(()=>{
      setPlayed(false);
      setIndex(n=>n+1);
    },650);
    return ()=>clearTimeout(timer);
  },[played,reply,recall]);

  function solve(){
    offer(null);
    show(false);
    promote(false);
    setMessage("");
    setPlayed(true);
    if (!reply) complete(recall && clean);
  }
  function move(square:string | null,from=selected) {
    setReference(null);
    if (played || promoting || theory) return;
    setMessage("");offer(null);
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
      const legal=chess.moves({square:from as Square,verbose:true}).find(m=>m.to===square);
      if(!reply&&answer.san.endsWith("#")&&legal?.san.endsWith("#")){
        setMate(legal);solve();return;
      }
      setClean(false);
      offer(legal??null);
      setMessage(legal ? t("Mossa valida. Esplorala qui sotto o riprova sulla scacchiera.","Legal move. Explore it below or try again on the board.")
        : t("Mossa non consentita. Tocca il pezzo e segui i puntini.","Illegal move. Try again."));
    }
  }
  function revisit(n:number) {
    setMate(null);offer(null);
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
  const side = orientation==="w"?t("Bianco","White"):t("Nero","Black");
  const intro = lesson.id==="italian"
    ? t("Nell’Italiana il Bianco occupa il centro, sviluppa cavallo e alfiere e prepara l’arrocco. L’alfiere punta su f7. In questa variante prepari d4 con calma, senza lasciare e4 indifeso.",
        "In the Italian Game, White takes the centre, develops a knight and bishop and prepares to castle. The bishop targets f7. In this quiet line you prepare d4 without leaving e4 unprotected.")
    : t(...lesson.tip);
  const summary = lesson.id==="italian"
    ? t("Hai giocato il Giuoco Pianissimo. Con c3 hai preparato d4, con d3 hai difeso e4. Ora puoi portare la torre in e1 e spingere il pedone in d4.",
        "You played the Giuoco Pianissimo. Your c3 prepares d4 and d3 protects e4. With the king safe you can bring the rook to e1 and push the pawn to d4.")
    : t(...lesson.tip);
  const [question,correct,other] = checks[lesson.id].en.map((v,i)=>t(checks[lesson.id].it[i],v));
  const options = lesson.id.charCodeAt(lesson.id.length-1)%2 ? [correct,other] : [other,correct];
  if(explore)return <Variation progress={progress} fen={fen} orientation={orientation} initial={alternative} studyId={lesson.id} step={index}
    back={()=>{exploring(false);offer(null);setMessage("");}}/>;
  if (quiz) return <div className="exercise study recap">
    <section>
      <strong className="quiz-title"><Pico mood={choice===correct?"cheer":"think"}/> {t("Una domanda da Pico","Pico’s question")}</strong>
      <h3><Squares text={question}/></h3>
      {options.map((option,i)=><button key={i} className="check-option"
        aria-pressed={choice===option} disabled={choice===correct}
        data-right={option===correct && choice===correct} onClick={()=>choose(option)}>
        <b>{choice===option ? option===correct ? "✓" : "×" : i?"B":"A"}</b>{option}
      </button>)}
      <div role="status" data-correct={choice===correct}>{choice && <>
        <strong>{choice===correct?t("Esatto!","Correct!"):t("Un indizio per riprovare","A clue for your next try")}</strong>
        <p><Squares text={choice===correct&&lesson.id==="field-00vt0"?
          t("Da d7 il cavallo attacca due pezzi. Il re deve spostarsi, così puoi prendere la donna in e5.","From d7 your knight attacks two pieces. The king must move, so you can take the queen on e5."):summary}/></p>
      </>}</div>
      <button className={choice===correct?"action":"skip-question"} onClick={next}>
        {choice===correct?nextLabel:t("Salta domanda","Skip question")}<ChevronRight size={19}/>
      </button>
      <button className="action light" onClick={()=>{revisit(0);setClean(true);setRecall(true)}}>
        <RotateCcw size={19}/>{t("Rigioca senza aiuti","Replay without hints")}
      </button>
      <details>
        <summary>{t("Rivedi le mosse","Review moves")}</summary>
        <div className="variation">
          {line.map(({answer,reply},n)=><button key={n} onClick={()=>{revisit(n);setRecall(false)}}>
            {n+1}. {answer.from} → {answer.to} {reply && " · "+reply.from+" → "+reply.to}
          </button>)}
        </div>
      </details>
      {lesson.source && <a href={lesson.source} target="_blank" rel="noreferrer">{lesson.source.includes("lichess.org/training/")?t("Apri il puzzle su Lichess","Open puzzle on Lichess"):t("Apri la fonte","Open source")} <ExternalLink size={16} aria-hidden="true"/></a>}
      {choice===correct&&<Sponsor slot="lesson"/>}
    </section>
  </div>;
  const due=progress.lessonReviews?.[lesson.id]?.due;
  const reminder=due?t("Prossimo ripasso","Next review")+" · "+new Date(due).toLocaleDateString(
    progress.language,{day:"numeric",month:"long",timeZone:"UTC"}):t(...outcomes[lesson.id]);
  const memory = !theory && !guiding && !played;
  const opponent = previous && pieceLabel(previous.piece,previous.color,progress.language);
  const opponentLabel = opponent && opponent.charAt(0).toUpperCase()+opponent.slice(1);
  const piece = pieceLabel(answer.piece,orientation,progress.language);
  const moveLabel = piece.charAt(0).toUpperCase()+piece.slice(1);
  const note=notes[lesson.id]?.[answer.lan];
  const recap = note?t(...note):diagram ? t(...diagram.caption) : answer.isKingsideCastle() && orientation==="w" ?
    t("Il re è al sicuro in g1 e la torre è entrata in gioco in f1.","Your king is safe on g1 and your rook is active on f1.") :
    summary;
  const guideText = theory ? intro : played ? recap : t(...cues[lesson.id][index]);
  const recallText = theory ? intro : finished ? recap : played ?
    t("Ora tocca all’avversario.","Your opponent moves next.") :
    previous ? t("Ultima mossa","Last move")+" · "+opponentLabel+" "+previous.from+" → "+previous.to :
    t(...outcomes[lesson.id]);
  const coachText = promoting?t("Tocca il pezzo che vuoi al posto del pedone.","Choose the piece to replace your pawn."):mate?t("Anche questa mossa dà matto. Il re non ha una difesa legale.","This move also mates. The king has no legal defence."):memory || (played&&recall&&!finished) ? recallText : guideText;
  const position = played ? mate?.after??after : fen;
  const referenceKey = position + coachText;
  // References follow the visible explanation. Recall never marks the answer.
  const parts = squareParts(coachText);
  const references = memory ? [] : parts.filter((_,i)=>i%2);
  const focused = reference?.position===referenceKey && references.includes(reference.square)
    ? reference.square : null;
  return <div className="exercise study">
    <div className="study-meter">
      <strong><i data-color={orientation}/>{t("Giochi col ","You play ")}{side}</strong>
      <div className="track"><span style={{width:((index+Number(played))/line.length*100)+"%"}}/></div>
      <b>{theory?line.length+(line.length===1?t(" mossa"," move"):t(" mosse"," moves")):t("Mossa ","Move ")+(index+1)+"/"+line.length}</b>
    </div>
    <div className="study-board">
      <ChessBoard language={progress.language} fen={position} orientation={orientation}
        selected={selected} lastMove={played?mate??answer:previous??null} hint={guiding && !theory && !played && !promoting ? answer : null}
        lessonArrows={arrows && diagram ? diagram.arrows : []}
        references={references} focusedReference={focused}
        themeId={progress.activeTheme} locked={played||promoting||theory} flash={played} onSquare={move}/>
    </div>
    <div className="study-coach">
      <div aria-live="polite" data-solved={played} className="coach-note">
        <span className="coach-portrait" aria-hidden="true"><Pico mood={played?"cheer":theory?"wave":"think"}/></span>
        <strong>{finished ? recall && clean ? t("Risolta senza aiuti!","Solved without hints!") : t("Lezione completata!","Lesson complete!") :
          theory?t("Il consiglio di Pico","Pico’s tip"):played?t("Perché funziona","Why it works"):
          promoting?t("Scegli il pezzo","Choose a piece"):memory?t("Tocca a te","Your move"):
          <span className="move-chip"><ChessPiece type={answer.piece} color={orientation}/>
            {moveLabel} <span>{answer.from} → {answer.to}</span>
          </span>}</strong>
        <p>{memory ? <Squares text={coachText}/> : parts.map((part,i)=>i%2?
          <button type="button" className="study-reference" key={i} aria-pressed={focused===part}
            aria-label={t(`Evidenzia ${part}`,"Highlight {0}", part)}
            onClick={()=>setReference(focused===part?null:{position:referenceKey,square:part})}>{part}</button>
          : part)}</p>
        {finished && <span className="study-reminder"><CheckCircle2 size={16}/>{reminder}</span>}
        {message && !theory && <small role="status" className="test-error">{message}</small>}
      </div>
    {promoting && <div className="choose-piece">
      {(["q","r","b","n"] as const).map((piece,i)=>
        <button key={piece} data-promo={piece} aria-label={t(["Donna","Torre","Alfiere","Cavallo"][i],["Queen","Rook","Bishop","Knight"][i])}
          onClick={()=>{
            if(piece===answer.promotion){solve();return;}
            const alt=new Chess(fen).move({from:answer.from,to:answer.to,promotion:piece});
            if(!reply&&answer.san.endsWith("#")&&alt.san.endsWith("#")){setMate(alt);solve();return;}
            setClean(false);setMessage(lesson.id==="saavedra"&&piece==="q"
              ? t("Se la donna prende la torre in c4, è stallo. Lascia libera a2.","Taking the rook on c4 with a queen leads to stalemate. Leave a2 free.")
              : t("Prova un altro pezzo.","Try another piece."));
          }}><ChessPiece type={piece} color={orientation}/></button>)}
      <button aria-label={t("Aiuto","Hint")} onClick={()=>{setClean(false);setMessage(t("Promuovi a ","Promote to ")+pieceLabel(answer.promotion!,orientation,progress.language))}}><Lightbulb/></button>
    </div>}
    {finished ? <button className="action" onClick={()=>setQuiz(true)}>
      <Icon name="target"/>{t("Vai alla domanda","Try the quiz")}<ChevronRight size={19}/>
    </button> : theory ? <div className="lab-buttons mode-choice">
      <button className="action start-study" onClick={()=>{setTheory(false);setRecall(false);setArrows(true);show(false)}}>
        <BookOpen size={22}/><span><span className="full-guide">{t("Con la guida di Pico","Learn with Pico")}</span><span className="short-guide">{t("Segui le frecce","Follow arrows")}</span><small>{t("Segui le frecce, mossa per mossa","Follow the arrows step by step")}</small></span><ChevronRight size={20}/>
      </button>
      <button className="action light solo-study" onClick={()=>{setTheory(false);setRecall(true);show(false)}}>
        <Brain size={22}/><span>{t("Prova da solo","Try on your own")}<small>{t("Chiedi aiuto quando vuoi","Get a hint whenever you need it")}</small></span><ChevronRight size={20}/>
      </button>
    </div> : played && !recall ? <button className="action see-reply" onClick={()=>revisit(index+1)}>
      {orientation==="w"?t("Vedi la mossa del Nero","See Black’s reply"):t("Vedi la mossa del Bianco","See White’s reply")}<ChevronRight size={20}/>
    </button> : !promoting&&!played&&<div className="study-controls" data-first={!index}>
      {index>0&&<button className="action light" aria-label={t("Mossa precedente","Previous move")}
        onClick={()=>{setClean(false);revisit(index-1)}}><ArrowLeft size={17}/>{t("Indietro","Back")}</button>}
      <button className="action light" onClick={()=>{setClean(false);select(null);offer(null);setMessage("");setTheory(true)}}><BookOpen size={17}/>{t("Guida","Guide")}</button>
      <button className="action light" aria-pressed={guiding} onClick={()=>{
        if (recall) { setClean(false); show(!hint); }
        else setArrows(!arrows);
      }}>
        <Lightbulb size={17}/>{guiding ? t("Nascondi aiuto","Hide hint") : t("Mostra mossa","Show move")}
      </button>
    </div>}
      {!played&&!promoting&&!theory&&<button className="explore-line" data-offer={!!alternative}
        onClick={()=>{select(null);setClean(false);exploring(true)}}>
        <Compass size={18}/>{alternative?t("Esplora","Explore")+" · "+alternative.from+" → "+alternative.to:t("Prova altre mosse","Explore other moves")}
      </button>}
    </div>
  </div>;
}

export type ChapterSelection = {band?:string;lesson?:string;unit?:number};
export function Chapters({progress,close,training,selection,select}:{progress:Progress;close:()=>void;training:()=>void;selection:ChapterSelection;select:(next:ChapterSelection)=>void}) {
  const [view,change]=useState<CourseView>({tab:0,query:"",expanded:[]});
  const fromList=!!view.query||view.tab!==0;
  const band=course.find(b=>b.rating===selection.band);
  const lesson=band?.units.flatMap(u=>u.lessons).find(l=>l.id===selection.lesson);
  const chapter=lesson&&band?band.units.findIndex(u=>u.lessons.includes(lesson)):selection.unit??0;
  const unit=band?.units[chapter];
  const task=unit&&practicals[unit.lessons[0].id];
  const practical=task&&selection.lesson===task.id?task:undefined;
  const active=lesson??practical;
  function openTest(dest:typeof course[number],i:number){
    const test=practicals[dest.units[i].lessons[0].id];
    select({band:dest.rating,unit:i,lesson:test.id});
  }
  function setBand(next?:typeof course[number]){
    const first=next?.units.findIndex(u=>u.lessons.some(l=>!progress.lessons?.includes(l.id)))??0;
    select(next?{band:next.rating,unit:Math.max(0,first)}:{});
  }
  function setLesson(next?:Study){
    if(!next&&fromList){select({});return;}
    select(band?{band:band.rating,unit:next?band.units.findIndex(u=>u.lessons.includes(next)):chapter,...(next?{lesson:next.id}:{})}:{});
  }
  function setChapter(next:number){if(band)select({band:band.rating,unit:next});}

  const t = labels(progress.language);
  const returnLabel=view.query?t("Torna ai risultati","Back to results"):view.tab===1?t("Torna ai laboratori","Back to labs"):
    view.tab===2?t("Torna alle prove","Back to tests"):view.tab===3?t("Torna al ripasso","Back to review"):t("Torna alle lezioni","Back to lessons");
  const list = band?.units.flatMap(u=>u.lessons)??[];
  const target = lesson ? list[list.indexOf(lesson)+1] : undefined;
  const [review,setReview] = useState(false);
  function open(study:Study,recall=false){
    const dest=course.find(b=>b.units.some(u=>u.lessons.includes(study)))!;
    setReview(recall);
    select({band:dest.rating,unit:dest.units.findIndex(u=>u.lessons.includes(study)),lesson:study.id});
  }
  function complete(remembered:boolean) {
    const draft = loadProgress();
    if (!lesson) return;
    if (!draft.lessons?.includes(lesson.id)) draft.lessons = [...draft.lessons??[],lesson.id];
    const reviews = draft.lessonReviews ??= {};
    reviews[lesson.id] = scheduleLesson(reviews[lesson.id],todayKey(),remembered);
    saveProgress(draft);
  }
  const nextReview=review?plan(progress,todayKey()).due.find(x=>x.lesson!==lesson):undefined;
  const endOfUnit=lesson&&unit&&lesson===unit.lessons.at(-1);
  function next() {
    if(nextReview){open(nextReview.lesson,true);return;}
    setReview(false);
    if(review){setBand();return;}
    if(endOfUnit&&band)openTest(band,chapter);
    else setLesson(target);
  }
  return <Modal art={active?undefined:"learn"} key={active?.id??band?.rating??"ratings"}
    title={active?t(...active.title):band?t(...band.title):t("Impara","Learn")}
    scrollKey={active?undefined:"chapters:"+(band?.rating??"section-"+view.tab)} closeLabel={active?returnLabel:band?t("Torna ai livelli","Back to levels"):t("Chiudi","Close")} onClose={active?()=>setLesson(undefined):band?()=>setBand(undefined):close} back={!!band}>
    {practical?<PracticalBoard returnLabel={returnLabel} task={practical} progress={progress} back={()=>setLesson()}/>:lesson ? <>
      <StudyBoard review={review} lesson={lesson} progress={progress} complete={complete} next={next}
        nextLabel={review?(nextReview?t("Prossimo ripasso","Next review"):fromList?returnLabel:t("Torna ai percorsi","Back to paths")):endOfUnit?t("Prova pratica","Practical test"):target?t("Prossima lezione","Next lesson"):t("Torna alle lezioni","Back to lessons")}/>
    </> : <Academy view={view} change={change} progress={progress} band={band} chapter={chapter} chooseBand={setBand} chooseUnit={setChapter} open={open} openTest={openTest} training={training}/>}
  </Modal>;
}
