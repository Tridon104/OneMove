import {AppArt} from "./app-art";
import { useState } from "react";
import { History, Play, RotateCcw, Send, Swords, Timer } from "lucide-react";
import { duelMargin, type Invite } from "@/lib/challenge";
import { clock, cupPoints } from "@/lib/cup";
import { labels } from "@/lib/language";
import type { Progress } from "@/lib/progress";
import { RATED_CUP_START } from "@/lib/schedule";
import { DuelArt } from "./art/duel";
import { Icon } from "./art/icon";
import { dayLabel } from "./home";
import { ShareChallenge } from "./share-challenge";
import { FriendGroup } from "./friend-group";
import { Modal } from "./modal";

type Props = {
  progress:Progress; date:string; daily:Invite|null;
  play:()=>void; cup:()=>void; rematch:(target:Invite)=>void;
};

export function Friends({progress,date,daily,play,cup,rematch}:Props) {
  const {language,duels} = progress;
  const t = labels(language);
  const score = progress.cup[date];
  const [showCup,setShowCup] = useState(!daily&&!!score);
  const [dialog,setDialog] = useState<"share"|"history"|null>(null);
  const isCup = showCup && !!score;
  const invite:Invite|null = isCup ? {kind:"cup",date,round:score} : daily;
  const rated=isCup&&date>=RATED_CUP_START;
  const game=isCup?t("Coppa Pico","Pico Cup"):t("Sfida del giorno","Daily Five");
  const result=invite&&(rated?cupPoints(invite.round.marks)+t(" pt"," pts"):invite.round.hits+"/"+invite.round.marks.length);
  const historyTitle=t("Duelli recenti","Recent duels");
  return <div className="friends">
    <div className="friends-title">
      <h1>{t("Amici","Friends")}</h1>
      {duels.length>0&&<button onClick={()=>setDialog("history")}><History size={18}/>{historyTitle}</button>}
    </div>
    <section className="friend-card duel">
      <header>
        <div><span className="friend-tag"><Swords size={16}/>1 vs 1</span>
          <h2>{t("Sfida un amico","Challenge a friend")}</h2></div>
        <AppArt kind="meadow"/><DuelArt/>
      </header>
      <div className="friend-body">
        {score&&<div className="duel-modes" role="group" aria-label={t("Scegli la sfida","Choose a challenge")}>
          <button aria-pressed={!isCup} onClick={()=>setShowCup(false)}>{t("Sfida del giorno","Daily Five")}</button>
          <button aria-pressed={isCup} onClick={()=>setShowCup(true)}>{t("Coppa Pico","Pico Cup")}</button>
        </div>}
        {invite?<><p>{isCup?t("Invita un amico a battere il tuo punteggio nella Coppa di oggi.","Invite a friend to beat your score in today’s Cup."):
          t("Il tuo amico giocherà gli stessi 5 puzzle di oggi. Riuscirà a batterti?","Your friend plays the same 5 puzzles. Can they beat your score?")}</p>
          <div className="duel-score">
            <span><AppArt kind="tile-target"><Icon name="target"/></AppArt>{isCup?t("Punti","Score"):t("Al primo colpo","First-try solves")} <strong>{result}</strong></span>
            {!!invite.round.ms&&<span><AppArt kind="tile-clock"><Timer size={18}/></AppArt>{t("Tempo","Time")} <strong>{clock(invite.round.ms)}</strong></span>}
          </div>
          <button className="action" onClick={()=>setDialog("share")}><AppArt kind="tile-plane"><Send size={19}/></AppArt>{t("Invia la sfida","Send challenge")}<AppArt kind="tile-arrow"/></button>
        </>:<>
          <p>{t("Completa i 5 puzzle di oggi. Poi invita un amico a battere il tuo punteggio.","Play today’s 5 puzzles, then invite a friend to beat your score.")}</p>
          <button className="action" onClick={play}><AppArt kind="tile-boards"><Play size={18} fill="currentColor"/></AppArt>
            {progress.daily[date]?t("Riprendi la sfida","Resume Daily Five"):t("Gioca i 5 puzzle","Play Daily Five")}<AppArt kind="tile-arrow"/>
          </button>
        </>}
      </div>
    </section>
    <FriendGroup progress={progress} cup={cup}/>
    {dialog==="share"&&invite&&<Modal title={t("Invita un amico","Invite a friend")} closeLabel={t("Chiudi","Close")} onClose={()=>setDialog(null)}>
      <div className="duel-rules"><strong>{game} · {result}{!!invite.round.ms&&" · "+clock(invite.round.ms)}</strong>
        <p>{isCup?t("Vince chi fa più punti. A parità vince il più veloce.","The highest score wins. A faster time breaks a tie."):
          t("Vince chi risolve più puzzle al primo colpo. A parità vince il più veloce.","Solve more puzzles on the first try to win. A faster time breaks a tie.")}</p></div>
      <ShareChallenge sheet friends language={language} invite={invite}/>
    </Modal>}
    {dialog==="history"&&<Modal title={historyTitle} closeLabel={t("Chiudi","Close")} onClose={()=>setDialog(null)}>
      <div className="duel-history">{duels.map(({date:key,mine,friend,course},i)=>{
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
      })}</div>
    </Modal>}
  </div>;
}
