import {createHash,createCipheriv,createDecipheriv,createPrivateKey,randomBytes,sign} from "node:crypto";
import type {Client} from "@libsql/client";
import {privateKey} from "./private-key";

const product="chessfive_premium",base="monthly";
const api="https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.chessfive.daily/purchases/";
const oauth="https://oauth2.googleapis.com/token";
const encode=(value:unknown)=>Buffer.from(JSON.stringify(value)).toString("base64url");
function testTarget(){
  const target=process.env.PLAY_BILLING_LICENSE_TESTER?.trim().toLowerCase();
  if(!target)return;
  if(/^[a-f0-9]{64}$/.test(target))return target;
  if(/^[^@\s]+@gmail\.com$/.test(target))return createHash("sha256").update(target).digest("hex");
}
export function eligibleForPlay(email?:string){
  const test=testTarget();
  if(process.env.PLAY_BILLING_LICENSE_TESTER!==undefined){
    if(!test||!email||process.env.PLAY_BILLING_ENABLED==="false")return false;
    const verified=email.trim().toLowerCase();
    const matches=(address:string)=>test===createHash("sha256").update(address).digest("hex");
    if(matches(verified))return true;
    // Consumer Gmail ignores dots in a mailbox name. Only compare the verified
    // login with the configured undotted tester. Never change player IDs or
    // account records, strip plus tags, or apply this rule to Workspace domains.
    if(!/^[a-z0-9]+(?:\.[a-z0-9]+)+@gmail\.com$/.test(verified))return false;
    return matches(verified.split("@")[0].replaceAll(".","")+"@gmail.com");
  }
  return process.env.PLAY_BILLING_ENABLED==="true";
}
function config(){
  if(process.env.PLAY_BILLING_ENABLED==="false")return;
  if(process.env.PLAY_BILLING_LICENSE_TESTER!==undefined ? !testTarget() : process.env.PLAY_BILLING_ENABLED!=="true")return;
  try{
    const hex=privateKey("PLAY_TOKEN_KEY")??"";
    if(!/^[a-f0-9]{64}$/i.test(hex))return;
    const key=Buffer.from(hex,"hex");
    const {private_key,client_email}=JSON.parse(privateKey("PLAY_SERVICE_ACCOUNT")??"{}");
    if(typeof client_email==="string"&&client_email.endsWith(".iam.gserviceaccount.com")&&
      typeof private_key==="string"&&createPrivateKey(private_key).asymmetricKeyType==="rsa")return {key,private_key,client_email};
  }catch{/* Leave the offer off until the server has credentials. */}
}
export const playReady=(email?:string)=>eligibleForPlay(email)&&!!config();
export const playTestReady=()=>!!testTarget()&&!!config();
let cached:{access:string;until:number;issuer:string}|undefined;
async function credentials(){
  const cfg=config();
  if(!cfg)throw Error("Play unavailable");
  if(cached&&cached.issuer===cfg.client_email&&cached.until>Date.now())return cached.access;
  const iat=Math.floor(Date.now()/1000);
  const claims=encode({alg:"RS256",typ:"JWT"})+"."+encode({iss:cfg.client_email,scope:"https://www.googleapis.com/auth/androidpublisher",aud:oauth,iat,exp:iat+3600});
  const assertion=claims+"."+sign("RSA-SHA256",Buffer.from(claims),cfg.private_key).toString("base64url");
  const r=await fetch(oauth,{method:"POST",body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion}),signal:AbortSignal.timeout(6000)});
  if(!r.ok)throw Error("Play unavailable");
  const data=await r.json();
  if(!data.access_token)throw Error("Play unavailable");
  cached={access:data.access_token,issuer:cfg.client_email,until:(iat+data.expires_in-120)*1000};
  return cached.access;
}
type Catalog={
  packageName:string;productId:string;archived?:boolean;
  basePlans?:{basePlanId:string;state:string;autoRenewingBasePlanType?:{billingPeriodDuration:string};
    regionalConfigs?:{regionCode:string;newSubscriberAvailability?:boolean;price?:{currencyCode:string;units?:string;nanos?:number}}[]}[];
};
// Read-only check. Never change a price, start a transaction or enable checkout.
export function checkMonthlyPlan(subscription:Catalog){
  if(subscription.packageName!=="com.chessfive.daily"||subscription.productId!==product||subscription.archived)return "product";
  const plan=subscription.basePlans?.find(p=>p.basePlanId===base);
  if(!plan||plan.state!=="ACTIVE"||plan.autoRenewingBasePlanType?.billingPeriodDuration!=="P1M")return "plan";
  const it=plan.regionalConfigs?.find(r=>r.regionCode==="IT");
  if(!it?.newSubscriberAvailability)return "region";
  return it.price?.currencyCode==="EUR"&&it.price.units==="2"&&it.price.nanos===990000000?"ok":"price";
}
export async function inspectPlay(){
  const url=api.replace(/purchases\/$/,"subscriptions/")+product;
  const r=await fetch(url,{headers:{Authorization:"Bearer "+await credentials()},cache:"no-store",signal:AbortSignal.timeout(6000)});
  if(r.status===401||r.status===403)return "permission";
  if(r.status===404)return "product";
  if(!r.ok)throw Error("catalogue");
  return checkMonthlyPlan(await r.json());
}

