"use client";
import {BoardBadge} from "./art/board-badge";
import {Modal} from "./modal";
import {mobilePort,watchMobile} from "@/lib/mobile-ads";
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from "react";
import Script from "next/script";
import {CirclePlay,Gift,ChevronDown,Clock3,CheckCircle2,Info} from "lucide-react";
import {consentScript} from "@/lib/advertising";
import {rewardedEnabled,watch} from "@/lib/rewarded-ad";
import {labels,localName,type Language} from "@/lib/language";
import {loadProgress,saveProgress,type Progress} from "@/lib/progress";
import {ROYAL_BOARDS,LEVEL_BOARDS,THEMES,themeById} from "@/lib/rewards";
import {available,grantVideo,todays,type Colors,type Offer} from "@/lib/video-rewards";
import {playSound} from "@/lib/sound";
import {todayKey} from "@/lib/schedule";

const Context=createContext<{progress:Progress;now:number;enabled:boolean;pass:boolean}|null>(null);
export function Rewards({progress,ads,pass,children}:{progress:Progress;ads:boolean;pass:boolean;children:ReactNode}){
  const [now,tick]=useState(()=>Date.now());
  const v=progress.videos;
  useEffect(()=>{
    const refresh=()=>tick(Date.now());
    const timeouts=[v?.custom?.until,v?.trial?.until].map(end=>end&&end>Date.now()?window.setTimeout(refresh,Math.min(end-Date.now()+10,2147483647)):undefined);
    window.addEventListener("focus",refresh);
    const interval=setInterval(refresh,60000);
    return ()=>{clearInterval(interval);window.removeEventListener("focus",refresh);timeouts.forEach(timer=>clearTimeout(timer));};
  },[v?.custom?.until,v?.trial?.until]);
  const mobile=!!mobilePort();
  const enabled=pass||ads&&(mobile||rewardedEnabled);
  return <Context.Provider value={{progress,now,enabled,pass}}>
    {enabled&&!pass&&!mobile&&consentScript&&<Script src={consentScript} referrerPolicy="origin" strategy="afterInteractive"/>}
    {children}
  </Context.Provider>;
}

export function useTrial(){
  const state=useContext(Context);
  const v=state?.progress.videos;
  if(!state||!v?.equipped)return;
  if(v.equipped==="royal")return state.pass&&v.royal!=null?ROYAL_BOARDS[v.royal]:undefined;
  if(v.equipped==="studio")return state.pass?v.studio:undefined;
  const board=v[v.equipped];
  if(board&&board.until>Math.max(state.now,v.updated))return "id" in board?themeById(board.id):board;
}

export type BonusFaceProps={
  kind:Offer["kind"];label:string;language:Language;busy:boolean;pass:boolean;credits:number;parts:number;
};
export const AppBonusFace=createContext<((props:BonusFaceProps)=>ReactNode)|null>(null);

export function BonusCount({compact=false}:{compact?:boolean}){
  const ctx=useContext(Context);
  const renderFace=useContext(AppBonusFace);
  if(!renderFace||!ctx?.enabled)return null;
  const t=labels(ctx.progress.language);
  const remaining=Math.max(0,3-todays(ctx.progress.videos,todayKey()).length);
  if(compact)return <span className="prize-left">{remaining}/3 {t("rimasti","left")}</span>;
  return <div className="bonus-count">
    {remaining?t("Bonus rimasti oggi","Bonuses left today")+" · "+remaining+"/3":t("Nuovi bonus domani","More bonuses tomorrow")}
    <b aria-hidden="true">{[0,1,2].map(n=><i key={n} data-left={n<remaining}/>)}</b>
  </div>;
}

