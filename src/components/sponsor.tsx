"use client";
import {mobilePort} from "@/lib/mobile-ads";
import {isPlayApp} from "@/lib/play-app";
import {type ReactNode,createContext,useContext,useEffect,useRef,useState} from "react";
import Script from "next/script";
import {Adsterra,type Slot} from "./adsterra";
import {adsterraEnabled,consentScript,permitsAd,placement,type ConsentSignal} from "@/lib/advertising";
import {labels,type Language} from "@/lib/language";

type AdWindow=Window & {
  __tcfapi?:(command:string,version:number,callback:(data:ConsentSignal,ok:boolean)=>void,id?:number)=>void;
  googlefc?:{showRevocationMessage?:()=>void};
  adsbygoogle?:{push:(options:object)=>void;requestNonPersonalizedAds?:number};
};
let requested=false;

function GoogleConsent(){
  return consentScript?<Script src={consentScript} referrerPolicy="origin" strategy="afterInteractive"/>:null;
}

// One active surface per view. A modal with its own placement replaces the
// underlying banner. Utility dialogs only pause it, preserving the creative.
export const SponsorContext=createContext<{language:Language;paused:boolean;surface:Slot|"chapters"}|null>(null);

export const AppBanner=createContext<((slot:string,paused:boolean)=>ReactNode)|null>(null);

function AndroidBanner({slot,paused}:{slot:Slot;paused:boolean}){
  const renderBanner=useContext(AppBanner);
  useEffect(()=>{
    if(paused)return;
    const port=mobilePort();
    port?.postMessage("banner:"+slot);
    return ()=>port?.postMessage("banner:");
  },[slot,paused]);
  return renderBanner?.(slot,paused)??null;
}

export function Sponsor({slot,paused=false}:{slot:Slot;paused?:boolean}){
  const state=useContext(SponsorContext);
  const surface=slot==="lesson"||slot==="learn"?"chapters":slot;
  if(!state||state.surface!==surface)return null;
  const {language}=state;
  const hidden=paused||state.paused;
  if(isPlayApp())return ["archive","learn","cup"].includes(slot)?null:<AndroidBanner slot={slot} paused={hidden}/>;
  return <>
    {adsterraEnabled&&<Adsterra language={language} paused={hidden} slot={slot}/>}
    {slot==="home"&&!hidden&&<><GoogleConsent/>{placement&&<HomeAd language={language}/>}</>}
  </>;
}

function HomeAd({language}:{language:Language}){
  const [allowed,allow]=useState(false);
  const [failed,fail]=useState(false);
  const slot=useRef<HTMLModElement>(null);
  const consent=useRef(false);
  const t=labels(language);
  useEffect(()=>{
    if(!placement||requested)return;
    const w=window as AdWindow;
    let active=true,id:number|undefined,tries=0;
    let timer:number|undefined;
    function listen(){
      if(!active)return;
      if(!w.__tcfapi||!w.googlefc?.showRevocationMessage){
        if(++tries<40)timer=window.setTimeout(listen,250);
        return;
      }
      w.__tcfapi("addEventListener",2,(data,ok)=>{
        id=data?.listenerId;
        if(!active){
          if(id!=null)w.__tcfapi?.("removeEventListener",2,()=>{},id);
          return;
        }
        const granted=ok&&permitsAd(data);
        consent.current=granted;
        allow(granted);
        if(!granted&&requested)fail(true);
      });
    }
    listen();
    return ()=>{
      active=false;clearTimeout(timer);
      if(id!=null)w.__tcfapi?.("removeEventListener",2,()=>{},id);
    };
  },[]);
  useEffect(()=>{
    const node=slot.current;
    const config=placement;
    if(!allowed||failed||!config||!node||requested)return;
    let active=true;
    const observer=new IntersectionObserver(entries=>{
      if(!active||!consent.current||requested||!entries.some(e=>e.isIntersecting)||document.hidden||!node.clientWidth)return;
      observer.disconnect();
      requested=true;
      const script=document.createElement("script");
      script.async=true;
      script.crossOrigin="anonymous";
      script.referrerPolicy="origin";
      script.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+config.client;
      script.onerror=()=>{if(active)fail(true);};
      script.onload=()=>{
        if(!active||!consent.current||!node.isConnected)return;
        if(document.hidden){fail(true);return;}
        try{
          const w=window as AdWindow;
          const ads=w.adsbygoogle??(w.adsbygoogle=[] as object[]);
          (ads as NonNullable<AdWindow["adsbygoogle"]>).requestNonPersonalizedAds=1;
          ads.push({});
        }catch{fail(true);}
      };
      document.head.appendChild(script);
    });
    observer.observe(node);
    return ()=>{active=false;observer.disconnect();};
  },[allowed,failed]);
  if(!allowed||failed||!placement)return null;
  return <section className="cf-sponsor" aria-label={t("Pubblicità","Advertisement")}>
    <small>{t("Pubblicità","Advertisement")}</small>
    {/* Responsive width and explicit height keep the banner in the layout at all breakpoints. */}
    <ins className="adsbygoogle" ref={slot} style={{display:"block",width:"100%",height:100}}
      data-ad-client={placement.client} data-ad-slot={placement.slot}/>
  </section>;
}

export function AdChoices({language}:{language:Language}){
  const [unavailable,show]=useState(false);
  const t=labels(language);
  if(!consentScript||isPlayApp())return null;
  return <>
    <GoogleConsent/>
    <p>{t("Google gestisce le preferenze per gli annunci. Puoi rifiutare o cambiare la tua scelta senza perdere l’accesso al gioco.",
      "Google manages ad preferences. You can decline or change your choice and keep playing.")}</p>
    <p>{t("Con il consenso pubblicitario, Google (AdSense e Ad Manager) può usare cookie e dati del dispositivo per erogare e misurare annunci. Le preferenze pubblicitarie sono separate dalle statistiche del gioco.",
      "With advertising consent, Google (AdSense and Ad Manager) may use cookies and device data to deliver and measure ads. Advertising choices are separate from game analytics.")} <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">Google Privacy</a></p>
    <button className="plain-btn" onClick={()=>{
      const cmp=(window as AdWindow).googlefc;
      if(cmp?.showRevocationMessage){show(false);cmp.showRevocationMessage();}else show(true);
    }}>{t("Gestisci consenso pubblicitario","Manage ad consent")}</button>
    {unavailable&&<p role="status">{t("Gestione non disponibile. Ricarica la pagina per riprovare.","Preferences unavailable. Reload the page to try again.")}</p>}
  </>;
}
