"use client";
import {isLocalPlay} from "@/lib/play-app";
import {useEffect,useState} from "react";
import {labels,type Language} from "@/lib/language";
type Config={healthy:boolean;release:string;reports:boolean;notice?:string;privacy?:string;support?:string;response?:string;operator?:string;minimum?:string;law?:string;provider?:string};
let pending:Promise<Config>|undefined;
export function useStatus(){
  const [status,set]=useState<Config>();
  useEffect(()=>{
    if(isLocalPlay())return;
    let stopped=false;
    const update=()=>{
      pending??=fetch("/api/status",{credentials:"omit",cache:"no-store",signal:AbortSignal.timeout(6000)}).then(r=>r.json()).finally(()=>{pending=undefined;});
      pending.then(data=>{if(!stopped)set(data);}).catch(()=>{if(!stopped)set({healthy:false,release:"",reports:false});});
    };
    update();window.addEventListener("online",update);
    return ()=>{stopped=true;window.removeEventListener("online",update);};
  },[]);
  return status;
}
export function Notice({language}:{language:Language}){
  const status=useStatus();
  const t=labels(language);
  if(!status||status.healthy&&!status.notice)return null;
  return <p className="cf-account" role="status">{status.notice||t("Servizi online non raggiungibili. Puoi continuare sul dispositivo.","Online services unreachable. You can continue on this device.")}</p>;
}
export function Report({language,type,context,available}:{language:Language;type:"bug"|"puzzle"|"name";context:string;available?:boolean}){
  const t=labels(language);
  const [state,set]=useState("");
  const [note,setNote]=useState("");
  const title=type==="bug"?t("Segnala un problema","Report a bug"):type==="name"?t("Segnala nome","Report name"):t("Segnala quesito","Report puzzle");
  if(!available)return null;
  async function submit(){
    set("busy");
    try{
      const r=await fetch("/api/report",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type,note,context}),credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(8000)});
      if(!r.ok)throw Error();
      set("ok");
    }catch{set("error");}
  }
  return <details className="cf-report">
    <summary>{title}</summary>
    {state==="ok"?<p role="status">{t("Segnalazione inviata.","Report submitted.")}</p>:
    <form className="cf-account" onSubmit={e=>{e.preventDefault();void submit();}}>
      <small>{context}</small>
      <label>{t("Cosa è successo? Evita dati personali.","What went wrong? Leave out personal data.")}
        <textarea required minLength={3} maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/>
      </label>
      <button className="plain-btn" disabled={state==="busy"||note.trim().length<3}>{t("Invia","Send")}</button>
      {state==="error"&&<p role="alert">{t("Invio non riuscito. Riprova più tardi.","Could not send. Please retry later.")}</p>}
    </form>}
  </details>;
}
export function PuzzleReport({language,context}:{language:Language;context:string}){
  const status=useStatus();
  if(isLocalPlay())return <a className="plain-btn" href={"mailto:info@chessfive.com?subject=ChessFive%20Puzzle&body="+encodeURIComponent(context+"\n")}>
    {labels(language)("Segnala il puzzle via email","Report puzzle by email")}</a>;
  return <Report type="puzzle" language={language} context={context} available={status?.reports}/>;
}
