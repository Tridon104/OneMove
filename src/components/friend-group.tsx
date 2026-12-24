import { useState } from "react";
import { Users } from "lucide-react";
import { labels } from "@/lib/language";
import { loadProgress, saveProgress, type Progress } from "@/lib/progress";

export function FriendGroup({progress, cup}:{progress:Progress; cup:()=>void}) {
  const t = labels(progress.language);
  const [code,setCode] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(false);
  const current = progress.club;
  async function change(next:string) {
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/api/cup", {method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"group",code:next}),signal:AbortSignal.timeout(8000)});
      if (!response.ok) throw Error();
      saveProgress({...loadProgress(),club:next});
      setCode("");
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  return <section className="club">
    <h2><Users/>{t("Gruppo privato","Private group")}</h2>
    <p>{t("Condividi il codice solo con gli amici. Chi lo usa entra nella classifica settimanale della Coppa con uno pseudonimo.",
      "Only share your code with friends. Anyone with it can join your weekly Cup standings under a nickname.")}</p>
    {current ? <>
      <input readOnly aria-label={t("Codice gruppo","Group code")} value={current} onFocus={e=>e.target.select()}/>
      <button className="action cup-link" onClick={cup}>{t("Classifica in Coppa → Amici","Cup rankings → Friends")}</button>
      <button disabled={busy} className="plain-btn" onClick={()=>change("")}>{t("Esci dal gruppo","Leave group")}</button>
    </> : <>
      <button className="action cup-link" disabled={busy} onClick={()=>change(crypto.randomUUID().replaceAll("-",""))}>{t("Crea gruppo","Create group")}</button>
      <input placeholder={t("Incolla codice","Paste group code")} aria-label={t("Codice gruppo","Group code")} value={code}
        onChange={e=>setCode(e.target.value.trim().toLowerCase())}/>
      <button className="action light" disabled={busy || !/^[a-f0-9]{32}$/.test(code)} onClick={()=>change(code)}>{t("Entra nel gruppo","Join group")}</button>
    </>}
    {error && <p role="alert">{t("Connessione non riuscita. Riprova.","Connection failed. Try again.")}</p>}
  </section>;
}
