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
function insertDisplayTag(host:HTMLDivElement,onError:()=>void){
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
  loader.onerror=onError;
  loader.src="https://bauval.org/22/e43718937e843a57e97114243b612e06";
  host.append(options,loader);
}

// A page-level flag is only for withdrawal. A banner belongs to one Home
// visit, not to the lifetime of the app (there is no reload between screens).
let scriptStarted=false;
function rememberScript(){
  if(scriptStarted)return;
  scriptStarted=true;
  window.addEventListener("storage",event=>{
    if((!event.key||event.key===key)&&!choice())location.reload();
  });
}

function Banner({title,paused}:{title:string;paused:boolean}){
  const node=useRef<HTMLDivElement>(null);
  const started=useRef(false);
  const [failed,fail]=useState(false);
  useEffect(()=>{
    const target=node.current;
    if(!target||paused||started.current||window.top!==window||!window.IntersectionObserver)return;
    const load=()=>{
      if(started.current||!target.isConnected||target.closest("[inert]")||
        document.hidden||!navigator.onLine||location.hash||!choice())return;
      const rect=target.getBoundingClientRect();
      if(rect.width!==320||rect.left<0||rect.right>document.documentElement.clientWidth||
        rect.bottom<=0||rect.top>=window.innerHeight)return;
      started.current=true;
      rememberScript();
      observer.disconnect();
      insertDisplayTag(target,()=>fail(true));
    };
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting))load();
    });
    observer.observe(target);
    document.addEventListener("visibilitychange",load);
    window.addEventListener("online",load);
    window.addEventListener("resize",load);
    return ()=>{
      document.removeEventListener("visibilitychange",load);
      window.removeEventListener("online",load);
      window.removeEventListener("resize",load);
      observer.disconnect();
      // React removes the whole slot on navigation. Keep an existing creative
      // intact across dialogs and temporary connection failures.
    };
  },[paused]);
  if(failed)return null;
  return <section className="cf-sponsor cf-display" aria-label={title} inert={paused}
      style={{visibility:paused?"hidden":"visible"}}>
    <small>{title}</small>
    <div className="cf-display-slot" ref={node}/>
  </section>;
}
export function useDisplayChoice(){
  return useSyncExternalStore(subscribe,choice,()=>null);
}
export function saveDisplayChoice(ok:boolean){
  try{
    localStorage.setItem(key,JSON.stringify({ok,time:Date.now()}));
    window.dispatchEvent(new Event(key));
    // Removing a script element cannot undo code that has already run.
    if(!ok&&scriptStarted)location.reload();
    return true;
  }catch{return false;}
}
export function Adsterra({language,paused}:{language:Language;paused:boolean}){
  const t=labels(language);
  return useDisplayChoice()===true?<Banner paused={paused} title={t("Pubblicità","Advertisement")}/>:null;
}
