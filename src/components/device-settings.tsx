import {useEffect,useState} from "react";
import {Bell,ShieldCheck} from "lucide-react";
import {labels,type Language} from "@/lib/language";

interface Port {postMessage:(command:string)=>void;onmessage:((message:MessageEvent<string>)=>void)|null}
function port(){return typeof window==="undefined"?undefined:(window as Window&{ChessFiveSettings?:Port}).ChessFiveSettings}
export function useDailyReminder(date:string,done:boolean){
  useEffect(()=>{
    if(done&&date)port()?.postMessage("done:"+Math.floor(Date.parse(date)/86400000));
  },[date,done]);
}
export function DeviceSettings({language}:{language:Language}){
  const t=labels(language);
  const channel=port();
  const [values,set]=useState<string[]>([]);
  useEffect(()=>{
    if(!channel)return;
    channel.onmessage=({data})=>set(data.split(":"));
    const refresh=()=>channel.postMessage("get");
    refresh();
    window.addEventListener("focus",refresh);
    return ()=>{channel.onmessage=null;window.removeEventListener("focus",refresh)};
  },[channel]);
  if(!channel||!values.length)return null;
  const [status,hour,push,crash,allowed,joined,internal]=values;
  return <div>
    <div className="setting"><Bell/>{t("Promemoria Daily Five","Daily Five reminder")}</div>
    <small>{t("Solo se non hai finito la sfida, intorno all’orario scelto.","Only if you haven’t finished today’s challenge, around the selected time.")}</small>
    <div className="language-options" style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",width:"100%",marginBlock:10}}>
      {["0","9","18","20"].map(h=><button key={h} aria-pressed={hour===h} onClick={()=>channel.postMessage("hour:"+h)}>{h==="0"?"Off":h+":00"}</button>)}
    </div>
    <button className="setting" role="switch" aria-checked={push==="true"} onClick={()=>channel.postMessage(push==="true"?"push:off":"push:on")}>
      <Bell/>{t("Notifiche di Pico","Pico notifications")}<span className="switch"/></button>
    <small>{t("Inviti ad allenarti tramite Firebase. Puoi disattivarli qui.","Practice invites via Firebase. Turn them off here anytime.")}</small>
    {push==="true"&&joined!=="true"&&<p role="status">{t("Iscrizione in attesa di connessione.","Subscription waiting for connectivity.")}</p>}
    <button className="setting" role="switch" aria-checked={crash==="true"} onClick={()=>channel.postMessage(crash==="true"?"crash:off":"crash:on")}>
      <ShieldCheck/>{t("Diagnostica facoltativa","Optional diagnostics")}<span className="switch"/></button>
    <small>{t("Condividi con Firebase Crashlytics i dati tecnici sugli arresti dell’app per aiutarci a correggerli.","Share technical crash reports with Firebase Crashlytics to help us fix app issues.")}</small>
    {internal==="true"&&<details style={{marginBlock:12}}>
      <summary>{t("Verifiche della versione di test","Internal build checks")}</summary>
      <button className="plain-btn" disabled={allowed!=="true"||(hour==="0"&&push!=="true")} onClick={()=>channel.postMessage("preview")}>
        {t("Prova notifica locale","Try local notification")}</button>
      <button className="plain-btn" disabled={crash!=="true"} onClick={()=>channel.postMessage("diagnostic")}>
        {t("Invia test non fatale a Crashlytics","Send non-fatal test to Crashlytics")}</button>
      <button className="plain-btn" onClick={()=>channel.postMessage("analytics")}>
        {t("Prova evento Analytics","Test Analytics event")}</button>
    </details>}
    <div role="status">{status==="preview"?t("Notifica di prova creata.","Test notification posted."):
      status==="analytics"?t("Evento chessfive_test registrato sul dispositivo. Verifica Analytics in tempo reale.","chessfive_test logged on device. Check Analytics Realtime."):
      status==="unavailable"?t("Test non eseguito. Servono il consenso alle statistiche e Firebase attivo.","Test skipped. Analytics consent and Firebase are required."):
      status==="recorded"?t("Test registrato. Riapri l’app e verifica la console Firebase.","Test recorded. Reopen the app and check Firebase."):status==="denied"||allowed==="false"&&(hour!=="0"||push==="true")?t("Consenti le notifiche nelle impostazioni Android di ChessFive.","Allow notifications in ChessFive’s Android settings."):status==="error"?t("Servizio non disponibile.","Service unavailable."):""}</div>
  </div>;
}
