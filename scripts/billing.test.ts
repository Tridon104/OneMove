import {test,type TestContext} from "node:test";
import assert from "node:assert/strict";
import {createClient} from "@libsql/client";
import {schema} from "../src/server/schema";
import {paymentLink,planState,canErase,offer} from "../src/server/billing";

const url="https://buy.stripe.com/28EaEX4fF3zAazmcZMaIM05";
function validLink(){
  return {
    id:"plink_1",url,active:true,livemode:true,currency:"eur",optional_items:[] as object[],
    line_items:{has_more:false,data:[{
      quantity:1,currency:"eur",amount_total:299,amount_subtotal:299,price:{
        id:"price_test",active:true,currency:"eur",type:"recurring",billing_scheme:"per_unit",
        unit_amount:299,unit_amount_decimal:"299",recurring:{interval:"month",interval_count:1,usage_type:"licensed"}
      }
    }]}
  };
}

async function setup(t:TestContext){
  const db=createClient({url:"file::memory:"});
  const env={...process.env};
  t.after(()=>{db.close();process.env=env;});
  await db.batch(schema);
  await db.execute("INSERT INTO account(player,email) VALUES('u','test@example.org')");
  delete process.env.STRIPE_SECRET_KEY_FILE;
  delete process.env.STRIPE_PAYMENT_LINK;
  delete process.env.STRIPE_PRICE_ID;
  process.env.STRIPE_SECRET_KEY=("test-"+t.name).padEnd(44,"x");
  process.env.APP_ORIGIN="https://example.org";
  const state={link:validLink(),old:validLink().line_items,charged:false,ending:false,open:false,down:false,
    starts:0,customers:0,lookups:0,listed:true,status:"active",marker:"price_test"};
  t.mock.method(globalThis,"fetch",async(raw:string,opts:RequestInit)=>{
    const target=new URL(raw);
    assert.equal(target.origin,"https://api.stripe.com");
    const path=target.pathname.slice(4);
    if(state.down)return new Response(null,{status:503});
    if(path==="payment_links"){
      assert.equal(target.searchParams.get("active"),"true");
      if(!target.searchParams.has("starting_after")){
        state.lookups++;
        return Response.json({has_more:true,data:[{active:true,url:url+"x",id:"plink_other"}]});
      }
      assert.equal(target.searchParams.get("starting_after"),"plink_other");
      return Response.json({has_more:false,data:state.listed?[{url,id:"plink_1",active:true}]:[]});
    }
    if(path==="payment_links/plink_1"){
      assert.deepEqual(target.searchParams.getAll("expand[]"),["line_items","optional_items"]);
      return Response.json(state.link);
    }
    if(path==="customers"){state.customers++;return Response.json({id:"cus_1"});}
    if(path==="subscriptions")return Response.json({has_more:false,data:state.charged?[{
      status:state.status,cancel_at_period_end:state.ending,metadata:{chessfive_price:state.marker},
      items:{data:[{price:{id:"price_test"}}]}
    }]:[]});
    if(path==="checkout/sessions"&&opts.method==="GET")return Response.json({has_more:false,
      data:state.open?[{mode:"subscription",url:"reuse",id:"cs_test_session"}]:[]});
    if(path==="checkout/sessions/cs_test_session/line_items")return Response.json(state.old);
    if(path==="checkout/sessions"){
      const body=opts.body as URLSearchParams;
      assert.equal(body.get("line_items[0][price]"),"price_test");
      assert.equal(body.get("line_items[0][quantity]"),"1");
      assert.equal(body.get("subscription_data[metadata][chessfive_price]"),"price_test");
      assert.equal(body.get("customer"),"cus_1");
      assert.equal(body.get("mode"),"subscription");
      assert.equal(body.get("success_url"),"https://example.org/?view=account");
      state.starts++;state.open=true;return Response.json({url:"start"});
    }
    if(path==="billing_portal/sessions")return Response.json({url:"manage"});
    throw Error(path);
  });
  const start=()=>paymentLink(db,"u","test@example.org",false);
  return {state,db,start};
}

