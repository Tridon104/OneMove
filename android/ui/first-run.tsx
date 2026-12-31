import {useEffect,useState,type ReactNode} from "react";
import {ArrowRight,Check,ChevronRight,ShieldCheck,SlidersHorizontal} from "lucide-react";
import {SkillBadge as LevelCrest} from "./skill-badge";
import {bands} from "./level-crest";
import {Brand} from "@/components/brand";
import {Pico} from "@/components/art/pico";
import {Modal} from "@/components/modal";
import {dailyDifficulty,labels,type Language} from "@/lib/language";
import {choice,consent} from "@/lib/metrics";
import {mobilePort} from "@/lib/mobile-ads";
import {isLocalPlay} from "@/lib/play-app";
import {loadProgress,saveProgress,type Progress} from "@/lib/progress";
import {todayKey} from "@/lib/schedule";
import {isTrack,levelOf,lockedDaily,pickTrack,suggestedTrack,easierTrack,tracks,type Track} from "@/lib/daily-level";

const name=(track:Track,lang:Language)=>dailyDifficulty(track-4,lang);
function save(track:Track){
  const progress=loadProgress();
  pickTrack(progress,todayKey(),track);
  saveProgress(progress);
}
function Levels({lang,initial,locked,done}:{lang:Language;initial?:Track;locked:boolean;done:()=>void}){
  const t=labels(lang);
  const [picked,pick]=useState<Track>(initial??4);
  return <div className="cf-levels">
    <p>{locked?t("Il nuovo livello parte domani.","Your new level starts tomorrow."):
      t("Scegli la difficoltà dei 5 puzzle di oggi.","Pick a level for today’s 5 puzzles.")}<br/>{t("Se inizi ora, prova Base.","New to chess? Start with Starter.")}</p>
    <div role="group" aria-label={t("Difficoltà","Difficulty")}>
      {tracks.map((track,i)=><button type="button" key={track} aria-pressed={picked===track} data-level={i+1} onClick={()=>pick(track)}>
        <LevelCrest track={track}/>
        <span><b>{name(track,lang)}</b><small>{bands[track].range} Elo</small></span>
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
      <p>{stats&&ads?t("Vuoi attivare le statistiche di gioco con Firebase e gli annunci di Google AdMob?","Allow Firebase analytics and Google AdMob ads?"):
        stats?t("Vuoi attivare le statistiche di gioco con Firebase?","Allow Firebase analytics?"):t("Vuoi attivare gli annunci di Google AdMob?","Allow Google AdMob ads?")}</p>
      <p>{t("Puoi giocare anche senza e cambiare idea nelle Impostazioni.","You can play either way and change your choices in Settings.")}</p>
      <details className="cf-data">
        <summary>{t("Quali dati vengono usati?","What data is used?")}<ChevronRight size={18}/></summary>
        {stats&&<p>{t("Con il tuo consenso, Google Analytics per Firebase usa un ID dell’app sul dispositivo per misurare campagne, partite, ritorni e acquisti. ChessFive conserva i conteggi aggregati per 180 giorni.","With your permission, Google Analytics for Firebase uses an app instance ID to measure campaigns, games, returns and purchases. ChessFive keeps aggregate counts for 180 days.")}</p>}
        {ads&&<p>{t("Per mostrare e misurare banner e video con premio, valutarne le prestazioni e prevenire frodi, Google AdMob può usare indirizzo IP, posizione approssimativa dall’IP, identificativi pubblicitari e del dispositivo, interazioni e dati diagnostici.","Google AdMob may use your IP address, approximate location from IP, advertising and device IDs, interactions and diagnostics to show and measure banners and rewarded videos, assess performance and prevent fraud.")}</p>}
      </details>
      <a href="https://chessfive.com/privacy-android.html">{t("Informativa sulla privacy","Privacy policy")}</a>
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
      <h1>{!privacy&&t("Scegli il tuo livello","Choose your level")}</h1>
      <div className="cf-first-pico"><div className="plinth"/><Pico mood="cheer"/></div>
    </div>
    {privacy?<Privacy lang={lang} stats={stats} ads={askAds} done={()=>showPrivacy(false)}/>:
      <Levels lang={lang} locked={lockedDaily(progress.daily[todayKey()])} done={()=>setNeedsLevel(false)}/>}
  </main>;
}

export function LevelControl({progress,date,open,setOpen,children}:{children:ReactNode;progress:Progress;date:string;open:boolean;setOpen:(open:boolean)=>void}){
  const lang=progress.language,t=labels(lang);
  const current=isTrack(progress.dailyTrack)?progress.dailyTrack:4;
  const today=progress.daily[date],locked=lockedDaily(today);
  const next=suggestedTrack(progress,date)??easierTrack(progress,date);
  const [upgrade,offer]=useState(false);
  const active=levelOf(today?.course);
  const pending=locked&&active!==current;
  return <>
    <button className="cf-track" aria-haspopup="dialog" onClick={()=>{offer(false);setOpen(true);}}>
      <LevelCrest track={pending&&active?active:current}/>
      <span>{pending&&active&&<small>{t("Oggi","Today")} · {name(active,lang)}</small>}
        {pending?t("Da domani","Tomorrow"):t("Livello","Level")} · <b>{name(current,lang)}</b></span>
      <strong>{t("Cambia","Change")}<ChevronRight size={17}/></strong>
    </button>
    {children}
    {next&&<button className="cf-promote" aria-haspopup="dialog" onClick={()=>{offer(true);setOpen(true);}}>
      <LevelCrest track={next}/>
      <span>
        <small>{next<current?t("Vuoi una sfida più tranquilla?","Ready for a gentler pace?"):t("3 vittorie di fila","3 wins in a row")}</small>
        <b>{t("Prova il livello ","Try ")}{name(next,lang)}</b>
        <em>{bands[next].range} Elo</em>
      </span>
      <ChevronRight size={20} strokeWidth={3}/>
    </button>}
    {open&&<Modal title={t("Livello della sfida","Daily level")} closeLabel={t("Chiudi","Close")} onClose={()=>setOpen(false)}>
      <Levels lang={lang} initial={upgrade&&next?next:current} locked={locked} done={()=>setOpen(false)}/>
    </Modal>}
  </>;
}
