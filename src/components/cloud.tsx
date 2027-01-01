"use client";
import {saveMobile} from "@/lib/mobile-ads";
import {isLocalPlay,isPlayApp} from "@/lib/play-app";
import {useEffect,useState} from "react";
import {defaultProgress,loadProgress,saveProgress,subscribeProgress,type Progress} from "@/lib/progress";
import {labels,type Language} from "@/lib/language";
import {Bell,Check,ChevronRight,CircleUserRound,CloudOff,LogOut,Mail,MailCheck,Send,ShieldCheck,Trash2} from "lucide-react";
import {CloudShield} from "./art/round";
import {AccountEmblem} from "./art/account-emblem";
import {Pico} from "./art/pico";
import {Icon} from "./art/icon";
import {choice,measure,checkoutSource} from "@/lib/metrics";

type Identity={playTest?:boolean;playReady?:boolean;play?:boolean;plan?:"available"|"active"|"ending"|"off"|"manage"|"unknown";pending?:boolean;enabled:boolean;minimum?:string;reminders:boolean;id?:string;email?:string;reminder?:number;zone?:string;revision:number;progress?:unknown;code?:string};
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

// Both the account and Premium screens use the same authenticated server flow.
export async function openBilling(action:"checkout"|"portal",id:string){
  if(isPlayApp())throw new Error("Web billing unavailable in Android");
  const payload=await call({action,id,...(action==="checkout"?{source:checkoutSource()}:{})});
  const url=new URL(payload.url);
  if(!["https://checkout.stripe.com","https://billing.stripe.com"].includes(url.origin))throw Error();
  if(url.origin==="https://checkout.stripe.com"){
    measure("checkout",false,true);
    const permission=choice();
    if(process.env.NEXT_PUBLIC_META_CONVERSIONS==="true"&&permission?.enabled&&permission.meta){
      try{sessionStorage.setItem("cf_checkout",JSON.stringify({id,at:permission.at}));}catch{/* Optional attribution. */}
    }
  }
  location.assign(url.href);
}

