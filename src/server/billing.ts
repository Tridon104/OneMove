import {createHash} from "node:crypto";
import type {Client} from "@libsql/client";
import {privateKey} from "./private-key";
import {stripe,premiumPrice,checkSessionItems} from "./stripe";

export async function offer(){
  return await premiumPrice()?"available":"off";
}

async function customerFor(db:Client,player:string){
  const result=await db.execute({sql:"SELECT customer FROM billing WHERE player=?",args:[player]});
  return result.rows[0]?.customer as string|undefined;
}

type Plan={status:string;cancel_at_period_end:boolean;cancel_at:number|null;
  metadata?:{chessfive_price?:string};items:{data:{price:{id:string}}[]}};
async function subscription(customer:string){
  const result:{data:Plan[];has_more:boolean}=await stripe("subscriptions?status=all&limit=100&customer="+encodeURIComponent(customer));
  const live=result.data.filter(s=>!["canceled","incomplete_expired"].includes(s.status));
  // These customers are created exclusively for ChessFive. Never offer a
  // second subscription or erase the association when the state is ambiguous.
  if(result.has_more||live.length>1)throw Error("Check subscriptions");
  return live[0];
}

// Existing subscribers keep access and portal management even if the public
// link is retired. Only the server writes the price marker to Stripe.
export async function planState(db:Client,player:string){
  const customer=await customerFor(db,player);
  if(!customer)return offer();
  if(!process.env.APP_ORIGIN)return "unknown";
  try{
    const plan=await subscription(customer);
    if(!plan)return offer();
    const id=plan.metadata?.chessfive_price||process.env.STRIPE_PRICE_ID||await premiumPrice();
    if(!id||!plan.items.data.some(item=>item.price.id===id))return "unknown";
    if(!["active","trialing"].includes(plan.status))return "manage";
    return plan.cancel_at_period_end||plan.cancel_at?"ending":"active";
  }catch{return "unknown";}
}

async function pending(customer:string){
  const {data,has_more}=await stripe("checkout/sessions?status=open&limit=100&customer="+encodeURIComponent(customer));
  const sessions=data.filter((s:{mode:string})=>s.mode==="subscription");
  if(has_more||sessions.length>1)throw Error("Check open sessions");
  return sessions[0];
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
  if(!privateKey("STRIPE_SECRET_KEY")||!process.env.APP_ORIGIN)throw Error("Billing unavailable");
  const back=process.env.APP_ORIGIN+"/?view=account";
  let customer=await customerFor(db,player);
  if(manage&&!customer)throw Error("Customer missing");
  if(customer&&(manage||await subscription(customer))){
    return (await stripe("billing_portal/sessions",{customer,return_url:back})).url;
  }
  const price=await premiumPrice(true);
  if(!price)throw Error("Invalid price or payment link");
  if(!customer){
    const created=await stripe("customers",{email},"chessfive-customer-"+player);
    await db.execute({sql:"INSERT OR IGNORE INTO billing(player,customer) SELECT player,? FROM account WHERE player=?",args:[created.id,player]});
    customer=await customerFor(db,player);
    if(!customer)throw Error("Account missing");
    if(await subscription(customer))throw Error("Already subscribed");
  }
  const existing=await pending(customer);
  if(existing){
    await checkSessionItems(existing.id,price);
    return existing.url;
  }
  const session=await stripe("checkout/sessions",{
    customer,mode:"subscription",currency:"eur","line_items[0][price]":price,"line_items[0][quantity]":"1",
    "subscription_data[metadata][chessfive_price]":price,
    success_url:back,cancel_url:back,"payment_method_types[0]":"card"
  },"chessfive-subscribe-"+customer+"-"+price+"-"+Math.floor(Date.now()/1800000));
  return session.url;
}

// A browser return and a subscription status alone never prove a charge.
export async function recentPurchase(db:Client,player:string){
  const customer=await customerFor(db,player);
  if(!customer)return;
  const cutoff=Math.floor(Date.now()/1000)-86400;
  const result=await stripe("checkout/sessions?status=complete&limit=1&customer="+encodeURIComponent(customer)+"&created[gte]="+cutoff);
  const session=result.data?.[0];
  if(!session||session.livemode!==true||session.customer!==customer||session.status!=="complete"||
    session.mode!=="subscription"||session.payment_status!=="paid"||session.amount_total!==299||session.currency!=="eur"||
    !Number.isInteger(session.created)||session.created<cutoff||!/^cs_live_[a-zA-Z0-9]+$/.test(session.id))return;
  const price=await premiumPrice();
  if(!price)return;
  await checkSessionItems(session.id,price);
  return {eventId:createHash("sha256").update("chessfive:"+session.id).digest("hex"),cents:session.amount_total};
}
