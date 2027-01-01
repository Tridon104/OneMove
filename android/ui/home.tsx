import {CoachLink} from "@/components/pico-training";
import {ResultMedal} from "@/components/art/highlights";
import {isLocalPlay} from "@/lib/play-app";
import {QuestArt} from "./controls";
import {useState,useSyncExternalStore,type ComponentProps} from "react";
import {CalendarDays,Check,BellRing,MessageCircleQuestion,ChevronRight,Clock3,ShieldCheck,Play,BookOpen,WifiOff,ArrowRight} from "lucide-react";
import {labels} from "@/lib/language";
import {dailySteps} from "@/lib/session";
import {journalFor,MISSIONS} from "@/lib/missions";
import {seasonDays} from "@/lib/progress";
import {type Home,Missions,Profile} from "@/components/home";
import {Landscape} from "@/components/art/landscape";
import {DailyReward} from "@/components/daily-reward";
import {Chest} from "@/components/art/chest";
import {BookArt,RushArt} from "@/components/art/modes";
import {CupArt} from "@/components/art/cup";
import {Icon} from "@/components/art/icon";
import {Modal} from "@/components/modal";
import {WelcomeWeek} from "@/components/welcome-week";
import {ResetClock} from "@/components/next-daily";
import {Notice} from "@/components/report";
import {Sponsor} from "@/components/sponsor";
import {LevelControl} from "./first-run";

function network(callback:()=>void){
  window.addEventListener("online",callback);
  window.addEventListener("offline",callback);
  return ()=>{window.removeEventListener("online",callback);window.removeEventListener("offline",callback);};
}

export function CalendarArt({day}:{day:string}){
  return <svg viewBox="0 0 100 80" aria-hidden="true">
    <g transform="rotate(8 50 42)">
      <rect x="20" y="13" width="62" height="60" rx="13" fill="#2879c8"/>
      <rect x="18" y="10" width="62" height="57" rx="12" fill="#fff" stroke="#52abef" strokeWidth="4"/>
      <path d="M18 29V21Q18 10 30 10H68Q80 10 80 21V29" fill="#3ba5ff"/>
      <path d="M33 6v11M64 6v11" stroke="#1b5b9e" strokeWidth="7" strokeLinecap="round"/>
      <text x="49" y="58" textAnchor="middle" fill="#2268b2" fontSize="31" fontWeight="950">{day}</text>
    </g>
    <path d="M15 30q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11M87 3q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8" fill="#fff"/>
  </svg>;
}

// The day key is already UTC. Avoid loading locale date tables during first paint.
const months={
  es:"enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" "),
  fr:"janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(" "),
  pt:"janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split(" "),
  en:"January February March April May June July August September October November December".split(" "),
  it:"gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre".split(" ")
};
function dayLabel(date:string,lang:keyof typeof months){
  const month=months[lang][Number(date.slice(5,7))-1],day=Number(date.slice(8));
  return lang==="en"?month+" "+day:day+(lang==="pt"||lang==="es"?" de ":" ")+month;
}