export function useCloud(){
  const [user,set]=useState<Identity>();
  const [verified,verify]=useState(false);
  const [offline,setOffline]=useState(false);
  const [mismatch,setMismatch]=useState(false);
  useEffect(()=>{
    if(isLocalPlay())return;
    let stop=false,timer=0,retry=false;
    async function refresh(){
      if(stop)return;
      if(active){schedule();return;}
      active=true;
      let identified=false;
      try{
        const data:Identity=await call();
        if(stop)return;
        retry=false;
        identified=true;
        verify(!!data.id);
        // The sync payload can contain a year of history. Keep it out of React
        // state and skip rerendering the whole game on unchanged account polls.
        const identity={...data};
        delete identity.progress;
        set(previous=>previous&&JSON.stringify(previous)===JSON.stringify(identity)?previous:identity);
        if(data.id){
          const {portable,mergeProgress}=await import("@/lib/sync");
          const owner=localStorage.getItem(ownerKey);
          if(stop)return;
          setMismatch(!!owner&&owner!==data.id);
          if(owner&&owner!==data.id)return;
          localStorage.setItem(ownerKey,data.id);
          if(process.env.NEXT_PUBLIC_META_CONVERSIONS==="true"&&data.plan==="active"){
            try{
              const marker=JSON.parse(sessionStorage.getItem("cf_checkout")||"null");
              sessionStorage.removeItem("cf_checkout");
              const permission=choice();
              if(marker?.id===data.id&&permission?.enabled&&permission.meta&&marker.at===permission.at)
                void call({action:"confirmPurchase",id:data.id,meta:true}).catch(()=>{});
            }catch{/* Tracking cannot block account sync. */}
          }
          const local=loadProgress();
          const remote=data.progress?portable(data.progress):undefined;
          const previous=localStorage.getItem("cf_revision");
          const before=JSON.stringify(portable(local));
          const oldClub=local.club;
          const clean=before===localStorage.getItem("cf_synced");
          const merged=!remote||previous===String(data.revision)?local:clean?{...local,...remote}:mergeProgress(local,remote);
          const run=merged.resume?.run;
          const stale=run?.mode==="daily"&&merged.daily[run.date]?.marks.length>run.index;
          if(stale)delete merged.resume;
          if(data.code!=null&&data.code!==merged.club){merged.club=data.code;merged.clubName=undefined;}
          const serialized=merged===local&&oldClub===merged.club&&!stale?before:JSON.stringify(portable(merged));
          if(stale||serialized!==before||merged.club!==oldClub)saveProgress(merged);
          if(serialized!==JSON.stringify(remote)){
            const updated=await call({action:"sync",id:data.id,revision:data.revision,progress:JSON.parse(serialized)});
            if(localStorage.getItem(ownerKey)===data.id)localStorage.setItem("cf_revision",String(updated.revision));
          }else localStorage.setItem("cf_revision",String(data.revision));
          if(localStorage.getItem(ownerKey)===data.id)localStorage.setItem("cf_synced",serialized);
        }
        setOffline(!data.id&&hasOwner());
      }catch(error){if(!stop){if(!identified)verify(false);retry=true;setOffline(true);if(String(error).includes("409"))schedule();}}
      finally{active=false;}
    }
    const schedule=()=>{clearTimeout(timer);timer=window.setTimeout(()=>void refresh(),900);};
    const hasOwner=()=>{try{return !!localStorage.getItem(ownerKey);}catch{return false;}};
    const unsubscribe=subscribeProgress(()=>{if(hasOwner())schedule();});
    window.addEventListener("focus",schedule);window.addEventListener("online",schedule);
    window.addEventListener("cf-refresh",schedule);
    const interval=setInterval(()=>{if(!document.hidden&&(retry||hasOwner()))schedule();},60000);
    void refresh();
    return ()=>{stop=true;clearTimeout(timer);clearInterval(interval);unsubscribe();window.removeEventListener("focus",schedule);window.removeEventListener("online",schedule);window.removeEventListener("cf-refresh",schedule);};
  },[]);
  return {user,offline,mismatch,verified};
}

export type CloudState=ReturnType<typeof useCloud>;
const promptKey="cf_save_offer_seen";
let shownInTab=false;

export function SavePrompt({cloud,progress,open}:{cloud:CloudState;progress:Progress;open:()=>void}){
  if(!cloud.user?.enabled||cloud.user.id||cloud.mismatch||cloud.offline)return null;
  return <GuestOffer progress={progress} open={open}/>;
}

function GuestOffer({progress,open}:{progress:Progress;open:()=>void}){
  const [visible,setVisible]=useState(()=>{
    try{return !shownInTab&&!localStorage.getItem(promptKey);}catch{return !shownInTab;}
  });
  useEffect(()=>{
    if(!visible)return;
    shownInTab=true;
    try{localStorage.setItem(promptKey,"1");}catch{/* In private browsing, remember for this tab. */}
  },[visible]);
  const t=labels(progress.language);
  if(!visible)return null;
  if(isPlayApp())return <aside className="save-offer sync-prize">
    <section>
      <CloudShield/>
      <div><strong>{t("Salva i tuoi progressi","Save your progress")}</strong>
        <p>{progress.xp?t("Ritrova "+progress.xp+" XP e i tuoi premi su ogni dispositivo.","Sync your {0} XP and rewards across devices.",progress.xp):
          t("Ritrova serie e premi su ogni dispositivo.","Sync your streak and rewards across devices.")}</p>
      </div>
    </section>
    <div><button onClick={open}>{t("Accedi gratis","Sign in for free")}<ChevronRight size={17}/></button>
      <button onClick={()=>setVisible(false)}>{t("Più tardi","Later")}</button></div>
  </aside>;
  return <aside className="save-offer">
    <strong><CircleUserRound size={21}/>{progress.xp?t("Salva i tuoi "+progress.xp+" XP","Keep your {0} XP",progress.xp):t("Salva i tuoi progressi","Save your progress")}</strong>
    <p>{t("Ritrova serie, lezioni e premi anche su un altro telefono.","Keep your streak, lessons and rewards when you switch phones.")}</p>
    <div><button onClick={open}>{t("Accedi gratis","Sign in for free")}<ChevronRight size={17}/></button>
      <button onClick={()=>setVisible(false)}>{t("Più tardi","Later")}</button></div>
  </aside>;
}

