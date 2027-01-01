type Daily={day:string};
export type GoogleData={
  asOf?:number;
  billing?:"off"|"test"|"live";
  trialCount?:number;
  lastTrial?:string|null;
  ending?:number;
  linked?:boolean;
  sync:{provider:string;attempt?:number;status:string;success:number}[];
  ads:(Daily&{micros:number})[];
  admob:(Daily&{banner:number;video:number;banners:number;videos:number})[];
  sales:(Daily&{currency:string;micros:number;renewals:number;n:number;refunds:number})[];
  active:number;
  pending?:number;
};

// No extrapolation across missing reports. A valid zero is distinct from
// unavailable income, test receipts, stale sources or non-EUR orders.
export function dailyEconomy(g:GoogleData,from:string,to:string,now=Date.now()){
  const begin=Date.parse(from),end=Date.parse(to);
  const count=1+(end-begin)/86400000;
  if(!Number.isInteger(count)||count<1||count>90)return [];
  const sources=new Map(g.sync.map(s=>[s.provider,s]));
  const valid=(key:string)=>{
    const source=sources.get(key);
    return source?.status==="ok"&&source.success>0&&now-source.success<86400000;
  };
  const costs=new Map(g.ads.map(a=>[a.day,a.micros]));
  const income=new Map(g.admob.map(a=>[a.day,a.banner+a.video]));
  const ready=(!g.billing||g.billing==="live")&&valid("admob")&&valid("ads")&&valid("play")&&!g.pending;
  const showPlay=(!g.billing||g.billing==="live")&&valid("play")&&!g.pending;
  return Array.from({length:count},(_,i)=>{
    const day=new Date(end-i*86400000).toISOString().slice(0,10);
    const orders=g.sales.filter(o=>o.day===day);
    const foreign=orders.some(o=>o.currency!=="EUR");
    const play=showPlay?orders.reduce((sum,o)=>sum+(o.currency==="EUR"?o.micros:0),0):null;
    const cost=costs.get(day)??null,admob=income.get(day)??null;
    const margin=ready&&!foreign&&play!==null&&cost!==null&&admob!==null?admob+play-cost:null;
    return {day,admob,play,cost,margin,foreign};
  });
}
