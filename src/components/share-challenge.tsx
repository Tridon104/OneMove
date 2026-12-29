import {mobilePort} from "@/lib/mobile-ads";
import { loadProgress } from "@/lib/progress";
import { useRef, useState } from "react";
import { Check, Copy, Download, MessageCircle, Share2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Pico } from "./art/pico";
import { measure } from "@/lib/metrics";
import { challengeText, inviteCode, type Invite } from "@/lib/challenge";
import { labels, type Language } from "@/lib/language";

export function ShareChallenge({ invite, language, friends, sheet }: { sheet?:boolean; invite: Invite; language: Language; friends?: boolean }) {
  const [copied, setCopied] = useState<"link"|"text"|null>(null);
  const [manual, setManual] = useState("");
  const t = labels(language);
  const art = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const base = typeof window === "undefined" ? "" : window.location.origin + window.location.pathname;
  async function download() {
    if (!art.current || saving) return;
    setSaving(true);
    setFailed(false);
    try {
      const { saveScorecard } = await import("@/lib/scorecard");
      await saveScorecard(art.current, invite, language);
    } catch { setFailed(true); }
    finally { setSaving(false); }
  }
  async function send(copy: boolean) {
    setManual("");
    setCopied(null);
    const text = copy ? base + inviteCode(invite) : challengeText(invite, language, base,loadProgress().streak);
    if(!copy&&mobilePort()){mobilePort()?.postMessage("share:"+text);measure("share");return;}
    if (!copy && navigator.share) {
      try {
        await navigator.share({ title: "ChessFive", text });
        measure("share");
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      measure("share");
      setCopied(friends&&copy?"link":"text");
    } catch { setManual(text); }
  }
  const copyLabel=copied==="link"?t("Link copiato","Link copied"):sheet?t("Copia link","Copy link"):t("Copia invito","Copy challenge");
  const alternatives = <>
    <button className="action light copy-match" onClick={() => send(true)}
      aria-label={copyLabel}>{copied==="link"?<Check size={19}/>:<Copy size={19}/>}{sheet&&copyLabel}</button>
    <button className="save-match" onClick={download} disabled={saving}>
      <Download size={18}/>{t("Salva la sfida con QR", "Save scorecard with QR")}
    </button>
  </>;
  return <div className={sheet?"challenge-share share-sheet":"challenge-share"}>
    <button className="action light" onClick={() => send(false)}>
      {copied==="text" ? <Check /> : <Share2 />}
      {copied==="text" ? t("Sfida copiata", "Challenge copied") : friends ? t("Condividi la sfida","Share challenge") : t("Condividi risultato", "Share result")}
    </button>
    {alternatives}
    <div hidden ref={art} aria-hidden="true">
      <Pico mood="cheer"/>
      <QRCodeSVG value={base + inviteCode(invite)} marginSize={4} level="M" fgColor="#142c4a" />
    </div>
    <a className="save-match" target="_blank" rel="noreferrer" onClick={()=>measure("whatsapp")} href={"https://wa.me/?text="+encodeURIComponent(challengeText(invite,language,base,loadProgress().streak))}>{sheet&&<MessageCircle size={20}/>}WhatsApp</a>
    {failed && <small role="alert">{t("Immagine non disponibile. Puoi copiare il link.", "Image unavailable. You can still copy the link.")}</small>}
    {manual && <textarea readOnly aria-label={t("Invito", "Challenge text")} value={manual}
      rows={6} onFocus={event => event.currentTarget.select()} />}
  </div>;
}
