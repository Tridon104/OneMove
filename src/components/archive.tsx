"use client";
import {useState} from "react";
import {CalendarDays,ChevronRight,Search} from "lucide-react";
import {dailyPuzzles} from "@/lib/schedule";
import {idea} from "@/lib/tactics";
import {labels,dailyDifficulty} from "@/lib/language";
import type {Progress} from "@/lib/progress";
import type {Puzzle} from "@/lib/puzzles";

export function archiveCourse(progress:Progress,day:string):1|2|3 {return progress.daily[day] ? progress.daily[day].course??1 : 3;}
export function Archive({progress,date,day,select,play}:{progress:Progress;date:string;day:string;select:(day:string)=>void;play:(day:string,puzzles:Puzzle[])=>void}) {
 const t=labels(progress.language);
 const [filter,setFilter]=useState<"all"|"done"|"todo">("all");
 const [search,setSearch]=useState("");
 const format=(key:string)=>new Date(key+"T00:00:00Z").toLocaleDateString(progress.language,{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
 const rows=Array.from({length:31},(_,i)=>{
   const key=new Date(Date.parse(date)-i*86400000).toISOString().slice(0,10);
   const record=progress.daily[key];const practiced=!!progress.archiveDone?.[key];const done=!!record?.completed||practiced;
   const puzzles=dailyPuzzles(key,archiveCourse(progress,key));
   const themes=[...new Set(puzzles.map(p=>p.tactic?idea(p.tactic.motif,progress.language).split(".")[0]:p.theme==="mate"?t("Scacco matto","Checkmate"):p.theme==="fork"?t("Doppio","Fork"):t("Pezzo indifeso","Hanging piece")))];
   const status=record?.completed?t("Completata","Done"):practiced?t("Allenata","Practised"):record?.marks.length?t("In corso","In progress"):t("Da fare","To do");
   const range=puzzles.every(p=>p.rating)?puzzles[0].rating+"–"+puzzles[puzzles.length-1].rating:"";
   return {key,puzzles,themes,status,done,range,label:format(key)};
 });
 const selected=rows.find(row=>row.key===day);
 const query=search.trim().toLocaleLowerCase(progress.language);
 const visible=rows.filter(r=>(filter==="all"||(filter==="done"?r.done:!r.done))&&(!query||[r.key,r.label,...r.themes,r.status].join(" ").toLocaleLowerCase(progress.language).includes(query)));
 return <div className="archive-view">
  {selected?<div className="archive-detail">
    <button className="plain-btn archive-back" onClick={()=>select("")}>← {t("Tutte le date","All dates")}</button>
    <div className="archive-selected"><CalendarDays/><div><h3>{selected.label}</h3><span>{selected.status}</span></div></div>
    <p>{t("5 puzzle · difficoltà crescente","5 puzzles · increasing difficulty")} {selected.range&&" · "+selected.range}</p>
    <div className="archive-themes">{selected.themes.map(theme=><span key={theme}>{theme}</span>)}</div>
    <p className="archive-note">{selected.key===date?t("La sfida ufficiale di oggi.","Today’s official challenge."):t("Allenamento: non modifica le serie o le sfide passate. Gli XP si aggiungono ai progressi di oggi.","Practice: does not change streaks or previous daily challenges. XP is added to today's progress.")}</p>
    <button className="action" onClick={()=>play(selected.key,selected.puzzles)}>{selected.key===date?t("Apri sfida di oggi","Open today's challenge"):t("Allenati con questi puzzle","Practise these puzzles")}<ChevronRight/></button>
   </div>:<>
   <p className="archive-note">{t("Oggi e i 30 giorni precedenti. Cerca una data o un tema.","Today and the previous 30 days. Search by date or theme.")}</p>
   <label className="archive-search"><Search size={18}/><input type="search" aria-label={t("Cerca nell’archivio","Search archive")} placeholder={t("Data o tema…","Date or theme…")} value={search} onChange={e=>setSearch(e.target.value)}/></label>
   <label className="archive-date">{t("Vai a una data","Jump to date")}<input type="date" min={rows[30].key} max={date} value="" onChange={e=>{if(rows.some(r=>r.key===e.target.value))select(e.target.value);}}/></label>
   <div className="options archive-filters">{(["all","done","todo"] as const).map((f,i)=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{[t("Tutti","All"),t("Fatti","Done"),t("Da fare","To do")][i]}</button>)}</div>
   <p role="status" className="archive-count">{visible.length} {t("risultati","results")}</p>
   <div className="archive-list">{visible.map(r=><button key={r.key} className="archive-row" onClick={()=>select(r.key)}><div><strong>{r.key===date?t("Oggi","Today")+" · ":""}{r.label}</strong><small>{r.themes.slice(0,2).join(" · ")}{r.themes.length>2?" +"+(r.themes.length-2):""}</small></div><div className="archive-status"><span data-done={r.done}>{r.status}</span><small>{r.range||dailyDifficulty(2,progress.language)}</small></div><ChevronRight size={18}/></button>)}</div>
   {!visible.length&&<p>{t("Nessuna data corrisponde alla ricerca.","No dates match your search.")}</p>}
   </>}
 </div>;
}
