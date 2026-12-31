import {useMemo} from "react";
import {Bookmark,ChevronRight,RotateCcw} from "lucide-react";
import {playableFavourites,comeback,focusPlan,names,motif} from "@/lib/focus";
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
  return <button className="pico-link" onClick={open}>
    <span><Pico mood="wave"/></span>
    <span>Pico Coach<small>{t("Tecniche e allenamento","Skills & practice")}</small></span><ChevronRight/>
  </button>;
}

export function PicoTraining({progress,date,side,start}:{progress:Progress;date:string;side:"w"|"b"|"any";start:(p:Puzzle[])=>void}){
  const t=labels(progress.language);
  const {focus,stats,puzzles}=useMemo(()=>focusPlan(progress,date,side),[progress,date,side]);
  const yesterday=comeback(progress,date);
  const favourites=playableFavourites(progress,date).filter(p=>side==="any"||p.fen.split(" ")[1]===side);
  return <>
    {yesterday&&(side==="any"||yesterday.fen.split(" ")[1]===side)&&
      <button className="pico-again" onClick={()=>start([yesterday])}><RotateCcw size={19}/>{t("Rivincita di ieri","Yesterday’s rematch")}<ChevronRight size={18}/></button>}
    {!!favourites.length&&<details className="pico-saved">
      <summary>{t("Preferiti","Favourites")} · {favourites.length}</summary>
      {favourites.map(p=><button key={p.id} onClick={()=>start([p])}>
        <Bookmark size={16} fill="currentColor"/><span>{t(...names[motif(p)])} · {p.rating}</span><ChevronRight size={17}/>
      </button>)}
    </details>}
    {stats.length>0&&<section className="pico-plan">
      {focus&&<button className="pico-link" onClick={()=>start(puzzles)}>
        <span><Pico mood="think"/></span>
        <span><small>{t("Pico consiglia","Pico recommends")}</small>{t(...names[focus.key])}
          <em>{t("Allenati","Practise")} · {puzzles.length} {t("puzzle",puzzles.length===1?"puzzle":"puzzles")}</em></span>
        <ChevronRight/>
      </button>}
      <details>
        <summary>{t("Al primo colpo per tecnica","First tries by skill")}</summary>
        {stats.map(({key,clean,total})=><div key={key}>
          <span>{t(...names[key])}</span><progress aria-label={t(...names[key])} max={total} value={clean}/>
          <b>{clean}/{total}</b>
        </div>)}
      </details>
    </section>}
  </>;
}
