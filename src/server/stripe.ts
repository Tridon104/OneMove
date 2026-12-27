import {z} from "zod";
import {privateKey} from "./private-key";

// Public catalog reference only. The client cannot choose a link, price or customer.
const premiumLink="https://buy.stripe.com/28EaEX4fF3zAazmcZMaIM05";

export async function stripe(path:string, fields?:Record<string,string>, idempotency?:string, signal?:AbortSignal){
  const key=privateKey("STRIPE_SECRET_KEY");
  if(!key)throw Error("Billing unavailable");
  const response=await fetch("https://api.stripe.com/v1/"+path,{
    method:fields?"POST":"GET",cache:"no-store",signal:signal??AbortSignal.timeout(6000),
    headers:{Authorization:"Bearer "+key,...(idempotency?{"Idempotency-Key":idempotency}:{})},
    body:fields?new URLSearchParams(fields):undefined
  });
  if(!response.ok)throw Error("Stripe unavailable");
  return response.json();
}

const price=z.object({
  id:z.string().regex(/^price_[a-zA-Z0-9]+$/),active:z.literal(true),currency:z.literal("eur"),
  type:z.literal("recurring"),billing_scheme:z.literal("per_unit"),unit_amount:z.literal(299),
  unit_amount_decimal:z.string().regex(/^299(?:\.0+)?$/).nullish(),
  custom_unit_amount:z.null().optional(),transform_quantity:z.null().optional(),
  recurring:z.object({interval:z.literal("month"),interval_count:z.literal(1),usage_type:z.literal("licensed")})
});
const singleItem=z.object({
  currency:z.literal("eur"),quantity:z.literal(1),amount_subtotal:z.literal(299),amount_total:z.literal(299),
  adjustable_quantity:z.object({enabled:z.literal(false)}).nullish(),price
});
const items=z.object({has_more:z.literal(false),data:z.tuple([singleItem])});
const linkId=z.string().regex(/^plink_[a-zA-Z0-9]+$/);
const linkPage=z.object({has_more:z.boolean(),data:z.array(z.object({id:linkId,url:z.string(),active:z.boolean()}))});
const details=z.object({
  id:linkId,url:z.string(),active:z.literal(true),currency:z.literal("eur"),livemode:z.boolean(),
  line_items:items,optional_items:z.tuple([]).nullish(),
  subscription_data:z.object({trial_period_days:z.null().optional()}).nullish(),
  transfer_data:z.null().optional(),on_behalf_of:z.null().optional()
});

async function lookup(url:string,pinned?:string){
  if(!/^https:\/\/buy\.stripe\.com\/(?:test_)?[a-zA-Z0-9]+$/.test(url))throw Error("Invalid payment link");
  // Bound the entire lookup, including pagination, so it cannot stall sign-in.
  const signal=AbortSignal.timeout(5000);
  const read=(path:string)=>stripe(path,undefined,undefined,signal);
  let cursor="";
  for(let page=0;page<10;page++){
    const result=linkPage.parse(await read("payment_links?active=true&limit=100"+cursor));
    const match=result.data.find(link=>link.active&&link.url===url);
    if(match){
      const link=details.parse(await read("payment_links/"+match.id+"?expand[]=line_items&expand[]=optional_items"));
      const id=link.line_items.data[0].price.id;
      if(link.id!==match.id||link.url!==url||link.livemode===url.includes("/test_")||
         (pinned&&pinned!==id))throw Error("Payment link mismatch");
      return id;
    }
    const last=result.data.at(-1);
    if(!result.has_more||!last)break;
    cursor="&starting_after="+last.id;
  }
  throw Error("Payment link unavailable");
}

// Coalesce anonymous account checks. Never cache a customer's status or rely on
// the display cache to start a purchase. Rotation of any input invalidates it.
type Catalog={key:string;url:string;pinned?:string;until:number;result:Promise<string|null>};
let catalog:Catalog|undefined;
export async function premiumPrice(fresh=false){
  const key=privateKey("STRIPE_SECRET_KEY");
  const url=process.env.STRIPE_PAYMENT_LINK??premiumLink;
  const pinned=process.env.STRIPE_PRICE_ID;
  if(!key||!process.env.APP_ORIGIN||!url){catalog=undefined;return null;}
  if(!fresh&&catalog&&catalog.key===key&&catalog.url===url&&catalog.pinned===pinned&&catalog.until>Date.now())
    return catalog.result;
  const result=lookup(url,pinned).catch(()=>null);
  const entry={key,url,pinned,result,until:Date.now()+60000};
  catalog=entry;
  const priceId=await result;
  if(!priceId)entry.until=Date.now()+10000;
  return priceId;
}

export async function checkSessionItems(sessionId:string,expected:string){
  if(!/^cs_[A-Za-z0-9_]+$/.test(sessionId))throw Error("Invalid checkout");
  const lines=items.parse(await stripe("checkout/sessions/"+sessionId+"/line_items?limit=2"));
  if(lines.data[0].price.id!==expected)throw Error("Checkout price mismatch");
}
