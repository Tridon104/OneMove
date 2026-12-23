import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { challengeText, type Invite } from "@/lib/challenge";
import { labels, type Language } from "@/lib/language";

export function ShareChallenge({ invite, language }: { invite: Invite; language: Language }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState("");
  const t = labels(language);
  async function send(copy: boolean) {
    const text = challengeText(invite, language, window.location.origin + window.location.pathname);
    if (!copy && navigator.share) {
      try {
        await navigator.share({ title: "OneMove", text });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch { setManual(text); }
  }
  return <div className="challenge-share">
    <button className="action light" onClick={() => send(false)}>
      {copied ? <Check /> : <Share2 />}
      {copied ? t("Sfida copiata", "Challenge copied") : t("Sfida un amico", "Challenge a friend")}
    </button>
    <button className="action light copy-match" onClick={() => send(true)}
      aria-label={t("Copia invito", "Copy challenge")}><Copy size={19}/></button>
    {manual && <textarea readOnly aria-label={t("Invito", "Challenge text")} value={manual}
      rows={6} onFocus={event => event.currentTarget.select()} />}
  </div>;
}
