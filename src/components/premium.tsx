"use client";
import {AppArt} from "./app-art";
import {Pico} from "./art/pico";
import {PlayOffer} from "./play-pass";
import {isPlayApp} from "@/lib/play-app";
import {RoyalBoards} from "./royal-boards";
import {Insights} from "./daily-summary";
import {measure} from "@/lib/metrics";
import {useEffect,useState} from "react";
import {ArrowRight,ChartNoAxesCombined,ChevronRight,Gift,Heart,Lightbulb,MonitorOff,PanelsTopLeft,ShieldCheck,Snowflake,Zap} from "lucide-react";
import {Modal} from "./modal";
import {RoyalCrest} from "./art/royal-crest";
import {Chest} from "./art/chest";
import {ChessPiece} from "./chess-piece";
import {openBilling,type CloudState} from "./cloud";
import {labels} from "@/lib/language";
import type {Progress} from "@/lib/progress";
import {todays} from "@/lib/video-rewards";

type Props={cloud:CloudState;progress:Progress;date:string;account:()=>void;collection:(target:"boards"|"scarves")=>void;coach:()=>void};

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
    [Lightbulb,1,t("Indizio tattico","Tactical clue"),t("In allenamento, fino a due volte al giorno.","In training, up to twice a day.")],
    [PanelsTopLeft,1,t("Prova una scacchiera","Try a board"),t("Scegli un tema bloccato in Collezione per 24 ore.","Try a locked theme in Collection for 24 hours.")],
  ] as const;
  return <Modal title={t("I bonus Premium","Premium bonuses")} closeLabel={t("Chiudi","Close")} onClose={close}>
    <div className="premium-guide">
      <p>{t("Ogni giorno hai 3 bonus in totale. Ogni azione qui sotto ne usa 1, senza video.","You get 3 credits in total each day. Each action below uses 1 credit, with no videos.")}</p>
      <ul>{options.map(([Icon,cost,title,description])=>
        <li key={title}>
          <Icon aria-hidden="true" size={23} strokeWidth={2.6}/>
          <div><strong>{title}</strong><p>{description}</p></div>
          <b>{cost+" "+t("bonus","credit")}</b>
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

export function Premium({cloud,progress,date,account,collection,coach}:Props){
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
    <header className="premium-hero" data-active={member}>
      <NightSky/>
      <RoyalCrest/>
      <h1 id="premium-title">ChessFive <span>Premium</span></h1>
      <p>{member?plan==="ending"?t("Attivo fino alla scadenza","Active until expiry"):t("Abbonamento attivo","Membership active"):t("Tutto il gioco, senza pubblicità.","All the fun, ad-free.")}</p>
      {!native&&plan==="available"&&!unavailable&&!mismatch&&<button className="plan-jump" onClick={()=>{
        const target=document.getElementById("monthly-plan");
        target?.focus({preventScroll:true});
        target?.scrollIntoView({block:"center"});
      }}>{t("2,99 € al mese · Vedi piano","€2.99 per month · View plan")} <ChevronRight size={17}/></button>}
    </header>
    <div className="premium-body">
      <button type="button" className="daily-wallet" aria-haspopup="dialog" onClick={()=>setGuide(true)}>
        <span className="wallet-art" aria-hidden="true"><Chest/></span>
        <span className="wallet-copy">
          <strong>{member?t("Bonus di oggi","Today’s credits"):t("3 bonus al giorno","3 daily bonuses")}</strong>
          {member&&<span className="wallet-meter" aria-hidden="true">{[0,1,2].map(n=><i key={n} data-full={n<remaining}/>)}</span>}
          <span>{member&&!remaining?t("Domani ne avrai di nuovo 3","Back to 3 tomorrow"):t("1 bonus per premio, senza video","1 credit per reward, no videos")}</span>
          <b>{t("Come usarli","How to use them")} <ChevronRight size={16} strokeWidth={3}/></b>
        </span>
        {member&&<strong className="wallet-count">{remaining}/3</strong>}
      </button>
      <h2 className="pass-heading">{t("Incluso senza usare bonus","Included at no credit cost")}</h2>
      <div className="pass-tools">
        {[
          {title:t("Pico Coach illimitato","Unlimited Pico Coach"),description:t("Ripeti gli esercizi mirati e segui i progressi settimanali.","Repeat focused drills and track weekly progress."),art:<Pico mood="think"/>,style:"coach",open:coach},
          {title:t("Crea la tua scacchiera","Design your board"),description:t("Salva e cambia i colori quando vuoi.","Save and change your colours anytime."),art:<ChessPiece type="n" color="w"/>,style:"board",open:()=>collection("boards")},
          {title:t("Personalizza Pico","Customise Pico"),description:t("Sciarpe Oro reale e Oceano","Royal gold and Ocean scarves"),art:<AppArt kind="tile-scarves"><Pico mood="wave"/></AppArt>,style:"scarves",open:()=>collection("scarves")},
          {title:t("Zero banner","No banners"),description:t("Nessuna pubblicità mentre giochi.","Play without ads."),art:<MonitorOff/>,style:"ads"},
          {title:t("Salvaserie","Streak protection"),description:t("Ricaricalo se è vuoto, una volta ogni 7 giorni.","Refill it when empty, once every 7 days."),art:<Snowflake/>,style:"analysis"},
          ...member?[]:[{title:t("Analisi degli ultimi 30 giorni","Last 30 days"),description:t("Confronta precisione per difficoltà e tempo medio delle sfide degli ultimi 30 giorni.","Explore first-try rates by difficulty and average time for your last 30 days."),art:<ChartNoAxesCombined/>,style:"analysis"}]
        ].map(({title,description,art,style,open})=>{
          const content=<><span aria-hidden="true" className={"perk-icon perk-"+style}>{art}</span>
            <span><strong>{title}</strong><small>{description}</small></span></>;
          return member&&open?<button key={style} data-tool={style} type="button" onClick={open}>{content}<ChevronRight size={18} strokeWidth={3}/></button>:
            <div key={title}>{content}</div>;
        })}
      </div>
      <RoyalBoards progress={progress} member={member&&!offline}/>
      {member&&!mismatch&&<Insights date={date} progress={progress}/>}
      <div className="premium-offer" id="monthly-plan" tabIndex={-1}>
        {native?<PlayOffer key={user?.id} language={progress.language} cloud={cloud} member={member} account={account}/>:user?.play?<p>{t("Gestisci il tuo abbonamento da Google Play.","Manage your membership on Google Play.")}</p>:<>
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
