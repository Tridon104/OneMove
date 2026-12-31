import {validBucket} from "./campaign";

export const fields=["cost","installs","banners","bannerCents","videos","videoCents","playCents","refunds","starts","renewals"] as const;
export type Entry={day:string;source:string}&Record<typeof fields[number],number|null>;
export const unassigned="unassigned";
export const androidSource=(s:string)=>s===unassigned||(/^play[-/]/.test(s)&&validBucket(s));
export const header="giorno;campagna;spesa_EUR;installazioni;banner;banner_EUR;video;video_EUR;Play_netto_EUR;rimborsi_EUR;nuovi_abbonati;rinnovi";
export const monetary=(k:string)=>k.endsWith("Cents")||k==="cost"||k==="refunds";
export function serialize(r:Entry){
  return [r.day,r.source,...fields.map(k=>r[k]===null?"":monetary(k)?(r[k]/100).toFixed(2):String(r[k]))].join(";");
}
export function parseLedger(text:string,today:string){
  const lines=text.trim().split(/\r?\n/);
  if(lines.shift()!==header||!lines.length||lines.length>500)throw Error("Usa il modello CSV con 1–500 righe.");
  const seen=new Set<string>();
  return lines.map((line,i)=>{
    const [day,source,...cells]=line.split(";").map(s=>s.trim());
    const fail=()=>{throw Error("Controlla la riga "+(i+2)+" del CSV.")};
    if(!/^\d{4}-\d\d-\d\d$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day||day>today||
       Date.parse(today)-Date.parse(day)>89*86400000||!source||!androidSource(source)||seen.has(day+source)||cells.length!==fields.length||!cells.some(Boolean))fail();
    seen.add(day+source);
    const row={day,source} as Entry;
    fields.forEach((k,j)=>{
      const s=cells[j].replace(",",".");
      if(s&&!(monetary(k)?/^\d{1,8}(\.\d{1,2})?$/:/^\d{1,9}$/).test(s))fail();
      row[k]=s?Math.round(Number(s)*(monetary(k)?100:1)):null;
    });
    return row;
  });
}
export function totals(rows:Entry[]){
  const sum=(k:typeof fields[number])=>rows.length&&rows.every(r=>r[k]!==null)?rows.reduce((n,r)=>n+r[k]!,0):null;
  const cost=sum("cost"),banner=sum("bannerCents"),video=sum("videoCents"),play=sum("playCents"),refunds=sum("refunds");
  const revenue=play!==null&&refunds!==null&&banner!==null&&video!==null?play-refunds+banner+video:null;
  return {sum,cost,revenue,margin:cost!==null&&revenue!==null?revenue-cost:null,roas:cost&&revenue!==null?100*revenue/cost:null};
}
