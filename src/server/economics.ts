import {createHash} from "node:crypto";
import type {Client} from "@libsql/client";
import {z} from "zod";
import {formats} from "@/lib/economics";
import {stripe} from "./stripe";

export const report=z.object({day:z.iso.date().refine(day=>day<=new Date().toISOString().slice(0,10)),
  format:z.enum(formats),impressions:z.int().min(0).max(1e9),cents:z.int().min(0).max(1e9)});
const sub=z.object({id:z.string(),customer:z.string(),livemode:z.boolean(),status:z.string(),
  canceled_at:z.number().nullish(),cancel_at:z.number().nullish(),ended_at:z.number().nullish(),
  cancel_at_period_end:z.boolean(),metadata:z.object({chessfive_price:z.string().optional()}),
  items:z.object({data:z.array(z.object({price:z.object({id:z.string()})}))})});
const invoice=z.object({id:z.string(),customer:z.string(),livemode:z.boolean(),currency:z.string(),amount_paid:z.int(),
  status:z.string(),billing_reason:z.string().nullable(),subscription:z.string().nullish(),
  parent:z.object({subscription_details:z.object({subscription:z.string()}).nullish()}).nullish(),
  status_transitions:z.object({paid_at:z.number().nullish()})});
const digest=(id:string)=>createHash("sha256").update(id).digest("hex");
const dayOf=(at:number)=>new Date(at*1000).toISOString().slice(0,10);

// Read-only reconciliation. Only dedicated ChessFive customers and subscriptions
// bearing our server-written price marker can contribute to the gross totals.
export async function reconcile(db:Client,player:string,customer:string,signal:AbortSignal){
  const expires=Math.floor(Date.now()/1000)-180*86400;
  const query="limit=100&customer="+encodeURIComponent(customer);
  const read=(path:string)=>stripe(path,undefined,undefined,signal);
  const plans=z.object({has_more:z.literal(false),data:z.array(sub)}).parse(await read("subscriptions?status=all&"+query));
  const owned=plans.data.filter(p=>p.customer===customer&&p.livemode&&p.metadata.chessfive_price&&
    p.items.data.some(i=>i.price.id===p.metadata.chessfive_price));
  const transactions:{id:string;day:string;kind:string;cents:number}[]=[];
  for(const p of owned){
    if(p.canceled_at&&p.canceled_at>=expires&&(p.cancel_at_period_end||p.cancel_at||p.status==="canceled"))
      transactions.push({id:digest("cancel"+p.id),day:dayOf(p.canceled_at),kind:"cancel",cents:0});
    if(p.status==="canceled"&&p.ended_at&&p.ended_at>=expires)
      transactions.push({id:digest("end"+p.id),day:dayOf(p.ended_at),kind:"end",cents:0});
  }
  if(owned.length){
    const bills=z.object({has_more:z.literal(false),data:z.array(invoice)}).parse(
      await read("invoices?status=paid&created[gte]="+(expires-31*86400)+"&"+query));
    for(const bill of bills.data){
      const id=bill.subscription??bill.parent?.subscription_details?.subscription;
      const at=bill.status_transitions.paid_at;
      if(!owned.some(p=>p.id===id)||bill.customer!==customer||!bill.livemode||bill.status!=="paid"||
        !at||at<expires||bill.amount_paid<=0||bill.currency!=="eur")continue;
      const kind=bill.billing_reason==="subscription_create"?"start":bill.billing_reason==="subscription_cycle"?"renew":"other";
      transactions.push({id:digest(bill.id),day:dayOf(at),kind,cents:bill.amount_paid});
    }
  }
  // Replace cancellation requests on each successful read to reflect reactivation.
  await db.batch([
    {sql:"DELETE FROM revenue WHERE player=? AND kind='cancel'",args:[player]},
    ...transactions.map(r=>({sql:"INSERT OR REPLACE INTO revenue(id,player,day,kind,cents) SELECT ?,player,?,?,? FROM billing WHERE player=? AND customer=?",
      args:[r.id,r.day,r.kind,r.cents,player,customer]}))
  ],"write");
}

export async function syncRevenue(db:Client){
  const signal=AbortSignal.timeout(12000);
  const queue=(await db.execute("SELECT player,customer FROM billing LEFT JOIN cash_check USING(player) ORDER BY COALESCE(checked,0),player LIMIT 40")).rows;
  async function worker(){
    while(queue.length&&!signal.aborted){
      const row=queue.shift()!;
      let ok=1;
      try{await reconcile(db,String(row.player),String(row.customer),signal);}catch{ok=0;}
      await db.execute({sql:"INSERT OR REPLACE INTO cash_check SELECT player,?,? FROM billing WHERE player=?",args:[Date.now(),ok,row.player]});
    }
  }
  await Promise.all(Array.from({length:4},worker));
}

export async function finances(db:Client){
  const [traffic,reports,payments,status]=await db.batch([
    "SELECT day,source,event,SUM(total) AS n FROM funnel WHERE day>=date('now','-89 days') AND (event IN ('active','premiumView','checkout') OR event GLOB 'ad_*') GROUP BY day,source,event",
    "SELECT * FROM ad_report WHERE day>=date('now','-89 days') ORDER BY day DESC",
    "SELECT r.day,COALESCE(a.source,'Senza attribuzione') AS source,kind,SUM(cents) AS cents,COUNT(*) AS n FROM revenue r LEFT JOIN cash_source a ON r.player=a.player AND r.day>=a.day WHERE r.day>=date('now','-89 days') GROUP BY r.day,COALESCE(a.source,'Senza attribuzione'),kind",
    {sql:"SELECT COUNT(CASE WHEN checked IS NULL OR checked<? THEN 1 END) pending,COUNT(CASE WHEN ok=0 THEN 1 END) failed,COALESCE(MAX(checked),0) checked FROM billing LEFT JOIN cash_check USING(player)",args:[Date.now()-86400000]}
  ],"read");
  return {traffic:traffic.rows,reports:reports.rows,payments:payments.rows,...status.rows[0]};
}
