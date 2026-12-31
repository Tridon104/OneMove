"use client";
import {mobilePort} from "@/lib/mobile-ads";
import {Sponsor} from "./sponsor";
import {Fragment,useEffect, useMemo, useRef, useState} from "react";
import {ArrowLeft, CalendarDays, Check, ChevronRight, Clock3, Play, Search} from "lucide-react";
import {measure} from "@/lib/metrics";
import {dailyTrack,isTrack,isSeason,type Course} from "@/lib/daily-level";
import {dailyPuzzles} from "@/lib/schedule";
import type {Motif} from "@/lib/tactics";
import {labels, dailyDifficulty, type Language} from "@/lib/language";
import type {Progress} from "@/lib/progress";
import type {Puzzle} from "@/lib/puzzles";

const topics: Record<Motif, [string,string]> = {
  mateIn1:["Matto in una", "Mate in one"], mateIn2:["Matto in due","Mate in two"],
  mateIn3:["Matto in tre","Mate in three"], mateIn4:["Matto in quattro","Mate in four"],
  fork:["Doppio","Fork"], pin:["Inchiodatura","Pin"], skewer:["Infilata","Skewer"],
  deflection:["Deviazione","Deflection"], discoveredAttack:["Attacco di scoperta","Discovered attack"],
  attraction:["Adescamento","Attraction"], trappedPiece:["Pezzo intrappolato","Trapped piece"],
  sacrifice:["Sacrificio","Sacrifice"], clearance:["Sgombero","Clearance"],
  intermezzo:["Mossa intermedia","Intermediate move"], quietMove:["Mossa tranquilla","Quiet move"],
  capturingDefender:["Eliminazione del difensore","Removing the defender"],
  advancedPawn:["Pedone avanzato","Advanced pawn"], hangingPiece:["Pezzo indifeso","Hanging piece"],
};

function topic(p: Puzzle, language:Language) {
  const t=labels(language);
  if(p.tactic) return t(...topics[p.tactic.motif]);
  if(p.theme==="mate") return t("Scacco matto","Checkmate");
  if(p.theme==="fork") return t(...topics.fork);
  return t(...topics.hangingPiece);
}

export function archiveCourse(progress:Progress,day:string):Course {
  return progress.daily[day] ? progress.daily[day].course??1 : 3;
}

function challenges(progress:Progress,date:string) {
  const lang=progress.language;
  const t=labels(lang);
  const format=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(lang,{timeZone:"UTC",...options});
  const full=format({day:"numeric",month:"long",year:"numeric"});
  const month=format({month:"short"});
  const weekday=format({weekday:"long"});
  const length=Math.min(90,31+Math.max(0,(Date.parse(date)-Date.UTC(2026,11,25))/86400000));
  return Array.from({length},(_,i)=>{
    const instant=new Date(Date.parse(date)-i*86400000);
    const key=instant.toISOString().slice(0,10);
    const record=progress.daily[key];
    const practiced=!!progress.archiveDone?.[key];
    const done=!!record?.completed||practiced;
    const ongoing=!done && !!record?.marks.length;
    const puzzles=dailyPuzzles(key,key===date?dailyTrack(progress,date):archiveCourse(progress,key));
    const themes=[...new Set(puzzles.map(p=>topic(p,lang)))];
    const status=record?.completed?t("Completata","Done"):practiced?t("Allenata","Practised"):
      ongoing?t("In corso","In progress"):t("Da fare","To do");
    const title=i===0?t("Oggi","Today"):i===1?t("Ieri","Yesterday"):weekday.format(instant);
    return {key,puzzles,themes,status,done,ongoing,title,label:full.format(instant),
      number:instant.getUTCDate(),month:month.format(instant)};
  });
}

type Row=ReturnType<typeof challenges>[number];
function DateTile({row}:{row:Row}) {
  return <time dateTime={row.key} className="archive-tile" aria-label={row.label}>
    <b>{row.number}</b>{row.month}
  </time>;
}

