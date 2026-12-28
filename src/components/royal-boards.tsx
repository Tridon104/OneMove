import {Check,Crown} from "lucide-react";
import {ROYAL_BOARDS,ROYAL_TITLE} from "@/lib/rewards";
import {labels,localName} from "@/lib/language";
import {loadProgress,saveProgress,type Progress} from "@/lib/progress";
import {ChessPiece} from "./chess-piece";

function equip(index:number){
  const p=loadProgress();
  const used=p.videos?.equipped==="royal"&&p.videos.royal===index;
  p.videos={claims:[],parts:0,...p.videos,updated:Date.now(),royal:index,equipped:used?undefined:"royal"};
  saveProgress(p);
}

export function RoyalBoards({progress,member}:{progress:Progress;member:boolean}){
  const lang=progress.language,t=labels(lang);
  const v=progress.videos;
  return <section className="royal-boards">
    <h2><Crown size={18}/>{t("Scacchiere Premium","Premium boards")}</h2>
    <div>{ROYAL_BOARDS.map((board,index)=>{
      const active=v?.equipped==="royal"&&index===v.royal;
      const name=localName(board.name,lang);
      const sample=<>
        <span aria-hidden="true" style={{borderColor:board.rim,background:`conic-gradient(${board.dark} 25%,${board.light} 0 50%,${board.dark} 0 75%,${board.light} 0) 0 0/50% 100%`}}>
          <ChessPiece type="n" color="w"/><ChessPiece type="p" color="b"/>
        </span>
        <strong>{member&&active&&<Check size={14}/>}{name}</strong>
      </>;
      return member?<button type="button" aria-pressed={active} key={name} onClick={()=>equip(index)}>{sample}</button>:<div key={name}>{sample}</div>;
    })}</div>
    <p>{member?t("Tocca un tema per usarlo. ","Tap a board to equip it. "):""}{t("Cornice dorata e titolo «","Gold frame and “")}{localName(ROYAL_TITLE,lang)}{t("» nel profilo.","” profile title.")}</p>
  </section>;
}
