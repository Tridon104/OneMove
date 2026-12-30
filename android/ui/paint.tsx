import {useState} from "react";
import {ArrowLeftRight,Check,Paintbrush,RotateCcw,SlidersHorizontal,SwatchBook} from "lucide-react";
import {Modal} from "@/components/modal";
import {ChessPiece} from "@/components/chess-piece";
import {labels} from "@/lib/language";
import type {ColourEditorProps} from "@/components/video-rewards";
import type {Colors} from "@/lib/video-rewards";

const fields=["light","dark","rim"] as const;
const swatches=[
  "fff3d4","ffded8","f7eaff","d9edff","d7fff1","ffffff",
  "ffbd42","ed6c74","a38afa","50b4ee","509a93","75ac59",
  "8c513e","a13561","52408e","203c55","116358","192738",
].map(c=>"#"+c);

function hsl(hex:string){
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min,l=(max+min)/2;
  const h=!delta?0:max===r?(g-b)/delta:max===g?2+(b-r)/delta:4+(r-g)/delta;
  return [Math.round((h*60+360)%360),Math.round(delta?100*delta/(1-Math.abs(2*l-1)):0),Math.round(l*100)];
}

function hex([h,s,l]:number[]){
  const light=l/100,a=s/100*Math.min(light,1-light);
  return "#"+[0,8,4].map(n=>{
    const k=(n+h/30)%12;
    return Math.round(255*(light-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,"0");
  }).join("");
}

function Sample({colors}:{colors:Colors}){
  return <div className="paint-sample" style={{borderColor:colors.rim}} aria-hidden="true">
    {Array.from({length:18},(_,i)=><i key={i} style={{background:(i+Math.floor(i/6))%2?colors.dark:colors.light}}>
      {i===13&&<ChessPiece type="n" color="w"/>}
      {i===4&&<ChessPiece type="k" color="b"/>}
      {i===9&&<ChessPiece type="p" color="b"/>}
    </i>)}
  </div>;
}

export function ColourEditor({colors,language,onChange}:ColourEditorProps){
  const t=labels(language);
  const names=[t("Chiare","Light"),t("Scure","Dark"),t("Bordo","Rim")];
  const [active,select]=useState<keyof Colors|null>(null);
  const [draft,setDraft]=useState(colors);
  const [mix,setMix]=useState(false);
  const [code,setCode]=useState("");
  const [channels,tune]=useState([0,0,0]);
  const [h,s,l]=channels;
  const valid=/^[0-9a-f]{6}$/i.test(code);
  const same=draft.light.toLowerCase()===draft.dark.toLowerCase();
  function focus(field:keyof Colors,palette:Colors){
    setDraft(palette);
    select(field);
    setCode(palette[field].slice(1));
    tune(hsl(palette[field]));
  }
  function change(c:string,values=hsl(c)){
    if(!active)return;
    tune(values);setCode(c.slice(1));
    setDraft({...draft,[active]:c});
  }
  const controls=(palette:Colors,inside:boolean)=><div className="paint-fields">
    {fields.map((key,i)=><button key={key} type="button" aria-pressed={inside?key===active:undefined}
      aria-haspopup={inside?undefined:"dialog"} onClick={()=>{if(!inside)setMix(false);focus(key,palette);}}>
      <i style={{background:palette[key]}}/>{names[i]}
    </button>)}
  </div>;
  const gradients=[
    "linear-gradient(to right,#f44,#ff0,#0e4,#0ff,#24f,#f0f,#f44)",
    `linear-gradient(to right,hsl(${h} 0% ${l}%),hsl(${h} 100% ${l}%))`,
    `linear-gradient(to right,#000,hsl(${h} ${s}% 50%),#fff)`
  ];
  return <>
    <button className="paint-open" onClick={()=>{setMix(false);focus("light",colors);}} aria-haspopup="dialog">
      <Sample colors={colors}/><span><Paintbrush size={16}/>{t("Modifica colori","Edit colours")}</span>
    </button>
    {controls(colors,false)}
    {active&&<Modal title={t("Colori scacchiera","Board colours")} closeLabel={t("Annulla","Cancel")} onClose={()=>select(null)}>
      <div className="paint-sheet">
        <div className="paint-stage">
          <button type="button" aria-label={t("Ripristina colori iniziali","Reset initial colours")} onClick={()=>focus(active,colors)}><RotateCcw/></button>
          <Sample colors={draft}/>
          <button type="button" aria-label={t("Scambia i colori","Swap colours")} onClick={()=>focus(active,{...draft,light:draft.dark,dark:draft.light})}><ArrowLeftRight/></button>
        </div>
        {controls(draft,true)}
        <div className="paint-modes">
          <button aria-pressed={!mix} onClick={()=>{focus(active,draft);setMix(false);}}><SwatchBook/>{t("Palette","Palette")}</button>
          <button aria-pressed={mix} onClick={()=>setMix(true)}><SlidersHorizontal/>{t("Regola","Adjust")}</button>
        </div>
        {mix?<div className="paint-mixer">
          <label className="paint-hex"><i style={{background:draft[active]}}/>HEX #
            <input spellCheck={false} aria-invalid={!valid} maxLength={7} value={code}
              onChange={e=>{
                const next=e.target.value.replace(/^#/,"").slice(0,6);
                if(/^[0-9a-f]{6}$/i.test(next))change("#"+next.toLowerCase());
                else setCode(next);
              }}/>
          </label>
          {[t("Tonalità","Hue"),t("Saturazione","Saturation"),t("Luminosità","Lightness")].map((name,i)=>
            <label key={name}>{name}<input type="range" min="0" max={i===0?359:100} value={channels[i]}
              style={{background:gradients[i]}} onChange={e=>{
                const next=[...channels];next[i]=Number(e.target.value);change(hex(next),next);
              }}/></label>)}
        </div>:<div className="paint-swatches">
          {swatches.map(color=><button type="button" key={color} aria-label={color} aria-pressed={draft[active].toLowerCase()===color}
            onClick={()=>change(color)}><i style={{background:color}}>{draft[active].toLowerCase()===color&&<Check size={19} strokeWidth={4}/>}</i></button>)}
        </div>}
        {(!valid||same)&&<div role="status">{!valid?t("Inserisci 6 cifre esadecimali.","Enter 6 hex digits."):t("Scegli due colori diversi.","Choose two different colours.")}</div>}
        <button className="action" disabled={same||!valid} onClick={()=>{onChange(draft);select(null);}}><Check/>{t("Applica colori","Apply colours")}</button>
      </div>
    </Modal>}
  </>;
}
