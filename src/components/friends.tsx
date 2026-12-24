import { useState } from "react";
import { History, Play, RotateCcw, Swords } from "lucide-react";
import { duelMargin, type Invite } from "@/lib/challenge";
import { clock, cupPoints } from "@/lib/cup";
import { labels } from "@/lib/language";
import type { Progress } from "@/lib/progress";
import { RATED_CUP_START } from "@/lib/schedule";
import { Pico } from "./art/pico";
import { dayLabel } from "./home";
import { ShareChallenge } from "./share-challenge";
import { FriendGroup } from "./friend-group";

type Props = {
  progress:Progress; date:string; daily:Invite|null;
  play:()=>void; cup:()=>void; rematch:(target:Invite)=>void;
};

export function Friends({progress,date,daily,play,cup,rematch}:Props) {
  const {language,duels} = progress;
  const t = labels(language);
  const score = progress.cup[date];
  const [showCup,setShowCup] = useState(false);
  const isCup = showCup && !!score;
  const invite:Invite|null = isCup ? {kind:"cup",date,round:score} : daily;
  return <div className="friends">
    <h1>{t("Amici","Friends")}</h1>
    <section className="panel duel">
      <header>
        <div><b><Swords size={17}/> {t("Duello","Duel")}</b>
          <h2>{t("Sfida un amico","Challenge a friend")}</h2></div>
        <Pico mood="cheer"/>
      </header>
      {score && <div className="options">
        <button aria-pressed={!isCup} onClick={()=>setShowCup(false)}>{t("Sfida del giorno","Daily Five")}</button>
        <button aria-pressed={isCup} onClick={()=>setShowCup(true)}>{t("Coppa Pico","Pico Cup")}</button>
      </div>}
      {invite ? <>
        <p>{isCup ? t("Invia il tuo punteggio. Il tuo amico può batterlo nella Coppa di oggi.",
          "Send your score. Your friend can try to beat it in today’s Cup.") :
          t("Invia i tuoi 5 puzzle. Vince chi ne risolve di più al primo tentativo. In caso di parità conta il tempo.",
            "Send your five puzzles. Most first tries wins. A faster time breaks a tie.")}</p>
        <div className="duel-score">
          {t("Il tuo risultato","Your score")}
          <strong>{isCup && date>=RATED_CUP_START ? cupPoints(invite.round.marks)+t(" pt"," pts") :
            invite.round.hits+"/"+invite.round.marks.length}
            {!!invite.round.ms && " · "+clock(invite.round.ms)}</strong>
        </div>
        <ShareChallenge key={invite.kind+date} friends language={language} invite={invite}/>
      </> : <>
        <p>{t("Completa i 5 puzzle di oggi, poi manda il link a un amico. Giocherà le stesse posizioni.",
          "Finish today’s five puzzles, then send a friend the link to play the same positions.")}</p>
        <button className="action" onClick={play}><Play size={19} fill="currentColor"/>
          {progress.daily[date] ? t("Riprendi la sfida","Resume Daily Five") : t("Gioca i 5 puzzle","Play Daily Five")}
        </button>
      </>}
    </section>
    <FriendGroup progress={progress} cup={cup}/>
    {duels.length>0 && <details className="panel duel-history">
      <summary><History size={22}/>{t("Duelli recenti","Recent duels")} ({duels.length})</summary>
      {duels.map(({date:key,mine,friend,course},i)=>{
        const diff=duelMargin(mine,friend);
        return <div className="duel-item" key={i}>
          <div><strong>{dayLabel(key,language)} · {diff>0?t("Vittoria","Win"):diff<0?t("Sconfitta","Loss"):t("Pari","Draw")}</strong>
            <span>{t("Tu","You")} {mine.hits}/5 {!!mine.ms && "· "+clock(mine.ms)}</span>
            <span>{t("Amico","Friend")} {friend.hits}/5 {!!friend.ms && "· "+clock(friend.ms)}</span>
          </div>
          <button onClick={()=>rematch({course,kind:"daily",date:key,round:friend})}>
            <RotateCcw size={16}/> {t("Rivincita","Rematch")}
          </button>
        </div>;
      })}
    </details>}
  </div>;
}
