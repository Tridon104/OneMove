"use client";
import {useEffect,useState} from "react";
import {defaultProgress,loadProgress,saveProgress,subscribeProgress,type Progress} from "@/lib/progress";
import {labels} from "@/lib/language";
import {measure} from "@/lib/metrics";

type Identity={enabled:boolean;minimum?:string;reminders:boolean;id?:string;email?:string;reminder?:number;zone?:string;revision:number;progress?:unknown;code?:string};
const endpoint="/api/cup/account";
const ownerKey="cf_owner";
export function clearLocalSync(){
  for(const key of [ownerKey,"cf_revision","cf_synced"])try{localStorage.removeItem(key);}catch{/* restricted storage */}
}
let active=false;
const call=async(body?:object)=>{
  const response=await fetch(endpoint,{cache:"no-store",signal:AbortSignal.timeout(20000),...(body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})});
  if(!response.ok)throw Error(String(response.status));
  return response.json();
};

export function useCloud(){
  const [user,set]=useState<Identity>();
  const [offline,setOffline]=useState(false);
  const [mismatch,setMismatch]=useState(false);
  useEffect(()=>{
    let stop=false,timer=0;
    async function refresh(){
      if(stop)return;
      if(active){schedule();return;}
      active=true;
      try{
        const data:Identity=await call();
        if(stop)return;
        set(data);
        if(data.id){
          const {portable,mergeProgress}=await import("@/lib/sync");
          const owner=localStorage.getItem(ownerKey);
          if(stop)return;
          setMismatch(!!owner&&owner!==data.id);
          if(owner&&owner!==data.id)return;
          localStorage.setItem(ownerKey,data.id);
          const local=loadProgress();
          const remote=data.progress?portable(data.progress):undefined;
          const previous=localStorage.getItem("cf_revision");
          const clean=JSON.stringify(portable(local))===localStorage.getItem("cf_synced");
          const merged=!remote||previous===String(data.revision)?local:clean?{...local,...remote}:mergeProgress(local,remote);
          const run=merged.resume?.run;
          if(run?.mode==="daily"&&merged.daily[run.date]?.marks.length>run.index)delete merged.resume;
          if(data.code!=null&&data.code!==merged.club){merged.club=data.code;merged.clubName=undefined;}
          const serialized=JSON.stringify(portable(merged));
          if(serialized!==JSON.stringify(portable(loadProgress()))||merged.club!==loadProgress().club)saveProgress(merged);
          if(serialized!==JSON.stringify(remote)){
            const updated=await call({action:"sync",id:data.id,revision:data.revision,progress:JSON.parse(serialized)});
            if(localStorage.getItem(ownerKey)===data.id)localStorage.setItem("cf_revision",String(updated.revision));
          }else localStorage.setItem("cf_revision",String(data.revision));
          if(localStorage.getItem(ownerKey)===data.id)localStorage.setItem("cf_synced",serialized);
        }
        setOffline(!data.id&&hasOwner());
      }catch(error){if(!stop){setOffline(true);if(String(error).includes("409"))schedule();}}
      finally{active=false;}
    }
    const schedule=()=>{clearTimeout(timer);timer=window.setTimeout(()=>void refresh(),900);};
    const hasOwner=()=>{try{return !!localStorage.getItem(ownerKey);}catch{return false;}};
    const unsubscribe=subscribeProgress(()=>{if(hasOwner())schedule();});
    window.addEventListener("focus",schedule);window.addEventListener("online",schedule);
    window.addEventListener("cf-refresh",schedule);
    const interval=setInterval(()=>{if(!document.hidden&&hasOwner())schedule();},60000);
    void refresh();
    return ()=>{stop=true;clearTimeout(timer);clearInterval(interval);unsubscribe();window.removeEventListener("focus",schedule);window.removeEventListener("online",schedule);window.removeEventListener("cf-refresh",schedule);};
  },[]);
  return {user,offline,mismatch};
}

