import {ChevronRight} from "lucide-react";
import {labels,type Language} from "@/lib/language";
import {Chest} from "./art/chest";

export function DailyReward({language,onOpen}:{language:Language;onOpen:()=>void}){
  const t=labels(language);
  return <button type="button" className="open-chest reward-button" onClick={onOpen}>
    <span className="reward-art" aria-hidden="true"><Chest/></span>
    <span className="reward-caption">
      <small>{t("Premio giornaliero","Daily reward")}</small>
      {t("Apri il forziere","Open chest")}
    </span>
    <ChevronRight aria-hidden="true"/>
  </button>;
}
