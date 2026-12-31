import {Pico} from "./art/pico";
import {useState} from "react";
import {mobilePort} from "@/lib/mobile-ads";
import {isLocalPlay} from "@/lib/play-app";
import {dailySkills,names} from "@/lib/focus";
import {CalendarDays,Share2,Check,ChevronRight,Star,TrendingUp} from "lucide-react";
import {levelOf} from "@/lib/daily-level";
import {period} from "@/lib/daily-summary";
import {labels,dailyDifficulty} from "@/lib/language";
import type {Progress} from "@/lib/progress";

type Props={date:string;progress:Progress};
export function WeekLink({date,progress,open}:Props&{open:()=>void}){
  const t=labels(progress.language),week=period(progress,date,7);
  return <button className="panel week-link" onClick={open}>
    <span><CalendarDays/>{t("La tua settimana","Your week")} <ChevronRight/></span>
    <span>{week.days.map(({day,record})=><i key={day} data-complete={record?.completed} aria-current={day===date?"date":undefined}>
      {record?.completed?<Check size={17} strokeWidth={3}/>:Number(day.slice(-2))}
    </i>)}</span>
    <small>{week.finished}/7 {t("sfide completate","completed challenges")} · {t("Vedi 30 giorni","View 30 days")}</small>
  </button>;
}
export function DailySummary({date,progress,premium=false}:Props&{premium?:boolean}){
  const lang=progress.language,t=labels(lang);
  const week=period(progress,date,7),prev=period(progress,date,7,7),month=period(progress,date,30);
  const skills=dailySkills(progress,week.days.map(d=>d.day));
  const best=skills[0];
  const streak=week.days.reduce(({longest,current},day)=>{
    const run=day.record?.completed?current+1:0;
    return {longest:Math.max(longest,run),current:run};
  },{longest:0,current:0}).longest;
  const weekday=new Intl.DateTimeFormat(lang,{timeZone:"UTC",weekday:"short"});
  const compare=prev.finished&&week.finished?Math.round((week.clean/week.finished-prev.clean/prev.finished)*20):null;
  const change=compare===null?"":(compare>0?"+":"")+compare+" pp";
  const [copy,setCopy]=useState("");
  const rate=week.finished?Math.round(20*week.clean/week.finished):0;
  async function share(){
    const text=["ChessFive · "+t("Ultimi 7 giorni","Last 7 days"),
      week.finished+"/7 "+t("sfide","dailies")+" · "+week.clean+"/"+week.finished*5+" "+t("al primo colpo","on first try"),
      rate+"% · "+streak+t(" giorni di fila"," days in a row"),
      ...change?[change+t(" rispetto alla settimana scorsa"," vs last week")]:[],
      ...best&&best.clean?[t(...names[best.key])+" · "+best.clean+"/"+best.total]:[],
      "https://chessfive.com/"].join("\n");
    const port=mobilePort();
    if(port){port.postMessage("share:"+text);return;}
    if(navigator.share){
      try{await navigator.share({text});return;}
      catch(e){if(e instanceof Error&&e.name==="AbortError")return;}
    }
    try{await navigator.clipboard.writeText(text);setCopy(t("Copiato","Copied"));}
    catch{setCopy(text);}
  }
  const first=new Date(month.days[0].day);
  const start=(first.getUTCDay()+6)%7;
  const short=new Intl.DateTimeFormat(lang,{timeZone:"UTC",day:"numeric",month:"short"});
  const days=t("L M M G V S D","M T W T F S S").split(" ");
  return <div className="cf-days">
    <section className="coach-week">
      <div><Pico mood="cheer"/><span><b>{t("La tua settimana","Your week")}</b>
        <small>{week.finished*5} {t("puzzle completati","puzzles completed")} · {streak} {t("giorni di fila","days in a row")}</small></span></div>
      <ol>{week.days.map(({day,record,clean})=><li key={day}>
        <strong>{record?.completed?clean:"–"}</strong>
        <i style={{height:record?.completed?4+clean*7:2}} data-active={!!record?.completed}/>
        <small>{weekday.format(new Date(day))}</small>
      </li>)}</ol>
      <small>{t("Soluzioni al primo tentativo su 5","First-try solves out of 5")}</small>
    </section>
    {premium&&skills.length>0&&<details className="coach-week-skills"><summary>{t("Tecniche della settimana","This week’s techniques")} · Premium</summary>
      {skills.map(r=><p key={r.key}>{t(...names[r.key])} · {r.clean}/{r.total} · {Math.round(r.clean*100/r.total)}%</p>)}</details>}
    <div className="week-figures">
      <span><b>{week.finished}/7</b>{t("Sfide","Dailies")}</span>
      <span><b>{week.finished?week.clean+"/"+(week.finished*5):"–"}</b>{t("Al primo colpo","First try")}</span>
      <span><b>{week.perfect}</b>{t("Perfette","Perfect")}</span>
    </div>
    {week.finished>0&&<div className="pico-week">
      <strong>{rate}% {t("al primo colpo","on first try")}</strong>
      {best&&best.clean>0&&<span>{t(...names[best.key])} · {best.clean}/{best.total}</span>}
      {!isLocalPlay()&&<button onClick={share} aria-label={t("Condividi la settimana","Share week")}><Share2 size={20}/></button>}
      {copy&&<small role="status">{copy}</small>}
    </div>}
    <small>{compare===null?t("Il confronto appare quando completi una sfida in entrambe le settimane.","Finish a daily in both weeks to compare first tries."):
      t("Al primo colpo rispetto ai 7 giorni prima","First-try rate vs previous 7 days")+" · "+(compare>0?"+":"")+compare+" pp"}</small>
    <h3>{t("Ultimi 30 giorni","Last 30 days")} · {month.finished}/30</h3>
    <small>{short.format(first)} – {short.format(new Date(date))}</small>
    <div className="day-grid">
      {days.map((day,i)=><b key={i}>{day}</b>)}
      {month.days.map(({day,record,clean},i)=>{
        const state=record?.completed?clean===5?"perfect":"done":record?.marks.length?"started":"empty";
        const text=short.format(new Date(day))+" · "+(state==="perfect"?t("Perfetta","Perfect"):state==="done"?t("Completata","Completed"):state==="started"?t("Iniziata","Started"):t("Non giocata","Not played"));
        return <span role="img" aria-label={text} title={text} key={day} data-state={state}
          aria-current={day===date?"date":undefined} style={i===0?{gridColumnStart:start+1}:undefined}>
          {Number(day.slice(-2))}{state==="perfect"&&<Star size={10} fill="currentColor"/>}
        </span>;
      })}
    </div>
    <div className="week-key"><span data-state="done">{t("Completata","Done")}</span><span data-state="perfect">★ {t("Perfetta","Perfect")}</span><span data-state="started">{t("Iniziata","Started")}</span></div>
  </div>;
}

