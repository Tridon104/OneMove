"use client";
import {useState} from "react";
import {ArrowRight,MonitorOff,ShieldCheck} from "lucide-react";
import {RoyalCrest} from "./art/royal-crest";
import {Chest} from "./art/chest";
import {ChessPiece} from "./chess-piece";
import {openBilling,type CloudState} from "./cloud";
import {labels} from "@/lib/language";
import type {Progress} from "@/lib/progress";
import {todays} from "@/lib/video-rewards";

type Props={cloud:CloudState;progress:Progress;date:string;account:()=>void;collection:()=>void};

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
  const member=plan==="active"||plan==="ending";
  const remaining=Math.max(0,3-todays(progress.videos,date).length);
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
          <div><h2>{t("Zero banner","No banners")}</h2><p>{t("La Home resta libera anche dopo la sfida.","Keep your Home screen clear after each challenge.")}</p></div></li>
        <li><div className="perk-icon perk-loot"><Chest/></div>
          <div><h2>{t("3 bonus al giorno","3 daily bonuses")}</h2><p>{t("Raddoppia gli XP del forziere o continua Rush con una vita extra. Senza video.","Double your chest XP or get an extra Rush life. No videos required.")}</p></div></li>
        <li><div className="perk-icon perk-board"><ChessPiece type="n" color="w"/></div>
          <div><h2>{t("Scacchiere da provare","Try new boards")}</h2><p>{t("Usa un bonus per provare un tema per 24 ore o tre per creare il tuo.","Use one bonus to try a theme for 24 hours or three to design your own.")}</p></div></li>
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
  </article>;
}
