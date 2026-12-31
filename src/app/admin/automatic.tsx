"use client";
import {useState} from "react";
type Daily={day:string};
export type GoogleData={
  sync:{provider:string;status:string;success:number}[];
  ads:(Daily&{micros:number})[];
  admob:(Daily&{banner:number;video:number;banners:number;videos:number})[];
  sales:(Daily&{currency:string;micros:number;renewals:number;n:number;refunds:number})[];
  active:number;
};
const eur=(n:number|null)=>n===null?"—":(n/1e6).toLocaleString("it-IT",{style:"currency",currency:"EUR"});
export function Automatic({g,from,to,access}:{g:GoogleData;from:string;to:string;access:string}){
  const [message,tell]=useState("");
  const period=(r:Daily)=>r.day>=from&&r.day<=to;
  const ads=g.ads.filter(period),admob=g.admob.filter(period),orders=g.sales.filter(period);
  const state=(provider:string)=>g.sync.find(s=>s.provider===provider);
  const play=state("play");
  const extra=new Map<string,number>();
  for(const s of orders)if(s.currency!=="EUR")extra.set(s.currency,(extra.get(s.currency)??0)+s.micros);
  const n=1+(Date.parse(to)-Date.parse(from))/86400000;
  const sum=(key:"banner"|"video"|"banners"|"videos")=>admob.reduce((v,r)=>v+r[key],0);
  const earned=admob.length?sum("banner")+sum("video"):null;
  const cost=ads.length?ads.reduce((v,r)=>v+r.micros,0):null;
  const net=play?.success?orders.reduce((v,r)=>v+(r.currency==="EUR"?r.micros:0),0):null;
  const full=admob.length===n&&ads.length===n&&!extra.size&&play?.status==="ok"&&
    ["admob","ads","play"].every(k=>state(k)?.status==="ok"&&Date.now()-state(k)!.success<86400000);
  const total=full&&net!==null&&earned!==null?net+earned:null;
  async function connect(which:"costs"|"admob"){
    tell("");
    try{
      const r=await fetch("/api/economy/"+which,{method:which==="costs"?"GET":"POST",headers:{authorization:"Bearer "+access},cache:"no-store"});
      if(!r.ok)throw Error();
      if(which==="admob"){location.assign((await r.json()).url);return;}
      const a=document.createElement("a");
      a.href=URL.createObjectURL(await r.blob());a.download="ChessFive-Google-Ads.txt";a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch{tell("Collegamento non disponibile. Controlla l’accesso e la configurazione sul server.")}
  }
  return <section><h2>Sincronizzazione Google</h2>
    <p>Totali di ChessFive dal {from} al {to}. Giorni secondo il fuso dei rispettivi servizi. I dati più recenti possono cambiare.</p>
    <div className="acq-cards">{[
      ["AdMob · stima",eur(earned),admob.length+"/"+n+" giorni · "+(sum("banners")+sum("videos"))+" impressioni"],
      ["Google Play · netto EUR",eur(net),play?.status==="test"?"Solo test · esclusi dagli incassi":g.active+" abbonamenti attivi ora"],
      ["Google Ads",eur(cost),ads.length+"/"+n+" giorni · solo ChessFive"],
      ["Margine dopo Ads",eur(total!==null&&cost!==null?total-cost:null),total!==null&&cost?"ROAS "+(100*total/cost).toFixed(1)+"%":"Richiede dati completi"],
      ["Banner",eur(admob.length?sum("banner"):null),sum("banners")+" impressioni"],
      ["Con premio",eur(admob.length?sum("video"):null),sum("videos")+" impressioni"]
    ].map(([label,v,h])=><article key={label}><b>{label}</b><strong>{v}</strong><small>{h}</small></article>)}</div>
    {!!orders.length&&<p>{orders.reduce((a,r)=>a+r.n-r.renewals,0)} primi ordini · {orders.reduce((a,r)=>a+r.renewals,0)} rinnovi · {orders.reduce((a,r)=>a+r.refunds,0)} ordini rimborsati in tutto o in parte. Il netto è aggiornato sulla data dell’ordine.</p>}
    {[...extra].map(([key,v])=><p key={key}>Play in valuta separata · {(v/1e6).toLocaleString("it-IT")} {key}</p>)}
    {(["admob","play","ads"] as const).map((provider,i)=>{
      const s=state(provider);
      const note=!s||s.status==="missing"?"Da collegare":s.status==="oauth"?"Riautorizza":s.status==="running"?"In aggiornamento":
        s.status==="test"?"Modalità test":s.status!=="ok"?"Aggiornamento fallito":Date.now()-s.success>86400000?"Dati in ritardo":"Sincronizzato";
      return <p key={provider}><b>{["AdMob","Google Play","Google Ads"][i]}</b> · {note}{!!s?.success&&" · "+new Date(s.success).toLocaleString("it-IT")}</p>;
    })}
    <details><summary>Gestisci collegamenti</summary>
      <button className="plain-btn" onClick={()=>connect("admob")}>Collega AdMob con Google</button>
      <p>Usa il profilo del publisher. Google può chiedere di rinnovare il consenso.</p>
      <button className="plain-btn" onClick={()=>connect("costs")}>Scarica script privato per Google Ads</button>
      <p>Configuralo una sola volta nel cliente 6772 e pianifica ogni ora. Tieni lo script privato. Per le campagne senza ID app, usa il prefisso ChessFive seguito da uno spazio.</p>
      <p role="status">{message}</p>
    </details>
  </section>;
}