export type CloudState=ReturnType<typeof useCloud>;
export function Account({progress,cloud,compact=false}:{progress:Progress;cloud:CloudState;compact?:boolean}){
  const t=labels(progress.language);
  const {user,offline}=cloud;
  const [email,setEmail]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [confirm,setConfirm]=useState(false);
  const link=typeof window!=="undefined"&&/^#(login|unsubscribe)=([0-9a-f]{64})$/.exec(location.hash);
  async function submit(action:string,hour?:number|null){
    setBusy(true);setMessage("");
    try{
      if(action==="disconnect"){
        await call({action:"logout",id:user?.id});
        location.replace("/?view=settings");return;
      }
      if(action==="logout"){
        const {portable}=await import("@/lib/sync");
        const remote=await call();
        if(remote.id!==user?.id||active||String(remote.revision)!==localStorage.getItem("cf_revision"))throw Error();
        const progress=portable(loadProgress());
        if(JSON.stringify(progress)!==JSON.stringify(remote.progress))await call({action:"sync",id:remote.id,revision:remote.revision,progress});
      }
      const payload=await call({action,club:action==="verify"?progress.club:undefined,id:user?.id,email:email.trim(),language:progress.language,hour,
        zone:Intl.DateTimeFormat().resolvedOptions().timeZone,key:link?link[2]:undefined});
      if(action==="request")setMessage(t("Controlla la posta. Apri il link in questo browser entro 15 minuti.","Check your email. Open the link in this browser within 15 minutes."));
      if(action==="verify"||action==="unsubscribe"){
        history.replaceState(history.state,"",location.pathname+location.search);
        if(payload.created)measure("account");
        setMessage(action==="verify"?t("Accesso riuscito.","Signed in."):t("Promemoria disattivati.","Reminders off."));
      }
      if(action==="logout"||action==="delete"){
        clearLocalSync();
        saveProgress({...defaultProgress(),language:progress.language,languageChosen:true,analytics:progress.analytics});
        location.replace("/");return;
      }
      if(action==="reminder"){
        if(hour)measure("reminder");
        setMessage(t("Preferenza aggiornata.","Preference saved."));
      }
      window.dispatchEvent(new Event("cf-refresh"));
    }catch(error){
      setMessage(String(error).includes("429")?t("Troppi tentativi. Attendi 15 minuti.","Too many attempts. Wait 15 minutes."):
        action==="verify"?t("Link scaduto o browser diverso. Richiedi un nuovo link.","Link expired or different browser. Request another link."):t("Operazione non riuscita. Riprova.","Could not complete the request. Try again."));
    }finally{setBusy(false);}
  }
  if(cloud.mismatch&&user?.id)return <section className="cf-account">
    <p>{t("Questo dispositivo contiene progressi di un altro account. Per proteggerli la sincronizzazione è sospesa. Esci e accedi con l’email originale.","This device holds progress from another account. Sync is paused to protect it. Sign out and use the original email.")}</p>
    <button className="action" disabled={busy} onClick={()=>submit("disconnect")}>{t("Esci senza unire","Sign out without merging")}</button>
  </section>;
  if(!link&&!user?.enabled&&!user?.id&&!offline)return null;
  if(compact&&(!user?.enabled||user?.reminder||user?.id&&!user.reminders))return null;
  return <section className="cf-account">
    <h3>{user?.id?t("Il tuo account","Your account"):compact?t("Salva i progressi","Save your progress"):t("Accedi con email","Sign in with email")}</h3>
    {offline&&<p role="status">{t("Sincronizzazione in pausa. Puoi continuare sul dispositivo.","Sync paused. You can keep playing on this device.")}</p>}
    {link&&link[1]==="unsubscribe"?<button className="action" disabled={busy} onClick={()=>submit("unsubscribe")}>{t("Disattiva i promemoria","Unsubscribe")}</button>:user?.id?<><p>{user.email}</p>
      {(user.reminders||user.reminder)&&progress.lastDailyDate&&<label>{t("Email se non hai ancora giocato","Email if you haven’t played yet")}
        <select disabled={busy} defaultValue={user.reminder??""} onChange={e=>submit("reminder",Number(e.target.value)||null)}>
          <option value="">{t("Disattivata","Off")}</option><option value="8">08:00</option><option value="20">20:00</option>
        </select><small>{user.zone||Intl.DateTimeFormat().resolvedOptions().timeZone}</small></label>}
      {!compact&&<><button className="plain-btn" disabled={busy||offline} onClick={()=>submit("logout")}>{t("Esci e rimuovi la copia locale","Sign out and clear local copy")}</button>
        <button className="plain-btn danger-action" onClick={()=>setConfirm(!confirm)}>{t("Elimina account","Delete account")}</button>
        {confirm&&<button className="action" disabled={busy} onClick={()=>submit("delete")}>{t("Confermo di eliminare account, progressi e Coppa","Permanently delete account, progress and Cup")}</button>}</>}
    </>:user?.enabled&&<>
      <p>{t("Non serve una password. Al primo accesso crei un account e unisci i progressi di questo dispositivo.","No password needed. Your first sign-in creates an account and merges the progress on this device.")}</p>
      {user.minimum==="18"&&<small>{t("Per usare ChessFive devi avere almeno 18 anni.","You must be at least 18 to use ChessFive.")} <a href="/?view=terms" target="_blank" rel="noopener noreferrer">{t("Termini","Terms")}</a> · <a href="/?view=privacy" target="_blank" rel="noopener noreferrer">{t("Privacy","Privacy")}</a></small>}
      {link&&link[1]==="login"&&<button className="action" disabled={busy} onClick={()=>submit("verify")}>{t("Conferma accesso e unisci","Confirm sign-in and merge")}</button>}
      {!(link&&link[1]==="login"&&!message)&&<form onSubmit={e=>{e.preventDefault();void submit("request");}}>
        <input aria-label="Email" placeholder="Email" autoComplete="email" type="email" maxLength={254} required value={email} onChange={e=>setEmail(e.target.value)}/>
        <button disabled={busy} className="action light">{t("Invia link di accesso","Email me a sign-in link")}</button>
      </form>}
    </>}
    {message&&<p role="status">{message}</p>}
  </section>;
}

