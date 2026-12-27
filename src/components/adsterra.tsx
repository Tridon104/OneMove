"use client";
import {useEffect,useRef,useState,useSyncExternalStore} from "react";
import {labels,type Language} from "@/lib/language";

const key="cf-adsterra-v1";
function subscribe(update:()=>void){
  window.addEventListener("storage",update);
  window.addEventListener(key,update);
  return ()=>{window.removeEventListener("storage",update);window.removeEventListener(key,update);};
}
function choice(){
  try{
    const value=JSON.parse(localStorage.getItem(key)??"null");
    if(typeof value?.ok==="boolean"&&typeof value.time==="number"&&value.time<=Date.now()&&Date.now()-value.time<180*86400000)return value.ok as boolean;
  }catch{}
  return null;
}
const tag=`<!doctype html><meta name="referrer" content="origin"><style>*{margin:0;border:0}body{overflow:hidden}</style>
<script>var atOptions={key:"e43718937e843a57e97114243b612e06",format:"iframe",height:50,width:320,params:{}};</script>
<script data-cfasync="false" src="https://bauval.org/22/e43718937e843a57e97114243b612e06"></script>`;
let served=false;
function Banner({title}:{title:string}){
  const node=useRef<HTMLElement>(null);
  const [visible,show]=useState(false);
  useEffect(()=>{
    const target=node.current;
    if(!target||served||!window.IntersectionObserver)return;
    const observer=new IntersectionObserver(entries=>{
      if(!target.isConnected||served||document.hidden||!choice()||window.innerWidth<320||!entries.some(e=>e.isIntersecting))return;
      served=true;
      observer.disconnect();
      show(true);
    });
    observer.observe(target);
    return ()=>observer.disconnect();
  },[]);
  if(served&&!visible)return null;
  return <section ref={node} className="cf-sponsor cf-display" aria-label={title}>
    <small>{title}</small>
    {visible&&<iframe title={title} width="320" height="50" referrerPolicy="origin"
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" srcDoc={tag}/>}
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
    }catch{fail(true);}
  }
  if(!settings&&allowed!==null)return allowed?<Banner title={t("Pubblicità","Advertisement")}/>:null;
  return <section className="cf-choice cf-ad-choice">
    <strong>{t("Banner facoltativo","Optional banner")}</strong>
    <p>{t("Consenti ad Adsterra di usare cookie, indirizzo IP e dati del browser per mostrare e misurare gli annunci? Puoi giocare anche se rifiuti. Modifica la scelta in Privacy e dati.","Allow Adsterra to use cookies, IP address and browser data to show and measure ads? You can play if you decline. Change your choice in Privacy and data.")} <a href="https://adsterra.com/privacy-policy/" target="_blank" rel="noreferrer">Adsterra Privacy</a></p>
    {settings&&<small>{t("Scelta salvata su questo dispositivo per 180 giorni.","Choice stored on this device for 180 days.")}</small>}
    <div>{[false,true].map(ok=><button key={String(ok)} aria-pressed={allowed===ok} onClick={()=>save(ok)}>{ok?t("Accetta","Accept"):t("Rifiuta","Decline")}</button>)}</div>
    {failed&&<small role="alert">{t("Impossibile salvare la scelta.","Could not save your choice.")}</small>}
  </section>;
}
