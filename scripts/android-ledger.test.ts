import test from "node:test";
import assert from "node:assert/strict";
import {createClient} from "@libsql/client";
import {fields,header,parseLedger,serialize,totals} from "../src/lib/android-money";
import {schema} from "../src/server/schema";

test("Android payout reconciliation, CSV, validation and replacement",async()=>{
  const day="2026-03-01";
  const line=day+";play-google/cpc/launch;4,20;10;1250;1.25;100;0.95;3.50;0.20;1;1";
  const parse=(l:string)=>parseLedger(header+"\n"+l,day);
  const rows=parse(line);
  assert.deepEqual(parse(serialize(rows[0])),rows);
  assert.equal(totals(rows).revenue,550);
  assert.equal(totals(rows).margin,130);
  assert.equal(totals(parse(line.replace("1.25",""))).margin,null);
  for(const s of [line+"\n"+line,line.replace("03-01","02-31"),line.replace("4,20","-1"),line.replace("launch","=bad"),line.replace("10;","1.1;")])assert.throws(()=>parse(s));
  const db=createClient({url:"file::memory:"});
  try{
    await db.batch(schema,"write");
    for(const r of [rows[0],{...rows[0],cost:500}])await db.execute({sql:"INSERT OR REPLACE INTO android_ledger VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",args:[r.day,r.source,...fields.map(k=>r[k])]});
    const result=await db.execute("SELECT * FROM android_ledger");
    assert.equal(result.rows.length,1);assert.equal(result.rows[0].cost,500);
  }finally{db.close();}
});

test("Only an authenticated admin can persist and re-read the days in the CSV",async()=>{
  process.env.TURSO_DATABASE_URL="file::memory:";
  process.env.ADMIN_SECRET="a".repeat(36);
  delete process.env.ADMIN_SECRET_FILE;
  const {POST}=await import("../src/app/api/admin/route");
  const {cupStore}=await import("../src/server/cup-store");
  const date=new Date().toISOString().slice(0,10);
  const csv=header+"\n"+date+";play/organic/other;0;23;150;1,45;0;0;0;0;0;0";
  const send=(report?:string,key=process.env.ADMIN_SECRET)=>POST(new Request("https://example.test/api/admin",{method:"POST",
    headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},body:JSON.stringify({action:report?"ledger":"view",report})}));
  assert.equal((await send(csv,"wrong")).status,403);
  const {db}=await cupStore();
  try{
    await db.execute("INSERT INTO funnel VALUES (date('now'),date('now'),'play/organic/other','active',2)");
    assert.equal((await send(csv)).status,200);
    assert.equal((await send(csv+"\nbad")).status,400);
    const data=await (await send()).json();
    assert.equal(data.ledger.length,1);
    assert.equal(data.ledger[0].bannerCents,145);
    assert.equal(data.android[0].n,2);
  }finally{db.close()}
});
