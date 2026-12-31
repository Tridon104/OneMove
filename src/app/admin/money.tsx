"use client";
import {useState} from "react";
import {economics,slots,formats,type MoneyData,type AdReport} from "@/lib/economics";
const currency=(cents:number)=> (cents/100).toLocaleString("it-IT",{style:"currency",currency:"EUR"});
const labels=["Home","Risultati","Archivio","Rush","Impara","Fine lezione","Coppa"];
const unit=(format:string)=>format==="strip"?"320 × 50":"300 × 250";

export function Money({data,today,save}:{data:MoneyData;today:string;save:(row?:AdReport)=>Promise<boolean>}){
  const min=new Date(Date.parse(today)-89*86400000).toISOString().slice(0,10);
  const [from,start]=useState(new Date(Date.parse(today)-29*86400000).toISOString().slice(0,10));
  const [to,end]=useState(today);
  const [source,select]=useState("");
  const [cost,spend]=useState("");
  const [busy,wait]=useState(false);
  const [status,tell]=useState("");
  const [date,onDate]=useState(today);
  const [format,onFormat]=useState<AdReport["format"]>("strip");
  const existing=data.reports.find(r=>r.day===date&&r.format===format);
  const sources=[...new Set([...data.traffic,...data.payments].map(r=>r.source))].sort();
  const m=economics(data,from,to,source);
  const total=m.banner+m.paid;
  const active=m.counts.active??0;
  const days=(Date.parse(to)-Date.parse(from))/86400000+1;
  async function submit(row?:AdReport){
    if(busy)return;
    wait(true);tell("");
    const ok=await save(row);
    wait(false);tell(ok?row?"Rendiconto salvato.":"Verifica eseguita. Controlla la copertura qui sotto.":"Operazione non riuscita.");
  }
  return <section>
    <h2>Web · Stripe e Adsterra · ultimi 90 giorni</h2>
    <p>Filtri per giorno dell’operazione in UTC. I costi inseriti qui servono al confronto e non vengono salvati.</p>
    <div className="acq-filter" onChange={e=>{if((e.target as HTMLInputElement).name!=="cost")spend("");}}>
      <label>Campagna<select value={source} onChange={e=>select(e.target.value)}>
        <option value="">Tutte</option>{sources.map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Dal<input type="date" min={min} max={to} value={from} onChange={e=>{if(e.target.value)start(e.target.value)}}/></label>
      <label>Al<input type="date" min={from} max={today} value={to} onChange={e=>{if(e.target.value)end(e.target.value)}}/></label>
      <label>Spesa (€)<input name="cost" type="number" step=".01" min="0" value={cost} onChange={e=>spend(e.target.value)}/></label>
    </div>
    <div className="acq-cards">
      <article><b>Premium lordo</b><strong>{currency(m.paid)}</strong><small>{m.starts} acquisti · {m.renewals} rinnovi</small></article>
      <article><b>Banner {source?"· stima":""}</b><strong>{m.entries?currency(m.banner):"Dati mancanti"}</strong><small>{Math.round(m.impressions)} impressioni · {m.entries}/{days*2} rendiconti</small></article>
      <article><b>Totale {source?"stimato":"registrato"}</b><strong>{currency(total)}</strong><small>{Number(cost)>0?"ROAS "+(total/100/Number(cost)).toFixed(2)+"×":"Inserisci la spesa per il ROAS"}</small></article>
      <article><b>Banner per attivo al giorno</b><strong>{active&&m.entries?(m.banner/100/active).toFixed(4)+" €":"–"}</strong><small>{active} giornate attive con consenso · eCPM {m.impressions?currency(m.banner*1000/m.impressions):"–"}</small></article>
    </div>
    <p>{m.counts.premiumView??0} aperture Premium · {m.counts.checkout??0} avvii checkout · {m.cancels} disdette · {m.ended} cessazioni</p>
    <small>Stripe prima di commissioni, imposte e rimborsi. I ricavi banner provengono dai rendiconti inseriti. Per campagna vengono ripartiti in proporzione agli spazi visibili misurati per formato e giorno. {currency(m.unallocated)} senza dati di ripartizione. L’attività comprende solo browser con consenso, inclusi gli abbonati. I dati incompleti rendono parziali anche i rapporti.</small>
    <h3>Spazi visibili misurati</h3>
    <p>{slots.map((s,i)=>labels[i]+" "+(m.counts["ad_"+s]??0)).join(" · ")}</p>
    <small>Almeno metà spazio in vista per un secondo dopo il caricamento dello script. Solo il circuito certifica le impressioni pagate.</small>
    <h3>Sincronizzazione Stripe</h3>
    <p>{data.checked?new Date(data.checked).toLocaleString("it-IT"):"Nessuna verifica registrata"} · {data.pending} clienti da aggiornare · {data.failed} errori</p>
    {data.failed>0&&<p role="alert">Dati parziali. Controlla i permessi di lettura di fatture e abbonamenti Stripe, poi riprova.</p>}
    <button className="action light" disabled={busy} onClick={()=>submit()}>Aggiorna da Stripe · fino a 40 clienti</button>
    <details><summary>Inserisci o correggi i ricavi Adsterra</summary>
      <p>Riporta un totale giornaliero per formato, in euro. Per un giorno senza ricavi inserisci zero. Usa lo stesso fuso orario.</p>
      <form className="cf-account" onSubmit={e=>{
        e.preventDefault();
        const fields=new FormData(e.currentTarget);
        if(existing&&!confirm("Sostituire il rendiconto del "+date+" per "+unit(format)+"?"))return;
        void submit({day:date,format,impressions:Number(fields.get("impressions")),cents:Math.round(Number(fields.get("eur"))*100)});
      }}>
        <label>Data UTC<input type="date" required min={min} max={today} value={date} onChange={e=>onDate(e.target.value)}/></label>
        <label>Banner<select value={format} onChange={e=>onFormat(e.target.value as AdReport["format"])}>{formats.map(f=><option key={f} value={f}>{unit(f)}</option>)}</select></label>
        <label>Impressioni<input key={date+format} name="impressions" required type="number" step="1" min="0" defaultValue={existing?.impressions}/></label>
        <label>Ricavo (€)<input key={date+format} name="eur" required type="number" step=".01" min="0" defaultValue={existing?existing.cents/100:""}/></label>
        <button className="action" disabled={busy}>{existing?"Correggi":"Salva"}</button>
      </form>
    </details>
    <p role="status">{busy?"Aggiornamento in corso…":status}</p>
  </section>;
}
