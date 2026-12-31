import {useEffect,useState,type ReactNode} from "react";
import {ArrowRight,Check,ChevronRight,ShieldCheck,SlidersHorizontal,TrendingUp} from "lucide-react";
import {Brand} from "@/components/brand";
import {Pico} from "@/components/art/pico";
import {Modal} from "@/components/modal";
import {dailyDifficulty,labels,type Language} from "@/lib/language";
import {choice,consent} from "@/lib/metrics";
import {mobilePort} from "@/lib/mobile-ads";
import {isLocalPlay} from "@/lib/play-app";
import {loadProgress,saveProgress,type Progress} from "@/lib/progress";
import {todayKey} from "@/lib/schedule";
import {isTrack,lockedDaily,pickTrack,suggestedTrack,tracks,type Track} from "@/lib/daily-level";

const pieces="pnbrq";
const name=(track:Track,lang:Language)=>dailyDifficulty(track-4,lang);
function save(track:Track){
  const progress=loadProgress();
  pickTrack(progress,todayKey(),track);
  saveProgress(progress);
}
function Levels({lang,initial,locked,done}:{lang:Language;initial?:Track;locked:boolean;done:()=>void}){
  const t=labels(lang);
  const [picked,pick]=useState(initial);
  const lines=[
    t("Sto imparando a giocare","I’m learning how to play"),
    t("Conosco le regole","I know how the pieces move"),
    t("So riconoscere le tattiche","I spot common tactics"),
    t("Calcolo diverse mosse","I calculate several moves ahead"),
    t("Cerco combinazioni complesse","I want complex combinations"),
  ];
  return <div className="cf-levels">
    <p>{locked?t("Il nuovo livello partirà domani. La sfida di oggi resta invariata.","Your new level starts tomorrow. Today’s challenge stays the same."):
      t("Tutti e 5 i puzzle del giorno saranno del livello che scegli.","All 5 daily puzzles will match the level you choose.")}</p>
    <div role="group" aria-label={t("Difficoltà","Difficulty")}>
      {tracks.map((track,i)=><button type="button" key={track} aria-pressed={picked===track} data-level={i+1} onClick={()=>pick(track)}>
        <span className="path-art" data-course-path={pieces[i]} aria-hidden="true"/>
        <span><b>{name(track,lang)}</b><small>{lines[i]}</small></span>
        <i>{picked===track&&<Check size={17} strokeWidth={3.5}/>}</i>
      </button>)}
    </div>
    <button className="action" disabled={!picked} onClick={()=>{if(picked){save(picked);done();}}}>
      {initial?t("Salva livello","Save level"):t("Continua","Continue")} <ArrowRight size={21}/>
    </button>
    {!initial&&<small>{t("Potrai cambiarlo dalla Home.","You can change it on the home screen.")}</small>}
  </div>;
}

function Privacy({lang,stats,ads,done}:{lang:Language;stats:boolean;ads:boolean;done:()=>void}){
  const t=labels(lang);
  const [custom,edit]=useState(false);
  const [analytics,setAnalytics]=useState(false);
  const [display,setDisplay]=useState(false);
  function confirm(metrics:boolean,advertising:boolean){
    if(stats)consent(metrics);
    if(ads)mobilePort()?.postMessage(advertising?"first-ads:yes":"first-ads:no");
    done();
  }
  return <div className="cf-first-shade">
    <section className="cf-first-privacy" role="dialog" aria-modal="true" aria-labelledby="cf-first-title">
      <div className="cf-safety"><Pico mood="wave"/><ShieldCheck strokeWidth={2.2}/></div>
      <h1 id="cf-first-title">{t("La tua privacy","Your privacy")}</h1>
      {stats&&<p>{t("Con il tuo permesso contiamo le partite e quante volte torni a giocare.","With your permission we count games and how often you come back.")}</p>}
      {ads&&<p>{t("Per i banner e i video con premio, Google AdMob può usare IP, identificatori del dispositivo, interazioni e dati diagnostici.","For banners and rewarded ads, Google AdMob may use your IP, device IDs, interactions and diagnostics.")}</p>}
      <p>{t("Puoi giocare anche se rifiuti e cambiare idea nelle impostazioni.","You can play if you decline and change your mind in Settings.")} <a href="https://chessfive.com/privacy-android.html">{t("Informativa","Privacy policy")}</a></p>
      {custom&&<>
        {stats&&<label><input type="checkbox" checked={analytics} onChange={e=>setAnalytics(e.target.checked)}/>{t("Statistiche facoltative","Optional analytics")}</label>}
        {ads&&<label><input type="checkbox" checked={display} onChange={e=>setDisplay(e.target.checked)}/>{t("Annunci AdMob","AdMob ads")}</label>}
      </>}
      <div className="cf-first-actions">
        <button className="action light" onClick={()=>confirm(false,false)}>{t("Rifiuta","Decline")}</button>
        <button className="action cf-accept" onClick={()=>custom?confirm(analytics,display):confirm(true,true)}>{custom?t("Salva","Save"):t("Accetta","Accept")}</button>
      </div>
      {stats&&ads&&<button className="cf-preferences" aria-expanded={custom} onClick={()=>edit(!custom)}>
        <SlidersHorizontal size={17}/>{custom?t("Indietro","Back"):t("Personalizza","Customize")}
      </button>}
    </section>
  </div>;
}

