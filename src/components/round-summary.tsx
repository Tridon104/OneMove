import { Timer } from "lucide-react";
import { clock } from "@/lib/cup";
import { labels, type Language } from "@/lib/language";
import { countWins, type Run } from "@/lib/session";
import { Icon } from "./art/icon";
import { Confetti } from "./art/medal";
import { Pico } from "./art/pico";

export function RoundSummary({run,language,children}:{run:Run;language:Language;children?:React.ReactNode}){
  const t=labels(language);
  const solved=countWins(run);
  const first=run.marks.filter(mark=>mark==="first").length;
  const rush=run.mode==="rush";
  return <div className="summary">
    <div className="result-solved">
      <div className="finish-bird">
        <Pico mood={solved?"cheer":"think"}/>
        {solved>=5&&<Confetti/>}
      </div>
      <div>
        <strong>{solved}<small>/{run.marks.length}</small></strong>
        <span>{t("Puzzle risolti","Puzzles solved")}</span>
      </div>
    </div>
    <dl className="result-breakdown">
      <div>
        <dt><Icon name="gem"/>XP</dt><dd>+{run.xp}</dd>
      </div>
      <div>
        <dt><Icon name={rush?"bolt":"target"}/>{rush?t("Punti","Score"):t("Al primo colpo","First try")}</dt>
        <dd>{rush?run.score:first+"/"+run.marks.length}</dd>
      </div>
      {!!run.ms&&<div><dt><Timer size={16}/>{t("Tempo","Time")}</dt><dd>{clock(run.ms)}</dd></div>}
    </dl>
    {children}
  </div>;
}
