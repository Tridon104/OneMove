import {Bonus} from "./video-rewards";
import {todayKey} from "@/lib/schedule";
import { useState } from "react";
import { Check, Play, Sparkles } from "lucide-react";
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

// Claim only on a user action, never on a render or a URL visit.
export function claimChest(date:string,language:Language){
  const draft=loadProgress();
  const before=rankForXp(draft.xp);
  const loot=openDailyChest(draft,date);
  if(!loot.length)return;
  saveProgress(draft);
  playSound("chest",draft.muted);
  const after=rankForXp(draft.xp);
  return {date,loot,level:after.id!==before.id?localName(after.title,language):""};
}

type Props = {
  initial?: ReturnType<typeof claimChest>;
  progress: Progress;
  date: string;
  play: () => void;
  profile: () => void;
  collection: () => void;
  close: () => void;
  cup: () => void;
};

export function Treasure({ progress, date, play, collection, profile, close, cup, initial }: Props) {
  const [opened,setOpened]=useState(initial);
  const {loot,level}=opened??{loot:[],level:""};
  const record = progress.daily[date];
  const ready = record?.completed && !record.chestOpened;
  const lang = progress.language;
  const t = labels(lang);
  const cosmetic = loot.find(item => item.kind === "theme" || item.kind === "title");
  const revealLabel = t("Scopri i premi", "Reveal rewards");

  function reveal() {
    setOpened(claimChest(date,lang));
  }

  function equip() {
    const draft = loadProgress();
    if (cosmetic?.kind === "theme") {draft.activeTheme = cosmetic.id;if(draft.videos){delete draft.videos.equipped;draft.videos.updated=Date.now();}}
    if (cosmetic?.kind === "title") draft.activeTitle = cosmetic.title;
    saveProgress(draft);
    playSound("good", draft.muted);
    if(cosmetic?.kind==="title")profile();
    else collection();
  }

  return <>
    <div className={`treasure-stage ${loot.length ? "revealed" : ready ? "sealed" : ""}`}>
      <div className="rays"/>
      <button className="treasure" aria-label={t("Tocca il forziere", "Tap the chest")} onClick={reveal} disabled={!ready}>
        <Chest open={!!record?.chestOpened} />
      </button>
      {loot.length>0&&<><Confetti/><div className="loot-head">
        <h3>{t("Premi sbloccati!", "Rewards unlocked!")}</h3>
        <strong><Icon name="gem"/>{loot[0].kind==="xp"&&loot[0].label}</strong>
      </div></>}
    </div>
    {loot.length ? <>
      <div className="rewards" role="status">
        {level&&<h3>{t("Nuovo livello","Level up")} · {level}</h3>}
        {loot.slice(1).map((reward, i) => <div key={i} style={{animationDelay: `${.38 + i * .17}s`}} className="prize">
          <Reward reward={reward} lang={lang}/><Check/>
        </div>)}
      </div>
      {cosmetic?<button className="action" onClick={equip}><Check size={20}/>{cosmetic.kind==="title"?t("Mostra sul profilo","Show on profile"):t("Usa subito", "Equip now")}</button>:<button className="action" onClick={close}>{t("Continua","Continue")}</button>}
      <div className="result-actions">
        <button onClick={close}><Icon name="house"/>Home</button>
        <button onClick={cup} className="result-cup"><Icon name="trophy"/>{t("Coppa Pico","Pico Cup")}</button>
      </div>
    </> : record?.chestOpened ? <>
      <p className="center">{t("Hai già raccolto i premi di oggi.", "You already claimed today's rewards.")}</p>
      <button className="action" onClick={collection}>{t("Vai alla collezione", "See collection")}</button>
    </> : ready ? <>
      <p className="center">{t("Sfida completata! Tocca il forziere per aprirlo.", "Daily complete! Tap the chest to open it.")}</p>
      <button className="action" onClick={reveal}><Sparkles/>{revealLabel}</button>
    </> : <>
      <p className="center">{t("Risolvi tutti e cinque i puzzle del giorno per ottenere 50 XP e un premio.", "Solve all five daily puzzles to unlock 50 XP and a prize.")}</p>
      <button className="action" onClick={play}><Play/>{t("Vai alla sfida", "Play Daily Five")}</button>
    </>}
    {record?.chestOpened&&date===todayKey()&&<>
      <Bonus offer={{kind:"double"}} label={t("Raddoppia gli XP","Double chest XP")+" · +"+record.chestXP+" XP"}/>
      <Bonus offer={{kind:"extra"}} label={t("Apri il secondo forziere","Open second chest")+" · +50 XP"}/>
    </>}
  </>;
}