type RecordV2={
  testPurchase?:Record<string,never>;
  externalAccountIdentifiers?:{obfuscatedExternalAccountId?:string};
  subscriptionState?:string;acknowledgementState?:string;
  lineItems?:{latestSuccessfulOrderId?:string;productId:string;expiryTime:string;offerDetails?:{basePlanId:string};autoRenewingPlan?:{autoRenewEnabled:boolean}}[];
};
export function entitlement(record:RecordV2,player:string,now:number){
  if(process.env.PLAY_BILLING_LICENSE_TESTER!==undefined &&
     (!record.testPurchase || typeof record.testPurchase!=="object" || Array.isArray(record.testPurchase)))
    throw Error("License tester receipt required");
  const item=record.lineItems?.find(i=>i.productId===product&&i.offerDetails?.basePlanId===base);
  if(!item||record.externalAccountIdentifiers?.obfuscatedExternalAccountId!==player)throw Error("Wrong purchase");
  const until=Date.parse(item.expiryTime);
  const state=record.subscriptionState;
  if(state==="SUBSCRIPTION_STATE_EXPIRED")return {plan:"expired",until:0} as const;
  if(!(until>now)||!["SUBSCRIPTION_STATE_ACTIVE","SUBSCRIPTION_STATE_IN_GRACE_PERIOD","SUBSCRIPTION_STATE_CANCELED"].includes(state??""))
    return {plan:"manage",until:0} as const;
  return {plan:state==="SUBSCRIPTION_STATE_CANCELED"||!item.autoRenewingPlan?.autoRenewEnabled?"ending":"active",until} as const;
}
function seal(token:string,player:string,key:Buffer){
  const iv=randomBytes(12),cipher=createCipheriv("aes-256-gcm",key,iv);
  cipher.setAAD(Buffer.from(player));
  const content=Buffer.concat([cipher.update(token),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),content]).toString("base64");
}
function open(value:string,player:string,key:Buffer){
  const data=Buffer.from(value,"base64"),cipher=createDecipheriv("aes-256-gcm",key,data.subarray(0,12));
  cipher.setAAD(Buffer.from(player));
  cipher.setAuthTag(data.subarray(12,28));
  return Buffer.concat([cipher.update(data.subarray(28)),cipher.final()]).toString();
}
export async function playPlan(db:Client,player:string,purchase?:string,email?:string){
  if(process.env.PLAY_BILLING_LICENSE_TESTER!==undefined&&!eligibleForPlay(email))return;
  const row=(await db.execute({sql:"SELECT * FROM play_pass WHERE player=?",args:[player]})).rows[0];
  if(!row&&!purchase)return;
  const now=Date.now();
  const cachedPlan=!purchase&&Number(row.expiry)>now&&(row.plan==="active"||row.plan==="ending")?row.plan:undefined;
  if(cachedPlan&&Number(row.checked)>now-(testTarget()?30000:900000))return cachedPlan;
  let checking=false;
  try{
    const cfg=config();
    if(!cfg)throw Error();
    const raw=purchase??open(String(row.receipt),player,cfg.key);
    const token=encodeURIComponent(raw);
    checking=true;
    const headers={Authorization:"Bearer "+await credentials(),"Content-Type":"application/json"};
    const r=await fetch(api+"subscriptionsv2/tokens/"+token,{headers,cache:"no-store",signal:AbortSignal.timeout(6000)});
    checking=r.status===429||r.status>=500;
    if(!r.ok&&!(r.status===410&&!purchase))throw Error();
    const record:RecordV2=r.ok?await r.json():{};
    const state=r.ok?entitlement(record,player,now):{plan:"expired" as const,until:0};
    if(state.plan==="expired"){
      if(!purchase)await db.execute({sql:"DELETE FROM play_pass WHERE player=? AND receipt=?",args:[player,row.receipt]});
      return;
    }
    if(state.until&&record.acknowledgementState!=="ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED"){
      const ack=await fetch(api+"subscriptions/"+product+"/tokens/"+token+":acknowledge",{method:"POST",headers,body:"{}",signal:AbortSignal.timeout(6000)});
      if(!ack.ok)throw Error();
    }
    const updates=[];
    if(!purchase||state.until){
      updates.push({sql:"INSERT INTO play_pass SELECT player,?,?,?,? FROM account WHERE player=? ON CONFLICT(player) DO UPDATE SET receipt=excluded.receipt,plan=excluded.plan,expiry=excluded.expiry,checked=excluded.checked WHERE play_pass.checked<=excluded.checked",
        args:[seal(raw,player,cfg.key),state.plan,state.until,now,player]});
      updates.push({sql:"INSERT OR REPLACE INTO play_origin SELECT player,? FROM play_pass WHERE player=? AND checked=?",
        args:[record.testPurchase?1:0,player,now]});
    }
    const order=record.lineItems?.find(i=>i.productId===product&&i.offerDetails?.basePlanId===base)?.latestSuccessfulOrderId;
    if(state.until&&typeof order==="string"&&order){
      const digest=createHash("sha256").update(order).digest("hex");
      if(!record.testPurchase)updates.push({sql:"INSERT OR IGNORE INTO play_sales(digest,ref,day) VALUES (?,?,date('now'))",
        args:[digest,seal(order,"play-order",cfg.key)]});
      updates.push({sql:"INSERT OR IGNORE INTO play_orders VALUES (?,date('now'),?)",args:[digest,record.testPurchase?1:0]});
    }
    // A restore can replay a receipt. Keep the entitlement and the order queue atomic.
    if(updates.length)await db.batch(updates,"write");
    return state.plan;
  }catch{
    // Do not discard a recently verified, unexpired right on a transient Play outage.
    // New purchases and the reconciliation worker must always see the error.
    if(checking&&email&&cachedPlan&&Number(row.checked)>now-3600000&&playReady(email))return cachedPlan;
    return "unknown" as const;
  }
}