let playing=false;
function lockVideo(value:boolean){playing=value;}
export function Bonus({offer,label,resume}:{offer:Offer;label:string;resume?:(p:Progress)=>void}){
  const ctx=useContext(Context);
  const renderFace=useContext(AppBonusFace);
  const [confirmBoard,confirm]=useState<string>();
  const [received,setReceived]=useState(false);
  const [busy,setBusy]=useState(false);
  const [status,message]=useState("");
  const ref=useRef<AbortController|null>(null);
  useEffect(()=>()=>ref.current?.abort(),[]);
  if(!ctx?.enabled)return null;
  const {progress,now,pass}=ctx;
  const t=labels(progress.language);
  const count=todays(progress.videos,todayKey()).length;
  const credits=pass&&offer.kind==="custom"?Math.min(3-count,3-(progress.videos?.parts??0)):1;
  const ok=available(progress,offer,Math.max(now,progress.videos?.updated??0),pass);
  async function claim(){
    if(playing||!ok)return;
    lockVideo(true);setBusy(true);message("");setReceived(false);
    const controller=new AbortController();
    ref.current=controller;
    async function attempt(){
      if(controller.signal.aborted||!available(loadProgress(),offer,Date.now(),pass))return false;
      if(!pass){
        const earned=await (mobilePort()?watchMobile:watch)(controller.signal);
        if(!earned||controller.signal.aborted)return false;
      }
      const p=loadProgress();
      const at=Date.now();
      for(let i=0;i<credits;i++){
        if(!grantVideo(p,offer,at+i,pass))return false;
      }
      saveProgress(p);
      if(!controller.signal.aborted){
        setReceived(true);
        if(renderFace)playSound("good",p.muted);
        message(offer.kind==="custom"&&p.videos?.parts?t("Progresso salvato","Progress saved"):t("Premio ottenuto","Reward received"));
        resume?.(p);
      }
      return true;
    }
    try{
      const success=navigator.locks?await navigator.locks.request("cf-rewards",{ifAvailable:true},lock=>lock?attempt():false):await attempt();
      if(!success)message(pass?t("Premio non disponibile. Nessun bonus usato.","Reward unavailable. No credit used."):renderFace?t("Annuncio non disponibile o interrotto. Nessun bonus usato. Puoi riprovare o controllare la privacy AdMob.","Ad unavailable or closed early. No credit used. Retry or check AdMob privacy."):mobilePort()?t("Annuncio non disponibile o chiuso prima del premio. Controlla Privacy annunci AdMob nelle impostazioni.","Ad unavailable or closed early. Check AdMob privacy in Settings."):t("Video non completato o non disponibile. Controlla le preferenze in Privacy e dati.","Video incomplete or unavailable. Check your privacy preferences."));
    }catch{message(t("Servizio non disponibile.","Service unavailable."));}
    finally{lockVideo(false);setBusy(false);}
  }
  function request(){
    if(pass&&offer.kind==="trial"&&offer.board)confirm(offer.board);
    else void claim();
  }
  const confirmation=pass&&confirmBoard&&confirmBoard===offer.board&&ok&&<Modal title={t("Prova per 24 ore","Try for 24 hours")} closeLabel={t("Chiudi","Close")} onClose={()=>confirm(undefined)}>
    <div className="trial-confirm">
      <Preview colors={themeById(confirmBoard)}/>
      <strong>{localName(themeById(confirmBoard).name,progress.language)}</strong>
      <p>{t("La prova parte subito e costa 1 dei 3 bonus giornalieri. I tuoi colori restano salvati.","The trial starts now and costs 1 of your 3 daily credits. Your colours stay saved.")}</p>
      <button type="button" className="action" onClick={()=>{confirm(undefined);void claim();}}>{t("Usa 1 bonus","Use 1 credit")}</button>
      <button type="button" className="plain-btn" onClick={()=>confirm(undefined)}>{t("Annulla","Cancel")}</button>
    </div>
  </Modal>;
  if(renderFace)return <>
    {confirmation}
    {(ok||busy)&&<button type="button" className="cf-bonus" data-prize={offer.kind} disabled={busy} aria-busy={busy} onClick={request}>
      {renderFace({kind:offer.kind,label,language:progress.language,busy,pass,credits,parts:progress.videos?.parts??0})}
    </button>}
    {status&&<small role="status" className="prize-status" data-earned={received}>
      {received?<CheckCircle2 size={19}/>:<Info size={19}/>}{received&&offer.kind!=="custom"?label+" · ":""}{status}
    </small>}
  </>;
  return <>
    {confirmation}
    {(ok||busy)&&<button disabled={busy} className="cf-bonus" onClick={request}>
      {pass?<Gift/>:<CirclePlay/>}
      <span>{label}<small>{busy?t("Attendi…","Please wait…"):pass&&offer.kind==="freeze"?t("Incluso ogni 7 giorni","Included every 7 days"):pass?credits===1?t("Usa 1 bonus","Use 1 credit"):t("Usa bonus del piano","Use plan credits")+" × "+credits:mobilePort()?t("Guarda 1 annuncio","Watch 1 ad"):t("Guarda 1 video","Watch 1 video")}{!pass&&" · "+count+"/3 "+t("oggi","today")}</small></span>
    </button>}
    {status&&<small role="status">{status}</small>}
  </>;
}