test("Stripe finds the exact Premium link without a manual price ID and binds checkout to the player",async t=>{
  const {state,db,start}=await setup(t);
  assert.deepEqual(await Promise.all([offer(),planState(db,"u")]),["available","available"]);
  assert.equal(state.lookups,1);
  assert.equal(await start(),"start");
  assert.equal(state.lookups,2);
  assert.equal(await start(),"reuse");
  state.old.data[0].price.id="price_other";
  await assert.rejects(start,/Checkout price mismatch/);
  assert.equal(state.starts,1);
  assert.equal(state.customers,1);
  assert.equal(await planState(db,"u"),"available");
  state.open=false;state.charged=true;state.listed=false;
  assert.equal(await planState(db,"u"),"active");
  assert.equal(await start(),"manage");
  assert.equal(await canErase(db,"u"),false);
  state.status="past_due";
  assert.equal(await planState(db,"u"),"manage");
  state.status="active";state.ending=true;
  assert.equal(await planState(db,"u"),"ending");
  assert.equal(await canErase(db,"u"),true);
  state.marker="";
  process.env.STRIPE_PRICE_ID="price_test";
  assert.equal(await planState(db,"u"),"ending");
  state.down=true;
  assert.equal(await planState(db,"u"),"unknown");
});

test("An invalid or changed Payment Link hides Premium and cannot create customers or checkouts",async t=>{
  const {state,db,start}=await setup(t);
  state.listed=false;
  assert.equal(await offer(),"off");
  await assert.rejects(start,/Invalid price/);
  state.listed=true;
  const cases:((link:ReturnType<typeof validLink>)=>void)[]=[
    link=>link.url+="x", link=>link.active=false, link=>link.livemode=false,
    link=>link.optional_items.push({}), link=>link.line_items.has_more=true,
    link=>link.line_items.data.push(link.line_items.data[0]),
    link=>link.line_items.data[0].quantity=2,
    link=>link.line_items.data[0].amount_total=499,
    link=>link.line_items.data[0].price.active=false,
    link=>link.line_items.data[0].price.currency="usd",
    link=>link.line_items.data[0].price.unit_amount=399,
    link=>link.line_items.data[0].price.unit_amount_decimal="299.1",
    link=>link.line_items.data[0].price.recurring.interval="year",
    link=>link.line_items.data[0].price.recurring.interval_count=2,
    link=>link.line_items.data[0].price.recurring.usage_type="metered"
  ];
  for(const mutate of cases){
    state.link=validLink();
    mutate(state.link);
    await assert.rejects(start,/Invalid price/);
    assert.equal(await planState(db,"u"),"off");
  }
  state.link=validLink();
  process.env.STRIPE_PRICE_ID="price_wrong";
  assert.equal(await offer(),"off");
  await assert.rejects(start,/Invalid price/);
  process.env.STRIPE_PRICE_ID="price_test";
  assert.equal(await offer(),"available");
  state.link.active=false; // Price changed after rendering the buy button.
  await assert.rejects(start,/Invalid price/);
  assert.equal(await offer(),"off");
  assert.equal(state.customers,0);
  assert.equal(state.starts,0);
});

test("A public link alone or a malformed override never enables checkout",async t=>{
  const {state,start}=await setup(t);
  process.env.STRIPE_PAYMENT_LINK="https://example.org/not-stripe";
  assert.equal(await offer(),"off");
  delete process.env.STRIPE_PAYMENT_LINK;
  delete process.env.STRIPE_SECRET_KEY;
  assert.equal(await offer(),"off");
  await assert.rejects(start,/Billing unavailable/);
  assert.equal(state.lookups,0);
});

test("purchase conversion requires a recent paid live Checkout for this account, never the redirect alone",async t=>{
  const {recentPurchase}=await import("../src/server/billing");
  const {db,start,state}=await setup(t);
  await start();
  const session={id:"cs_live_valid",mode:"subscription",customer:"cus_1",status:"complete",payment_status:"paid",created:Math.floor(Date.now()/1000),amount_total:299,currency:"eur",livemode:true};
  t.mock.method(globalThis,"fetch",async(raw:string)=>{
    const path=new URL(raw).pathname;
    return Response.json(path.endsWith("/line_items")?state.old:{data:[session]});
  });
  const a=await recentPurchase(db,"u");
  assert.equal(a?.cents,299);
  assert.match(a!.eventId,/^[a-f0-9]{64}$/);
  assert.deepEqual(await recentPurchase(db,"u"),a);
  for(const change of [{customer:"cus_wrong"},{payment_status:"unpaid"},{livemode:false},{amount_total:999},{created:1}]){
    const original={...session};
    Object.assign(session,change);
    assert.equal(await recentPurchase(db,"u"),undefined);
    Object.assign(session,original);
  }
});
