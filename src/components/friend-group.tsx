import {mobilePort} from "@/lib/mobile-ads";
import { useEffect, useState } from "react";
import { Check, Copy, LoaderCircle, LogIn, LogOut, Plus, Share2, Trophy, UserPlus, Users } from "lucide-react";
import { measure } from "@/lib/metrics";
import type { CupTable } from "@/lib/cup";
import { labels } from "@/lib/language";
import { loadProgress, saveProgress, type Progress } from "@/lib/progress";
import { RATED_CUP_START } from "@/lib/schedule";
import { Modal } from "./modal";
import { CupArt } from "./art/cup";
import { CupRows } from "./cup-standings";

type Dialog = "create"|"join"|"invite"|"scores"|"leave";

function groupCode(input:string){
  const value=input.trim();
  if(/^https?:\/\//i.test(value)){
    try{
      const url=new URL(value);
      if(![location.origin,"https://chessfive.com","https://www.chessfive.com"].includes(url.origin))return "";
      return /^#group=([a-f0-9]{32})$/i.exec(url.hash)?.[1].toLowerCase()??"";
    }catch{return "";}
  }
  const compact=value.replace(/[\s-]/g,"").toLowerCase();
  return /^[a-f0-9]{32}$/.test(compact)?compact:"";
}

export function FriendGroup({progress,cup}:{progress:Progress;cup:()=>void}) {
  const t=labels(progress.language);
  const current=progress.club;
  const [invitation]=useState(()=>typeof window!=="undefined"?/^#group=([a-f0-9]{32})$/i.exec(location.hash)?.[1].toLowerCase():"");
  const [code,setCode]=useState(invitation??"");
  const [dialog,setDialog]=useState<Dialog|null>(invitation?"join":null);
  const [name,setName]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [copy,setCopy]=useState<"ready"|"done"|"manual"|"link">("ready");
  const [table,setTable]=useState<CupTable>();
  const groupName=progress.clubName||table?.groupName||t("Il tuo gruppo","Your group");
  const titles={
    create:t("Crea un gruppo","Create a group"), join:t("Entra nel gruppo","Join group"),
    invite:t("Invita nel gruppo","Invite to group"),scores:t("Classifica settimanale","Weekly rankings"),
    leave:t("Lasciare il gruppo?","Leave group?"),
  };
  useEffect(()=>{
    if(!notice)return;
    const timer=window.setTimeout(()=>setNotice(""),3500);
    return()=>window.clearTimeout(timer);
  },[notice]);

  function close(){
    if(location.hash.startsWith("#group="))history.replaceState(history.state,"",location.pathname+location.search);
    setDialog(null);setCode("");setName("");setError("");setCopy("ready");
  }

  async function change(next:string,newName?:string){
    if(busy)return;
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/cup",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"group",code:next,...(newName?{name:newName}:{})}),signal:AbortSignal.timeout(8000)});
      if(response.status===404){setError(t("Codice non trovato. Controlla l’invito.","Code not found. Check your invitation."));return;}
      if(response.status===400&&newName){setError(t("Prova un nome diverso.","Try a different group name."));return;}
      if(!response.ok)throw Error();
      const data=await response.json();
      if(next)measure(newName?"group_create":"group_join");
      saveProgress({...loadProgress(),club:next,clubName:next?data.name??newName:undefined});
      close();
      setTable(undefined);
      setNotice(next?newName?t("Gruppo creato!","Group created!"):t("Sei entrato nel gruppo.","You joined the group."):t("Hai lasciato il gruppo.","You left the group."));
    }catch{setError(t("Connessione non riuscita. Riprova.","Connection failed. Try again."));}
    finally{setBusy(false);}
  }

  async function rankings(){
    setBusy(true);setError("");setDialog("scores");
    try{
      const response=await fetch("/api/cup",{cache:"no-store",signal:AbortSignal.timeout(7000)});
      if(!response.ok)throw Error();
      const scores:CupTable=await response.json();
      if(!scores.friends)throw Error();
      setTable(scores);
    }catch{setError(t("Classifica non disponibile.","Rankings unavailable."));}
    finally{setBusy(false);}
  }

  async function invite(){
    const url=location.origin+"/?view=friends#group="+current;
    try{
      if(mobilePort())mobilePort()?.postMessage("share:"+url);
      else if(navigator.share)await navigator.share({title:"ChessFive",url});
      else{await navigator.clipboard.writeText(url);setCopy("link");}
    }catch(e){if((e as Error).name!=="AbortError")setCopy("manual");}
  }
  const parsed=groupCode(code);
  const alreadyJoined=!!current&&parsed===current;
  return <section className="friend-card club">
    <header>
      <div><span className="friend-tag"><Users size={16}/>{t("Coppa Pico","Pico Cup")}</span>
        <h2>{current?groupName:t("Gruppo privato","Private group")}</h2></div>
      <CupArt/>
    </header>
    <div className="friend-body">
      <p>{current?t("Ogni settimana vince chi totalizza più punti in Coppa.","Earn the most Pico Cup points this week to top your group."):
        t("Confronta i punti della settimana in Coppa. Puoi entrare con un link o un codice.","Compare weekly Cup scores with friends. Join with a link or code.")}</p>
      {current?<><div className="group-actions">
        <button className="action" onClick={rankings}><Trophy/>{t("Classifica","Rankings")}</button>
        <button className="action light" onClick={()=>setDialog("invite")}><UserPlus/>{t("Invita","Invite")}</button>
      </div>
      <button className="group-exit" onClick={()=>setDialog("leave")}><LogOut size={15}/>{t("Esci dal gruppo","Leave group")}</button></>:
      <div className="group-actions">
        <button className="action" onClick={()=>setDialog("create")}><Plus/>{t("Crea gruppo","Create group")}</button>
        <button className="action light" onClick={()=>setDialog("join")}><LogIn/>{t("Entra","Join group")}</button>
      </div>}
      {notice&&<div className="group-notice" role="status">{notice}</div>}
    </div>
    {dialog&&<Modal title={titles[dialog]} closeLabel={t("Chiudi","Close")} onClose={()=>{if(!busy)close();}}>
      {dialog==="create"&&<form className="group-form" onSubmit={e=>{
        e.preventDefault();
        if(!busy&&name.trim().length>=2)void change(crypto.randomUUID().replaceAll("-",""),name.trim());
      }}>
        <label>{t("Nome del gruppo","Group name")}<input value={name} onChange={e=>{setName(e.target.value);setError("");}} maxLength={40} placeholder={t("Amici di Pico","Pico’s friends")}/></label>
        <p>{t("Chi riceve il tuo invito può entrare e vedere i nomi pubblici e i punti settimanali della Coppa.","Anyone with your invite can join and see public names and weekly Cup points.")}</p>
        <button className="action" disabled={busy||name.trim().length<2}>{busy?t("Creazione…","Creating…"):t("Crea gruppo","Create group")}</button>
      </form>}
      {dialog==="join"&&<form className="group-form" onSubmit={e=>{
        e.preventDefault();
        if(alreadyJoined){close();return;}
        if(!parsed){setError(t("Incolla il link di ChessFive o il codice di 32 caratteri.","Paste a ChessFive invite link or the 32-character code."));return;}
        void change(parsed);
      }}>
        <label>{t("Link o codice del gruppo","Group link or code")}<input placeholder={t("Incolla qui l’invito","Paste your invite here")} maxLength={512} autoCapitalize="none" spellCheck={false} aria-label={t("Codice gruppo","Group code")} value={code}
          onChange={e=>{setCode(e.target.value);setError("");}}/></label>
        {alreadyJoined?<p>{t("Fai già parte di questo gruppo.","You’re already in this group.")}</p>:
          <><p>{t("I membri vedranno il tuo nome pubblico e i tuoi punti in Coppa.","Members will see your public name and Cup points.")}</p>
          {current&&<p className="switch-warning">{t("Entrando lascerai il gruppo","Joining will replace your membership in")} <strong>{groupName}</strong>.</p>}</>}
        <button className="action" disabled={busy||!code.trim()}>{busy?t("Accesso…","Joining…"):alreadyJoined?t("Chiudi","Close"):current?t("Cambia gruppo","Switch group"):titles.join}</button>
      </form>}
      {dialog==="invite"&&current&&<div className="group-form">
        <strong>{groupName}</strong>
        <p>{t("Chiunque riceva il link o il codice può entrare.","Anyone with the link or code can join.")}</p>
        <button className="action" onClick={invite}>{copy==="link"?<><Check/>{t("Link copiato","Link copied")}</>:<><Share2/>{t("Invita con un link","Invite by link")}</>}</button>
        <label>{t("Codice gruppo","Group code")}<input readOnly value={current} onFocus={e=>e.target.select()}/></label>
        <button className="action light" onClick={async()=>{
          try{await navigator.clipboard.writeText(current);setCopy("done");}catch{setCopy("manual");}
        }}>{copy==="done"?<><Check/>{t("Codice copiato","Code copied")}</>:<><Copy/>{t("Copia codice","Copy code")}</>}</button>
        {copy==="manual"&&<p role="status">{t("Seleziona e copia il codice qui sopra.","Select and copy the code above.")}</p>}
      </div>}
      {dialog==="scores"&&<div className="group-form">
        <strong>{groupName}</strong>
        {busy?<LoaderCircle className="loading-spin" aria-label={t("Caricamento","Loading")}/>:error?
          <button className="action light" onClick={rankings}>{t("Riprova","Retry")}</button>:
          table?.friends&&(table.friends.rows.length?<CupRows rows={table.friends.rows} language={progress.language} period="friends" rated={table.date>=RATED_CUP_START}/>:
          <p>{t("Ancora nessun risultato. Gioca la Coppa per entrare in classifica.","No scores yet. Play the Cup to get on the board.")}</p>)}
        {!busy&&<button className="action" onClick={cup}>{t("Vai alla Coppa","Go to Cup")}</button>}
      </div>}
      {dialog==="leave"&&<div className="group-form">
        <p>{t("Uscirai da","You’ll leave")} <strong>{groupName}</strong>. {t("I punti e gli XP restano tuoi. Per rientrare ti servirà l’invito.","You keep your scores and XP. You’ll need an invite to rejoin.")}</p>
        <button className="action group-danger" disabled={busy} onClick={()=>void change("")}>{busy?t("Uscita…","Leaving…"):t("Conferma uscita","Confirm leave")}</button>
        <button className="plain-btn" disabled={busy} onClick={close}>{t("Annulla","Cancel")}</button>
      </div>}
      {error&&<p className="group-error" role="alert">{error}</p>}
    </Modal>}
  </section>;
}