function Preview({colors}:{colors:Colors}){
  return <div className="cf-board-preview" style={{borderColor:colors.rim}} aria-hidden="true">
    {Array.from({length:16},(_,i)=><span key={i} style={{background:(i+Math.floor(i/4))%2?colors.dark:colors.light}}/>)}
  </div>;
}

const palettes=[
  {name:["Aurora","Aurora"],light:"#f7eaff",dark:"#9557af",rim:"#412961"},
  {name:["Laguna reale","Royal lagoon"],light:"#d7fff1",dark:"#16868e",rim:"#13374a"},
  {name:["Ambra","Amber"],light:"#fff3c9",dark:"#cb7144",rim:"#763949"},
] as const;
export type ColourEditorProps={colors:Colors;language:Language;onChange:(c:Colors)=>void};
export const AppColourEditor=createContext<((props:ColourEditorProps)=>ReactNode)|null>(null);
export function BoardLab(){
  const renderEditor=useContext(AppColourEditor);
  const ctx=useContext(Context)!;
  const {progress,enabled,now,pass}=ctx;
  const v=progress.videos;
  const lang=progress.language,t=labels(lang);
  const locked=[...LEVEL_BOARDS,...THEMES].filter(x=>!progress.unlockedThemes.includes(x.id));
  const [id,select]=useState("");
  const trial=locked.find(x=>x.id===id)??locked[0];
  const [colors,pick]=useState<Colors>(()=>(pass&&v?.studio)||({light:v?.draft?.light??v?.custom?.light??"#fff3d4",dark:v?.draft?.dark??v?.custom?.dark??"#509a93",rim:v?.draft?.rim??v?.custom?.rim??"#203c55"}));
  function saveDesign(){
    if(!pass||colors.light===colors.dark)return;
    const draft=loadProgress();
    draft.videos={claims:[],parts:0,...draft.videos,updated:Date.now(),studio:{light:colors.light,dark:colors.dark,rim:colors.rim},equipped:"studio"};
    saveProgress(draft);
  }
  function equip(key?:"custom"|"trial"|"studio"){
    const draft=loadProgress();
    if(draft.videos){draft.videos.equipped=key;draft.videos.updated=new Date().getTime();saveProgress(draft);}
  }
  const clock=(end:number)=>new Date(end).toLocaleString(lang,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
  const remaining=3-todays(v,todayKey()).length;
  const inUse=v?.equipped==="studio"&&v.studio?.light===colors.light&&v.studio.dark===colors.dark&&v.studio.rim===colors.rim;
  const hasTrial=v?.trial&&v.trial.until>now;
  const activeBoard=hasTrial&&v?.trial?themeById(v.trial.id):undefined;
  const canTrial=enabled&&remaining>0&&trial&&!hasTrial;
  return <>
  <details className="cf-lab board-studio">
    <summary>
      <BoardBadge studio/>
      <span>{t("Crea la tua scacchiera","Design your board")}</span>
      <ChevronDown className="board-arrow" strokeWidth={3} aria-hidden="true"/>
    </summary>
    {pass?<p className="studio-included"><CheckCircle2 size={18}/>{t("Incluso in Premium · Nessun bonus","Included in Premium · No credits needed")}</p>:
      renderEditor?<BonusCount/>:enabled&&<p>{remaining?t(`Premi rimasti oggi · ${remaining}/3`,"Rewards left today · {0}/3", remaining):t("Limite raggiunto. Torna domani!","Daily limit reached. Come back tomorrow!")}</p>}
    {v?.custom&&v.custom.until>now&&<button type="button" className="cf-bonus" onClick={()=>equip(v.equipped==="custom"?undefined:"custom")}>
      <Preview colors={v.custom}/>
      <span>{t("Personalizzata","Custom")} · {v.equipped==="custom"?t("Disattiva","Unequip"):t("Usa","Equip")}<small>{t("Fino al","Until")} {clock(v.custom.until)}</small></span>
    </button>}
    {pass&&v?.studio&&<button className="cf-bonus" onClick={()=>equip(v.equipped==="studio"?undefined:"studio")}>
      <Preview colors={v.studio}/><span>{t("Personalizzata","Custom")} · {v.equipped==="studio"?t("Disattiva","Unequip"):t("Usa","Equip")}</span>
    </button>}
    {pass&&<div className="studio-colors">{palettes.map(p=><button type="button" key={p.rim} aria-pressed={p.rim===colors.rim&&p.light===colors.light&&p.dark===colors.dark} onClick={()=>pick(p)}>
      <Preview colors={p}/>{t(p.name[0],p.name[1])}</button>)}</div>}
    {(pass||!v?.custom||v.custom.until<=now)&&<>
      {renderEditor?renderEditor({colors,language:lang,onChange:pick}):<div className="cf-paints">
        <Preview colors={colors}/>
        {(["light","dark","rim"] as const).map((field,i)=><label key={field}>
          <input type="color" value={colors[field]} onChange={e=>pick({...colors,[field]:e.target.value})}/>
          {[t("Chiare","Light"),t("Scure","Dark"),t("Bordo","Rim")][i]}
        </label>)}
      </div>}
      {colors.light===colors.dark?<p>{t("Scegli due colori diversi.","Choose two different colours.")}</p>:pass?
        <button className="action studio-save" disabled={inUse} onClick={saveDesign}>
          {inUse?<><CheckCircle2 size={20}/>{t("Salvata e in uso","Saved and in use")}</>:t("Salva e usa","Save and use")}
        </button>:!enabled?
        <p>{renderEditor?t("Anteprima dei colori sul dispositivo.","Preview colours on this device."):t("Con Premium puoi salvare e usare i tuoi colori senza spendere bonus.","Save and play with your own colours at no credit cost with Premium.")}</p>:
        renderEditor&&remaining===0?null:<>
          <p>{renderEditor?t("Completa 3 annunci per sbloccare i colori. Puoi continuare domani.","Complete 3 ads to unlock your colours. You can continue tomorrow."):mobilePort()?t("Completa 3 annunci per usarla per 24 ore. Puoi continuare anche domani.","Complete 3 ads for 24 hours of access. Continue tomorrow if you like."):t("Completa 3 video per usarla per 24 ore. Puoi continuare anche domani.","Complete 3 videos to use it for 24 hours. You can continue tomorrow.")}</p>
          <Bonus offer={{kind:"custom",colors}} label={t("Colori personalizzati","Custom colours")+" · "+(v?.parts??0)+"/3"}/>
        </>}
    </>}
  </details>
  {(canTrial||hasTrial||pass&&trial)&&<details className="cf-lab board-loan" key={hasTrial?"active":"offer"} open={hasTrial||undefined}>
    <summary>
      <BoardBadge light={activeBoard?.light} dark={activeBoard?.dark}/>
      <span>{activeBoard?localName(activeBoard.name,lang):t("Prova una scacchiera bloccata","Try a locked board")}
        <small><Clock3 size={15} strokeWidth={2.6} aria-hidden="true"/>
          {hasTrial?t("Prova attiva","Trial active"):!remaining?t("Nuovi bonus domani","More bonuses tomorrow"):
            pass?t("24 ore · 1 bonus","24 hours · 1 credit"):t("Prova per 24 ore","Try for 24 hours")}
        </small>
      </span>
      <ChevronDown className="board-arrow" strokeWidth={3} aria-hidden="true"/>
    </summary>
    {v?.trial&&hasTrial&&<button type="button" className="cf-bonus" onClick={()=>equip(v.equipped==="trial"?undefined:"trial")}>
      <Preview colors={themeById(v.trial.id)}/>
      <span>{localName(themeById(v.trial.id).name,lang)} · {v.equipped==="trial"?t("Disattiva","Unequip"):t("Usa","Equip")}<small>{t("Fino al","Until")} {clock(v.trial.until)}</small></span>
    </button>}
    {!hasTrial&&renderEditor&&<BonusCount/>}
    {pass&&!hasTrial&&!remaining&&!renderEditor&&<p>{t("Nuovi bonus domani","More bonuses tomorrow")}</p>}
    {canTrial&&<>
      <div className="cf-paints"><Preview colors={trial}/>
        <select aria-label={t("Scacchiera da provare","Board to try")} value={trial.id} onChange={e=>select(e.target.value)}>
          {locked.map(x=><option key={x.id} value={x.id}>{localName(x.name,lang)}</option>)}
        </select>
      </div>
      <Bonus offer={{kind:"trial",board:trial.id}} label={t("Prova per 24 ore","Try for 24 hours")}/>
    </>}
  </details>}
  </>;
}
