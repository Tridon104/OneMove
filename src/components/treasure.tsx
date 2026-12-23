import { useState } from "react";
import { Check, LockKeyhole, Sparkles } from "lucide-react";
import { Chest } from "./art/chest";
import { Confetti, Medal } from "./art/medal";
import { Icon } from "./art/icon";
import { Swatch } from "./cabinet";
import { badgeInfo } from "@/lib/achievements";
import { labels, localName, type Language } from "@/lib/language";
import { loadProgress, openDailyChest, saveProgress, type ChestReward, type Progress } from "@/lib/progress";
import { rankForXp, themeById } from "@/lib/rewards";
import { playSound } from "@/lib/sound";

function Reward({ reward, lang }: { reward: ChestReward; lang: Language }) {
  const t = labels(lang);
  switch (reward.kind) {
    case "theme":
      return <><Swatch theme={themeById(reward.id)} /><div><small>{t("Nuova scacchiera", "New board")}</small>{localName(reward.label, lang)}</div></>;
    case "title":
      return <><Icon name="crown" /><div><small>{t("Nuovo titolo", "New title")}</small>{localName(reward.title, lang)}</div></>;
    case "badge":
      return <><Medal id={reward.id}/><div><small>{t("Nuova medaglia", "New badge")}</small>{badgeInfo(reward.id, lang).name}</div></>;
    case "freeze":
      return <><Icon name="flame" />{t("Salva serie", "Streak freeze")}</>;
    case "xp":
      return <><Icon name="gem" />{reward.label}</>;
  }
}

type Props = {
  progress: Progress;
  date: string;
  play: () => void;
  collection: () => void;
  close: () => void;
  cup: () => void;
};

export function Treasure({ progress, date, play, collection, close, cup }: Props) {
  const [loot, setLoot] = useState<ChestReward[]>([]);
  const [level, setLevel] = useState("");
  const record = progress.daily[date];
  const ready = record?.completed && !record.chestOpened;
  const lang = progress.language;
  const t = labels(lang);
  const cosmetic = loot.find(item => item.kind === "theme" || item.kind === "title");
  const revealLabel = t("Scopri i premi", "Reveal rewards");

  function reveal() {
    const draft = loadProgress();
    const before = rankForXp(draft.xp);
    const rewards = openDailyChest(draft, date);
    if (!rewards.length) return;
    saveProgress(draft);
    playSound("chest", draft.muted);
    setLoot(rewards);
    const after = rankForXp(draft.xp);
    if (after !== before) setLevel(localName(after.title, lang));
  }

  function equip() {
    const draft = loadProgress();
    if (cosmetic?.kind === "theme") draft.activeTheme = cosmetic.id;
    if (cosmetic?.kind === "title") draft.activeTitle = cosmetic.title;
    saveProgress(draft);
    playSound("good", draft.muted);
    collection();
  }

  return <>
    <div className={`treasure-stage ${loot.length ? "revealed" : ready ? "sealed" : ""}`}>
      <div className="rays"/>
      <button className="treasure" aria-label={t("Tocca il forziere", "Tap the chest")} onClick={reveal} disabled={!ready}>
        <Chest open={!!record?.chestOpened} />
      </button>
      {loot.length > 0 && <Confetti/>}
    </div>
    {loot.length ? <>
      <div className="rewards" role="status">
        <h3>{level ? t("Nuovo livello", "Level up") + " · " + level : t("Premi sbloccati!", "Rewards unlocked!")}</h3>
        {loot.map((reward, i) => <div key={i} style={{animationDelay: `${.38 + i * .17}s`}} className="prize">
          <Reward reward={reward} lang={lang}/><Check/>
        </div>)}
      </div>
      {cosmetic && <button className="action" onClick={equip}>{t("Usa subito", "Equip now")}</button>}
      <button className="action cup-link" onClick={cup}><Icon name="trophy"/>{t("Prova la Coppa Pico", "Play the Pico Cup")}</button>
      <button className="plain-btn" onClick={close}>{t("Torna alla home", "Go home")}</button>
    </> : record?.chestOpened ? <>
      <p className="center">{t("Hai già raccolto i premi di oggi.", "You already claimed today's rewards.")}</p>
      <button className="action" onClick={collection}>{t("Vai alla collezione", "See collection")}</button>
    </> : ready ? <>
      <p className="center">{t("Sfida completata! Tocca il forziere per aprirlo.", "Daily complete! Tap the chest to open it.")}</p>
      <button className="action" onClick={reveal}><Sparkles/>{revealLabel}</button>
    </> : <>
      <p className="center">{t("Risolvi tutti e cinque i puzzle del giorno per ottenere 50 XP e un premio.", "Solve all five daily puzzles to unlock 50 XP and a prize.")}</p>
      <button className="action" onClick={play}><LockKeyhole/>{t("Vai alla sfida", "Play Daily Five")}</button>
    </>}
  </>;
}