export function Insights({date,progress}:Props){
  const lang=progress.language,t=labels(lang);
  const {finished,clean,days,mean}=period(progress,date,30);
  const techniques=dailySkills(progress,days.map(d=>d.day));
  const weakest=techniques.at(-1);
  const levels=Array.from({length:5},()=>({first:0,total:0}));
  for(const {record} of days){
    if(!record?.completed)continue;
    record.marks.forEach((mark,i)=>{
      const level=levels[(levelOf(record.course)??(4+i))-4];
      level.total++;
      if(mark==="first")level.first++;
    });
  }
  const rates=levels.map(level=>level.total?level.first/level.total:Infinity);
  const focus=rates.indexOf(Math.min(...rates));
  return <section className="member-insights">
    <h2><TrendingUp size={21}/>{t("Analisi degli ultimi 30 giorni","Your last 30 days")}</h2>
    {!finished?<p>{t("Completa la prima sfida per scoprire dove allenarti.","Finish a daily challenge to discover where to practise.")}</p>:<>
      <p>{finished} {t("sfide","dailies")} · {Math.round(clean*20/finished)}% {t("al primo colpo","on first try")}{mean!==null&&" · "+t("Media ","Average ")+Math.floor(mean/60)+":"+String(mean%60).padStart(2,"0")}</p>
      {levels.map(({first,total},i)=>total>0&&<div key={i}><span>{dailyDifficulty(i,lang)}</span><progress max={total} value={first} aria-label={dailyDifficulty(i,lang)}/><b>{first}/{total}</b></div>)}
      {!!techniques.length&&<details className="pico-breakdown">
        <summary>{t("Analisi per tecnica","Breakdown by skill")}</summary>
        {techniques.map(row=><p key={row.key}>{t(...names[row.key])} <b>{row.clean}/{row.total}</b></p>)}
        {weakest&&weakest.clean<weakest.total&&<strong>{t("Da ripassare","Practise next")} · {t(...names[weakest.key])}</strong>}
      </details>}
      <p>{clean===finished*5?t("Tutte perfette! Prova la Coppa a tempo.","All perfect! Try the timed Cup."):
        t("In archivio ripassa il livello ","In the archive, practise this level again · ")+dailyDifficulty(focus,lang)+". "+t("Qui hai usato più tentativi o aiuti.","You needed more attempts or hints here.")}</p>
    </>}
  </section>;
}
