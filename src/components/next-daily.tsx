import {useEffect,useState} from "react";
import {Bell,Download,Timer} from "lucide-react";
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
    const installed=()=>setOffer(null);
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

export function NextDaily({date,streak,language,install,reminder,bonus,twice}:{twice:boolean;bonus?:boolean;reminder?:()=>void;date:string;streak:number;language:Language;install?:(()=>void)|null}){
  const t=labels(language);
  const remaining=7-streak%7;
  return <div className="next-daily">
    <div><Icon name="flame"/><b>{streak} {streak===1?t("giorno","day"):t("giorni","days")}</b>
      <span>{t("Prossima","Next")} <Timer size={15}/><ResetClock date={date} language={language}/></span>
    </div>
    <div className="streak-path" aria-hidden="true">
      {Array.from({length:7},(_,i)=><i key={i} className={i<(streak%7|| (streak?7:0))?"lit":""}/>)}
    </div>
    {bonus&&<strong className="week-win">{t("Premio serie · +100 XP e salvaserie","Streak reward · +100 XP and a freeze")}</strong>}
    <small>{remaining===1?t("Domani · +100 XP di serie, salvaserie e forziere da almeno 50 XP","Tomorrow · 100 streak XP, a freeze and a chest worth at least 50 XP"):
      t("Domani · 50 XP o più nel forziere","Tomorrow · 50 XP or more in the chest")+(streak===2?t(" e una medaglia"," and a badge"):t(" · +100 XP tra "," · 100 bonus XP in ")+remaining+t(" sfide"," dailies"))}</small>
    {reminder&&<button className="home-install" onClick={reminder}><Bell size={17}/>{t("Scegli un promemoria email","Choose an email reminder")}</button>}
    {twice&&!install&&typeof navigator!=="undefined"&&/iPhone|iPad/.test(navigator.userAgent)&&!window.matchMedia("(display-mode: standalone)").matches&&
      <details className="ios-install"><summary>{t("Aggiungi alla schermata Home","Add to Home Screen")}</summary>
        <small>{t("In Safari tocca Condividi, poi Aggiungi alla schermata Home e Aggiungi.","In Safari tap Share, then Add to Home Screen and Add.")}</small></details>}
    {install&&<button className="home-install" onClick={install}><Download size={18}/>{t("Aggiungi alla schermata Home","Add to home screen")}</button>}
  </div>;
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
