"use client";
import {measure} from "@/lib/metrics";
import {useEffect,useState} from "react";
import {ArrowRight,ChevronRight,Gift,Heart,Lightbulb,MonitorOff,Palette,PanelsTopLeft,ShieldCheck,Snowflake,Zap} from "lucide-react";
import {Modal} from "./modal";
import {RoyalCrest} from "./art/royal-crest";
import {Chest} from "./art/chest";
import {ChessPiece} from "./chess-piece";
import {openBilling,type CloudState} from "./cloud";
import {labels} from "@/lib/language";
import type {Progress} from "@/lib/progress";
import {todays} from "@/lib/video-rewards";

type Props={cloud:CloudState;progress:Progress;date:string;account:()=>void;collection:()=>void};

function balance(progress:Progress,date:string){
  return Math.max(0,3-todays(progress.videos,date).length);
}

export function PremiumLink({cloud,progress,date,open}:Pick<Props,"cloud"|"progress"|"date">&{open:()=>void}){
  const {user,offline,mismatch}=cloud;
  const member=user?.plan==="active"||user?.plan==="ending";
  if(offline||mismatch||!user||(!member&&(user.plan!=="available"||(!user.id&&!user.enabled))))return null;
  const t=labels(progress.language);
  return <button type="button" className="profile-shortcut premium-link" data-member={member} onClick={open}>
    <RoyalCrest/>
    <span><strong>ChessFive <b>Premium</b></strong>
      <small>{member?t("Bonus rimasti oggi","Bonuses left today")+" · "+balance(progress,date)+"/3":
        t("Zero banner · 3 bonus al giorno","No banners · 3 daily bonuses")}</small>
    </span>
    <ChevronRight size={20} strokeWidth={3} aria-hidden="true"/>
  </button>;
}

function BonusGuide({language,close}:{language:Progress["language"];close:()=>void}){
  const t=labels(language);
  const options=[
    [Heart,1,t("Vita extra in Rush","Extra Rush life"),t("Quando finisci le vite, una volta per partita.","When you run out of lives, once per game.")],
    [Zap,1,t("XP doppi","Double XP"),t("Raddoppia gli XP del forziere del giorno.","Double the XP from your daily chest.")],
    [Gift,1,t("Secondo forziere","Second chest"),t("Altri 50 XP dopo il primo forziere, una volta al giorno.","Get 50 extra XP after your first chest, once a day.")],
    [Snowflake,1,t("Salvaserie","Streak protection"),t("Ricaricalo se è vuoto, una volta ogni 7 giorni.","Refill it when empty, once every 7 days.")],
    [Lightbulb,1,t("Indizio tattico","Tactical clue"),t("In allenamento, fino a due volte al giorno.","In training, up to twice a day.")],
    [PanelsTopLeft,1,t("Prova una scacchiera","Try a board"),t("Scegli un tema bloccato in Collezione per 24 ore.","Try a locked theme in Collection for 24 hours.")],
    [Palette,3,t("Scacchiera personalizzata","Custom board"),t("Crea i tuoi colori per 24 ore. Puoi usare i 3 bonus anche in giorni diversi.","Design your own colours for 24 hours. You can spend the 3 credits over several days.")],
  ] as const;
  return <Modal title={t("I bonus Premium","Premium bonuses")} closeLabel={t("Chiudi","Close")} onClose={close}>
    <div className="premium-guide">
      <p>{t("Ogni giorno puoi usare 3 bonus senza guardare video. Scegli come spenderli mentre giochi.","You get 3 credits each day, with no videos. Choose how to spend them as you play.")}</p>
      <ul>{options.map(([Icon,cost,title,description])=>
        <li key={title}>
          <Icon aria-hidden="true" size={23} strokeWidth={2.6}/>
          <div><strong>{title}</strong><p>{description}</p></div>
          <b>{cost} {t("bonus",cost>1?"credits":"credit")}</b>
        </li>)}</ul>
    </div>
  </Modal>;
}

function NightSky(){
  return <div className="royal-sky" aria-hidden="true">
    {[[12,22,10],[25,15,5],[6,55,5],[20,66,8],[79,22,14],[91,47,7],[70,62,7],[86,85,5],[28,88,5],[55,12,4]].map(([x,y,size],i)=>
      <i key={i} style={{left:x+"%",top:y+"%",width:size,animationDelay:-i*.41+"s"}}/>)}
  </div>;
}

