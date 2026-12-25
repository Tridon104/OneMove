import { Check, Crown, LockKeyhole, Star } from "lucide-react";
import { labels, localName } from "@/lib/language";
import { RANKS, rankForXp } from "@/lib/rewards";
import type { Progress } from "@/lib/progress";
import { Crest } from "./art/modes";
import { Modal } from "./modal";

export function RankLadder({progress,close}:{progress:Progress;close:()=>void}) {
  const {xp,language} = progress;
  const t = labels(language);
  const current = rankForXp(xp);
  return <Modal title={t("Ranghi ChessFive","ChessFive ranks")} onClose={close} closeLabel={t("Chiudi","Close")}>
    <div className="rank-current"><Crown/>{localName(current.title,language)} · {xp.toLocaleString(language)} XP</div>
    <ol className="rank-list">
      {RANKS.map((rank,i)=>{
        const tier = Math.floor(i/4);
        const active = rank === current;
        return <li key={rank.id} data-tier={tier} aria-current={active?"step":undefined}>
          <Crest level={i+1}/>
          <div><strong>{localName(rank.title,language)}</strong>
            <small>{rank.minXp.toLocaleString(language)} XP {active && " · "+t("Tu","You")}</small>
          </div>
          {active ? <Star fill="#ffda50"/> : rank.minXp > xp ? <LockKeyhole/> : <Check/>}
        </li>;
      })}
    </ol>
  </Modal>;
}
