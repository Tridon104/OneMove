import {ChessPiece} from "./chess-piece";
import {Icon} from "./art/icon";
import type {Run} from "@/lib/session";
import {useState,useMemo} from "react";
import {Bookmark,ChevronRight,ChevronDown} from "lucide-react";
import {collections,dailyAdvice,bonusPractice,comeback,focusPlan,names,motif} from "@/lib/focus";
import {labels} from "@/lib/language";
import {loadProgress,saveProgress,type Progress} from "@/lib/progress";
import type {Puzzle} from "@/lib/puzzles";
import {Pico} from "./art/pico";

export function SavePuzzle({progress,puzzle}:{progress:Progress;puzzle:Puzzle}){
  const t=labels(progress.language);
  const saved=!!progress.favourites?.includes(puzzle.id);
  if(!puzzle.tactic)return null;
  const full=!saved&&(progress.favourites?.length??0)>=100;
  return <button className="plain-btn" aria-pressed={saved} disabled={full} onClick={()=>{
    const draft=loadProgress();
    const ids=draft.favourites??[];
    draft.favourites=ids.includes(puzzle.id)?ids.filter(id=>id!==puzzle.id):[puzzle.id,...ids].slice(0,100);
    saveProgress(draft);
  }}><Bookmark size={18} fill={saved?"currentColor":"none"}/>
    {full?t("Preferiti pieni · 100/100","Favourites full · 100/100"):saved?t("Rimuovi dai preferiti","Remove favourite"):t("Salva nei preferiti","Save puzzle")}
  </button>;
}

export function CoachLink({progress,open}:{progress:Progress;open:()=>void}){
  const t=labels(progress.language);
  return <button className="pico-link mentor-card" aria-haspopup="dialog" onClick={open}>
    <span><Pico mood="wave"/></span>
    <span>Pico Coach<small>{t("Tecniche, ripasso e preferiti","Skills, review & favourites")}</small></span><ChevronRight/>
  </button>;
}

type Practice={progress:Progress;date:string;start:(p:Puzzle[],drill?:Run["drill"])=>void};
function Rematch({progress,date,start}:Practice){
  const t=labels(progress.language);
  const puzzle=comeback(progress,date);
  if(!puzzle)return null;
  return <button className="pico-again" onClick={()=>start([puzzle],"rematch")}>
    <Icon name="target"/><span>{t("Rivincita di ieri","Yesterday’s rematch")}<small>{t("Un altro tentativo · +10 XP extra","One more try · +10 bonus XP")}</small></span><ChevronRight/>
  </button>;
}
export function CoachActions({progress,date,result,start,week,train}:Practice&{result:Run;week:()=>void;train:()=>void}){
  const t=labels(progress.language);
  const advice=dailyAdvice(progress,date);
  const follow=result.drill==="rematch";
  const next=follow||advice==="extra"?bonusPractice(progress,date,follow?result.puzzles[0]:undefined):null;
  if(follow)return next?<button className="pico-again" onClick={()=>start([next],"follow")}><Icon name="target"/>{t("Stessa idea, nuova posizione","Same idea, new position")}<ChevronRight/></button>:null;
  return <div className="coach-end">
    <Rematch progress={progress} date={date} start={start}/>
    {next&&<button className="pico-again" onClick={()=>start([next],"extra")}><Icon name="crown"/>{t("Due 5/5 di fila! Prova la sfida extra","Back-to-back 5/5! Try a harder puzzle")}<ChevronRight/></button>}
    {advice==="train"&&<button className="pico-again" onClick={train}><Pico mood="think"/>{t("Alleniamoci insieme","Practise with Pico")}<ChevronRight/></button>}
    {advice==="stay"&&<p>{t("3 su 5 al primo colpo. Continua con questo livello!","3 out of 5 on your first try. Keep practising at this level!")}</p>}
    {new Date(date).getUTCDay()===0&&<button className="pico-again" onClick={week}><Icon name="trophy"/>{t("La tua settimana","Your weekly recap")}<ChevronRight/></button>}
  </div>;
}

