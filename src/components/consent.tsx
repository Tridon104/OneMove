"use client";
import Link from "next/link";
import {ChartNoAxesColumn} from "lucide-react";
import {useEffect,useState,useSyncExternalStore} from "react";
import {labels,type Language} from "@/lib/language";
import {choice,consent,measure,visit} from "@/lib/metrics";

function subscribe(update:()=>void){
  window.addEventListener("cf-choice",update);
  window.addEventListener("storage",update);
  return ()=>{window.removeEventListener("cf-choice",update);window.removeEventListener("storage",update);};
}
const snapshot=()=>choice()?.enabled;
const adsEnabled=process.env.NEXT_PUBLIC_META_CONVERSIONS==="true";
const adsChoice=()=>choice()?.meta;
const server=()=>undefined;
export function Consent({language,settings=false,landing=false}:{language:Language;settings?:boolean;landing?:boolean}){
  const enabled=useSyncExternalStore(subscribe,snapshot,server);
  const t=labels(language);
  const meta=useSyncExternalStore(subscribe,adsChoice,server);
  const [optIn,setOptIn]=useState(false);
  const disclosure=t("Misurazione Meta facoltativa. Per attribuire le conversioni alle campagne, Meta riceve IP, browser, percorso della pagina, ora ed evento di gioco o registrazione. Revocabile nelle impostazioni.",
    "Optional Meta measurement. To attribute conversions to campaigns, Meta receives your IP, browser, page path, time and game or registration event. Withdraw in settings.");
  function choose(ok:boolean,allowMeta=false){
    consent(ok,adsEnabled&&allowMeta);
    window.dispatchEvent(new Event("cf-choice"));
  }
  useEffect(()=>{
    if(landing&&enabled){visit();measure("landing");}
  },[landing,enabled]);
  const title=t("Statistiche facoltative","Optional analytics");
  if(enabled!==undefined){
    if(!settings)return null;
    return <><button type="button" className="setting analytics-setting" role="switch"
      aria-checked={enabled} onClick={()=>choose(!enabled)}>
      <ChartNoAxesColumn size={21} aria-hidden="true"/>{title}<span className="switch"/>
    </button>
    {adsEnabled&&enabled&&<label className="meta-consent"><input type="checkbox" checked={!!meta} onChange={e=>choose(true,e.target.checked)}/>{disclosure}</label>}</>;
  }
  return <section className="cf-choice" aria-label={t("Preferenze privacy","Privacy choices")}>
    <strong>{title}</strong>
    <p>{t("Possiamo contare partite, provenienza dalle campagne e ritorni? Senza consenso usiamo solo i dati necessari al gioco.","May we count plays, campaign sources and return visits? Otherwise we only use data needed for the game.")} <Link prefetch={false} href="/?view=privacy" target="_blank" rel="noreferrer">Privacy</Link></p>
    {adsEnabled&&<label className="meta-consent"><input type="checkbox" checked={optIn} onChange={e=>setOptIn(e.target.checked)}/>{disclosure}</label>}
    <div>{[false,true].map(ok=><button type="button" key={String(ok)} onClick={()=>choose(ok,optIn)}>{ok?t("Accetta","Accept"):t("Rifiuta","Decline")}</button>)}</div>
  </section>;
}
