import {test} from "node:test";
import assert from "node:assert/strict";
import {createClient} from "@libsql/client";
import {schema} from "../src/server/schema";
import {paymentLink,planState,canErase} from "../src/server/billing";

test("Checkout validates the monthly price, reuses sessions and verifies renewal via Stripe",async t=>{
  const db=createClient({url:"file::memory:"});
  const env={...process.env};
  t.after(()=>{db.close();process.env=env;});
  await db.batch(schema);
  await db.execute("INSERT INTO account(player,email) VALUES('u','test@example.org')");
  delete process.env.STRIPE_SECRET_KEY_FILE;
  process.env.STRIPE_SECRET_KEY="test".repeat(12);
  process.env.STRIPE_PRICE_ID="price_test";
  process.env.APP_ORIGIN="https://example.org";
  let amount=399,charged=false,ending=false,open=false,down=false,starts=0;
  t.mock.method(globalThis,"fetch",async(url:string,opts:RequestInit)=>{
    assert.ok(url.startsWith("https://api.stripe.com/v1/"));
    const path=new URL(url).pathname.slice(4);
    if(down)return new Response(null,{status:503});
    if(path==="customers")return Response.json({id:"cus_1"});
    if(path==="subscriptions")return Response.json({data:charged?[{status:"active",cancel_at_period_end:ending,items:{data:[{price:{id:"price_test"}}]}}]:[]});
    if(path==="prices/price_test")return Response.json({id:"price_test",active:true,currency:"eur",unit_amount:amount,recurring:{interval:"month",interval_count:1,usage_type:"licensed"}});
    if(path==="checkout/sessions"&&opts.method==="GET")return Response.json({data:open?[{mode:"subscription",url:"reuse"}]:[]});
    if(path==="checkout/sessions"){starts++;open=true;return Response.json({url:"start"});}
    if(path==="billing_portal/sessions")return Response.json({url:"manage"});
    throw Error(path);
  });
  const start=()=>paymentLink(db,"u","test@example.org",false);
  assert.equal(await planState(db,"u"),"available");
  await assert.rejects(start,/Invalid price/);
  amount=299;
  assert.equal(await start(),"start");
  assert.equal(await start(),"reuse");
  assert.equal(await planState(db,"u"),"available");
  open=false;charged=true;
  assert.equal(await planState(db,"u"),"active");
  assert.equal(await start(),"manage");
  assert.equal(starts,1);
  assert.equal(await canErase(db,"u"),false);
  ending=true;
  assert.equal(await planState(db,"u"),"ending");
  assert.equal(await canErase(db,"u"),true);
  down=true;
  assert.equal(await planState(db,"u"),"unknown");
});