export function Transfer({progress}:{progress:Progress}){
  const t=labels(progress.language);
  const [message,setMessage]=useState("");
  async function backup(){
    const server=await call({action:"export"}).catch(()=>null);
    const file=new Blob([JSON.stringify({format:"ChessFive-progress-v1",exportedAt:new Date().toISOString(),progress:loadProgress(),server},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(file);
    const link=document.createElement("a");
    link.href=url;link.download="chessfive-progress.json";link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    setMessage(server?t("Esportazione avviata. Conserva il file in privato.","Export started. Keep your file private."):t("Copia solo locale. Riprova online per i dati del server.","Local copy only. Retry online for server data."));
  }
  async function restore(file:File){
    try{
      if(file.size>3000000)throw Error();
      const {readBackup,mergeProgress}=await import("@/lib/sync");
      const data=readBackup(await file.text());
      if(!window.confirm(t("Unire questi progressi? I risultati ufficiali della Coppa e i gruppi non verranno trasferiti.","Merge progress? Official Cup scores and groups will not transfer.")))return;
      saveProgress(mergeProgress(loadProgress(),data));
      setMessage(t("Progressi importati.","Progress restored."));
    }catch{setMessage(t("File non valido. Seleziona un’esportazione di ChessFive o OneMove.","Invalid file. Choose a ChessFive or OneMove backup."));}
  }
  return <section className="cf-account">
    <button className="plain-btn" onClick={backup}>{t("Esporta progressi (JSON)","Export progress (JSON)")}</button>
    <label>{t("Importa un salvataggio","Restore backup")}<input type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)void restore(f);e.target.value="";}}/></label>
    {message&&<p role="status">{message}</p>}
  </section>;
}

export function PublicScores({progress}:{progress:Progress}){
  const t=labels(progress.language);
  const [hidden,setHidden]=useState<boolean>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/cup",{cache:"no-store",signal:controller.signal}).then(async r=>{
      if(r.ok)setHidden(!!(await r.json()).hidden);
    }).catch(()=>{});
    return ()=>controller.abort();
  },[]);
  async function toggle(){
    setBusy(true);setError(false);
    try{
      const response=await fetch("/api/cup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"visibility",hidden:!hidden})});
      if(!response.ok)throw Error();
      setHidden(!hidden);
    }catch{setError(true);}
    finally{setBusy(false);}
  }
  return <section className="cf-account">
    <button className="setting" role="switch" aria-checked={hidden===false} disabled={busy||hidden===undefined} onClick={toggle}>
      {t("Classifica pubblica","Public rankings")}<span className="switch"/>
    </button>
    <p>{t("Se disattivi questa opzione, solo il tuo gruppo vede i tuoi punti in Coppa.","Turn this off to share Cup scores only with your group.")}</p>
    {error&&<p role="alert">{t("Modifica non salvata. Riprova.","Could not save. Try again.")}</p>}
  </section>;
}