export function AccountLink({progress,cloud,open,profile=false}:{progress:Progress;cloud:CloudState;open:()=>void;profile?:boolean}){
  const t=labels(progress.language);
  const signed=!!cloud.user?.id;
  if(!signed&&!cloud.user?.enabled)return null;
  const caption=signed?cloud.offline||cloud.mismatch?t("Sincronizzazione in pausa","Sync paused"):t("Sincronizzazione e promemoria","Sync and reminders"):t("Salva XP, serie e premi","Save XP, streak and rewards");
  if(profile)return <button type="button" className="profile-shortcut profile-login" onClick={open}>
    <AccountEmblem/>
    <span><strong>{signed?t("Il tuo","Your"):t("Accedi con","Sign in with")} <b>{signed?"account":"email"}</b></strong>
      <small>{caption}</small></span>
    <ChevronRight size={20} strokeWidth={3} aria-hidden="true"/>
  </button>;
  return <button type="button" className="account-link" onClick={open}>
    <span>{signed?<CircleUserRound/>:<Mail/>}</span>
    <div><strong>{signed?t("Il tuo account","Your account"):t("Accedi con email","Sign in with email")}</strong>
      <small>{caption}</small>
    </div><ChevronRight size={20}/>
  </button>;
}

export function Account({progress,cloud,close,premium=false}:{progress:Progress;cloud:CloudState;close:()=>void;premium?:boolean}){
  const t=labels(progress.language);
  const {user,offline}=cloud;
  const [email,setEmail]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [confirm,setConfirm]=useState<"logout"|"delete"|null>(null);
  const [sent,setSent]=useState<boolean>();
  const [pin,setPin]=useState("");
  const [verified,setVerified]=useState(false);
  const [unsubscribed,setUnsubscribed]=useState(false);
  const [chosen,setChosen]=useState<number|null>();
  const [failed,setFailed]=useState(false);
  const link=typeof window!=="undefined"&&/^#(login|unsubscribe)=([0-9a-f]{64})$/.exec(location.hash);
  async function submit(action:string,hour?:number|null){
    setBusy(true);setMessage("");setFailed(false);
    try{
      if(action==="disconnect"){
        await call({action:"logout",id:user?.id});
        location.replace("/?view=account");return;
      }
      if(action==="logout"){
        const {portable}=await import("@/lib/sync");
        const remote=await call();
        if(remote.id!==user?.id||active||String(remote.revision)!==localStorage.getItem("cf_revision"))throw Error();
        const progress=portable(loadProgress());
        if(JSON.stringify(progress)!==JSON.stringify(remote.progress))await call({action:"sync",id:remote.id,revision:remote.revision,progress});
      }
      if(action==="checkout"||action==="portal"){
        if(!user?.id)throw Error();
        await openBilling(action,user.id);
        return;
      }
      const payload=await call({action,club:action==="verify"?progress.club:undefined,id:user?.id,email:email.trim(),language:progress.language,hour,
        zone:Intl.DateTimeFormat().resolvedOptions().timeZone,key:link?link[2]:action==="verify"?pin:undefined});
      if(action==="request")setSent(true);
      if(action==="verify"||action==="unsubscribe"){
        history.replaceState(history.state,"",location.pathname+location.search);
        if(payload.created)measure("account");
        if(action==="verify")setVerified(true);else setUnsubscribed(true);
      }
      if(action==="logout"||action==="delete"){
        clearLocalSync();
        saveProgress({...defaultProgress(),language:progress.language,languageChosen:true,analytics:progress.analytics});
        location.replace("/");return;
      }
      if(action==="reminder"){
        setChosen(hour??null);
        if(hour)measure("reminder");
        setMessage(t("Preferenza aggiornata.","Preference saved."));
      }
      window.dispatchEvent(new Event("cf-refresh"));
    }catch(error){
      setFailed(true);
      setMessage(action==="delete"&&String(error).includes("409")?t("Disattiva il rinnovo in Gestisci abbonamento prima di eliminare l’account.","Cancel renewal in Manage subscription before deleting your account."):
        String(error).includes("429")?t("Troppi tentativi. Attendi 15 minuti.","Too many attempts. Wait 15 minutes."):
        action==="verify"&&!link?t("Codice errato o scaduto. Dopo 5 tentativi richiedine uno nuovo.","Incorrect or expired code. Request a new one after 5 attempts."):
        action==="verify"?t("Torna al gioco nel browser originale e inserisci il codice ricevuto. Se è scaduto, richiedine uno nuovo.","Enter your email code in the original browser. Request a new code if it expired."):t("Operazione non riuscita. Riprova.","Could not complete the request. Try again."));
    }finally{setBusy(false);}
  }
  const reminder=chosen===undefined?user?.reminder:chosen;
  const notice=message&&<p className={failed?"account-error":"account-notice"} role={failed?"alert":"status"}>{message}</p>;
  const resetLink=()=>{
    history.replaceState(history.state,"",location.pathname+location.search);
    setPin("");setSent(false);setMessage("");setFailed(false);
  };
  if(unsubscribed||link&&link[1]==="unsubscribe")return <div className="account-page centered">
    <Bell size={38}/><h3>{unsubscribed?t("Promemoria disattivati","Reminders turned off"):t("Vuoi interrompere le email della sfida?","Stop daily challenge emails?")}</h3>
    <button className="action" disabled={busy} onClick={unsubscribed?close:()=>submit("unsubscribe")}>{unsubscribed?t("Chiudi","Close"):t("Disattiva i promemoria","Unsubscribe")}</button>{notice}
  </div>;
  if(cloud.mismatch&&user?.id)return <section className="account-page centered">
    <CloudOff size={36}/><p>{t("Questo dispositivo contiene progressi di un altro account. Esci e accedi con l’email originale per proteggerli.","This device holds progress from another account. Sign out and use the original email to protect it.")}</p>
    <button className="action" disabled={busy} onClick={()=>submit("disconnect")}>{t("Esci senza unire","Sign out without merging")}</button>{notice}
  </section>;
  if(!user?.id&&(!user?.enabled||verified))return <div className="account-page centered" role="status">
    {offline||user&&!user.enabled?<><CloudOff/><p>{t("Accesso non disponibile. Puoi continuare a giocare su questo dispositivo.","Sign-in unavailable. You can keep playing on this device.")}</p>
      <button className="action" onClick={()=>window.dispatchEvent(new Event("cf-refresh"))}>{t("Riprova","Retry")}</button></>:<><span className="loading-wheel"/>{t("Connessione…","Connecting…")}</>}
  </div>;
  if(user?.id)return <section className="account-page">
    <div className="account-id"><span>{user.email?.slice(0,1).toUpperCase()}</span><div>
      <strong>{user.email}</strong>
      <small>{offline?<CloudOff size={17}/>:<CircleUserRound size={17}/>}{offline?t("Sincronizzazione in pausa","Sync paused"):t("Account collegato","Signed in")}</small>
    </div></div>
    {verified&&<p className="account-notice" role="status">{t("Accesso riuscito. I tuoi progressi ti seguono anche su altri dispositivi.","Signed in. Your progress follows you across devices.")}</p>}
    {user.play&&<p>{t("Per interrompere il rinnovo, annulla Premium su Google Play prima di eliminare l’account.","To stop renewal, cancel Premium in Google Play before deleting your account.")}</p>}
    {!isPlayApp()&&!user.play&&user.plan&&user.plan!=="off"&&<section className="cf-pass">
      <strong>ChessFive Premium</strong>
      <p>{user.plan==="active"?t("Attivo · 2,99 € al mese","Active · €2.99 per month"):
        user.plan==="ending"?t("Rinnovo disattivato. Accesso fino alla scadenza.","Renewal cancelled. Access until the end of your term."):
        user.plan==="unknown"?t("Verifica abbonamento in corso. Riprova tra poco.","Checking membership. Try again shortly."):
        user.plan==="manage"?t("Controlla il pagamento su Stripe.","Check your payment on Stripe."):
        t("2,99 € al mese con rinnovo automatico. Niente banner e tre premi al giorno senza video. Disdici dal tuo account. Venduto da PreventiGO.","€2.99 per month, automatically renewed. No banners and three daily rewards without videos. Cancel from your account. Sold by PreventiGO.")}</p>
      {user.plan!=="unknown"&&<button className="action" disabled={busy||offline} onClick={()=>submit(user.plan==="available"?"checkout":"portal")}>
        {user.plan==="available"?t("Abbonati con Stripe","Subscribe with Stripe"):t("Gestisci abbonamento","Manage subscription")}</button>}
    </section>}
    {(user.reminders||user.reminder)&&progress.lastDailyDate&&<section className="reminder-box">
      <h3><Bell size={20}/>{t("Promemoria giornaliero","Daily reminder")}</h3>
      <p>{t("Ricevi un’email solo se non hai completato la sfida.","Get an email only if you haven’t finished today’s challenge.")}</p>
      <div role="group" aria-label={t("Orario","Time")}>{([null,8,20] as const).map(h=><button key={h??0} aria-pressed={(reminder??null)===h} disabled={busy||offline} onClick={()=>submit("reminder",h)}>
        {h===null?t("Off","Off"):h===8?"08:00":"20:00"}</button>)}</div>
      {reminder&&<small>{t("Fuso orario","Time zone")} · {chosen===undefined&&user.zone||Intl.DateTimeFormat().resolvedOptions().timeZone}</small>}
    </section>}
    {notice}
    {verified&&<button className="action" onClick={close}>{t("Continua","Continue")} <ChevronRight/></button>}
    <details className="account-manage">
      <summary>{t("Gestisci account","Manage account")}</summary>
      {!confirm?<><button disabled={busy||offline} onClick={()=>setConfirm("logout")}><LogOut size={18}/>{t("Esci","Sign out")}</button>
        <button className="danger-action" disabled={busy||offline} onClick={()=>setConfirm("delete")}><Trash2 size={18}/>{t("Elimina account","Delete account")}</button></>:<>
        <p>{confirm==="delete"?t("Eliminerai definitivamente l’account, i progressi e i dati della Coppa.","This permanently deletes your account, progress and Cup data."):t("La copia locale verrà rimossa. Accedi di nuovo per ritrovare i progressi.","The local copy will be removed. Sign in again to restore your progress.")}</p>
        <button disabled={busy} className="danger-action" onClick={()=>submit(confirm)}>{confirm==="delete"?t("Elimina definitivamente","Delete permanently"):t("Conferma uscita","Confirm sign out")}</button>
        <button disabled={busy} onClick={()=>setConfirm(null)}>{t("Annulla","Cancel")}</button></>}
    </details>
  </section>;
  const confirming=link&&link[1]==="login";
  return <section className="account-page">
    {!confirming&&(sent??user.pending)?<div className="mail-stage">
      <MailCheck size={44}/><h3>{t("Controlla la posta","Check your inbox")}</h3>
      <p role="status">{t("Inserisci il codice ricevuto via email entro 15 minuti.","Enter the code from your email within 15 minutes.")}{email&&<b>{email.trim()}</b>}</p>
      <form onSubmit={e=>{e.preventDefault();if(!busy&&pin.length===6)void submit("verify")}}>
        <input aria-label={t("Codice a sei cifre","Six-digit code")} type="text" inputMode="numeric"
          autoComplete="one-time-code" placeholder="000000" pattern="[0-9]{6}" required value={pin}
          onChange={e=>{setPin(e.target.value.replace(/[^0-9]/g,"").slice(0,6));setMessage("")}}/>
        {notice}
        <button className="action" disabled={busy||pin.length!==6}><Check/>{t("Accedi e unisci i progressi","Sign in and merge progress")}</button>
      </form>
      <p>{t("Puoi anche aprire il link nello stesso browser.","You can also open the link in this browser.")}</p>
      <button className="action light" disabled={busy} onClick={resetLink}>{t("Cambia email o riprova","Change email or try again")}</button>
    </div>:<>
      <div className="account-hero"><Pico mood={confirming?"cheer":"wave"}/><div>
        <h3>{confirming?t("Un ultimo passo","One last step"):premium?t("Collega Premium al tuo account","Link Premium to your account"):t("Salva i tuoi progressi","Save your progress")}</h3>
        <div className="account-stats"><span><Icon name="gem"/>{progress.xp} XP</span><span><Icon name="flame"/>{progress.streak}</span></div>
      </div></div>
      <p>{confirming?t("Conferma per unire i progressi di questo dispositivo al tuo account.","Confirm to merge this device’s progress with your account."):premium?t("Accedi con la tua email. Potrai confermare l’abbonamento su Stripe dopo l’accesso. Accedere è gratis.","Sign in with your email for free. You can confirm your subscription on Stripe after signing in."):t("Ritrova serie, premi e lezioni anche se cambi telefono. Basta l’email, senza password.","Keep your streak, rewards and lessons when you switch phones. Just your email, no password.")}</p>
      {confirming?<>{!failed&&<button className="action" disabled={busy} onClick={()=>submit("verify")}><Check/>{t("Conferma accesso e unisci","Confirm sign-in and merge")}</button>}
        {failed&&<button className="action" onClick={resetLink}>{t("Richiedi un altro link","Request a new link")}</button>}</>:
        <form onSubmit={e=>{e.preventDefault();void submit("request");}}>
          <label>Email<input placeholder={t("La tua email","Your email")} autoComplete="email" type="email" maxLength={254} required value={email} onChange={e=>setEmail(e.target.value)}/></label>
          <button disabled={busy} className="action">{busy?<span className="loading-wheel"/>:<Send size={20}/>}{t("Invia codice e link","Email me a code and link")}</button>
        </form>}
      <div className="account-legal"><ShieldCheck size={16}/>{user.minimum==="18"&&<span>18+</span>}
        <a href="/?view=terms" target="_blank" rel="noopener noreferrer">{t("Termini","Terms")}</a> · <a href="/?view=privacy" target="_blank" rel="noopener noreferrer">Privacy</a></div>
      {notice}
    </>}
  </section>;
}

export function Transfer({language}:{language:Language}){
  const t=labels(language);
  const [message,setMessage]=useState("");
  async function backup(){
    const server=await call({action:"export"}).catch(()=>null);
    const file=new Blob([JSON.stringify({format:"ChessFive-progress-v1",exportedAt:new Date().toISOString(),progress:loadProgress(),server},null,2)],{type:"application/json"});
    if(saveMobile(file))return;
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
    <button className="plain-btn" onClick={backup}>{t("Scarica una copia dei tuoi dati","Download a copy of your data")}</button>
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
