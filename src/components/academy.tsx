import {Sponsor} from "./sponsor";
import {Fragment} from "react";
import {X, ArrowRight, GraduationCap, BookOpen, Check, ChevronRight, RotateCcw, Search} from "lucide-react";
import {catalogue, outcomes, plan, studyCount} from "@/lib/academy";
import {practicals} from "@/lib/practicals";
import {course,type Study} from "@/lib/course";
import type {Progress} from "@/lib/progress";
import {labels} from "@/lib/language";
import {todayKey} from "@/lib/schedule";
import {Icon} from "./art/icon";
import {BookArt} from "./art/modes";
import {Pico} from "./art/pico";

import {AppArt} from "./app-art";
import {PathArt} from "./path-art";

type Entry=typeof catalogue[number];
type Band=Entry["band"];
const pieces=["p","n","b","r","q","k"] as const;
function TutorArt(){
  return <span aria-hidden="true" className="tutor-art">
    <span><Pico mood="wave"/></span>
    <svg viewBox="0 0 160 160" fill="none">
      <path d="M24 113L77 120L137 111L147 148L82 158L14 150Z" fill="#152e52" opacity=".42"/>
      <path d="M15 111L78 119L144 110L137 147L88 153Q80 161 72 153L21 147Z" fill="#2851a1" stroke="#1b3571" strokeWidth="3" strokeLinejoin="round"/>
      <path d="M15 112L80 120L145 110L136 141L80 151L22 142Z" fill="#ffa72b" stroke="#ffda59" strokeWidth="3" strokeLinejoin="round"/>
      <path d="M22 109Q56 99 80 116Q109 99 137 108L131 138Q107 132 80 148Q58 135 28 139Z" fill="#fff5c8"/>
      <path d="M22 109Q50 99 80 116V144Q58 130 27 134Z" fill="white"/>
      <path d="M80 116Q104 99 137 108L131 133Q108 126 80 144Z" fill="#fffce9"/>
      <path d="M35 116Q53 112 69 121M36 124Q55 121 68 129M117 114L124 114M115 121L123 120" stroke="#aac4dd" strokeWidth="3" strokeLinecap="round"/>
      <path d="M80 117V146" stroke="#f6cf84" strokeWidth="3"/>
      <g transform="translate(93 115) skewY(-12)"><path d="M0 0H16V16H0Z" fill="#77dace"/><path d="M0 0H8V8H16V16H8V8H0Z" fill="#108c84"/></g>
      <path d="M45 134L56 135L57 153L51 149L46 153Z" fill="#f45357"/>
      {[[26,33,1],[144,57,.8],[10,87,.5],[124,15,.55]].map(([x,y,r])=><path key={x} transform={'translate('+x+' '+y+') scale('+r+')'} d="M0 -12Q2 -2 9 0Q2 1 0 12Q-2 2 -9 0Q-2 -2 0 -12" fill="#ffce41" stroke="white" strokeWidth="2"/>)}
    </svg>
  </span>;
}
const normal=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();

