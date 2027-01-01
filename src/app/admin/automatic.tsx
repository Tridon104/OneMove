"use client";
import {useState} from "react";
import {dailyEconomy,reportFresh,type GoogleData} from "@/lib/google-totals";
export type {GoogleData} from "@/lib/google-totals";
type Daily={day:string};
const eur=(n:number|null)=>n===null?"—":(n/1e6).toLocaleString("it-IT",{style:"currency",currency:"EUR"});
const catalogue:Record<string,string>={
  ok:"Piano attivo in Italia · 2,99 € al mese",
  permission:"Verifica i permessi di lettura del servizio in Play Console.",
  product:"Controlla il prodotto chessfive_premium su Google Play.",
  plan:"Verifica che il piano monthly sia attivo con rinnovo mensile.",
  region:"Il piano non è aperto a nuovi abbonati in Italia.",
  price:"Il prezzo italiano non corrisponde a 2,99 € al mese.",
  running:"Lettura del piano in corso…",
  error:"Piano non verificato. Controlla l’accesso all’API Google Play."
};
function stamp(ms:number){
  return new Date(ms).toLocaleString("it-IT",{dateStyle:"short",timeStyle:"short"});
}
export function Automatic({g,from,to,access,check}:{check:()=>Promise<boolean>;g:GoogleData;from:string;to:string;access:string}){
  const [checking,setChecking]=useState(false);
  const [result,setResult]=useState("");
  async function inspect(){
    setChecking(true);
    setResult("");
    try{
      const ok=await check();
      setResult(ok?"Stato aggiornato. Le verifiche eseguite negli ultimi due minuti non vengono ripetute.":"Aggiornamento non riuscito. Riprova tra poco.");
    }finally{setChecking(false)}
  }
  const [message,tell]=useState("");
  const period=(r:Daily)=>r.day>=from&&r.day<=to;
  const ads=g.ads.filter(period),admob=g.admob.filter(period),orders=g.sales.filter(period);
  const state=(provider:string)=>g.sync.find(s=>s.provider===provider);
  const plan=state("catalog");
  const test=g.billing==="test";
  const fresh=(s:ReturnType<typeof state>)=>reportFresh(s,g.asOf??Date.now());
  const planLabel=g.billing==="off"?"Configurazione Play assente o disabilitata.":
    !plan?"In attesa della verifica del piano.":plan.status==="ok"&&!fresh(plan)?"Verifica del piano da aggiornare.":catalogue[plan.status]||"Piano non verificato.";
  const extra=new Map<string,number>();
  for(const s of orders)if(s.currency!=="EUR")extra.set(s.currency,(extra.get(s.currency)??0)+s.micros);
  const daily=dailyEconomy(g,from,to,g.asOf);
  const n=daily.length;
  const complete=daily.filter(d=>d.margin!==null).length;
  const sum=(key:"banner"|"video"|"banners"|"videos")=>admob.reduce((v,r)=>v+r[key],0);
  const impressions=(n:number)=>admob.length?n.toLocaleString("it-IT")+" impressioni":"Impressioni non disponibili";
  const earned=admob.length?sum("banner")+sum("video"):null;
  const cost=ads.length?ads.reduce((v,r)=>v+r.micros,0):null;
  const net=daily.length&&daily.every(d=>d.play!==null)?orders.reduce((v,r)=>v+(r.currency==="EUR"?r.micros:0),0):null;
  const full=n>0&&complete===n;
  const total=n>0&&daily.every(d=>d.revenue!==null)?daily.reduce((total,row)=>total+(row.revenue??0),0):null;
  async function connect(which:"costs"|"admob"){
    tell("");
    const tab=which==="admob"?window.open("about:blank","_blank"):null;
    if(tab)tab.opener=null;
    try{
      const r=await fetch("/api/economy/"+which,{method:which==="costs"?"GET":"POST",headers:{authorization:"Bearer "+access},cache:"no-store"});
      if(!r.ok)throw Error();
      if(which==="admob"){
        if(!tab){tell("Consenti l’apertura di una nuova scheda per collegare Google.");return;}
        const target=new URL((await r.json()).url);
        if(target.origin!=="https://accounts.google.com")throw Error();
        tab.location.replace(target.href);
        tell("Torna qui dopo la conferma per vedere lo stato aggiornato.");
        return;
      }
      const a=document.createElement("a");
      a.href=URL.createObjectURL(await r.blob());a.download="ChessFive-Google-Ads.txt";a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch{tab?.close();tell("Collegamento non disponibile. Controlla l’accesso e la configurazione sul server.")}
  }
  return <div className="cf-finance">
    <div className="cf-plan">
      <div className="cf-plan-heading"><h3>Premium · Google Play</h3>
        <span>{test?"Solo test":g.billing==="live"?"Vendite abilitate":"Vendite sospese"}</span>
      </div>
      <strong>{planLabel}</strong>
      {g.billing!=="off"&&!!plan?.attempt&&<small>Ultimo controllo del catalogo · {stamp(plan.attempt)}</small>}
      {test&&<p>Usa lo stesso account autorizzato nel gioco e nel Play Store. Conferma solo con la carta di prova di Google.</p>}
      <p>{g.trialCount?<>Ordini di prova verificati negli ultimi 90 giorni · <b>{g.trialCount}</b> · ultimo il {g.lastTrial}</>:"Nessun ordine di prova verificato negli ultimi 90 giorni."}</p>
      {g.billing==="live"&&<p>{g.active} abbonamenti paganti verificati, di cui {g.ending} in scadenza senza rinnovo.</p>}
    </div>
    <div className="cf-sync">
      {(["admob","play","ads"] as const).map((provider,i)=>{
        const s=state(provider);
        const ok=fresh(s)&&(provider!=="play"||g.billing==="live");
        const note=provider==="play"&&test?"Solo test":provider==="play"&&g.billing==="off"?"Disabilitato":
          !s||s.status==="missing"?"Da collegare":s.status==="oauth"?"Riautorizza":s.status==="running"?"In aggiornamento":
          s.status==="pending"?"Ordini in verifica":s.status==="test"?"Solo test":s.status!=="ok"?"Verifica fallita":!ok?"Dati in ritardo":"Sincronizzato";
        return <article key={provider} data-ok={ok}>
          <b>{["AdMob","Google Play","Google Ads"][i]}</b><span>{note}</span>
          <small>{provider==="play"&&test?"Prove escluse dai ricavi":s?.success?"Ultimo aggiornamento · "+stamp(s.success):
            ["Autorizza il publisher","Verifica il servizio Play","Pianifica lo script ogni ora"][i]}</small>
        </article>;
      })}
    </div>
    <button className="plain-btn" disabled={checking} onClick={inspect}>{checking?"Controllo in corso…":"Verifica piano e aggiorna dati"}</button>
    <small role="status">{result||"Frequenze previste per la sincronizzazione · Play ogni 15 minuti, AdMob e script Ads ogni ora. Controlla l’orario effettivo sopra."}</small>
    <h3>Riepilogo economico</h3>
    <p>Dal {from.split("-").reverse().join("/")} al {to.split("-").reverse().join("/")}. Ogni servizio usa il proprio fuso orario. I dati più recenti possono cambiare.</p>
    <div className="acq-cards">{[
      ["AdMob · stima",eur(earned),admob.length+"/"+n+" giorni · "+impressions(sum("banners")+sum("videos"))],
      ["Google Play · netto EUR",eur(net),test?"Prove escluse dagli incassi":net===null?"In attesa della verifica":g.active+" abbonamenti paganti"],
      ["Google Ads",eur(cost),ads.length+"/"+n+" giorni · solo ChessFive"],
      ["Ricavi totali EUR",eur(total),"AdMob stimato + Play netto"],
      ["Margine dopo Ads",eur(full&&total!==null&&cost!==null?total-cost:null),complete+"/"+n+" giorni completi"],
      ["ROAS",full&&total!==null&&cost?(total/cost).toLocaleString("it-IT",{style:"percent",maximumFractionDigits:1}):"—",
        full&&cost===0?"Nessuna spesa registrata":"Ricavi totali / spesa Ads"],
      ["Banner",eur(admob.length?sum("banner"):null),impressions(sum("banners"))+" · eCPM "+eur(sum("banners")?1000*sum("banner")/sum("banners"):null)],
      ["Con premio",eur(admob.length?sum("video"):null),impressions(sum("videos"))+" · eCPM "+eur(sum("videos")?1000*sum("video")/sum("videos"):null)]
    ].map(([label,v,h])=><article key={label}><b>{label}</b><strong>{v}</strong><small>{h}</small></article>)}</div>
    {!!g.pending&&<p role="status">{g.pending} ordini Play in attesa di verifica nei 90 giorni. Il margine resta sospeso fino alla riconciliazione.</p>}
    {!full&&<p>Le singole fonti mostrano gli ultimi valori disponibili. Per i ricavi totali servono AdMob e Play aggiornati in euro per tutto il periodo. Margine e ROAS richiedono anche i costi Ads. Un trattino indica un dato non disponibile.</p>}
    <details><summary>Ricavi e spese per giorno · {complete}/{n} giorni completi</summary>
      <p>Il margine sottrae la spesa Ads alla somma di AdMob e Play netto. Il trattino indica dati mancanti, provvisori o di prova. Le valute diverse da EUR restano separate.</p>
      <div className="cf-finance-days">
        <table><thead><tr><th>Giorno</th><th>AdMob</th><th>Play EUR</th><th>Ads</th><th>Margine</th></tr></thead>
          <tbody>{daily.map(d=><tr key={d.day}><th scope="row">{d.day}</th><td>{eur(d.admob)}</td>
            <td>{eur(d.play)}{d.foreign?" + altre valute":""}</td><td>{eur(d.cost)}</td>
            <td><strong>{eur(d.margin)}</strong></td></tr>)}</tbody>
        </table>
      </div>
    </details>
    {!!orders.length&&<p>{orders.reduce((a,r)=>a+r.n-r.renewals,0)} primi ordini · {orders.reduce((a,r)=>a+r.renewals,0)} rinnovi · {orders.reduce((a,r)=>a+r.refunds,0)} ordini rimborsati in tutto o in parte. Il netto è aggiornato sulla data dell’ordine.</p>}
    {[...extra].map(([key,v])=><p key={key}>Play in valuta separata · {(v/1e6).toLocaleString("it-IT")} {key}</p>)}
    <details><summary>Gestisci collegamenti</summary>
      <button className="plain-btn" onClick={()=>connect("admob")}>{g.linked?"Riautorizza AdMob":"Collega AdMob con Google"}</button>
      <p>Usa il profilo del publisher. Google può chiedere di rinnovare il consenso.</p>
      <button className="plain-btn" onClick={()=>connect("costs")}>Scarica script privato per Google Ads</button>
      <p>Nell’account che termina in 6772 apri Strumenti → Azioni collettive → Script. Incolla lo script, autorizzalo, eseguilo e pianificalo ogni ora. L’anteprima non invia dati. Tieni lo script privato. Per le campagne senza ID app usa il prefisso ChessFive seguito da uno spazio.</p>
      <p role="status">{message}</p>
    </details>
  </div>;
}
