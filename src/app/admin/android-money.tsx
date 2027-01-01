"use client";
import {Automatic,type GoogleData} from "./automatic";
import {useState} from "react";
import {fields,header,monetary,parseLedger,serialize,totals,unassigned,type Entry} from "@/lib/android-money";

export type AndroidData={google:GoogleData;today:string;ledger:Entry[];orders:{day:string;test:number;n:number}[];android:{day:string;source:string;event:string;n:number}[]};
const titles=["Spesa €","Installazioni","Impressioni banner","Banner €","Impressioni video","Video €","Play netto prima dei rimborsi €","Rimborsi €","Nuovi abbonati","Rinnovi"];
const euro=(n:number|null)=>n===null?"—":(n/100).toLocaleString("it-IT",{style:"currency",currency:"EUR"});
const per=(n:number|null,d:number|null,factor=1)=>n!==null&&d?euro(n*factor/d):"—";
export function AndroidMoney({data,save,access,check}:{check:()=>Promise<boolean>;access:string;data:AndroidData;save:(csv:string)=>Promise<boolean>}){
  const {today,ledger,orders,android}=data;
  const ago=(days:number)=>new Date(Date.parse(today)-days*86400000).toISOString().slice(0,10);
  const [first,start]=useState(ago(29)),[last,end]=useState(today),[source,choose]=useState("");
  const [msg,tell]=useState(""),[busy,wait]=useState(false),[draft,edit]=useState<Entry>();
  const [following,follow]=useState(true);
  const from=following?ago(29):first,to=following?today:last;
  const sources=[...new Set([unassigned,"play/organic/other","play-google/cpc/launch",...ledger.map(r=>r.source),...android.map(r=>r.source)])];
  const within=(r:{day:string;source?:string})=>r.day>=from&&r.day<=to&&(!source||source===r.source);
  const rows=ledger.filter(within),{cost,sum,revenue,margin,roas}=totals(rows);
  const count=(e:string)=>android.filter(r=>within(r)&&r.event===e).reduce((n,r)=>n+r.n,0);
  const verified=(test:number)=>orders.filter(r=>within(r)&&r.test===test).reduce((n,r)=>n+r.n,0);
  const days=new Set(rows.map(r=>r.day)).size;
  const span=1+(Date.parse(to)-Date.parse(from))/86400000;
  async function submit(csv:string){
    if(busy)return;
    try{
      const input=parseLedger(csv,today);
      const n=input.filter(i=>ledger.some(r=>r.day===i.day&&r.source===i.source)).length;
      if(!confirm("Salvare "+input.length+" righe Android? "+n+" righe esistenti verranno sostituite integralmente."))return;
      wait(true);
      if(!await save(csv))throw Error("Salvataggio non riuscito.");
      edit(undefined);tell("Salvate "+input.length+" righe.");
    }catch(e){tell(String(e));}finally{wait(false);}
  }
  const csv=[header,...rows.map(serialize)].join("\n");
  return <section><h2>Android · risultati economici</h2>
    <div className="acq-filter"><label>Dal<input type="date" min={ago(89)} max={to} value={from} onChange={e=>{if(e.target.value){follow(false);end(to);start(e.target.value)}}}/></label>
      <label>Al<input type="date" min={from} max={today} value={to} onChange={e=>{if(e.target.value){follow(false);start(from);end(e.target.value)}}}/></label>
      {!following&&<button className="plain-btn" onClick={()=>follow(true)}>Ultimi 30 giorni</button>}</div>
    <Automatic check={check} g={data.google} from={from} to={to} access={access}/>
    <details><summary>Archivio manuale · separato dai dati Google</summary>
    <div className="acq-filter">      <label>Campagna archivio<select value={source} onChange={e=>choose(e.target.value)}><option value="">Tutte</option>{sources.map(s=><option key={s}>{s}</option>)}</select></label></div>
    <p>{days}/{span} giorni con rendiconto · UTC. I totali coprono solo le righe inserite. Un trattino indica dati mancanti o un rapporto non calcolabile.</p>
    <div className="acq-cards">{[
      ["Entrate",euro(revenue),"AdMob + Play meno rimborsi"],["Spesa",euro(cost),(sum("installs")??"—")+" installazioni"],
      ["Margine dopo Ads",euro(margin),"ROAS "+(roas===null?"—":roas.toFixed(1)+"%")],
      ["Banner",euro(sum("bannerCents")),"eCPM "+per(sum("bannerCents"),sum("banners"),1000)],
      ["Video",euro(sum("videoCents")),"eCPM "+per(sum("videoCents"),sum("videos"),1000)],
      ["Play",euro(sum("playCents")),"Rimborsi "+euro(sum("refunds"))],
      ["Costo per installazione",per(cost,sum("installs")),"Nuovi abbonati "+(sum("starts")??"—")],
      ["Costo per abbonato",per(cost,sum("starts")),"Rinnovi "+(sum("renewals")??"—")],
    ].map(([label,v,h])=><article key={label}><b>{label}</b><strong>{v}</strong><small>{h}</small></article>)}</div>
    {!source&&<p>Ordini distinti rilevati alla verifica Play · {verified(0)} reali · {verified(1)} di prova. Per gli importi fanno fede i rendiconti.</p>}
    <p>Statistiche facoltative · {count("active")} giornate attive · {count("firstDailyFinish")} prime sfide completate · {count("premiumView")} visite Premium · {count("playCheckout")} avvii di acquisto.</p>
    <details open={!!draft||undefined}><summary>Rendiconti Android · inserisci o importa</summary>
      <p>Una riga per giorno e campagna. Usa unassigned per valori senza attribuzione. Evita di riportare anche il totale se hai già suddiviso le cifre per campagna. Inserisci 0 per importi nulli, lascia vuoti quelli ignoti. Escludi i test.</p>
      <form className="acq-filter" key={draft?draft.day+draft.source:"new"} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void submit(header+"\n"+["day","source",...fields].map(k=>f.get(k)).join(";"))}}>
        <label>Giorno<input type="date" name="day" required min={ago(89)} max={today} defaultValue={draft?.day??today}/></label>
        <label>Campagna<input name="source" required list="android-sources" defaultValue={draft?.source??(source||unassigned)}/></label>
        <datalist id="android-sources">{sources.map(s=><option key={s} value={s}/>)}</datalist>
        {fields.map((k,i)=><label key={k}>{titles[i]}<input name={k} type="number" min="0" step={monetary(k)?".01":"1"} defaultValue={draft?.[k]==null?"":draft[k]/(monetary(k)?100:1)}/></label>)}
        <button className="action" disabled={busy}>Salva riga</button></form>
      <a className="plain-btn" download="chessfive-android.csv" href={"data:text/csv;charset=utf-8,"+encodeURIComponent(csv)}>Scarica CSV filtrato con intestazioni</a>
      <label>Importa lo stesso formato<input type="file" accept=".csv" disabled={busy} onChange={async e=>{
        const file=e.target.files?.[0];e.target.value="";
        if(file&&file.size<=100000)await submit(await file.text());else tell("Seleziona un CSV entro 100 kB.");
      }}/></label>
    </details>
    <p role="status">{msg}</p>
    {rows.length>0&&<details><summary>Modifica rendiconti ({rows.length})</summary>{rows.map(r=><button key={r.day+r.source} className="plain-btn" onClick={()=>edit(r)}>{r.day} · {r.source} · {euro(totals([r]).revenue)}</button>)}</details>}
  </details></section>;
}