export type CourseView={tab:number;query:string;expanded:number[]};
export function Academy({progress,band,chapter,open,openTest,chooseBand,chooseUnit,training,view,change}:{
  view:CourseView;change:(view:CourseView)=>void;
  progress:Progress;band?:Band;chapter:number;open:(lesson:Study,review?:boolean)=>void;
  openTest:(band:Band,i:number)=>void;chooseBand:(band:Band)=>void;chooseUnit:(i:number)=>void;training:()=>void;
}){
  const {tab,query,expanded}=view;
  const search=(value:string)=>change({...view,query:value});
  const switchTo=(index:number)=>change({...view,query:"",tab:index});
  const testsOnly=tab===2;

  const saved=catalogue.filter(x=>progress.lessons?.includes(x.lesson.id))
    .sort((a,b)=>(progress.lessonReviews?.[a.lesson.id]?.due??0)-(progress.lessonReviews?.[b.lesson.id]?.due??0));
  const t=labels(progress.language);
  const tabs=[t("Lezioni","Lessons"),t("Laboratori","Labs"),t("Prove","Tests"),t("Ripasso","Review")];
  const {next,due,completed}=plan(progress,todayKey());
  const done=new Set(progress.lessons);
  const count=(lessons:Study[])=>lessons.filter(l=>done.has(l.id)).length;
  const levels=course.map(b=>t(...b.title));

  const themes=t("Muovi i pezzi e difendi il re|Attacca due pezzi alla volta|Apri la partita e gioca i finali|Prevedi le risposte del rivale|Crea e sfrutta i punti deboli|Studia le mosse dei campioni",
    "Move pieces and defend your king|Attack two pieces at once|Open the game and play endings|Anticipate your opponent’s moves|Create and exploit weaknesses|Study moves from the masters").split("|");
  const piecesInBand=band?.units.flatMap(u=>u.lessons)??[];
  const recommendation=band?catalogue.find(x=>x.band===band&&!done.has(x.lesson.id)):next;
  const review=due.find(x=>!band||x.band===band);
  const needle=normal(query);
  const matches=needle?catalogue.filter(({band,lesson,unit})=>normal([band.rating,...band.title,...unit.title,...lesson.title,...outcomes[lesson.id]].join(" ")).includes(needle)):[];
  const tests=course.flatMap(b=>b.units.map((unit,i)=>({band:b,i,unit,task:practicals[unit.lessons[0].id]})));
  const foundTests=needle?tests.filter(({band,unit,task})=>normal([band.rating,...band.title,...unit.title,...task.title,...unit.lessons.flatMap(l=>l.title)].join(" ")).includes(needle)):tests;
  const ready=tests.find(x=>(!band||x.band===band)&&!progress.unitResults?.[x.task.id]&&count(x.unit.lessons)===x.unit.lessons.length);
  const testRow=(b:Band,i:number)=>{
    const task=practicals[b.units[i].lessons[0].id];
    const score=progress.unitResults?.[task.id];
    const size=task.decisions.length;
    return <button key={task.id} className="lesson-row test-row" data-test={task.id} onClick={()=>openTest(b,i)}>
      <span className="lesson-index" data-done={!!score}>{score?<Check size={19}/>:<GraduationCap size={21}/>}</span>
      <span><em>{band?t("Prova pratica","Practical test"):b.rating+" Elo · "+t("Prova","Test")} · {size} {size===1?t("mossa","move"):t("mosse","moves")}</em>
        <b>{t(...task.title)}</b>
        <small>{score===2?t("Senza errori né aiuti","No mistakes or hints"):score?t("Completata · Riprova senza aiuti","Complete · Try it unassisted"):band?t("Nuova posizione, indizi facoltativi.","New position, optional hints."):t(...b.units[i].title)}</small>
      </span><ChevronRight size={17}/>
    </button>;
  };
  const row=(l:Study,context:string,recall=false,number?:number)=>{
    const dueNow=due.some(x=>x.lesson.id===l.id);
    return <button key={l.id} data-study={l.id} className="lesson-row" onClick={()=>open(l,recall||dueNow)}>
      <span className="lesson-index" data-done={done.has(l.id)}>{done.has(l.id)?<Check size={18}/>:number??<BookOpen size={17}/>}</span>
      <span><b>{t(...l.title)}</b><small>{t(...outcomes[l.id])}</small>
        <em>{context} · {studyCount(l.line)} {studyCount(l.line)===1?t("mossa","move"):t("mosse","moves")}{dueNow&&t(" · Da ripassare"," · Due for review")}</em></span>
      <ChevronRight size={17}/>
    </button>;
  };
  return <div className="academy">
    {!band&&<div className="course-switch" role="group" aria-label={t("Scegli una sezione","Choose a section")}>
      {tabs.map((name,i)=><button key={i} data-section={i} aria-pressed={!needle&&tab===i} onClick={()=>switchTo(i)}>
        <span aria-hidden="true">{i===0?<BookArt/>:i===1?<Icon name="target"/>:i===2?<Icon name="trophy"/>:
          <svg viewBox="0 0 56 56" fill="none">
            <path d="M12 19A19 19 0 1 1 9 35" stroke="#1961a8" strokeWidth="8" strokeLinecap="round"/>
            <path d="M12 17A19 19 0 1 1 9 33" stroke="#51baff" strokeWidth="8" strokeLinecap="round"/>
            <path d="M3 9L5 24L21 22Z" fill="#51baff" stroke="#51baff" strokeWidth="3" strokeLinejoin="round"/>
            <path d="M26 14L30 23L40 24L33 31L35 40L26 36L18 40L19 31L13 24L22 23Z" stroke="#f4a223" strokeWidth="2" fill="#ffdb48"/>
          </svg>}</span>
        {name}{i===3&&due.length>0&&<sup>{due.length}</sup>}
      </button>)}
    </div>}
    {!band&&<div className="course-search"><Search size={20}/><input type="search" aria-label={t("Cerca lezioni","Search lessons")}
      placeholder={t("Cerca un tema, una lezione o una prova","Search topics, lessons or tests")} value={query} onChange={e=>search(e.target.value)}/>
      {query&&<button aria-label={t("Cancella ricerca","Clear search")} onClick={()=>search("")}><X size={18}/></button>}</div>}
      {!needle&&tab===0&&recommendation&&<button className="lesson-feature" onClick={()=>open(recommendation.lesson)}>
        <span className="course-kicker"><span>{!completed&&!band?t("Consigliato per te","Recommended for you"):t("Prossima lezione","Next lesson")}</span></span>
        <b>{t(...recommendation.lesson.title)}</b>
        <small>{t(...outcomes[recommendation.lesson.id])}</small>
        <span className="lesson-meta">{recommendation.band.rating} Elo · {studyCount(recommendation.lesson.line)} {t("mosse","moves")}</span>
        <span className="course-cta">{t("Inizia la lezione","Start lesson")}<ArrowRight size={19} strokeWidth={3}/></span>
        <TutorArt/>
      </button>}
    {needle||testsOnly?<div className="catalog-results">
      {!needle?<header className="academy-intro">
        <h3>{t("Mettiti alla prova","Test yourself")}</h3>
        <p>{t("Risolvi una posizione nuova. Se ti blocchi, chiedi un indizio.","Solve a new position. Ask for a hint if you get stuck.")}</p>
        <strong>{tests.filter(x=>progress.unitResults?.[x.task.id]).length}/{tests.length} {t("prove completate","tests complete")}</strong>
      </header>:<h3>{matches.length+foundTests.length} {matches.length+foundTests.length===1?t("risultato","result"):t("risultati","results")}</h3>}
      {matches.map(x=>row(x.lesson,x.band.rating))}
      {foundTests.map(x=>testRow(x.band,x.i))}
      {!matches.length&&!foundTests.length&&<div className="academy-intro"><p>{t("Prova con “cavallo”, “matto” o “arrocco”.","Try “knight”, “mate” or “castle”.")}</p>
        <button className="action light" onClick={()=>switchTo(0)}>{t("Mostra tutti i percorsi","Show all paths")}</button></div>}
    </div>:tab===1?<div className="catalog-results workshops">
      <header className="academy-intro">
        <h3>{t("Allenati per tema","Practise by topic")}</h3>
        <p>{t("Scegli un tema e gioca tre lezioni. Poi prova a risolvere una nuova posizione da solo.","Pick a topic and play three lessons. Then solve a new position on your own.")}</p>
      </header>
      {course.map((b,i)=>{
        const u=b.units.at(-1)!;
        return <details key={b.rating} open={expanded.includes(i)}>
          <summary onClick={e=>{
            e.preventDefault();
            change({...view,expanded:expanded.includes(i)?expanded.filter(n=>n!==i):[...expanded,i]});
          }}><AppArt kind="course-path" detail={pieces[i]}><PathArt level={i} piece={pieces[i]}/></AppArt>
            <span><small>{b.rating} Elo · {count(u.lessons)}/3 {t("lezioni","lessons")}</small><b>{t(...u.title)}</b></span><ChevronRight size={19}/></summary>
          {u.lessons.map((l,n)=>row(l,b.rating,false,n+1))}{testRow(b,b.units.length-1)}
        </details>;
      })}
    </div>:tab===3?<div className="catalog-results workshops">
      <header className="academy-intro">
        <h3>{due.length?t("Da ripassare oggi","Due today")+" · "+due.length:saved.length?t("Sei in pari!","All caught up!"):t("Il tuo primo ripasso","Your first review")}</h3>
        <p>{saved.length?due.length?t("Rigioca senza frecce. Se ricordi le mosse, il prossimo ripasso sarà più avanti.","Play without arrows. Recall the moves to extend the time until your next review."):
          t("Puoi rigiocare le lezioni anche prima della data indicata.","You can replay a lesson before its review date."):
          t("Completa una lezione oggi. Domani Pico te la riproporrà senza frecce.","Complete a lesson today. Tomorrow Pico will bring it back without arrows.")}</p>
        {!saved.length&&<button className="action" onClick={()=>switchTo(0)}>{t("Scegli una lezione","Choose a lesson")}<ArrowRight size={18}/></button>}
      </header>
      {saved.map(({lesson,band})=>{
        const date=progress.lessonReviews?.[lesson.id]?.due;
        return row(lesson,date&&date>Date.parse(todayKey())?t("Ripasso il ","Review on ")+new Date(date).toLocaleDateString(progress.language,{day:"numeric",month:"short",timeZone:"UTC"}):band.rating,true);
      })}
    </div>:<>
      {ready&&(!band||chapter!==ready.i)&&<div className="test-ready">{testRow(ready.band,ready.i)}</div>}
      {review&&<button className="due-strip" onClick={()=>open(review.lesson,true)}>
        <RotateCcw size={21}/><span><b>{t("Ripassa oggi","Review today")}</b>
          <small>{t(...review.lesson.title)}</small></span><strong>{due.filter(x=>!band||x.band===band).length}</strong><ChevronRight size={17}/>
      </button>}
      {band?<>
        <div className="catalog-heading"><h3>{band.rating}</h3><span>{count(piecesInBand)} / {piecesInBand.length} {t("lezioni","lessons")}</span></div>
        <div className="book syllabus">
          {band.units.map((unit,i)=><section key={i}>
            <button type="button" className="unit-toggle" aria-expanded={chapter===i} onClick={()=>chooseUnit(chapter===i?-1:i)}>
              <span>{t("Unità","Unit")} {i+1} · {count(unit.lessons)}/{unit.lessons.length} {progress.unitResults?.[practicals[unit.lessons[0].id].id]&&t(" · Prova ✓"," · Test ✓")}</span>
              <b>{t(...unit.title)}</b><ChevronRight className="chapter-chevron" size={20}/>
            </button>
            {chapter===i&&<div>{unit.lessons.map((l,n)=>row(l,done.has(l.id)?t("Completata","Complete"):t("Lezione","Lesson"),false,n+1))}{testRow(band,i)}</div>}
          </section>)}
        </div>
      </>:<>
        <div className="catalog-heading"><h3>{t("Scegli il livello","Choose a level")}</h3><span>{completed+" / "+catalogue.length+t(" lezioni"," lessons")}</span></div>
        <div className="ratings pathways">{course.map((b,i)=>{
          const items=b.units.flatMap(u=>u.lessons),n=count(items);
          return <Fragment key={b.rating}>
            {i===3&&<Sponsor slot="learn"/>}
            <button data-band={i} onClick={()=>chooseBand(b)}>
            <AppArt kind="course-path" detail={pieces[i]}><PathArt level={i} piece={pieces[i]}/></AppArt>
            <span className="tier-copy"><span><em>{b.rating} Elo</em>{n===items.length&&<Check size={17}/>}</span><b>{levels[i]}</b>
              <small>{themes[i]}</small>
              <span><progress max={items.length} value={n} aria-label={levels[i]}/><strong>{n}/{items.length}</strong></span>
            </span>
            <ChevronRight size={17}/>
          </button></Fragment>;
        })}</div>
        <small className="rating-note">{t("Il punteggio Elo è indicativo. Puoi scegliere qualsiasi livello.","Elo is only a guide. Pick any level.")}</small>
        <button className="action light" onClick={training}>{t("Allenamento libero","Free practice")}</button>
      </>}
    </>}
  </div>;
}
