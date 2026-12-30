import {Bonus,BonusCount,useTrial} from "./video-rewards";
import {todayKey} from "@/lib/schedule";
import { useState } from "react";
import { Check, ChevronDown, Gift, Play, Sparkles } from "lucide-react";
import { Chest } from "./art/chest";
import { Confetti, Medal } from "./art/medal";
import { Icon } from "./art/icon";
import { Swatch } from "./cabinet";
import { badgeInfo } from "@/lib/achievements";
import { labels, localName, type Language } from "@/lib/language";
import { loadProgress, openDailyChest, saveProgress, type ChestReward, type Progress } from "@/lib/progress";
import { rankForXp, themeById } from "@/lib/rewards";
import { playSound } from "@/lib/sound";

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

function equipReward(cosmetic: Extract<ChestReward, {kind: "theme" | "title"}>){
  const draft=loadProgress();
  if(cosmetic.kind==="theme"&&draft.unlockedThemes.includes(cosmetic.id)){
    draft.activeTheme=cosmetic.id;
    if(draft.videos?.equipped){
      delete draft.videos.equipped;
      draft.videos.updated=Date.now();
    }
  }else if(cosmetic.kind==="title"&&draft.unlockedTitles.includes(cosmetic.title)){
    draft.activeTitle=cosmetic.title;
  }else return;
  saveProgress(draft);
  playSound("good",draft.muted);
}

type Props = {
  initial?: ReturnType<typeof claimChest>;
  progress: Progress;
  date: string;
  play: () => void;
  collection: () => void;
  close: () => void;
};

export function Treasure({ progress, date, play, collection, close, initial }: Props) {
  const [opened,setOpened]=useState(initial);
  const loot=opened?.loot??[];
  const level=opened?.level;
  const record = progress.daily[date];
  const ready = record?.completed && !record.chestOpened;
  const lang = progress.language;
  const t = labels(lang);
  const cosmetic = loot.find(item => item.kind === "theme" || item.kind === "title");
  const trial=useTrial();
  const active=cosmetic?.kind==="theme"?progress.activeTheme===cosmetic.id&&!trial:
    cosmetic?.kind==="title"&&progress.activeTitle===cosmetic.title;
  const xp=loot.reduce((total,reward)=>total+(reward.kind==="xp"?reward.amount:0),0);
  const medals=loot.flatMap(item=>item.kind==="badge"?[item.id]:[]);
  const freeze=loot.some(item=>item.kind==="freeze");

  function reveal(){
    const receipt=claimChest(date,lang);
    if(receipt)setOpened(receipt);
  }

  return <>
    <div className={`treasure-stage ${loot.length?"revealed":ready?"sealed":""}`}>
      <div className="rays"/>
      {ready?<button className="treasure" aria-label={t("Tocca il forziere","Tap the chest")} onClick={reveal}><Chest/></button>:
        <div className="treasure"><Chest open={!!record?.chestOpened}/></div>}
      {loot.length>0&&<><Confetti/><div className="loot-head">
        <h3><Icon name="gem"/>+{xp} XP</h3>
        <span>{t("Aggiunti al totale","Added to your total")}</span>
      </div></>}
    </div>
    {loot.length ? <>
      <div className="loot-list" role="status" aria-live="polite">
        {cosmetic&&<div className="loot-item" data-active={!!active}>
          {cosmetic.kind==="theme"?<Swatch theme={themeById(cosmetic.id)}/>:<Icon name="crown"/>}
          <div>
            <small>{cosmetic.kind==="theme"?t("Nuova scacchiera","New board"):t("Nuovo titolo","New title")}</small>
            <strong>{localName(cosmetic.label,lang)}</strong>
            {active?<span className="loot-confirm"><Check size={17} strokeWidth={3}/>
              {cosmetic.kind==="theme"?t("Scacchiera attiva","Board in use"):t("Visibile sul profilo","Shown on your profile")}</span>:
              <span>{cosmetic.kind==="theme"?t("Salvata in Collezione","Saved to Collection"):t("Salvato in Collezione","Saved to Collection")}</span>}
          </div>
        </div>}
        {freeze&&<div className="loot-extra"><Icon name="flame"/>{t("Salvaserie ricaricato","Streak protection refilled")}</div>}
        {level&&<div className="loot-extra"><Icon name="star"/>{t("Nuovo livello","Level up")} · {level}</div>}
        {medals.map(id=><div key={id} className="loot-extra">
          <Medal id={id}/><div><small>{t("Nuova medaglia","New badge")}</small>{badgeInfo(id,lang).name}</div>
        </div>)}
      </div>
      {cosmetic&&!active?<div className="loot-choice">
        <button className="action" onClick={()=>equipReward(cosmetic)}>{cosmetic.kind==="theme"?t("Usa questa scacchiera","Use this board"):t("Mostra sul profilo","Show on profile")}</button>
        <button className="loot-later" onClick={close}>{t("Più tardi","Later")}</button>
      </div>:<button className="action loot-done" onClick={close}>{t("Fatto","Done")}</button>}
    </> : record?.chestOpened ? <>
      <p className="center">{t("Hai già raccolto i premi di oggi.","You already claimed today’s rewards.")}</p>
      <button className="action" onClick={collection}>{t("Vai alla collezione","See collection")}</button>
    </> : ready ? <>
      <p className="center">{t("Hai completato la sfida. Il tuo premio è pronto!","Challenge complete. Your reward is ready!")}</p>
      <button className="action" onClick={reveal}><Sparkles/>{t("Apri il forziere","Open chest")}</button>
    </> : <>
      <p className="center">{t("Risolvi i 5 puzzle di oggi per ottenere 50 XP e un premio.","Solve today’s 5 puzzles to unlock 50 XP and a prize.")}</p>
      <button className="action" onClick={play}><Play/>{t("Vai alla sfida","Play Daily Five")}</button>
    </>}
    {record?.chestOpened&&date===todayKey()&&<details className="chest-bonuses">
      <summary><Gift size={18}/>{t("Bonus extra","Extra bonuses")}<BonusCount compact/><ChevronDown size={18}/></summary>
      <Bonus offer={{kind:"double"}} label={t("Raddoppia gli XP","Double chest XP")+" · +"+record.chestXP+" XP"}/>
      <Bonus offer={{kind:"extra"}} label={t("Secondo forziere","Second chest")+" · +50 XP"}/>
    </details>}
  </>;
}
