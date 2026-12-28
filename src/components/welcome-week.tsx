import {Check,ChevronDown,ShieldCheck} from "lucide-react";
import {labels,localName} from "@/lib/language";
import {welcomeDays,type Progress} from "@/lib/progress";
import {WELCOME_BOARDS,WELCOME_TITLES} from "@/lib/rewards";
import {Chest} from "./art/chest";
import {Icon} from "./art/icon";

function prizeArt(day:number){
  const board=day===2?WELCOME_BOARDS[0]:day===7?WELCOME_BOARDS[1]:null;
  if(board)return <i className="welcome-board" style={{borderColor:board.rim,background:`conic-gradient(${board.dark} 25%,${board.light} 0 50%,${board.dark} 0 75%,${board.light} 0) 0 0/50% 50%`}}/>;
  if(day===5)return <ShieldCheck color="#087e67" size={30}/>;
  if(day===1||day===6)return <Chest/>;
  return <Icon name={day===3?"crown":"gem"}/>;
}

export function WelcomeWeek({progress,date}:{progress:Progress;date:string}){
  const lang=progress.language,t=labels(lang);
  const days=welcomeDays(progress),count=days.length;
  if(count===7&&days[6]!==date)return null;
  const today=days.includes(date);
  const prizes=[
    t("Forziere di benvenuto","Welcome chest"),
    localName(WELCOME_BOARDS[0].name,lang),
    localName(WELCOME_TITLES[0],lang),
    "+100 XP",
    t("Salvaserie di riserva","Spare streak freeze"),
    localName(WELCOME_TITLES[1],lang)+" · +50 XP",
    localName(WELCOME_BOARDS[1].name,lang)+" ✦"
  ];
  return <div className="welcome-wrap">
    {today&&count>1&&count<7&&<p className="welcome-earned"><Check size={16}/> {t("Oggi","Today")} · {prizes[count-1]}</p>}
    <details className="welcome-week">
    <summary>
      <span className="welcome-art" aria-hidden="true">{prizeArt(Math.min(count+1,7))}</span>
      <div><small>{count===7?t("Percorso completo","Journey complete"):today?t("Domani","Tomorrow"):t("Oggi","Today")} · {count}/7</small>
        <strong>{prizes[Math.min(count,6)]}</strong></div>
      <ChevronDown size={20} aria-hidden="true"/>
    </summary>

    <ol>{prizes.map((name,i)=><li key={name}>
      <b>{i+1}</b><span className="welcome-art" aria-hidden="true">{prizeArt(i+1)}</span>
      <div>{name}<small>{[1,6].includes(i)?t("Scacchiera esclusiva","Exclusive board"):i===2?t("Titolo","Title"):i===5?t("Forziere speciale · Titolo e XP","Special chest · Title and XP"):i===4?t("Copre un giorno saltato","Covers one missed day"):""}</small></div>
      {i<count&&<Check size={18} aria-label={t("Sbloccato","Unlocked")}/>}
    </li>)}</ol>
    <p>{t("Una tappa per ogni sfida giornaliera completata. Apri il primo forziere dai risultati. Gli altri premi arrivano in automatico. Se salti un giorno mantieni le tappe.","Each completed Daily Five earns one step. Open the first chest in Results. Other prizes are automatic. Missing a day keeps your steps.")}</p>
    </details>
  </div>;
}
