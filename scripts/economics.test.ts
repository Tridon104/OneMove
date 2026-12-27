import test from "node:test";
import assert from "node:assert/strict";
import {createClient} from "@libsql/client";
import {schema} from "../src/server/schema";
import {economics} from "../src/lib/economics";
import {reconcile} from "../src/server/economics";

test("Campaign estimates conserve reported totals and separate inventory by day and format",()=>{
  const day="2026-12-01", data={traffic:[{day,event:"ad_home",source:"a",n:1},{day,event:"ad_cup",source:"b",n:3}],
    reports:[{day,format:"strip" as const,cents:100,impressions:600},{day,format:"rectangle" as const,cents:70,impressions:400}],
    payments:[{day,source:"a",kind:"renew",cents:299,n:1}],pending:0,checked:0,failed:0};
  const all=economics(data,day,day),a=economics(data,day,day,"a");
  assert.equal(all.banner,170);assert.equal(a.banner,25);assert.equal(a.unallocated,70);
  assert.equal(a.impressions,150);assert.equal(a.renewals,1);assert.equal(a.paid,299);
});
test("Stripe reconciliation ignores other subscriptions, unpaid and test invoices and repeated syncs",async t=>{
  const db=createClient({url:"file::memory:"});await db.batch(schema);
  await db.execute("INSERT INTO billing VALUES ('player','cus_test')");
  const env={...process.env};t.after(()=>{db.close();process.env=env;});
  delete process.env.STRIPE_SECRET_KEY_FILE;process.env.STRIPE_SECRET_KEY="x".repeat(36);
  const at=Math.floor(Date.now()/1000);
  const plan={customer:"cus_test",id:"sub_1",livemode:true,status:"active",canceled_at:at,cancel_at_period_end:true,
    metadata:{chessfive_price:"price_x"},items:{data:[{price:{id:"price_x"}}]}};
  const bill={customer:"cus_test",id:"in_1",currency:"eur",status:"paid",status_transitions:{paid_at:at},
    livemode:true,amount_paid:299,subscription:"sub_1",billing_reason:"subscription_create"};
  t.mock.method(globalThis,"fetch",async(raw:string)=>Response.json({has_more:false,data:raw.includes("/subscriptions?")?[plan]:
    [bill,{...bill,id:"in_2",subscription:null,parent:{subscription_details:{subscription:"sub_1"}},billing_reason:"subscription_cycle"},
     {...bill,id:"in_3",subscription:"sub_2"},{...bill,id:"in_4",status:"open"},{...bill,id:"in_5",livemode:false}]}));
  for(let i=0;i<2;i++)await reconcile(db,"player","cus_test",AbortSignal.timeout(1000));
  const rows=(await db.execute("SELECT kind FROM revenue ORDER BY kind")).rows;
  assert.deepEqual(rows.map(r=>r.kind),["cancel","renew","start"]);
  plan.cancel_at_period_end=false;
  await reconcile(db,"player","cus_test",AbortSignal.timeout(1000));
  assert.equal((await db.execute("SELECT SUM(cents) AS n FROM revenue")).rows[0].n,598);
  assert.equal((await db.execute("SELECT * FROM revenue")).rows.length,2);
});
