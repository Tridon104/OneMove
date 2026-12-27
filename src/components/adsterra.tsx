"use client";
import {useEffect,useRef,useState,useSyncExternalStore} from "react";
import {labels,type Language} from "@/lib/language";

// Do not carry consent for the old sandboxed placement over to a direct page script.
const key="cf-adsterra-v2";
const legacyKey="cf-adsterra-v1";
function subscribe(update:()=>void){
  window.addEventListener("storage",update);
  window.addEventListener(key,update);
  return ()=>{window.removeEventListener("storage",update);window.removeEventListener(key,update);};
}
function choice(){
  try{
    const direct=localStorage.getItem(key);
    const value=JSON.parse(direct??localStorage.getItem(legacyKey)??"null");
    if(!direct&&value?.ok!==false)return null;
    if(typeof value?.ok==="boolean"&&typeof value.time==="number"&&value.time<=Date.now()&&Date.now()-value.time<180*86400000)return value.ok as boolean;
  }catch{}
  return null;
}
// Keep the publisher snippet in the top-level document. "iframe" is the
// vendor's creative format. Never put the publisher tag itself inside a frame.
function insertDisplayTag(host:HTMLDivElement){
  const options=document.createElement("script");
  options.textContent=`atOptions = {
    'key' : 'e43718937e843a57e97114243b612e06',
    'format' : 'iframe',
    'height' : 50,
    'width' : 320,
    'params' : {}
  };`;
  const loader=document.createElement("script");
  loader.setAttribute("data-cfasync","false");
  loader.src="https://bauval.org/22/e43718937e843a57e97114243b612e06";
  host.append(options,loader);
}

let served=false;
function Banner({title}:{title:string}){
  const node=useRef<HTMLDivElement>(null);
  const [alreadyServed]=useState(()=>served);
  useEffect(()=>{
    const target=node.current;
    if(!target||served||window.top!==window||!window.IntersectionObserver)return;
    const load=()=>{
      if(served||!target.isConnected||document.hidden||location.hash||!choice())return;
      const rect=target.getBoundingClientRect();
      if(rect.width!==320||rect.left<0||rect.right>document.documentElement.clientWidth||
        rect.bottom<=0||rect.top>=window.innerHeight)return;
      served=true;
      observer.disconnect();
      insertDisplayTag(target);
    };
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting))load();
    });
    observer.observe(target);
    document.addEventListener("visibilitychange",load);
    return ()=>{
      document.removeEventListener("visibilitychange",load);
      observer.disconnect();
      target.replaceChildren();
    };
  },[]);
  if(alreadyServed)return null;
  return <section className="cf-sponsor cf-display" aria-label={title}>
    <small>{title}</small>
    <div className="cf-display-slot" ref={node}/>
  </section>;
}
export function Adsterra({language,settings=false}:{language:Language;settings?:boolean}){
  const t=labels(language);
  const allowed=useSyncExternalStore(subscribe,choice,()=>null);
  const [failed,fail]=useState(false);
  function save(ok:boolean){
    try{
      localStorage.setItem(key,JSON.stringify({ok,time:new Date().getTime()}));
      window.dispatchEvent(new Event(key));
      fail(false);
      // A script that has already run cannot be unloaded just by removing the tag.
      if(!ok&&served)location.reload();
    }catch{fail(true);}
  }
  if(!settings&&allowed!==null)return allowed?<Banner title={t("Pubblicità","Advertisement")}/>:null;
  return <section className="cf-choice cf-ad-choice">
    <strong>{t("Banner facoltativo","Optional banner")}</strong>
    <p>{t("Consenti di caricare lo script di Adsterra in questa pagina? Può accedere ai dati locali del browser e usare cookie e indirizzo IP per mostrare e misurare gli annunci. Puoi giocare anche se rifiuti. Modifica la scelta in Privacy e dati.","Allow the Adsterra script on this page? It can access local browser data and use cookies and your IP address to show and measure ads. You can play if you decline. Change your choice in Privacy and data.")} <a href="https://adsterra.com/privacy-policy/" target="_blank" rel="noreferrer">Adsterra Privacy</a></p>
    {settings&&<small>{t("Scelta salvata su questo dispositivo per 180 giorni.","Choice stored on this device for 180 days.")}</small>}
    <div>{[false,true].map(ok=><button key={String(ok)} aria-pressed={allowed===ok} onClick={()=>save(ok)}>{ok?t("Accetta","Accept"):t("Rifiuta","Decline")}</button>)}</div>
    {failed&&<small role="alert">{t("Impossibile salvare la scelta.","Could not save your choice.")}</small>}
  </section>;
}