export function Premium({cloud,progress,date,account,collection}:Props){
  const {user,offline,mismatch}=cloud;
  const plan=user?.plan;
  const t=labels(progress.language);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  useEffect(()=>{measure("premiumView",false,true);},[]);
  const [guide,setGuide]=useState(false);
  const member=plan==="active"||plan==="ending";
  const remaining=balance(progress,date);
  const loading=!user&&!offline;
  const unavailable=offline||plan==="unknown"||!plan||plan==="off"||(!user?.id&&!user?.enabled);
  const manage=member||plan==="manage";
  const action=mismatch?t("Verifica account","Check account"):
    loading?t("Verifica in corso…","Checking…"):
    unavailable?t("Riprova","Retry"):
    manage?t("Gestisci abbonamento","Manage subscription"):
    !user?.id?t("Accedi per abbonarti","Sign in to subscribe"):t("Abbonati con Stripe","Subscribe with Stripe");
  const status=mismatch?t("Controlla l’account collegato prima di continuare.","Check your linked account before continuing."):
    offline?t("Connessione assente. Riprova quando sei online.","You’re offline. Reconnect and try again."):
    loading?null:plan==="unknown"?t("Non riusciamo a verificare il tuo abbonamento.","We couldn’t verify your membership."):
    unavailable?t("Premium al momento non è disponibile.","Premium is currently unavailable."):
    plan==="ending"?t("Rinnovo disattivato. I vantaggi restano attivi fino alla scadenza.","Renewal is off. Your benefits continue until the end of the term."):
    plan==="manage"?t("Controlla il pagamento su Stripe per riattivare Premium.","Check your payment on Stripe to resume Premium."):null;
  async function proceed(){
    if(mismatch){account();return;}
    if(unavailable){window.dispatchEvent(new Event("cf-refresh"));return;}
    if(!user?.id){account();return;}
    if(busy)return;
    setBusy(true);setError(false);
    try{await openBilling(manage?"portal":"checkout",user.id);}
    catch{setError(true);}
    finally{setBusy(false);}
  }
  return <article className="premium-page" aria-labelledby="premium-title">
    <header className="premium-hero">
      <NightSky/>
      <RoyalCrest/>
      <h1 id="premium-title">ChessFive <span>Premium</span></h1>
      <p>{member?t("Il tuo abbonamento è attivo","Your membership is active"):t("Tutto il gioco, senza pubblicità.","All the fun, ad-free.")}</p>
    </header>
    <div className="premium-body">
      <ul className="premium-perks">
        <li><div className="perk-icon perk-ads"><MonitorOff strokeWidth={2.6} aria-hidden="true"/></div>
          <div><h2>{t("Zero banner","No banners")}</h2><p>{t("Gioca, impara e consulta le classifiche senza pubblicità.","Play, learn and check rankings without ads.")}</p></div></li>
        <li><div className="perk-icon perk-loot"><Chest/></div>
          <div><h2><button type="button" className="premium-details" aria-haspopup="dialog" aria-label={t("3 bonus al giorno. Scopri i 7 premi","3 daily bonuses. Explore all 7 rewards")} onClick={()=>setGuide(true)}>
            {t("3 bonus al giorno","3 daily bonuses")}<ChevronRight size={18} strokeWidth={3} aria-hidden="true"/>
          </button></h2><p>{t("Scegli fra 7 premi, tra cui XP doppi e una vita in Rush. Senza video.","Pick from 7 rewards, including double XP and an extra Rush life. No videos.")}</p></div></li>
        <li><div className="perk-icon perk-board"><ChessPiece type="n" color="w"/></div>
          <div><h2>{t("Scacchiere da provare","Try new boards")}</h2><p>{t("Per 24 ore, prova un tema con 1 bonus o crea il tuo con 3.","For 24 hours, try a theme for 1 credit or design your own for 3.")}</p></div></li>
      </ul>
      <div className="premium-offer">
        {member&&!mismatch&&!offline&&<div className="premium-balance">
          <strong>{t("Bonus rimasti oggi","Bonuses left today")} · {remaining}/3</strong>
          <button type="button" onClick={collection}>{t("Collezione","Collection")} <ArrowRight size={17}/></button>
        </div>}
        {plan==="available"&&!unavailable&&!mismatch&&<p className="premium-price"><b>{t("2,99 €","€2.99")}</b> {t("al mese","per month")}</p>}
        {status&&<p className="premium-notice" role="status">{status}</p>}
        <button type="button" disabled={busy||loading} onClick={proceed} className="action premium-action">
          {busy?t("Apertura di Stripe…","Opening Stripe…"):action} <ArrowRight size={21} aria-hidden="true"/>
        </button>
        {error&&<p className="account-error" role="alert">{t("Stripe non si è aperto. Riprova tra poco.","Couldn’t open Stripe. Try again shortly.")}</p>}
        {!unavailable&&!mismatch&&<>
          {(plan==="available"||plan==="active")&&<p className="premium-fine">{plan==="active"&&t("2,99 € al mese. ","€2.99 per month. ")}{t("Rinnovo automatico. Disdici quando vuoi.","Auto-renews. Cancel anytime.")}</p>}
          <p className="premium-fine"><ShieldCheck size={16} aria-hidden="true"/>{t("Pagamento con Stripe · Venduto da PreventiGO","Payment via Stripe · Sold by PreventiGO")}</p>
        </>}
      </div>
    </div>
    {guide&&<BonusGuide language={progress.language} close={()=>setGuide(false)}/>}
  </article>;
}
