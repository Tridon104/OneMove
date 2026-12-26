"use client";
import Link from "next/link";
import {ChartNoAxesColumn} from "lucide-react";
import {useEffect,useSyncExternalStore} from "react";
import {labels,type Language} from "@/lib/language";
import {choice,consent,measure,visit} from "@/lib/metrics";

function subscribe(update:()=>void){
  window.addEventListener("cf-choice",update);
  window.addEventListener("storage",update);
  return ()=>{window.removeEventListener("cf-choice",update);window.removeEventListener("storage",update);};
}
const snapshot=()=>choice()?.enabled;
const server=()=>undefined;
export function Consent({language,settings=false,landing=false}:{language:Language;settings?:boolean;landing?:boolean}){
  const enabled=useSyncExternalStore(subscribe,snapshot,server);
  const t=labels(language);
  function choose(ok:boolean){
    consent(ok);
    window.dispatchEvent(new Event("cf-choice"));
  }
  useEffect(()=>{
    if(landing&&enabled){visit();measure("landing");}
  },[landing,enabled]);
  const title=t("Statistiche facoltative","Optional analytics");
  if(enabled!==undefined){
    if(!settings)return null;
    return <button type="button" className="setting analytics-setting" role="switch"
      aria-checked={enabled} onClick={()=>choose(!enabled)}>
      <ChartNoAxesColumn size={21} aria-hidden="true"/>{title}<span className="switch"/>
    </button>;
  }
  return <section className="cf-choice" aria-label={t("Preferenze privacy","Privacy choices")}>
    <strong>{title}</strong>
    <p>{t("Possiamo contare partite, provenienza dalle campagne e ritorni? Senza consenso usiamo solo i dati necessari al gioco.","May we count plays, campaign sources and return visits? Otherwise we only use data needed for the game.")} <Link prefetch={false} href="/?view=privacy" target="_blank" rel="noreferrer">Privacy</Link></p>
    <div>{[false,true].map(ok=><button type="button" key={String(ok)} onClick={()=>choose(ok)}>{ok?t("Accetta","Accept"):t("Rifiuta","Decline")}</button>)}</div>
  </section>;
}
