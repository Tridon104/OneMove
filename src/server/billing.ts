import type {Client} from "@libsql/client";
import {privateKey} from "./private-key";

export function billingEnabled(){
  return !!privateKey("STRIPE_SECRET_KEY") && /^price_[a-zA-Z0-9]+$/.test(process.env.STRIPE_PRICE_ID??"")
    && !!process.env.APP_ORIGIN;
}

async function stripe(path:string, fields?:Record<string,string>, idempotency?:string){
  const key=privateKey("STRIPE_SECRET_KEY");
  if(!key)throw Error("Billing unavailable");
  const response=await fetch("https://api.stripe.com/v1/"+path,{
    method:fields?"POST":"GET",cache:"no-store",signal:AbortSignal.timeout(6000),
    headers:{Authorization:"Bearer "+key,...(idempotency?{"Idempotency-Key":idempotency}:{})},
    body:fields?new URLSearchParams(fields):undefined
  });
  if(!response.ok)throw Error("Stripe unavailable");
  return response.json();
}

async function customerFor(db:Client,player:string){
  const result=await db.execute({sql:"SELECT customer FROM billing WHERE player=?",args:[player]});
  return result.rows[0]?.customer as string|undefined;
}

type Plan={status:string;cancel_at_period_end:boolean;cancel_at:number|null;items:{data:{price:{id:string}}[]}};
async function subscription(customer:string){
  const {data}:{data:Plan[]}=await stripe("subscriptions?status=all&limit=10&customer="+encodeURIComponent(customer));
  return data.find(s=>!["canceled","incomplete_expired"].includes(s.status)
    &&s.items.data.some(item=>item.price.id===process.env.STRIPE_PRICE_ID));
}

// Stripe is authoritative. Never grant access based on checkout redirect parameters.
export async function planState(db:Client,player:string){
  const customer=await customerFor(db,player);
  if(!customer)return billingEnabled()?"available":"off";
  if(!billingEnabled())return "unknown";
  try{
    const plan=await subscription(customer);
    if(!plan)return "available";
    if(!["active","trialing"].includes(plan.status))return "manage";
    return plan.cancel_at_period_end||plan.cancel_at?"ending":"active";
  }catch{return "unknown";}
}

async function pending(customer:string){
  const {data}=await stripe("checkout/sessions?status=open&customer="+encodeURIComponent(customer));
  return data.find((s:{mode:string})=>s.mode==="subscription");
}

export async function canErase(db:Client,player:string){
  const customer=await customerFor(db,player);
  if(!customer)return true;
  const checkout=await pending(customer);
  if(checkout)await stripe("checkout/sessions/"+checkout.id+"/expire",{});
  const plan=await subscription(customer);
  return !plan||!!plan.cancel_at_period_end||!!plan.cancel_at;
}

export async function paymentLink(db:Client,player:string,email:string,manage:boolean){
  if(!billingEnabled())throw Error("Billing unavailable");
  const back=process.env.APP_ORIGIN+"/?view=account";
  let customer=await customerFor(db,player);
  if(!customer){
    if(manage)throw Error("Customer missing");
    const created=await stripe("customers",{email},"chessfive-customer-"+player);
    await db.execute({sql:"INSERT OR IGNORE INTO billing(player,customer) SELECT player,? FROM account WHERE player=?",args:[created.id,player]});
    customer=await customerFor(db,player);
    if(!customer)throw Error("Account missing");
  }
  if(manage||await subscription(customer)){
    return (await stripe("billing_portal/sessions",{customer,return_url:back})).url;
  }
  const price=await stripe("prices/"+process.env.STRIPE_PRICE_ID);
  if(!price.active||price.currency!=="eur"||price.unit_amount!==299||price.recurring?.interval!=="month"
      ||price.recurring.interval_count!==1||price.recurring.usage_type!=="licensed")throw Error("Invalid price");
  const existing=await pending(customer);
  if(existing)return existing.url;
  const session=await stripe("checkout/sessions",{
    customer,mode:"subscription","line_items[0][price]":price.id,"line_items[0][quantity]":"1",
    success_url:back,cancel_url:back,"payment_method_types[0]":"card"
  },"chessfive-subscribe-"+customer+"-"+Math.floor(Date.now()/1800000));
  return session.url;
}
