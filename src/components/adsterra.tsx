"use client";
import {useEffect,useRef,useState,useSyncExternalStore} from "react";
import {unitFor,type Slot} from "@/lib/economics";
import {measure} from "@/lib/metrics";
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
const units={
  strip:{key:"e43718937e843a57e97114243b612e06",width:320,height:50},
  rectangle:{key:"2bf3431e99af1eead567a65018e74044",width:300,height:250}
};
export type {Slot} from "@/lib/economics";
// Both publisher scripts read the same global atOptions. Run one loader at
// a time when changing views while a previous tag is still loading.
// The vendor creates the creative iframe. The tag itself runs in the document.
let queue=Promise.resolve();
function insertDisplayTag(host:HTMLDivElement,unit:typeof units[keyof typeof units]){
  return new Promise<void>((resolve,reject)=>{
    const options=document.createElement("script");
    options.textContent="atOptions = "+JSON.stringify({...unit,format:"iframe",params:{}})+";";
    const loader=document.createElement("script");
    loader.setAttribute("data-cfasync","false");
    loader.onload=()=>resolve();
    loader.onerror=()=>reject(Error("Banner unavailable"));
    loader.src="https://bauval.org/22/"+unit.key;
    host.append(options,loader);
  });
}

// A page-level flag is only for withdrawal. A banner belongs to one view
// visit, not to the lifetime of the app (there is no reload between screens).
let scriptStarted=false;
function rememberScript(){
  if(scriptStarted)return;
  scriptStarted=true;
  window.addEventListener("storage",event=>{
    if((!event.key||event.key===key)&&!choice())location.reload();
  });
}

function Banner({title,paused,slot}:{title:string;paused:boolean;slot:Slot}){
  const unit=units[unitFor(slot)];
  const node=useRef<HTMLDivElement>(null);
  const started=useRef(false);
  const [failed,fail]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const counted=useRef(false);
  // A loaded container in view is a proxy, never proof of a paid impression.
  useEffect(()=>{
    const target=node.current;
    if(!target||!loaded||paused||counted.current)return;
    let timer:number|undefined,inView=false;
    const update=()=>{
      clearTimeout(timer);
      if(inView&&!document.hidden&&!counted.current)timer=window.setTimeout(()=>{
        if(target.isConnected&&!target.closest("[inert]")&&choice()){
          counted.current=true;
          measure("ad_"+slot,false,true);
        }
      },1000);
    };
    const observer=new IntersectionObserver(([entry])=>{inView=entry.intersectionRatio>=0.5;update();},{threshold:0.5});
    observer.observe(target);
    document.addEventListener("visibilitychange",update);
    return ()=>{clearTimeout(timer);observer.disconnect();document.removeEventListener("visibilitychange",update);};
  },[slot,loaded,paused]);
  useEffect(()=>{
    const target=node.current;
    if(!target||paused||started.current||window.top!==window||!window.IntersectionObserver)return;
    let observing=true,queued=false;
    const visible=()=>{
      if(!observing||started.current||!target.isConnected||target.closest("[inert]")||
        document.hidden||!navigator.onLine||location.hash||!choice())return false;
      const rect=target.getBoundingClientRect();
      return rect.width===unit.width&&rect.left>=-0.5&&rect.right<=document.documentElement.clientWidth+0.5&&
        rect.bottom>0&&rect.top<window.innerHeight;
    };
    const load=()=>{
      if(queued||!visible())return;
      queued=true;
      queue=queue.then(()=>{
        queued=false;
        if(!visible())return;
        started.current=true;
        rememberScript();
        observer.disconnect();
        return insertDisplayTag(target,unit).then(()=>setLoaded(true));
      }).catch(()=>fail(true));
    };
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting))load();
    });
    observer.observe(target);
    document.addEventListener("visibilitychange",load);
    window.addEventListener("online",load);
    window.addEventListener("resize",load);
    return ()=>{
      observing=false;
      document.removeEventListener("visibilitychange",load);
      window.removeEventListener("online",load);
      window.removeEventListener("resize",load);
      observer.disconnect();
      // React removes the whole slot on navigation. Keep an existing creative
      // intact across dialogs and temporary connection failures.
    };
  },[paused,unit]);
  if(failed)return null;
  return <div role="region" className="cf-sponsor cf-display" data-slot={slot} data-format={unitFor(slot)} aria-label={title} inert={paused}
      style={{visibility:paused?"hidden":"visible"}}>
    <small>{title}</small>
    <div className="cf-display-slot" ref={node} style={{width:unit.width,minHeight:unit.height,
      marginInline:"calc(50% - "+unit.width/2+"px)"}}/>
  </div>;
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
export function Adsterra({language,paused,slot}:{language:Language;paused:boolean;slot:Slot}){
  const t=labels(language);
  return useDisplayChoice()===true?<Banner slot={slot} paused={paused} title={t("Pubblicità","Advertisement")}/>:null;
}
