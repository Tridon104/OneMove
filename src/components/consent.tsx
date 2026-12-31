"use client";
import {hasPlayStats} from "@/lib/play-acquisition";
import {isPlayApp} from "@/lib/play-app";
import Link from "next/link";
import {ChartNoAxesColumn,RectangleHorizontal} from "lucide-react";
import {useEffect,useState,useSyncExternalStore} from "react";
import {labels,type Language} from "@/lib/language";
import {choice,consent,measure,visit} from "@/lib/metrics";
import {adsterraEnabled as webDisplay} from "@/lib/advertising";
import {saveDisplayChoice,useDisplayChoice} from "./adsterra";

function subscribe(update:()=>void){
  window.addEventListener("cf-choice",update);
  window.addEventListener("storage",update);
  return ()=>{window.removeEventListener("cf-choice",update);window.removeEventListener("storage",update);};
}
const snapshot=()=>choice()?.enabled;
const metaEnabled=process.env.NEXT_PUBLIC_META_CONVERSIONS==="true";
const metaChoice=()=>choice()?.meta;
const server=()=>undefined;
function analytics(ok:boolean,allowMeta=false){
  consent(ok,metaEnabled&&allowMeta);
  window.dispatchEvent(new Event("cf-choice"));
}

export function Consent({language,settings=false,privacy=false,landing=false}:{language:Language;settings?:boolean;privacy?:boolean;landing?:boolean}){
  const enabled=useSyncExternalStore(subscribe,snapshot,server);
  const meta=useSyncExternalStore(subscribe,metaChoice,server);
  const display=useDisplayChoice();
  const adsterraEnabled=webDisplay&&!isPlayApp();
  const t=labels(language);
  const [draft,edit]=useState<{stats:boolean;ads:boolean;meta:boolean}|null>(null);
  const [failed,fail]=useState(false);
  const disclosure=t("Per misurare le campagne, Meta riceve IP, browser, percorso della pagina, ora ed evento di gioco, registrazione o acquisto con importo e riferimento pseudonimo.",
    "To measure campaigns, Meta receives your IP, browser, page path, time and game, sign-up or purchase event with amount and pseudonymous reference.");
  const title=t("Statistiche facoltative","Optional analytics");
  const adTitle=t("Banner pubblicitari","Ad banners");
  const error=failed&&<small role="alert">{t("Impossibile salvare la scelta.","Could not save your choice.")}</small>;
  function choose(stats:boolean,ads:boolean,allowMeta:boolean){
    analytics(stats,allowMeta);
    fail(choice()?.enabled!==stats||(adsterraEnabled&&!saveDisplayChoice(ads)));
    edit(null);
  }
  useEffect(()=>{
    if(landing&&enabled){visit();measure("landing");}
  },[landing,enabled]);
  // Older analytics opt-ins never grant ad permission. Keep prior refusals quiet.
  if(enabled!==undefined&&(!adsterraEnabled||display!==null||!enabled)){
    if(!settings)return null;
    return <><button type="button" className="setting analytics-setting" role="switch"
      aria-checked={enabled} onClick={()=>analytics(!enabled)}>
      <ChartNoAxesColumn size={21} aria-hidden="true"/>{hasPlayStats()?t("Statistiche Firebase","Firebase analytics"):title}<span className="switch"/>
    </button>
    {metaEnabled&&enabled&&<label className="meta-consent"><input type="checkbox" checked={!!meta} onChange={e=>analytics(true,e.target.checked)}/>{disclosure}</label>}
    {privacy&&adsterraEnabled&&<button type="button" className="setting ad-setting" role="switch"
      aria-checked={!!display} onClick={()=>fail(!saveDisplayChoice(!display))}>
      <RectangleHorizontal size={21} aria-hidden="true"/>{adTitle}<span className="switch"/>
    </button>}
    {error}</>;
  }
  const heading=t("Le tue scelte sulla privacy","Your privacy choices");
  return <section className="cf-choice" aria-label={heading}>
    {landing&&!draft?<p>{t("Consenti statistiche su partite e acquisti?","Optional play and purchase analytics.")}{adsterraEnabled&&t(" Banner Adsterra con cookie, dati locali e IP."," Adsterra banners use cookies, local data and IP.")}{metaEnabled&&t(" Meta usa IP ed eventi di gioco e acquisto."," Meta measures play and purchases using your IP.")} {t("Puoi giocare anche se rifiuti.","Play even if you decline.")} <Link prefetch={false} href="/?view=privacy" target="_blank" rel="noreferrer">Privacy</Link></p>:<>
    <strong>{heading}</strong>
    <p>{isPlayApp()?t("Con il tuo consenso contiamo le partite e quante volte torni a giocare.","With your permission we count games and return visits."):t("Con il tuo consenso misuriamo partite, ritorni e banner visibili e colleghiamo gli acquisti alla campagna.","With your permission we measure plays, visits and visible banners and link purchases to campaigns.")}
      {adsterraEnabled&&t(" Per mostrare e misurare i banner fuori dalle partite, lo script Adsterra può accedere ai dati locali del browser e usare cookie e indirizzo IP."," To show and measure banners outside gameplay, the Adsterra script can access local browser data and use cookies and your IP address.")}
      {metaEnabled&&" "+disclosure}</p>
    <p>{t("Puoi giocare anche se rifiuti e cambiare scelta in Privacy e dati.","You can play if you decline and change your choices in Privacy & data.")} <Link prefetch={false} href="/?view=privacy" target="_blank" rel="noreferrer">Privacy</Link></p>
    </>}
    {draft&&<fieldset>
      <label className="meta-consent"><input type="checkbox" checked={draft.stats} onChange={e=>edit({...draft,stats:e.target.checked,meta:e.target.checked&&draft.meta})}/>{title}</label>
      {adsterraEnabled&&<label className="meta-consent"><input type="checkbox" checked={draft.ads} onChange={e=>edit({...draft,ads:e.target.checked})}/>{adTitle} · Adsterra</label>}
      {metaEnabled&&<label className="meta-consent"><input type="checkbox" disabled={!draft.stats} checked={draft.meta} onChange={e=>edit({...draft,meta:e.target.checked})}/>{t("Campagne Meta (richiede statistiche)","Meta campaigns (requires analytics)")}</label>}
    </fieldset>}
    <div>
      <button type="button" onClick={()=>choose(false,false,false)}>{t("Rifiuta tutto","Decline all")}</button>
      <button type="button" onClick={()=>choose(true,true,true)}>{t("Accetta tutto","Accept all")}</button>
    </div>
    {(adsterraEnabled||metaEnabled)&&<button type="button" className="cf-choose" onClick={()=>draft?choose(draft.stats,draft.ads,draft.meta):edit({stats:!!enabled,ads:!!display,meta:!!meta})}>
      {draft?t("Salva scelte","Save choices"):t("Personalizza","Customize")}
    </button>}
    {error}
  </section>;
}