export function GameHome({coach,progress,date,daily,rush,archive,chapters,cup,chest,profile,claim,week,info,reminder}:ComponentProps<typeof Home>){
  const [levels,setLevels]=useState(false);
  const [quests,show]=useState(false);
  const online=useSyncExternalStore(network,()=>navigator.onLine);
  const lang=progress.language,t=labels(lang);
  const today=progress.daily[date],done=!!today?.completed,ready=done&&!today.chestOpened;
  const steps=dailySteps(progress,date),journal=journalFor(progress,date);
  const earned=MISSIONS.filter(m=>journal[m.id]>=m.goal&&!journal.claimed.includes(m.id)).reduce((n,m)=>n+m.xp,0);
  return <div className="game-home">
    <section className="daily">
      <div className="valley">
        <Landscape done={done}/>
        <div className="hero-text">
          <div className="date"><CalendarDays size={15}/>{dayLabel(date,lang)}</div>
          <h1>{t("Sfida del","Daily")}<br/>{t("giorno","Five")}</h1>
          <p><Clock3 size={15}/>{done?<ResetClock date={date} language={lang}/>:t("5 puzzle · 2 min","5 puzzles · 2 min")}</p>
        </div>
      </div>
      <div className="launchpad">
        <LevelControl progress={progress} date={date} open={levels} setOpen={setLevels}>
          <div className="stones" aria-label={t("Progresso","Progress")}>
            {Array.from({length:5},(_,i)=><span key={i} data-state={steps[i]==="study"?"study":steps[i]?"won":i===steps.length?"now":"later"}
              aria-label={t("Puzzle ","Puzzle ")+(i+1)+(steps[i]==="study"?t(" da ripassare"," to review"):steps[i]?t(" risolto"," solved"):"")}>
              {steps[i]==="study"?<BookOpen size={16}/>:steps[i]?<Check size={19}/>:i+1}</span>)}
            {!ready&&<button onClick={chest} aria-label={t("Forziere del giorno","Daily chest")}><Chest open={!!today?.chestOpened}/></button>}
          </div>
          {ready?<DailyReward language={lang} onOpen={chest}/>:done?
            <button className="action start results-link" onClick={daily} aria-haspopup="dialog">
              <ResultMedal/>
              <span>{t("Vedi risultati","See results")}
                <small>{steps.filter(m=>m==="first").length}/5 {t("al primo colpo","on first try")}</small>
              </span>
              <ChevronRight strokeWidth={3} aria-hidden="true"/>
            </button>:
            <button className="action start" onClick={daily}>
              <Play fill="currentColor"/>
              {steps.length===5?t("Ripassa","Review"):steps.length?t("Riprendi","Resume")+" "+(steps.length+1)+"/5":t("Gioca ora","Play now")}
            </button>}
        </LevelControl>
      </div>
    </section>
    <Sponsor slot="home" paused={quests||levels}/>
    {isLocalPlay()&&<p className="offline"><ShieldCheck size={17}/>{t("Progressi salvati solo su questo dispositivo","Progress saved on this device only")}</p>}
    {!isLocalPlay()&&!online&&<p role="status" className="offline"><WifiOff size={17}/>{t("Offline · Salvataggio sul dispositivo","Offline · Saving on device")}</p>}
    {!isLocalPlay()&&online&&<Notice language={lang}/>}
    <div className="game-links">
      <div className="mode-title"><h2>{t("Esplora","Explore")}</h2>
        <button className="quest-link" onClick={()=>show(true)} aria-haspopup="dialog" data-ready={earned>0}>
          <QuestArt/>{t("Missioni","Quests")}
          <b>{earned?"+"+earned+" XP":journal.claimed.length+"/"+MISSIONS.length}</b>
          <ChevronRight size={17} strokeWidth={3} aria-hidden="true"/>
        </button>
      </div>
      <div className="games">
        <button onClick={rush}><RushArt/>Rush</button>
        <button onClick={chapters}><BookArt/>{t("Impara","Learn")}</button>
        <button onClick={archive}><CalendarArt day={date.slice(-2)}/>{t("Archivio","Archive")}</button>
      </div>
      {!isLocalPlay()&&<button className="tournament" onClick={cup}>
        <CupArt/><span>{t("Coppa Pico","Pico Cup")}<small>{t("8 puzzle a tempo","8 timed puzzles")}</small></span><ArrowRight/>
      </button>}
      <CoachLink progress={progress} open={coach}/>
      <WelcomeWeek progress={progress} date={date}/>
      {done&&reminder&&<button className="home-utility reminder-link" onClick={reminder}>
        <BellRing size={20}/>{t("Ricordami di giocare","Remind me to play")}<ChevronRight size={19}/>
      </button>}
      <button className="home-utility support-link" onClick={info} aria-haspopup="dialog">
        <MessageCircleQuestion size={22} strokeWidth={2.5}/>{t("Regole e assistenza","Rules & support")}<ChevronRight size={19}/>
      </button>
    </div>
    {quests&&<Modal art="quests" title={t("Missioni","Quests")} closeLabel={t("Chiudi","Close")} onClose={()=>show(false)}>
      <Missions solvedIcon={<QuestArt/>} progress={progress} date={date} claim={claim}/>
      <Profile progress={progress} compact/>
      <button className="month-goal" onClick={()=>{show(false);week();}}><Icon name="flame"/>{t("La tua serie","Your streak")}<b>{progress.streak}</b><ChevronRight/></button>
      <button className="month-goal" onClick={()=>{show(false);profile();}}><Icon name="trophy"/>{t("Trofeo del mese","Monthly trophy")}<b>{Math.min(5,seasonDays(progress,date))}/5</b><ChevronRight/></button>
    </Modal>}
  </div>;
}
