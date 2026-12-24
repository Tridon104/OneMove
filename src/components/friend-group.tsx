import { useState } from "react";
import { Check, Copy, Plus, Trophy, Users } from "lucide-react";
import type { CupTable } from "@/lib/cup";
import { labels } from "@/lib/language";
import { loadProgress, saveProgress, type Progress } from "@/lib/progress";
import { RATED_CUP_START } from "@/lib/schedule";
import { CupRows } from "./cup-standings";

export function FriendGroup({progress, cup}:{progress:Progress; cup:()=>void}) {
  const t = labels(progress.language);
  const [code,setCode] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(false);
  const [copy,setCopy] = useState<"ready"|"done"|"manual">("ready");
  const [table,setTable] = useState<CupTable>();
  const current = progress.club;
  const valid = /^[a-f0-9]{32}$/.test(code);

  async function change(next:string) {
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/api/cup", {method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"group",code:next}),signal:AbortSignal.timeout(8000)});
      if (!response.ok) throw Error();
      saveProgress({...loadProgress(),club:next});
      setCode("");
      setTable(undefined);
      setCopy("ready");
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  async function rankings() {
    if (table) return setTable(undefined);
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/api/cup",{cache:"no-store",signal:AbortSignal.timeout(7000)});
      if (!response.ok) throw Error();
      const scores:CupTable = await response.json();
      if (!scores.friends) throw Error();
      setTable(scores);
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  return <section className="panel club">
    <header>
      <div><b><Users size={18}/>{t("Coppa Pico","Pico Cup")}</b>
        <h2>{current?t("Il tuo gruppo","Your group"):t("Gruppo privato","Private group")}</h2></div>
      <Trophy size={48}/>
    </header>
    {current ? <>
      <p>{t("Invia il codice agli amici per farli entrare. Chiunque lo riceva può unirsi.",
        "Send the code to your friends. Anyone with the code can join.")}</p>
      <button className="action cup-link" onClick={async()=>{
        try { await navigator.clipboard.writeText(current); setCopy("done"); }
        catch { setCopy("manual"); }
      }}>{copy==="done"?<Check/>:<Copy size={19}/>}
        {copy==="done"?t("Codice copiato","Code copied"):t("Copia codice gruppo","Copy group code")}</button>
      {copy==="manual" && <input readOnly aria-label={t("Codice gruppo","Group code")} value={current} onFocus={e=>e.target.select()}/>}
      <button className="group-scores" disabled={busy} aria-expanded={!!table} onClick={rankings}>
        <Trophy size={18}/>{t("Classifica settimanale","Weekly rankings")}
      </button>
      {table?.friends && <div className="private-scores">
        {table.friends.rows.length ? <CupRows rows={table.friends.rows} language={progress.language}
          period="friends" rated={table.date>=RATED_CUP_START}/> :
          <p>{t("Nessun risultato in Coppa questa settimana.","No Cup scores this week.")}</p>}
        <button className="action light" onClick={cup}>{t("Vai alla Coppa","Go to Cup")}</button>
      </div>}
      <button disabled={busy} className="plain-btn" onClick={()=>change("")}>{t("Esci dal gruppo","Leave group")}</button>
    </> : <>
      <p>{t("Confronta i punti della Coppa con gli amici in una classifica settimanale privata.",
        "Compare your Pico Cup points with friends in a private weekly leaderboard.")}</p>
      <button className="action cup-link" disabled={busy} onClick={()=>change(crypto.randomUUID().replaceAll("-",""))}>
        <Plus size={20}/>{t("Crea un gruppo","Create a group")}</button>
      <details>
        <summary>{t("Entra con un codice","Join with a code")}</summary>
        <form onSubmit={e=>{e.preventDefault();if(valid && !busy) void change(code)}}>
          <input placeholder={t("Incolla il codice","Paste group code")} aria-label={t("Codice gruppo","Group code")} value={code}
            onChange={e=>setCode(e.target.value.trim().toLowerCase())}/>
          {code && !valid && <small>{t("Controlla il codice di 32 caratteri.","Check the 32-character code.")}</small>}
          <button className="action light" disabled={busy || !valid}>{t("Entra nel gruppo","Join group")}</button>
        </form>
      </details>
    </>}
    {error && <p role="alert">{t("Connessione non riuscita. Riprova.","Connection failed. Try again.")}</p>}
  </section>;
}
