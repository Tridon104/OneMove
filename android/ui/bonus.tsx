import {Check,Crown,Heart,LoaderCircle,Play,Shield,Lightbulb} from "lucide-react";
import {Chest} from "@/components/art/chest";
import {Icon} from "@/components/art/icon";
import {labels} from "@/lib/language";
import type {BonusFaceProps} from "@/components/video-rewards";

function Prize({kind}:{kind:BonusFaceProps["kind"]}){
  if(kind==="extra")return <Chest/>;
  if(kind==="double")return <Icon name="gem"/>;
  if(kind==="life")return <Heart fill="#ff6574" stroke="#d13854"/>;
  if(kind==="freeze")return <Shield fill="#59c6ff" stroke="#287cc2"/>;
  if(kind==="hint")return <Lightbulb stroke="#e1840a" fill="#ffde54"/>;
  return <svg className="art-icon" viewBox="0 0 56 56" aria-hidden="true">
    <g transform="rotate(-9 28 28)">
      <rect x="5" y="7" width="46" height="46" rx="9" fill="#354a75"/>
      <rect x="5" y="3" width="46" height="46" rx="9" fill="#617bc5"/>
      <path d="M10 15Q10 8 17 8H28V26H10ZM28 26H46V37Q46 44 39 44H28Z" fill="#fffbdb"/>
      <path d="M28 8H39Q46 8 46 15V26H28ZM10 26H28V44H17Q10 44 10 37Z" fill={kind==="custom"?"#af8cff":"#28d3ac"}/>
    </g>
    {kind==="custom"?<g transform="rotate(36 41 29)"><rect x="37" y="7" width="9" height="33" rx="4" fill="#ffb632"/>
      <path d="M36 31H47V40H36Z" fill="#ebf6ff"/><path d="M36 39H47Q52 53 33 53Q37 50 36 39" fill="#fc646c"/></g>:
      <path fill="#ffd43d" stroke="#f59b27" strokeWidth="2" d="M41 23L46 32L55 33L48 40L50 51L41 46L32 51L34 40L27 33L37 32Z"/>}
  </svg>;
}

export function BonusFace({kind,label,language,busy,pass,credits,parts}:BonusFaceProps){
  const t=labels(language);
  const chest=kind==="double"||kind==="extra";
  const title=kind==="custom"?t("Colori per 24 ore","Custom for 24 hours"):
    kind==="double"?t("XP doppi","Double XP"):chest?label.split(" · ")[0]:label;
  const amount=chest?label.split(" · ")[1]:null;
  const action=busy?t("Attendi…","Please wait…"):pass?kind==="freeze"?t("Incluso ogni 7 giorni","Included weekly"):
    credits===1?t("Usa 1 bonus","Use 1 credit"):t("Usa bonus Premium","Use Premium credits")+" × "+credits:t("Guarda 1 annuncio","Watch 1 ad");
  return <>
    <span className="prize-art" aria-hidden="true"><Prize kind={kind}/></span>
    <span className="prize-copy">
      <strong>{title}{amount&&<> <b className="prize-xp">{amount}</b></>}</strong>
      {kind==="custom"&&<span className="prize-steps">
        {[0,1,2].map(n=><i key={n} data-filled={parts>n}/>)}<b>{parts}/3</b>
      </span>}
      <span>{action}</span>
    </span>
    <span className="prize-play" aria-hidden="true">{busy?<LoaderCircle/>:pass?kind==="freeze"?<Check/>:<Crown fill="currentColor"/>:<Play fill="currentColor"/>}</span>
  </>;
}
