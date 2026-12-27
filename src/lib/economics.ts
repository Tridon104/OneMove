export const slots=["home","daily","archive","rush","learn","lesson","cup"] as const;
export type Slot=typeof slots[number];
export const unitFor=(slot:Slot)=>["archive","rush","learn"].includes(slot)?"rectangle":"strip";
export const formats=["strip","rectangle"] as const;
export type AdReport={day:string;format:typeof formats[number];impressions:number;cents:number};
type Traffic={day:string;source:string;event:string;n:number};
type Payment={day:string;source:string;kind:string;cents:number;n:number};
export type MoneyData={traffic:Traffic[];reports:AdReport[];payments:Payment[];pending:number;failed:number;checked:number};

// Money is grouped by activity date, unlike the opt-in cohorts in Acquisition.
// Publisher totals are exact. Only their split across sources is modelled.
export function economics(data:MoneyData,from:string,to:string,source=""){
  const within=(day:string)=>day>=from&&day<=to;
  const counts:Record<string,number>={};
  const all=new Map<string,number>(),own=new Map<string,number>();
  for(const row of data.traffic){
    if(!within(row.day))continue;
    const match=!source||source===row.source;
    if(match)counts[row.event]=(counts[row.event]??0)+row.n;
    const slot=slots.find(s=>"ad_"+s===row.event);
    if(!slot)continue;
    const key=row.day+unitFor(slot);
    all.set(key,(all.get(key)??0)+row.n);
    if(match)own.set(key,(own.get(key)??0)+row.n);
  }
  let banner=0,impressions=0,unallocated=0,paid=0,starts=0,renewals=0,cancels=0,ended=0,entries=0;
  for(const row of data.reports){
    if(!within(row.day))continue;
    const key=row.day+row.format,total=all.get(key)??0;
    const fraction=!source?1:total?(own.get(key)??0)/total:0;
    if(!total)unallocated+=row.cents;
    banner+=row.cents*fraction;
    impressions+=row.impressions*fraction;
    entries++;
  }
  for(const row of data.payments){
    if(!within(row.day)||source&&source!==row.source)continue;
    paid+=row.cents;
    if(row.kind==="start")starts+=row.n;
    if(row.kind==="renew")renewals+=row.n;
    if(row.kind==="cancel")cancels+=row.n;
    if(row.kind==="end")ended+=row.n;
  }
  return {counts,banner,impressions,paid,unallocated,starts,renewals,cancels,ended,entries};
}
