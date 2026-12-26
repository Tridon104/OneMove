import {test} from "node:test";
import assert from "node:assert/strict";
import {validUsername} from "../src/lib/cup";
import {campaign,validBucket} from "../src/lib/campaign";
import {GET as status} from "../src/app/api/cup/account/route";
import {POST as admin} from "../src/app/api/admin/route";
import {POST as report} from "../src/app/api/report/route";
import {POST as metrics} from "../src/app/api/metrics/route";
import {NextRequest} from "next/server";
import {todayKey} from "../src/lib/schedule";

test("campaign attribution excludes arbitrary fields, names, email and invite data",()=>{
  assert.equal(campaign(new URLSearchParams("utm_source=Meta&utm_medium=paid&utm_campaign=unique&token=bad")),"meta/paid/unique");
  assert.equal(campaign(new URLSearchParams("utm_source=personal&utm_campaign=user%40example.com")),"direct/other/other");
  assert.ok(!validBucket("secret/cpc/five"));
  assert.ok(validUsername("Knight_52"));
  assert.ok(!validUsername("4dm1n"));
  assert.ok(!validUsername("ChessFive"));
});
test("private dashboard, report queue and aggregate counters",async t=>{
  const before={...process.env};
  Object.assign(process.env,{TURSO_DATABASE_URL:"file::memory:",ADMIN_SECRET:"t".repeat(36)});
  t.after(()=>{process.env=before;});
  const req=(data:object,authorized=false)=>new Request("https://example.org/api",{method:"POST",body:JSON.stringify(data),headers:{"sec-fetch-site":"same-origin","Content-Type":"application/json",authorization:authorized?"Bearer "+process.env.ADMIN_SECRET:""}});
  assert.equal((await admin(req({}))).status,403);
  const event={event:"completedD1",cohort:todayKey(),source:"meta/paid/unique"};
  assert.equal((await metrics(req({...event,source:"secret"}))).status,400);
  assert.equal((await metrics(req(event))).status,204);
  assert.equal((await report(req({type:"puzzle",context:"daily 2026-12-25 1 lichess-X",note:"Unexpected reply"}))).status,200);
  const result=await (await admin(req({action:"view"},true))).json();
  assert.ok(result.funnel.some((f:{event:string})=>f.event===event.event));
  const id=result.reports[0].id;
  assert.equal((await (await admin(req({action:"close",id},true))).json()).reports.length,0);
  assert.equal((await (await status(new NextRequest("https://example.org/api/cup/account"))).json()).enabled,false);
});

test("creatives are allowlisted without breaking historical source buckets",()=>{
  const base="utm_source=instagram&utm_medium=paid&utm_campaign=launch";
  const name=campaign(new URLSearchParams(base+"&utm_content=Reel-A&fbclid=private"));
  assert.equal(name,"instagram/paid/launch/reel-a");
  assert.ok(validBucket(name));
  assert.ok(!validBucket(name+"/x"));
  assert.equal(campaign(new URLSearchParams(base+"&utm_content=guest@example.com")),"instagram/paid/launch");
});