export function FirstRun({progress,askAds,children}:{progress:Progress;askAds:boolean;children:ReactNode}){
  const lang=progress.language,t=labels(lang);
  const [stats]=useState(()=>!isLocalPlay()&&typeof choice()?.enabled!=="boolean");
  const [privacy,showPrivacy]=useState(stats||askAds);
  const [needsLevel,setNeedsLevel]=useState(!isTrack(progress.dailyTrack));
  const open=privacy||needsLevel;
  useEffect(()=>{
    // This screen must dismiss the native splash even on a cold offline start.
    if(!open)return;
    const frame=requestAnimationFrame(()=>mobilePort()?.postMessage("ready"));
    return ()=>cancelAnimationFrame(frame);
  },[open]);
  if(!open)return children;
  return <main className="cf-intro">
    <div className="cf-first-brand"><Brand/></div>
    <div className="cf-first-hero" aria-hidden={privacy}>
      <div className="scenery"/>
      <h1>{!privacy&&t("Qual è il tuo livello?","What’s your level?")}</h1>
      <div className="cf-first-pico"><div className="plinth"/><Pico mood="cheer"/></div>
    </div>
    {privacy?<Privacy lang={lang} stats={stats} ads={askAds} done={()=>showPrivacy(false)}/>:
      <Levels lang={lang} locked={lockedDaily(progress.daily[todayKey()])} done={()=>setNeedsLevel(false)}/>}
  </main>;
}

export function LevelControl({progress,date,open,setOpen}:{progress:Progress;date:string;open:boolean;setOpen:(open:boolean)=>void}){
  const lang=progress.language,t=labels(lang);
  const current=isTrack(progress.dailyTrack)?progress.dailyTrack:4;
  const today=progress.daily[date],locked=lockedDaily(today);
  const next=suggestedTrack(progress,date);
  const [upgrade,offer]=useState(false);
  const pending=locked&&today.course!==current;
  return <>
    <button className="cf-track" aria-haspopup="dialog" onClick={()=>{offer(false);setOpen(true);}}>
      <span className="path-art" data-course-path={pieces[(pending&&isTrack(today.course)?today.course:current)-4]} aria-hidden="true"/>
      <span>{pending&&isTrack(today.course)&&<small>{t("Oggi","Today")} · {name(today.course,lang)}</small>}
        {pending?t("Da domani","Tomorrow"):t("Livello","Level")} · <b>{name(current,lang)}</b></span>
      <strong>{t("Cambia","Change")}<ChevronRight size={17}/></strong>
    </button>
    {next&&<button className="cf-promote" aria-haspopup="dialog" onClick={()=>{offer(true);setOpen(true);}}>
      <TrendingUp/><span><b>{t("Passi a ","Move up to ")}{name(next,lang)}?</b>
      <small>{t("3 giorni di fila con almeno 4 su 5 al primo colpo!","3 days in a row with at least 4 out of 5 on your first try!")}</small></span><ChevronRight/>
    </button>}
    {open&&<Modal title={t("Livello della sfida","Daily level")} closeLabel={t("Chiudi","Close")} onClose={()=>setOpen(false)}>
      <Levels lang={lang} initial={upgrade&&next?next:current} locked={locked} done={()=>setOpen(false)}/>
    </Modal>}
  </>;
}
