import test from "node:test";
import assert from "node:assert/strict";
import {createClient} from "@libsql/client";
import {generateKeyPairSync} from "node:crypto";
import {schema} from "../src/server/schema";
import {checkMonthlyPlan,playPlan,collectPlay} from "../src/server/play-billing";
import {googleDashboard,syncGoogle} from "../src/server/economy-sync";

const productId="chessfive_premium";
const basePlanId="monthly";
const monthly=()=>({packageName:"com.chessfive.daily",productId,basePlans:[{
  basePlanId,state:"ACTIVE",autoRenewingBasePlanType:{billingPeriodDuration:"P1M"},
  regionalConfigs:[{regionCode:"IT",newSubscriberAvailability:true,price:{units:"2",nanos:990000000,currencyCode:"EUR"}}]
}]});

test("Catalogue requires the ChessFive monthly plan with the exact Italian customer price",()=>{
  const listing=monthly(),plan=listing.basePlans[0],it=plan.regionalConfigs[0];
  assert.equal(checkMonthlyPlan(listing),"ok");
  assert.equal(checkMonthlyPlan({...listing,archived:true}),"product");
  assert.equal(checkMonthlyPlan({...listing,packageName:"com.other.app"}),"product");
  plan.autoRenewingBasePlanType.billingPeriodDuration="P1Y";
  assert.equal(checkMonthlyPlan(listing),"plan");
  plan.autoRenewingBasePlanType.billingPeriodDuration="P1M";
  it.newSubscriberAvailability=false;
  assert.equal(checkMonthlyPlan(listing),"region");
  it.newSubscriberAvailability=true;it.price.nanos=450000000;
  assert.equal(checkMonthlyPlan(listing),"price");
});

test("Play receipt, restore, test isolation, real orders, outage and refund reconciliation",async t=>{
  const db=createClient({url:"file::memory:"});
  const old=process.env,upstream=globalThis.fetch;
  t.after(()=>{db.close();process.env=old;globalThis.fetch=upstream});
  const service=generateKeyPairSync("rsa",{modulusLength:2048}).privateKey.export({format:"pem",type:"pkcs8"});
  process.env={...old,PLAY_TOKEN_KEY:"0".repeat(64),PLAY_BILLING_LICENSE_TESTER:"testuser@gmail.com",
    PLAY_SERVICE_ACCOUNT:JSON.stringify({client_email:"fake@local.iam.gserviceaccount.com",private_key:service})};
  for(const name of ["PLAY_TOKEN_KEY_FILE","PLAY_SERVICE_ACCOUNT_FILE","PLAY_BILLING_ENABLED"])delete process.env[name];
  await db.batch(schema,"write");
  const email="test.user@gmail.com";
  const player="f".repeat(64);
  await db.execute({sql:"INSERT INTO account(player,email) VALUES (?,?)",args:[player,email]});
  let trial=true,down=false,ack=0,catalog=0,refund=false;
  const orderId="GPA.only-a-fixture",now=Date.now();
  globalThis.fetch=async (input,params)=>{
    const url=String(input);
    if(url.endsWith("/token"))return Response.json({access_token:"local",expires_in:3600});
    if(url.endsWith("/subscriptions/"+productId)){catalog++;return Response.json(monthly())}
    if(url.endsWith(":acknowledge")&&params?.method==="POST"){ack++;return new Response(null,{status:204})}
    if(down)return new Response(null,{status:503});
    if(url.endsWith("/orders/"+orderId))return Response.json({orderId,createTime:new Date(now).toISOString(),
      state:refund?"REFUNDED":"PROCESSED",lineItems:[{productId,subscriptionDetails:{basePlanId}}],
      developerRevenueInBuyerCurrency:{currencyCode:"EUR",units:"2",nanos:130000000}});
    assert.ok(url.includes("/subscriptionsv2/tokens/"));
    return Response.json({testPurchase:trial?{}:undefined,subscriptionState:"SUBSCRIPTION_STATE_ACTIVE",
      acknowledgementState:ack?"ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED":"ACKNOWLEDGEMENT_STATE_PENDING",
      externalAccountIdentifiers:{obfuscatedExternalAccountId:player},
      lineItems:[{productId,offerDetails:{basePlanId},latestSuccessfulOrderId:trial?"GPA.demo":orderId,
        autoRenewingPlan:{autoRenewEnabled:true},expiryTime:new Date(now+7200000).toISOString()}]});
  };
  await syncGoogle(db,now);
  await syncGoogle(db,now+1000,true);
  assert.equal(catalog,1);
  assert.equal(await playPlan(db,player,"test","other@gmail.com"),undefined);
  assert.equal(await playPlan(db,player,"test",email),"active");
  assert.equal(await playPlan(db,player,"test",email),"active");
  assert.equal(ack,1);
  const sandbox=await googleDashboard(db);
  assert.equal(sandbox.billing,"test");
  assert.equal(sandbox.active,0);
  assert.equal(sandbox.trialCount,1);
  assert.equal(sandbox.pending,0);
  trial=false;
  assert.equal(await playPlan(db,player,"real",email),"unknown");
  delete process.env.PLAY_BILLING_LICENSE_TESTER;
  process.env.PLAY_BILLING_ENABLED="true";
  assert.equal(await playPlan(db,player,"real",email),"active");
  assert.equal((await googleDashboard(db)).pending,1);
  await db.execute("UPDATE play_pass SET checked=checked-1000000");
  down=true;
  assert.equal(await playPlan(db,player,undefined,email),"active");
  assert.equal(await playPlan(db,player,"new",email),"unknown");
  await assert.rejects(collectPlay(db));
  down=false;
  assert.equal(await collectPlay(db),"pending");
  await db.execute("UPDATE play_retry SET retry=0");
  assert.equal(await collectPlay(db),"ok");
  const live=await googleDashboard(db);
  assert.equal(live.sales.length,1);
  assert.equal(live.sales[0].micros,2130000);
  assert.equal(live.active,1);
  assert.equal(live.pending,0);
  refund=true;
  await db.execute("UPDATE play_sales SET checked=1");
  await collectPlay(db);
  const after=await googleDashboard(db);
  assert.equal(after.sales[0].micros,0);
  assert.equal(after.sales[0].refunds,1);
  await db.execute("DELETE FROM play_pass");
  assert.equal((await db.execute("SELECT * FROM play_origin")).rows.length,0);
});
