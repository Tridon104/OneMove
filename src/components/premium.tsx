"use client";
import {PlayOffer} from "./play-pass";
import {isPlayApp} from "@/lib/play-app";
import {RoyalBoards} from "./royal-boards";
import {Insights} from "./daily-summary";
import {measure} from "@/lib/metrics";
import {useEffect,useState} from "react";
import {ArrowRight,ChartNoAxesCombined,ChevronRight,Gift,Heart,Lightbulb,MonitorOff,Palette,PanelsTopLeft,ShieldCheck,Snowflake,Zap} from "lucide-react";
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
    [Snowflake,0,t("Salvaserie","Streak protection"),t("Ricaricalo se è vuoto, una volta ogni 7 giorni.","Refill it when empty, once every 7 days.")],
    [Lightbulb,1,t("Indizio tattico","Tactical clue"),t("In allenamento, fino a due volte al giorno.","In training, up to twice a day.")],
    [PanelsTopLeft,1,t("Prova una scacchiera","Try a board"),t("Scegli un tema bloccato in Collezione per 24 ore.","Try a locked theme in Collection for 24 hours.")],
    [Palette,0,t("Scacchiera personalizzata","Custom board"),t("Scegli una palette o crea i tuoi colori. Puoi cambiarli senza limiti finché sei abbonato.","Choose a palette or make your own. Change it as often as you like while subscribed.")],
  ] as const;
  return <Modal title={t("I bonus Premium","Premium bonuses")} closeLabel={t("Chiudi","Close")} onClose={close}>
    <div className="premium-guide">
      <p>{t("Ogni giorno puoi usare 3 bonus senza guardare video. Scegli come spenderli mentre giochi.","You get 3 credits each day, with no videos. Choose how to spend them as you play.")}</p>
      <ul>{options.map(([Icon,cost,title,description])=>
        <li key={title}>
          <Icon aria-hidden="true" size={23} strokeWidth={2.6}/>
          <div><strong>{title}</strong><p>{description}</p></div>
          <b>{cost?cost+" "+t("bonus","credit"):t("Inclusa","Included")}</b>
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
  const native=isPlayApp();
  const {user,offline,mismatch}=cloud;
  const plan=user?.plan;
  const t=labels(progress.language);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  useEffect(()=>{measure("premiumView",false,true);},[]);
  const [guide,setGuide]=useState(false);
  const member=!mismatch&&(plan==="active"||plan==="ending");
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
      {!native&&plan==="available"&&!unavailable&&!mismatch&&<button className="plan-jump" onClick={()=>{
        const target=document.getElementById("monthly-plan");
        target?.focus({preventScroll:true});
        target?.scrollIntoView({block:"center"});
      }}>{t("2,99 € al mese · Vedi piano","€2.99 per month · View plan")} <ChevronRight size={17}/></button>}
    </header>
    <div className="premium-body">
      <RoyalBoards progress={progress} member={member&&!mismatch&&!offline}/>
      <ul className="premium-perks">
        <li><div className="perk-icon perk-analysis"><ChartNoAxesCombined/></div>
          <div><h2>{t("Pico Coach illimitato","Unlimited Pico Coach")}</h2><p>{t("Ripeti le serie mirate senza limiti. Scopri i progressi per tecnica ogni settimana e scegli le sciarpe Oro reale e Oceano.","Repeat focused sets anytime. Track each skill weekly and equip the Royal gold and Ocean scarves.")}</p></div></li>
        <li><div className="perk-icon perk-ads"><MonitorOff strokeWidth={2.6} aria-hidden="true"/></div>
          <div><h2>{t("Zero banner","No banners")}</h2><p>{t("Gioca, impara e consulta le classifiche senza pubblicità.","Play, learn and check rankings without ads.")}</p></div></li>
        <li><div className="perk-icon perk-loot"><Chest/></div>
          <div><h2><button type="button" className="premium-details" aria-haspopup="dialog" aria-label={t("3 bonus al giorno. Scopri i 7 premi","3 daily bonuses. Explore all 7 rewards")} onClick={()=>setGuide(true)}>
            {t("3 bonus al giorno","3 daily bonuses")}<ChevronRight size={18} strokeWidth={3} aria-hidden="true"/>
          </button></h2><p>{t("Raddoppia gli XP del forziere o recupera una vita in Rush. In più, una ricarica salvaserie ogni 7 giorni.","Double chest XP or regain a Rush life. Plus a free streak refill every 7 days.")}</p></div></li>
        <li><div className="perk-icon perk-board"><ChessPiece type="n" color="w"/></div>
          <div><h2>{t("La tua scacchiera","Your own board")}</h2><p>{t("Crea e salva i tuoi colori senza spendere bonus. Puoi usarli finché sei abbonato.","Create and save custom colours at no credit cost. Play with them throughout your membership.")}</p></div></li>
        {!member&&<li><div className="perk-icon perk-analysis"><ChartNoAxesCombined/></div>
          <div><h2>{t("Scopri dove migliorare","Know what to practise")}</h2><p>{t("Confronta precisione per difficoltà e tempo medio delle sfide degli ultimi 30 giorni.","Explore first-try rates by difficulty and average time for your last 30 days.")}</p></div></li>}
      </ul>
      {member&&!mismatch&&<Insights date={date} progress={progress}/>}
      <div className="premium-offer" id="monthly-plan" tabIndex={-1}>
        {member&&!mismatch&&!offline&&<div className="premium-balance">
          <strong>{t("Bonus rimasti oggi","Bonuses left today")} · {remaining}/3</strong>
          <button type="button" onClick={collection}>{t("Collezione","Collection")} <ArrowRight size={17}/></button>
        </div>}
        {native?<PlayOffer key={user?.id} language={progress.language} cloud={cloud} member={member} account={account} collection={collection}/>:user?.play?<p>{t("Gestisci il tuo abbonamento da Google Play.","Manage your membership on Google Play.")}</p>:<>
        {plan==="available"&&!unavailable&&!mismatch&&<p className="premium-price"><b>{t("2,99 €","€2.99")}</b> {t("al mese","per month")}</p>}
        {status&&<p className="premium-notice" role="status">{status}</p>}
        <button type="button" disabled={busy||loading} onClick={proceed} className="action premium-action">
          {busy?t("Apertura di Stripe…","Opening Stripe…"):action} <ArrowRight size={21} aria-hidden="true"/>
        </button>
        {error&&<p className="account-error" role="alert">{t("Stripe non si è aperto. Riprova tra poco.","Couldn’t open Stripe. Try again shortly.")}</p>}
        {!unavailable&&!mismatch&&<>
          {(plan==="available"||plan==="active")&&<p className="premium-fine">{plan==="active"&&t("2,99 € al mese. ","€2.99 per month. ")}{t("Rinnovo automatico. Disdici da Account prima della prossima scadenza.","Auto-renews. Cancel in Account before your next billing date.")}</p>}
          <p className="premium-fine"><ShieldCheck size={16} aria-hidden="true"/>{t("Pagamento con Stripe · Venduto da PreventiGO","Payment via Stripe · Sold by PreventiGO")}</p>
          <p className="premium-fine"><a href="/?view=terms" target="_blank" rel="noreferrer">{t("Condizioni e recesso","Terms and withdrawal")}</a> · <a href="/?view=privacy" target="_blank" rel="noreferrer">Privacy</a></p>
        </>}
      </>}
      </div>
    </div>
    {guide&&<BonusGuide language={progress.language} close={()=>setGuide(false)}/>}
  </article>;
}
