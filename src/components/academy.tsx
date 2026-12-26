import {useState} from "react";
import {ArrowRight, GraduationCap, BookOpen, Check, ChevronRight, RotateCcw, Search} from "lucide-react";
import {catalogue, outcomes, plan, studyCount} from "@/lib/academy";
import {practicals} from "@/lib/practicals";
import {course,type Study} from "@/lib/course";
import type {Progress} from "@/lib/progress";
import {labels} from "@/lib/language";
import {todayKey} from "@/lib/schedule";
import {ChessPiece} from "./chess-piece";

type Entry=typeof catalogue[number];
type Band=Entry["band"];
const pieces=["p","n","b","r","q","k"] as const;
const normal=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();

export function Academy({progress,band,chapter,open,openTest,chooseBand,chooseUnit,training}:{
  progress:Progress;band?:Band;chapter:number;open:(lesson:Study,review?:boolean)=>void;
  openTest:(band:Band,i:number)=>void;chooseBand:(band:Band)=>void;chooseUnit:(i:number)=>void;training:()=>void;
}){
  const [query,search]=useState("");
  const t=labels(progress.language);
  const {next,due,completed}=plan(progress,todayKey());
  const done=new Set(progress.lessons);
  const count=(lessons:Study[])=>lessons.filter(l=>done.has(l.id)).length;
  const levels=t("Fondamenti|Tattica di base|Aperture e finali|Calcolo|Strategia|Partite d’autore","Fundamentals|Basic tactics|Openings & endgames|Calculation|Strategy|Master games").split("|");
  const themes=t("Movimento, catture, scacco|Sviluppo, doppi, inchiodature|Italiana, Siciliana, opposizione|Gambetti, deviazioni, passati|Strutture, Lucena, Philidor|Fischer, Capablanca, Saavedra",
    "Movement, captures, check|Development, forks, pins|Italian, Sicilian, opposition|Gambits, deflections, passers|Structures, Lucena, Philidor|Fischer, Capablanca, Saavedra").split("|");
  const piecesInBand=band?.units.flatMap(u=>u.lessons)??[];
  const recommendation=band?catalogue.find(x=>x.band===band&&!done.has(x.lesson.id)):next;
  const review=due.find(x=>!band||x.band===band);
  const needle=normal(query);
  const matches=needle?catalogue.filter(({band,lesson,unit})=>normal([band.rating,...unit.title,...lesson.title,...outcomes[lesson.id]].join(" ")).includes(needle)):[];
  const tests=course.flatMap(b=>b.units.map((unit,i)=>({band:b,i,unit,task:practicals[unit.lessons[0].id]})));
  const foundTests=needle?tests.filter(({task})=>normal(task.title.join(" ")).includes(needle)):[];
  const ready=tests.find(x=>(!band||x.band===band)&&!progress.unitResults?.[x.task.id]&&count(x.unit.lessons)===x.unit.lessons.length);
  const testRow=(b:Band,i:number)=>{
    const task=practicals[b.units[i].lessons[0].id];
    const score=progress.unitResults?.[task.id];
    const size=task.decisions.length;
    return <button key={task.id} className="lesson-row test-row" data-test={task.id} onClick={()=>openTest(b,i)}>
      <span className="lesson-index" data-done={!!score}>{score?<Check size={19}/>:<GraduationCap size={21}/>}</span>
      <span><em>{t("Prova pratica","Practical test")} · {size} {size===1?t("mossa","move"):t("mosse","moves")}</em>
        <b>{t(...task.title)}</b>
        <small>{score===2?t("Senza errori né aiuti","No mistakes or hints"):score?t("Completata · Riprova senza aiuti","Complete · Try it unassisted"):t("Applica il piano senza frecce iniziali.","Apply the plan without starting arrows.")}</small>
      </span><ChevronRight size={17}/>
    </button>;
  };
  const row=(l:Study,context:string)=>{
    const dueNow=due.some(x=>x.lesson.id===l.id);
    return <button key={l.id} data-study={l.id} className="lesson-row" onClick={()=>open(l)}>
      <span className="lesson-index" data-done={done.has(l.id)}>{done.has(l.id)?<Check size={18}/>:<BookOpen size={17}/>}</span>
      <span><b>{t(...l.title)}</b><small>{t(...outcomes[l.id])}</small>
        <em>{context} · {studyCount(l.line)} {studyCount(l.line)===1?t("mossa","move"):t("mosse","moves")}{dueNow&&t(" · Da ripassare"," · Due for review")}</em></span>
      <ChevronRight size={17}/>
    </button>;
  };
  return <div className="academy">
    {!band&&<label className="course-search"><Search size={20}/><input type="search" aria-label={t("Cerca lezioni","Search lessons")}
      placeholder={t("Cerca un’apertura, un tema o un maestro","Search openings, themes or masters")} value={query} onChange={e=>search(e.target.value)}/></label>}
    {needle?<div className="catalog-results">
      <h3>{matches.length+foundTests.length} {matches.length+foundTests.length===1?t("risultato","result"):t("risultati","results")}</h3>
      {matches.map(x=>row(x.lesson,x.band.rating))}
      {foundTests.map(x=>testRow(x.band,x.i))}
      {!matches.length&&!foundTests.length&&<button className="plain-btn" onClick={()=>search("")}>{t("Mostra tutti i percorsi","Show all paths")}</button>}
    </div>:<>
      {recommendation&&<button className="lesson-feature" onClick={()=>open(recommendation.lesson)}>
        <span className="course-kicker"><span>{!completed&&!band?t("Consigliato per te","Recommended for you"):t("Prossima lezione","Next lesson")}</span> · {recommendation.band.rating}</span>
        <b>{t(...recommendation.lesson.title)}</b>
        <small>{t(...outcomes[recommendation.lesson.id])}</small>
        <span className="course-cta">{t("Inizia","Start")}<ArrowRight size={17}/></span>
        <span className="hero-man"><ChessPiece type="n" color="w"/></span>
      </button>}
      {ready&&(!band||chapter!==ready.i)&&<div className="test-ready">{testRow(ready.band,ready.i)}</div>}
      {review&&<button className="due-strip" onClick={()=>open(review.lesson,true)}>
        <RotateCcw size={21}/><span><b>{t("Ripasso a memoria","Recall practice")}</b>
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
            {chapter===i&&<div>{unit.lessons.map((l,n)=>row(l,t("Lezione ","Lesson ")+(n+1)))}{testRow(band,i)}</div>}
          </section>)}
        </div>
      </>:<>
        <div className="catalog-heading"><h3>{t("Percorsi","Learning paths")}</h3><span>{completed} / {catalogue.length} {t("lezioni","lessons")}</span></div>
        <div className="ratings pathways">{course.map((b,i)=>{
          const items=b.units.flatMap(u=>u.lessons),n=count(items);
          return <button key={b.rating} data-band={i} onClick={()=>chooseBand(b)}>
            <span className="tier-piece"><ChessPiece type={pieces[i]} color="w"/></span>
            <span className="tier-copy"><span><b>{levels[i]}</b><em>{b.rating}</em></span>
              <small>{themes[i]}</small>
              <span><progress max={items.length} value={n} aria-label={levels[i]}/><strong>{n}/{items.length}</strong></span>
            </span>
            <ChevronRight size={17}/>
          </button>;
        })}</div>
        <div className="exam-count"><GraduationCap size={21}/>{t("Prove pratiche","Practical tests")}<b>{tests.filter(x=>progress.unitResults?.[x.task.id]).length} / {tests.length}</b></div>
        <small className="rating-note">{t("Fasce indicative. Tutti i percorsi sono aperti.","Ratings are approximate. All paths are open.")}</small>
        <button className="action light" onClick={training}>{t("Allenamento libero","Free practice")}</button>
      </>}
    </>}
  </div>;
}