// Refresh subscriptions independently of player logins. No prices are inferred from the catalogue.
export async function collectPlay(db:Client){
  const cfg=config();
  if(!cfg)throw Error("missing");
  if(playTestReady())return "test";
  const now=Date.now();
  const due=await db.execute({sql:`SELECT p.player FROM play_pass p LEFT JOIN play_scan s USING(player)
    WHERE coalesce(s.checked,0)<? ORDER BY coalesce(s.checked,0) LIMIT 40`,args:[now-6*3600000]});
  let failed=false;
  const scan=async()=>{
    for(;;){
      const row=due.rows.shift();
      if(!row)return;
      const player=String(row.player);
      const state=await playPlan(db,player);
      if(state==="unknown")failed=true;
      await db.execute({sql:"INSERT OR REPLACE INTO play_scan VALUES (?,?)",args:[player,now]});
    }
  };
  await Promise.all(Array.from({length:4},scan));
  const pending=await db.execute({sql:"SELECT s.digest,s.ref FROM play_sales s LEFT JOIN play_retry r ON r.digest=s.digest WHERE s.day>=date('now','-89 days') AND s.checked<? AND coalesce(r.retry,0)<=? ORDER BY s.checked,s.day DESC LIMIT 40",args:[now-86400000,now]});
  if(pending.rows.length){
    const access=await credentials();
    const jobs=async()=>{
      for(;;){
        const row=pending.rows.shift();if(!row)return;
        try{
          const id=open(String(row.ref),"play-order",cfg.key);
          const r=await fetch(api.replace(/purchases\/$/,"orders/")+encodeURIComponent(id),{
            headers:{Authorization:"Bearer "+access},cache:"no-store",signal:AbortSignal.timeout(6000)});
          if(!r.ok)throw Error("order");
          const result=readOrder(await r.json(),id);
          await db.execute({sql:"UPDATE play_sales SET day=?,currency=?,micros=?,renewal=?,refunded=?,checked=? WHERE digest=?",
            args:[result.day,result.currency,result.micros,result.renewal,result.refunded,now,row.digest]});
          await db.execute({sql:"DELETE FROM play_retry WHERE digest=?",args:[row.digest]});
        }catch{
          failed=true;
          await db.execute({sql:"INSERT OR REPLACE INTO play_retry VALUES (?,?)",args:[row.digest,now+3600000]});
        }
      }
    };
    await Promise.all(Array.from({length:4},jobs));
  }
  if(failed)throw Error("incomplete");
  if((await db.execute({sql:"SELECT 1 FROM play_sales WHERE day>=date('now','-89 days') AND checked<? LIMIT 1",args:[now-86400000]})).rows.length)return "pending";
  return "ok";
}
type Order={orderId:string;createTime:string;state:string;lineItems:{productId:string;subscriptionDetails?:{basePlanId?:string}}[];
  developerRevenueInBuyerCurrency?:{currencyCode:string;units?:string;nanos?:number};total?:{currencyCode:string}};
export function readOrder(order:Order,id:string){
  const [item]=order.lineItems;
  if(order.orderId!==id||order.lineItems.length!==1||item.productId!==product||item.subscriptionDetails?.basePlanId!==base||
    !["PROCESSED","PARTIALLY_REFUNDED","REFUNDED","CANCELED"].includes(order.state))throw Error("order");
  const reversed=order.state==="REFUNDED"||order.state==="CANCELED";
  const net=order.developerRevenueInBuyerCurrency,currency=net?.currencyCode??order.total?.currencyCode;
  const micros=reversed?0:net?Number(net.units??"0")*1e6+Math.round((net.nanos??0)/1000):NaN;
  if(!currency||!/^[A-Z]{3}$/.test(currency)||!Number.isSafeInteger(micros))throw Error("net");
  return {day:new Date(order.createTime).toISOString().slice(0,10),currency,micros,
    renewal:/\.\.\d+$/.test(id)?1:0,refunded:reversed||order.state==="PARTIALLY_REFUNDED"?1:0};
}
