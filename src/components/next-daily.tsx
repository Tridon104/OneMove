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

export function NextDaily({date,streak,language,install,reminder}:{reminder?:()=>void;date:string;streak:number;language:Language;install?:(()=>void)|null}){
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
  const target=streak<3?3:(Math.floor(streak/7)+1)*7;
  return <div className="next-daily">
    <div><Icon name="flame"/><b>{streak} {streak===1?t("giorno","day"):t("giorni","days")}</b>
      <span>{t("Prossima","Next")} <Timer size={15}/><time dateTime={new Date(reset).toISOString()}>{seconds?time:t("Ora","Now")}</time></span>
    </div>
    <div className="streak-path" aria-hidden="true">
      {Array.from({length:7},(_,i)=><i key={i} className={i<(streak%7|| (streak?7:0))?"lit":""}/>)}
    </div>
    <small>{t("Domani","Tomorrow")} · +50 XP {t("nel forziere","in the chest")} · {target===3?t("Medaglia al giorno 3","Day 3 badge"):t("Salvaserie al giorno ","Freeze on day ")+target}</small>
    {reminder&&<button className="home-install" onClick={reminder}><Bell size={17}/>{t("Scegli un promemoria email","Choose an email reminder")}</button>}
    {install&&<button className="home-install" onClick={install}><Download size={18}/>{t("Aggiungi alla schermata Home","Add to home screen")}</button>}
  </div>;
}
