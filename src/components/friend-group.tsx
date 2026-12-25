import { useEffect, useState } from "react";
import { measure } from "@/lib/metrics";
import { Check, Copy, LoaderCircle, Plus, Trophy, Users } from "lucide-react";
import type { CupTable } from "@/lib/cup";
import { labels } from "@/lib/language";
import { loadProgress, saveProgress, type Progress } from "@/lib/progress";
import { RATED_CUP_START } from "@/lib/schedule";
import { Modal } from "./modal";
import { CupRows } from "./cup-standings";

export function FriendGroup({progress, cup}:{progress:Progress; cup:()=>void}) {
  const t = labels(progress.language);
  const [invitation] = useState(() => typeof window !== "undefined" ? /^#group=([a-f0-9]{32})$/.exec(location.hash)?.[1] : undefined);
  const [code,setCode] = useState(invitation ?? "");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [dialog,setDialog] = useState<"create"|"leave"|null>(null);
  const [name,setName] = useState("");
  const [notice,setNotice] = useState("");
  const [submitted,setSubmitted] = useState(false);
  const [copy,setCopy] = useState<"ready"|"done"|"manual">("ready");
  const [table,setTable] = useState<CupTable>();
  useEffect(()=>{if(!notice)return;const timer=window.setTimeout(()=>setNotice(""),3500);return()=>window.clearTimeout(timer);},[notice]);
  const current = progress.club;
  const valid = /^[a-f0-9]{32}$/.test(code);

  async function change(next:string, groupName?:string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/cup", {method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"group",code:next,...(groupName?{name:groupName}:{})}),signal:AbortSignal.timeout(8000)});
      if (response.status===404) {setError(t("Codice non trovato. Controlla l’invito.","Code not found. Check your invitation."));return;}
      if (!response.ok) throw Error();
      const data = await response.json();
      if (next) measure(groupName?"group_create":"group_join");
      if (location.hash.startsWith("#group=")) history.replaceState(history.state,"",location.pathname+location.search);
      saveProgress({...loadProgress(),club:next,clubName:next?data.name??groupName:undefined});
      setDialog(null);setSubmitted(false);setName("");
      setNotice(next?groupName?t("Gruppo creato!","Group created!"):t("Sei entrato nel gruppo.","You joined the group."):t("Hai lasciato il gruppo.","You left the group."));
      setCode("");
      setTable(undefined);
      setCopy("ready");
    } catch { setError(t("Connessione non riuscita. Riprova.","Connection failed. Try again.")); }
    finally { setBusy(false); }
  }

  async function rankings() {
    if (table) return setTable(undefined);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/cup",{cache:"no-store",signal:AbortSignal.timeout(7000)});
      if (!response.ok) throw Error();
      const scores:CupTable = await response.json();
      if (!scores.friends) throw Error();
      setTable(scores);
    } catch { setError(t("Connessione non riuscita. Riprova.","Connection failed. Try again.")); }
    finally { setBusy(false); }
  }

  return <section className="panel club">
    <header>
      <div><b><Users size={18}/>{t("Coppa Pico","Pico Cup")}</b>
        <h2>{current?(progress.clubName??table?.groupName??t("Il tuo gruppo","Your group")):t("Gruppo privato","Private group")}</h2></div>
      <Trophy size={48}/>
    </header>
    {current ? <>
      <p>{t("Invia il codice agli amici per farli entrare. Chiunque lo riceva può unirsi.",
        "Send the code to your friends. Anyone with the code can join.")}</p>
      <button className="action cup-link" onClick={async()=>{
        try { await navigator.clipboard.writeText(current); setCopy("done"); setNotice(t("Codice copiato.","Code copied.")); }
        catch { setCopy("manual"); }
      }}>{copy==="done"?<Check/>:<Copy size={19}/>}
        {copy==="done"?t("Codice copiato","Code copied"):t("Copia codice gruppo","Copy group code")}</button>
      <button className="action light" onClick={async()=>{const url=location.origin+"/?view=friends#group="+current; try {if(navigator.share) await navigator.share({title:"ChessFive",url});else {await navigator.clipboard.writeText(url);setNotice(t("Link copiato","Link copied"));}}catch(e){if((e as Error).name!=="AbortError")setError(t("Copia il codice qui sotto.","Copy the code below."));}}}>{t("Invita con un link","Invite by link")}</button>
      <label className="group-code-label">{t("Codice del tuo gruppo","Your group code")}<input readOnly aria-label={t("Codice gruppo","Group code")} value={current} onFocus={e=>e.target.select()}/></label>
      {copy==="manual" && <p role="status">{t("Seleziona e copia il codice qui sopra.","Select and copy the code above.")}</p>}
      <button className="group-scores" disabled={busy} aria-expanded={!!table} onClick={rankings}>
        {busy?<LoaderCircle className="loading-spin" size={18}/>:<Trophy size={18}/>} {t("Classifica settimanale","Weekly rankings")}
      </button>
      {table?.friends && <div className="private-scores">
        {table.friends.rows.length ? <CupRows rows={table.friends.rows} language={progress.language}
          period="friends" rated={table.date>=RATED_CUP_START}/> :
          <p>{t("Nessun risultato in Coppa questa settimana.","No Cup scores this week.")}</p>}
        <button className="action light" onClick={cup}>{t("Vai alla Coppa","Go to Cup")}</button>
      </div>}
      <button disabled={busy} className="plain-btn" onClick={()=>{setError("");setDialog("leave");}}>{t("Esci dal gruppo","Leave group")}</button>
    </> : <>
      <p>{t("Confronta i punti della Coppa con gli amici in una classifica settimanale privata.",
        "Compare your Pico Cup points with friends in a private weekly leaderboard.")}</p>
      <button className="action cup-link" disabled={busy} onClick={()=>{setError("");setDialog("create");}}>
        <Plus size={20}/>{t("Crea un gruppo","Create a group")}</button>
      <details open={!!invitation}>
        <summary>{t("Entra con un codice","Join with a code")}</summary>
        <form onSubmit={e=>{e.preventDefault();setSubmitted(true);if(valid && !busy) void change(code)}}>
          <input placeholder="0123456789abcdef0123456789abcdef" maxLength={80} autoCapitalize="none" spellCheck={false} aria-label={t("Codice gruppo","Group code")} value={code}
            onChange={e=>{setCode(e.target.value.replace(/[\s-]/g,"").toLowerCase());setSubmitted(false);setError("");}}/>
          <p className="group-format">{t("Codice di 32 caratteri esadecimali (0–9, a–f).","32 hexadecimal characters (0–9, a–f).")}</p>
          {submitted && !valid && <small role="alert">{t("Controlla il codice di 32 caratteri.","Check the 32-character code.")}</small>}
          <button className="action light" disabled={busy || !code}>{t("Entra nel gruppo","Join group")}</button>
        </form>
      </details>
    </>}
    {error && !dialog && <p role="alert">{error}</p>}
    {notice && <div className="notice" role="status">{notice}</div>}
    {dialog && <Modal title={dialog==="create"?t("Crea un gruppo","Create a group"):t("Lasciare il gruppo?","Leave the group?")} closeLabel={t("Annulla","Cancel")} onClose={()=>{if(!busy)setDialog(null);}}>
      {dialog==="create" ? <form className="create-group-form" onSubmit={e=>{e.preventDefault();if(!busy && name.trim().length>=2)void change(crypto.randomUUID().replaceAll("-",""),name.trim());}}>
        <label>{t("Nome del gruppo","Group name")}<input value={name} onChange={e=>setName(e.target.value)} maxLength={40} placeholder={t("Amici di Pico","Pico’s friends")}/></label>
        <p>{t("Chi ha il codice può entrare. I membri vedono i nomi pubblici e i risultati settimanali della Coppa.","Anyone with the code can join. Members see public names and weekly Cup results.")}</p>
        <button className="action" disabled={busy||name.trim().length<2}>{busy?t("Creazione…","Creating…"):t("Crea gruppo","Create group")}</button>
      </form>:<><p>{t("Non vedrai più la classifica privata. I risultati pubblici e gli XP non cambiano. Potrai rientrare con il codice.","You will lose access to private rankings. Public scores and XP stay unchanged. You can rejoin with the code.")}</p><button className="action" disabled={busy} onClick={()=>void change("")}>{busy?t("Uscita…","Leaving…"):t("Conferma uscita","Confirm leave")}</button></>}
      {error && <p role="alert">{error}</p>}
      <button className="plain-btn" disabled={busy} onClick={()=>setDialog(null)}>{t("Annulla","Cancel")}</button>
    </Modal>}
  </section>;
}
