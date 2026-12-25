"use client";
import {useState} from "react";

type Report={id:string;type:string;created:number;context:string;note:string;release:string};
type Data={
  funnel:{cohort:string;source:string;event:string;n:number}[];
  daily:{day:string;event:string;total:number}[];
  reports:Report[];
};
const cols=["joined","firstMove","completedFirst","completedD1","completedD7","completedD30","share","group_create","group_join","account","reminder"];
export function Dashboard(){
  const [key,setKey]=useState("");
  const [data,setData]=useState<Data>();
  const [error,setError]=useState(false);
  const [source,setSource]=useState("");
  const [cost,setCost]=useState("");
  async function load(action="view",id?:string){
    if(id&&!confirm(action==="rename"?"Rimuovere il nome e impedirne il riutilizzo?":"Eliminare la segnalazione?"))return;
    try{
      const r=await fetch("/api/admin",{method:"POST",headers:{authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({action,id}),credentials:"omit",cache:"no-store"});
      if(!r.ok)throw Error();
      setData(await r.json());setError(false);
    }catch{setData(undefined);setError(true);}
  }
  const sources=[...new Set(data?.funnel.map(f=>f.source))];
  const rows=new Map<string,Record<string,number>>();
  let retained=0;
  for(const item of data?.funnel??[]){
    if(source&&item.source!==source)continue;
    const id=item.cohort+" · "+item.source;
    const row=rows.get(id)??{};
    row[item.event]=item.n;rows.set(id,row);
    if(item.event==="completedD1")retained+=item.n;
  }
  return <main className="cf-guide" lang="it">
    <h1>ChessFive · Gestione</h1>
    <form className="cf-account" onSubmit={e=>{e.preventDefault();void load();}}>
      <label>Chiave amministratore<input autoComplete="off" type="password" value={key} onChange={e=>setKey(e.target.value)} required/></label>
      <button className="action">Aggiorna</button>
      {data&&<button type="button" onClick={()=>{setKey("");setData(undefined);}}>Esci</button>}
      {error&&<p role="alert">Accesso negato o servizio non disponibile.</p>}
    </form>
    {data&&<>
      <section>
        <h2>Prime visite e ritorni</h2>
        <p>Ultimi 90 giorni UTC. Ogni riga raggruppa i browser che hanno accettato le statistiche lo stesso giorno e dalla stessa campagna. D1, D7 e D30 contano chi ha completato la sfida nel giorno di adesione e ha riaperto il gioco esattamente dopo 1, 7 o 30 giorni.</p>
        <label>Campagna <select value={source} onChange={e=>{setSource(e.target.value);setCost("");}}><option value="">Tutte</option>{sources.map(s=><option key={s}>{s}</option>)}</select></label>
        <div style={{overflowX:"auto"}}><table style={{whiteSpace:"nowrap",borderSpacing:12,borderCollapse:"separate"}}>
          <thead><tr>{["Giorno · campagna","Adesioni","Prima mossa","Completano","D1","D7","D30","Condivisioni","Gruppi","Inviti accettati","Account","Promemoria"].map(name=><th key={name}>{name}</th>)}</tr></thead>
          <tbody>{Array.from(rows,([name,row])=><tr key={name}><th>{name}</th>{cols.map(c=><td key={c}>{row[c]??"–"}</td>)}</tr>)}</tbody>
        </table></div>
        <p>Le azioni sono conteggiate al massimo una volta per browser al giorno. I ritorni ancora da maturare possono abbassare le stime.</p>
        <label>Spesa per la selezione (€) <input type="number" min="0" value={cost} onChange={e=>setCost(e.target.value)}/></label>
        {cost&&retained>0&&<p>Costo per ritorno D1 dopo la prima sfida · € {(Number(cost)/retained).toFixed(2)}</p>}
        <details><summary>Eventi giornalieri · 30 giorni</summary>{data.daily.map(r=><p key={r.day+r.event}>{r.day} · {r.event} · {r.total}</p>)}</details>
      </section>
      <section><h2>Segnalazioni aperte</h2>{data.reports.map(r=><article key={r.id} className="cf-account">
        <strong>{r.type} · {r.context}</strong><small>{new Date(r.created).toISOString()} · {r.release}</small>
        <p>{r.note}</p>
        {r.type==="name"&&<button className="plain-btn" onClick={()=>load("rename",r.id)}>Blocca il nome</button>}
        <button className="plain-btn" onClick={()=>load("close",r.id)}>Chiudi ed elimina</button>
      </article>)}</section>
    </>}
  </main>;
}
