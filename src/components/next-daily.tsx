import {isPlayApp} from "@/lib/play-app";
import {useEffect,useState,useSyncExternalStore} from "react";
import {WelcomeWeek} from "./welcome-week";
import {welcomeDays,type Progress} from "@/lib/progress";
import {Bell,Download,Timer,X} from "lucide-react";
import {labels,type Language} from "@/lib/language";
import {Icon} from "./art/icon";
import {measure} from "@/lib/metrics";

type InstallPrompt=Event & {prompt:()=>Promise<unknown>};

export function useInstallPrompt(){
  const [offer,setOffer]=useState<InstallPrompt|null>(null);
  useEffect(()=>{
    function ready(event:Event){
      if(window.matchMedia("(display-mode: standalone)").matches)return;
      event.preventDefault();
      setOffer(event as InstallPrompt);
    }
    const installed=()=>{
      setOffer(null);
      try{localStorage.setItem(installKey,"1");window.dispatchEvent(new Event("cf-install"));}catch{}
    };
    window.addEventListener("beforeinstallprompt",ready);
    window.addEventListener("appinstalled",installed);
    return ()=>{
      window.removeEventListener("beforeinstallprompt",ready);
      window.removeEventListener("appinstalled",installed);
    };
  },[]);
  return offer?async()=>{
    setOffer(null);
    measure("installPrompt");
    try{await offer.prompt();}catch{/* The browser may have withdrawn its invitation. */}
  }:null;
}

export function NextDaily({progress,date,streak,language,install,reminder,bonus,twice}:{progress:Progress;twice:boolean;bonus?:boolean;reminder?:()=>void;date:string;streak:number;language:Language;install?:(()=>void)|null}){
  const t=labels(language);
  const remaining=7-streak%7;
  const days=welcomeDays(progress);
  return <div className="next-daily">
    <div><Icon name="flame"/><b>{streak} {streak===1?t("giorno","day"):t("giorni","days")}</b>
      <span>{t("Prossima","Next")} <Timer size={15}/><ResetClock date={date} language={language}/></span>
    </div>
    <div className="streak-path" aria-hidden="true">
      {Array.from({length:7},(_,i)=><i key={i} className={i<(streak%7|| (streak?7:0))?"lit":""}/>)}
    </div>
    {bonus&&<strong className="week-win">{t("Premio serie · +100 XP e salvaserie","Streak reward · +100 XP and a freeze")}</strong>}
    {days.length<7||days[6]===date?<WelcomeWeek progress={progress} date={date}/>:<small>{remaining===1?t("Domani · +100 XP di serie, salvaserie e forziere da almeno 50 XP","Tomorrow · 100 streak XP, a freeze and a chest worth at least 50 XP"):
      t("Domani · 50 XP o più nel forziere","Tomorrow · 50 XP or more in the chest")+(streak===2?t(" e una medaglia"," and a badge"):t(" · +100 XP tra "," · 100 bonus XP in ")+remaining+t(" sfide"," dailies"))}</small>}
    {reminder&&<button className="home-install" onClick={reminder}><Bell size={17}/>{t("Scegli un promemoria email","Choose an email reminder")}</button>}
    {twice&&<InstallInvite language={language} install={install}/>}
  </div>;
}

const installKey="cf-install-dismissed";
function subscribeInstall(refresh:()=>void){
  const media=window.matchMedia("(display-mode: standalone)");
  window.addEventListener("cf-install",refresh);
  window.addEventListener("storage",refresh);
  media.addEventListener("change",refresh);
  return ()=>{
    media.removeEventListener("change",refresh);
    window.removeEventListener("cf-install",refresh);
    window.removeEventListener("storage",refresh);
  };
}
function isHidden(){
  try{return !!localStorage.getItem(installKey)||window.matchMedia("(display-mode: standalone)").matches||
    !!(navigator as Navigator&{standalone?:boolean}).standalone;}
  catch{return true;}
}
function InstallInvite({language,install}:{language:Language;install?:null|(()=>void)}){
  const t=labels(language);
  const hidden=useSyncExternalStore(subscribeInstall,isHidden,()=>true);
  if(hidden||isPlayApp())return null;
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  if(!ios&&!install&&!/Android/.test(navigator.userAgent))return null;
  function dismiss(){
    try{localStorage.setItem(installKey,"1");window.dispatchEvent(new Event("cf-install"));}catch{}
  }
  const label=t("Aggiungi alla schermata Home","Add to Home Screen");
  return <aside className="cf-install-row">
    {install?<button className="home-install" onClick={install}><Download size={18}/>{label}</button>:
      <details className="ios-install" onToggle={e=>{if(e.currentTarget.open)measure("installPrompt");}}>
        <summary>{label}</summary>
        <small>{ios?t("Apri chessfive.com in Safari. Tocca Condividi, Aggiungi alla schermata Home, poi Aggiungi.","Open chessfive.com in Safari. Tap Share, Add to Home Screen, then Add."):
          t("Apri chessfive.com in Chrome. Tocca ⋮, Aggiungi a schermata Home, poi Installa o Crea scorciatoia.","Open chessfive.com in Chrome. Tap ⋮, Add to Home screen, then Install or Create shortcut.")}</small>
      </details>}
    <button className="dismiss-install" onClick={dismiss} aria-label={t("Nascondi invito su questo dispositivo","Hide invitation on this device")}><X size={18}/></button>
  </aside>;
}

export function ResetClock({date,language}:{date:string;language:Language}){
  const [now,setNow]=useState(()=>Date.now());
  const reset=Date.parse(date+"T00:00:00Z")+86400000;
  const seconds=Math.max(0,Math.ceil((reset-now)/1000));
  const t=labels(language);
  useEffect(()=>{
    const tick=()=>{if(!document.hidden)setNow(Date.now());};
    const timer=setInterval(tick,1000);
    document.addEventListener("visibilitychange",tick);
    return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",tick);};
  },[]);
  const time=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,"0")).join(":");
  return <time dateTime={new Date(reset).toISOString()}>{seconds?time:t("Ora","Now")}</time>;
}
