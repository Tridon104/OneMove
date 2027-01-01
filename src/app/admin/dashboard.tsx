"use client";
import {AndroidMoney,type AndroidData} from "./android-money";
import {Money} from "./money";
import type {MoneyData,AdReport} from "@/lib/economics";
import {acquisition} from "@/lib/acquisition";
import {useEffect,useRef,useState} from "react";

type Report={id:string;type:string;created:number;context:string;note:string;release:string};
type Data=AndroidData&{
  today:string;money:MoneyData;
  mail?:{next:number|null;used:number;login:number;reminder:number};
  funnel:{cohort:string;source:string;event:string;n:number}[];
  daily:{day:string;event:string;total:number}[];
  reports:Report[];
};
const columns={
  joined:"Adesioni",landing:"Landing",demoMove:"Mossa demo",demoWin:"Matto demo",demoContinue:"Dalla demo",demoSkip:"Salta demo",
  firstMove:"Prima mossa",completedFirst:"Sfida D0",firstDailyFinish:"Prima sfida",account:"Nuovi account",
  dailyCohort:"Sfida D0 misurabile",dailyCompletedD1:"Sfida D1",dailyCompletedD7:"Sfida D7",dailyCompletedD30:"Sfida D30",
  completedD1:"Apre D1",playedD1:"Gioca D1",completedD7:"Apre D7",playedD7:"Gioca D7",completedD30:"Apre D30",playedD30:"Gioca D30",
  playCheckout:"Avvio acquisto Play",playActivated:"Prima attivazione Play",firstShare:"Condivide",group_create:"Gruppi",group_join:"Inviti accettati",reminder:"Promemoria"
};
const rate=(count:number,total:number)=>total?(100*count/total).toLocaleString("it-IT",{maximumFractionDigits:1})+"%":"–";
export function Dashboard(){
  const [key,setKey]=useState("");
  const [data,setData]=useState<Data>();
  const [error,setError]=useState(false);
  const [source,setSource]=useState("");
  const [cost,setCost]=useState("");
  const [from,setFrom]=useState("");
  const [to,setTo]=useState("");
  const generation=useRef(0);
  async function load(action="view",id?:string,report?:AdReport|string){
    if(id&&!confirm(action==="rename"?"Rimuovere il nome e impedirne il riutilizzo?":"Eliminare la segnalazione?"))return;
    const request=++generation.current;
    try{
      const r=await fetch("/api/admin",{method:"POST",headers:{authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({action,id,report}),credentials:"omit",cache:"no-store"});
      if(!r.ok)throw Error();
      const value=await r.json();
      if(generation.current!==request)return false;
      setData(value);setError(false);return true;
    }catch{if(generation.current!==request)return false;if(action!=="ledger"&&action!=="checkGoogle")setData(undefined);setError(true);return false;}
  }
  useEffect(()=>{
    if(!data||!key)return;
    const abort=new AbortController();
    // The health route schedules due Google reports after responding, even
    // when the dashboard is the only traffic. No admin credentials required.
    if(!document.hidden)void fetch("/api/status",{credentials:"omit",cache:"no-store",signal:abort.signal}).catch(()=>{});

    const update=async()=>{
      if(document.hidden)return;
      const request=generation.current;
      try{
        const r=await fetch("/api/admin",{method:"POST",headers:{authorization:"Bearer "+key,
          "Content-Type":"application/json"},body:'{"action":"view"}',credentials:"omit",cache:"no-store",signal:abort.signal});
        if(!r.ok)throw Error();
        const value=await r.json();
        if(!abort.signal.aborted&&request===generation.current){setData(value);setError(false)}
      }catch{if(!abort.signal.aborted&&request===generation.current)setError(true)}
    };
    // A cold worker can still be reading Play when the first response arrives.
    // Poll briefly while work is in flight, then return to the five-minute cadence.
    const {sync,asOf,billing}=data.google;
    const pending=sync.some(s=>s.status==="running"&&s.attempt&&asOf&&asOf-s.attempt<90000);
    const firstCheck=billing!=="off"&&!sync.some(s=>s.provider==="catalog");
    const timer=setInterval(update,pending||firstCheck?4000:300000);
    document.addEventListener("visibilitychange",update);
    return ()=>{clearInterval(timer);abort.abort();document.removeEventListener("visibilitychange",update)};
  },[key,data]);
  const sources=[...new Set(data?.funnel.map(f=>f.source))];
  const selected=(data?.funnel??[]).filter(f=>(!source||f.source===source)&&(!from||f.cohort>=from)&&(!to||f.cohort<=to));
  const {rows,totals,returns}=acquisition(selected,data?.today??"");
  const price=(n:number)=>cost&&Number(cost)>=0&&n?(Number(cost)/n).toLocaleString("it-IT",{style:"currency",currency:"EUR"}):"–";
  const cards=[
    ["Prima mossa",totals.firstMove],["Prima sfida completata",totals.firstDailyFinish],
    ["Nuovo account",totals.account],["Prima condivisione",totals.firstShare],
    ["Prima attivazione Play",totals.playActivated]
  ] as const;
  return <main className="cf-guide" lang="it">
    <h1>ChessFive · Gestione</h1>
    <form className="cf-account" onSubmit={e=>{e.preventDefault();void load();}}>
      <label>Chiave amministratore<input autoComplete="off" type="password" value={key} onChange={e=>{generation.current++;setKey(e.target.value);setData(undefined)}} required/></label>
      <button className="action">Aggiorna</button>
      {data&&<button type="button" onClick={()=>{generation.current++;setKey("");setData(undefined);}}>Esci</button>}
      {error&&<p role="alert">Accesso negato o servizio non disponibile.</p>}
    </form>
    {data&&<>
      <AndroidMoney check={async()=>!!await load("checkGoogle")} access={key} data={data} save={async csv=>!!await load("ledger",undefined,csv)}/>
      <Money data={data.money} today={data.today} save={async row=>!!await load(row?"report":"syncRevenue",undefined,row)}/>
      <section>
        <h2>Acquisizione</h2>
        <p>Adesioni alle statistiche negli ultimi 90 giorni UTC. La fonte play-google identifica le campagne Android di Google, play/organic il traffico organico Play e play/other le installazioni senza provenienza disponibile. Il resto comprende anche il traffico web.</p>
        <div className="acq-filter">
          <label>Fonte / mezzo / campagna / creatività<select value={source} onChange={e=>{setSource(e.target.value);setCost("");}}>
            <option value="">Tutte</option>{sources.map(s=><option key={s}>{s}</option>)}</select></label>
          <label>Dal<input type="date" value={from} max={to} onChange={e=>{setFrom(e.target.value);setCost("");}}/></label>
          <label>Al<input type="date" value={to} min={from} onChange={e=>{setTo(e.target.value);setCost("");}}/></label>
          <label>Spesa selezione (€)<input type="number" step="0.01" min="0" value={cost} placeholder="0,00" onChange={e=>setCost(e.target.value)}/></label>
        </div>
        <h3>{totals.joined??0} adesioni alle statistiche</h3>
        <div className="acq-cards">{cards.map(([name,n])=><article key={name}>
          <b>{name}</b><strong>{n??0} · {rate(n??0,totals.joined)}</strong><small>Costo unitario {price(n)}</small>
        </article>)}</div>
        <p>Prima mossa e prima sfida escludono la demo. Le condivisioni includono le aperture di WhatsApp. Le attivazioni Play contano le conferme dopo un acquisto, senza ripristini. Sono eventi facoltativi e non misurano il fatturato. Inserisci la spesa effettiva del periodo per stimare i costi.</p>
        <h2>Chi torna a giocare</h2>
        <p>Tra chi ha completato la sfida il giorno di adesione (D0), quanti riaprono il gioco e quanti fanno una mossa legale in qualsiasi modalità? La sfida completata misura soltanto la Daily Five, per i nuovi gruppi monitorati dalla versione 1.3.45. Si contano solo giorni UTC conclusi.</p>
        <div className="acq-cards">{returns.map(r=><article key={r.day}>
          <b>D{r.day} · {r.eligible} osservabili</b>
          <span>Riaprono {r.opens} · {rate(r.opens,r.eligible)}</span>
          <strong>Giocano {r.plays} · {rate(r.plays,r.eligible)}</strong>
          <small>{r.pending?r.pending+" in attesa, costo non definitivo":"Costo per rientro in gioco "+price(r.plays)}</small>
          <b>Sfida completata · {r.finishes}/{r.dailyEligible} · {r.dailyEligible?rate(r.finishes,r.dailyEligible):"—"}</b>
          {!r.pending&&r.dailyEligible>0&&r.eligible===r.dailyEligible&&<small>Costo per nuova sfida completata {price(r.finishes)}</small>}
        </article>)}</div>
        <h3>Rientri dal promemoria del giorno dopo</h3>
        <p>Visite dal link {totals.returnLink??0} · Con una mossa {totals.returnMove??0} · Sfide completate {totals.returnFinish??0}</p>
        <small>Conteggi giornalieri dei dispositivi con consenso, raggruppati per campagna di acquisizione. Il link non misura le aperture della casella email.</small>
        <h3>Dettaglio per data di adesione</h3>
        <div style={{overflowX:"auto"}}><table style={{whiteSpace:"nowrap",borderSpacing:12,borderCollapse:"separate"}}>
          <thead><tr><th>Giorno · campagna</th>{Object.values(columns).map(name=><th key={name}>{name}</th>)}</tr></thead>
          <tbody>{Array.from(rows,([name,row])=><tr key={name}><th>{name}</th>{Object.keys(columns).map(c=><td key={c}>{row[c]??"–"}</td>)}</tr>)}</tbody>
        </table></div>
        <p>Le nuove metriche partono dalla versione 1.3.14. Per confronti omogenei scegli adesioni successive al rilascio. Le azioni della landing sono conteggiate una volta per browser al giorno.</p>
        <details><summary>Eventi giornalieri · 30 giorni</summary>{data.daily.map(r=><p key={r.day+r.event}>{r.day} · {r.event} · {r.total}</p>)}</details>
      </section>
      {data.mail&&<section><h2>Email · ultime 24 ore</h2><p>{data.mail.used} tentativi su {data.mail.login} ammessi. Restano {Math.max(0,data.mail.login-data.mail.used)} invii complessivi, di cui al massimo {Math.max(0,data.mail.reminder-data.mail.used)} per i promemoria. Il conteggio include gli errori di consegna.</p>
        <meter aria-label="Quota email utilizzata" min={0} max={data.mail.login} value={data.mail.used}/>
        {data.mail.used>=data.mail.reminder&&<p role="status">Promemoria sospesi per riservare gli invii ai codici di accesso.</p>}
        {data.mail.used>=data.mail.login*.8&&<p role="alert"><strong>{data.mail.used>=data.mail.login?"Invii sospesi":"Quota quasi esaurita"}</strong> · Controlla il limite del piano email su Hostinger.
          {data.mail.next&&<> Il primo invio uscirà dal conteggio il {new Date(data.mail.next).toLocaleString("it-IT")}.</>}</p>}
      </section>}
      <section><h2>Segnalazioni aperte</h2>{data.reports.map(r=><article key={r.id} className="cf-account">
        <strong>{r.type} · {r.context}</strong><small>{new Date(r.created).toISOString()} · {r.release}</small>
        <p>{r.note}</p>
        {r.type==="name"&&<button className="plain-btn" onClick={()=>load("rename",r.id)}>Blocca il nome</button>}
        <button className="plain-btn" onClick={()=>load("close",r.id)}>Chiudi ed elimina</button>
      </article>)}</section>
    </>}
  </main>;
}