function Library({progress,date,side,start}:Practice&{side:Side}){
  const t=labels(progress.language);
  const [tab,setTab]=useState(0);
  const [open,setOpen]=useState(false);
  const groups=useMemo(()=>open?collections(progress,date,side):[[],[],[],[]],[progress,date,side,open]);
  const titles=[t("Preferiti","Favourites"),t("Da riprovare","Retry"),t("Mosse più belle","Best moves"),t("Risolti dopo più tentativi","Solved on retry")];
  const icons=["star","target","crown","trophy"] as const;
  const rows=groups[tab];
  return <details className="pico-saved" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary><Bookmark size={20}/>{t("I tuoi puzzle","Your puzzles")}<ChevronDown size={18}/></summary>
    <div className="pico-folders">{titles.map((title,i)=><button key={title} aria-pressed={tab===i} onClick={()=>setTab(i)}>
      <Icon name={icons[i]}/>{title}<b>{groups[i].length}</b>
    </button>)}</div>
    {!rows.length&&<p>{tab===0?t("Usa il segnalibro nel ripasso per ritrovare qui i puzzle.","Bookmark puzzles during review to find them here."):t("Le tue prossime partite arricchiranno questa raccolta.","Play more puzzles to build this collection.")}</p>}
    {rows.slice(0,100).map(p=><button key={p.id} onClick={()=>start([p])}>
      <ChessPiece type="n" color={p.fen.split(" ")[1]==="b"?"b":"w"}/><span>{t(...names[motif(p)])} {p.rating&&"· "+p.rating}</span><ChevronRight size={17}/>
    </button>)}
  </details>;
}
type Side="w"|"b"|"any";
export function PicoTraining({progress,date,side,start,premium}:Practice&{side:Side;premium:boolean}){
  const t=labels(progress.language);
  const {focus,stats,puzzles}=useMemo(()=>focusPlan(progress,date,side),[progress,date,side]);
  const yesterday=comeback(progress,date);
  const remaining=premium?3:Math.max(0,3-(progress.coaching?.date===date?progress.coaching.count:0));
  const set=puzzles.slice(0,remaining);
  return <>
    {yesterday&&(side==="any"||yesterday.fen.split(" ")[1]===side)&&
      <Rematch progress={progress} date={date} start={start}/>}
    <section className="pico-plan">
      {focus&&set.length>0?<button className="pico-link mentor-card" onClick={()=>start(set,"focus")}>
        <span><Pico mood="think"/></span>
        <span><small>{t("Pico consiglia","Pico recommends")}</small>{t(...names[focus.key])}
          <em>{t("Allenami","Train me")} · {set.length} {t("puzzle",set.length===1?"puzzle":"puzzles")}</em></span>
        <ChevronRight/>
      </button>:<div className="pico-link mentor-card">
        <span><Pico mood="cheer"/></span><span>{!remaining?t("Obiettivo raggiunto!","Goal reached!"):t("Partiamo insieme","Let’s practise")}
        <small>{!remaining?t("Domani altri 3 puzzle mirati. Continua con gli esercizi liberi.","3 more focused puzzles tomorrow. Keep going with free practice."):t("Gioca per scoprire quali tecniche allenare.","Play to discover which skills to practise.")}</small></span>
      </div>}
      {stats.length>0&&<details>
        <summary>{t("Le tue abilità","Your skills")}<small>{t("Al primo colpo","First try")}</small><ChevronDown size={18}/></summary>
        {stats.map(({key,clean,total})=>{
          const percent=Math.round(100*clean/total);
          return <div key={key} data-rate={percent>=80?"good":percent>=50?"fair":"low"}>
            <span>{t(...names[key])}<small>{clean}/{total}</small></span><progress aria-label={t(...names[key])} max={total} value={clean}/>
            <b>{percent}%</b>
          </div>;
        })}
      </details>}
    </section>
    <Library progress={progress} date={date} side={side} start={start}/>
  </>;
}