type Props={progress:Progress;date:string;day:string;select:(day:string)=>void;play:(day:string,puzzles:Puzzle[])=>void};
export function Archive({progress,date,day,select,play}:Props) {
  const t=labels(progress.language);
  const [filter,setFilter]=useState<"all"|"done"|"todo">("all");
  const [shared,setShared]=useState("");
  const [requested]=useState(()=>{
    if(typeof location==="undefined")return;
    const params=new URLSearchParams(location.search);
    const index=Number(params.get("position"))-1;
    const course=Number(params.get("course"));
    if(day&&day<date&&Number.isInteger(index)&&index>=0&&index<5)return {day,index,puzzle:dailyPuzzles(day,course===1||course===2||isTrack(course)||isSeason(course)?course:3)[index]};
  });
  async function send(index:number){
    const url=location.origin+"/?view=archive&day="+day+"&course="+archiveCourse(progress,day)+"&position="+(index+1);
    try{
      if(mobilePort())mobilePort()?.postMessage("share:"+url);
      else if(navigator.share)await navigator.share({title:"ChessFive",text:t("Trovi la mossa migliore?","Find the best move!"),url});
      else {await navigator.clipboard.writeText(url);setShared(t("Link copiato","Link copied"));}
      measure("archive_share");
    }catch(error){if((error as Error).name!=="AbortError")setShared(url);}
  }
  const [search,setSearch]=useState("");
  const rows=useMemo(()=>challenges(progress,date),[progress,date]);
  const selected=rows.find(row=>row.key===day);
  const previousDay=useRef(day);
  const list=useRef<HTMLDivElement>(null);
  const back=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(previousDay.current!==day) {
      if(day) back.current?.focus({preventScroll:true});
      else list.current?.querySelector<HTMLButtonElement>(`[data-day="${previousDay.current}"]`)?.focus();
      previousDay.current=day;
    }
  },[day]);
  const query=search.trim().toLocaleLowerCase(progress.language);
  const matches=(text:string)=>text.toLocaleLowerCase(progress.language).includes(query);
  const visible=rows.filter(r=>(filter==="all"||(filter==="done"?r.done:!r.done)) &&
    matches([r.key,r.label,r.title,...r.themes,r.status].join(" ")));

  if(requested?.day===day&&requested)return <div className="archive-detail">
    <h3>{t("Una posizione per te","A puzzle for you")}</h3>
    <p>{day} · {t("Quesito","Puzzle")} {requested.index+1}/5</p>
    <button className="action" onClick={()=>play(day,[requested.puzzle])}>{t("Prova la posizione","Play this puzzle")}</button>
    <button className="plain-btn" onClick={()=>select("")}>{t("Tutte le date","All dates")}</button>
  </div>;
  if(selected) return <div className="archive-detail">
    <button ref={back} className="archive-back" onClick={()=>select("")}><ArrowLeft size={18}/>{t("Tutte le date","All dates")}</button>
    <div className="archive-selected">
      <DateTile row={selected}/>
      <div><h3>{selected.label}</h3>{selected.status}</div>
    </div>
    <div className="archive-levels">
      <h4>{t("5 puzzle","5 puzzles")}{selected.puzzles.every(p=>p.rating)&&<span>Rating</span>}</h4>
      {selected.puzzles.map((p,i)=><div key={p.id}>
        <b>{i+1}</b>{dailyDifficulty(p.track?p.track-4:i,progress.language)}<span>{p.rating}</span>
      </div>)}
    </div>
    {selected.key!==date&&<details className="archive-themes">
      <summary>{t("Sfida un amico su una posizione","Share one puzzle with a friend")}</summary>
      <div>{selected.puzzles.map((p,i)=><button className="plain-btn" key={p.id} onClick={()=>send(i)}>{i+1} · {dailyDifficulty(p.track?p.track-4:i,progress.language)}</button>)}</div>
      {shared&&<p role="status" style={{overflowWrap:"anywhere"}}>{shared}</p>}
    </details>}
    <details className="archive-themes">
      <summary>{t("Mostra i temi","Show themes")}</summary>
      <div>{selected.themes.map(theme=><span key={theme}>{theme}</span>)}</div>
    </details>
    <button className="action" onClick={()=>play(selected.key,selected.puzzles)}>
      <Play size={18} fill="currentColor"/>{selected.key===date?t("Apri sfida di oggi","Open today’s challenge"):t("Allenati","Practise")}
    </button>
    {selected.key!==date&&<p className="archive-note">{t("Guadagni XP per oggi. La serie e i risultati passati restano invariati.","Earn XP today without changing your streak or past results.")}</p>}
  </div>;

  const jump=t("Vai a una data","Jump to date");
  return <div className="archive-view">
    <div className="archive-tools">
      <label className="archive-search">
        <Search size={19}/>
        <input type="search" aria-label={t("Cerca nell’archivio","Search archive")}
          placeholder={t("Cerca data o tema","Find date or theme")} value={search} onChange={e=>setSearch(e.target.value)}/>
      </label>
      <label className="archive-date" title={jump}>
        <CalendarDays size={22}/>
        <input type="date" aria-label={jump} min={rows[rows.length-1].key} max={date} value=""
          onChange={e=>{if(rows.some(r=>r.key===e.target.value)) select(e.target.value);}}/>
      </label>
    </div>
    <div className="options archive-filters">{(["all","done","todo"] as const).map((f,i)=>
      <button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>
        {[t("Tutte","All"),t("Fatte","Done"),t("Da fare","To do")][i]}
      </button>)}
    </div>
    <div role="status" className="archive-count">
      {!query && filter==="all" ? t("Ultimi "+rows.length+" giorni","Last "+rows.length+" days") :
        visible.length===1 ? t("1 sfida","1 challenge") : visible.length+" "+t("sfide","challenges")}
    </div>
    <div ref={list} className="archive-list">
      {visible.map((r,i)=><Fragment key={r.key}>
        {i===7&&!query&&filter==="all"&&<Sponsor slot="archive"/>}
        <button data-day={r.key} className="archive-row" onClick={()=>select(r.key)}
          data-state={r.done?"done":r.ongoing?"ongoing":"todo"}>
        <DateTile row={r}/>
        <span className="archive-day">{r.title}{query&&r.themes.some(matches)&&<small>{r.themes.find(matches)}</small>}</span>
        <span className="archive-status">{r.done?<Check size={14}/>:r.ongoing?<Clock3 size={14}/>:null}{r.status}</span>
        <ChevronRight size={17}/>
      </button></Fragment>)}
    </div>
    {!visible.length&&<div className="archive-empty">
      <p>{t("Nessuna sfida trovata.","No challenges found.")}</p>
      <button className="plain-btn" onClick={()=>{setSearch("");setFilter("all");}}>{t("Mostra tutte","Show all")}</button>
    </div>}
  </div>;
}
