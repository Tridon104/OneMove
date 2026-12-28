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

test("return metrics distinguish a reopening from a real move and exclude immature cohorts",async t=>{
  const {acquisition}=await import("../src/lib/acquisition");
  const {measure,visit,consent}=await import("../src/lib/metrics");
  const store=new Map<string,string>(),sent:string[]=[];
  const storage={getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v),removeItem:(k:string)=>store.delete(k)};
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:storage});
  Object.defineProperty(globalThis,"location",{configurable:true,value:{search:"?utm_source=meta"}});
  t.after(()=>{Reflect.deleteProperty(globalThis,"localStorage");Reflect.deleteProperty(globalThis,"location");});
  t.mock.method(globalThis,"fetch",async(_:string,init:RequestInit)=>{sent.push(JSON.parse(String(init.body)).event);return new Response();});
  t.mock.timers.enable({apis:["Date"],now:Date.parse("2026-12-01")});
  consent(true);measure("dailyDone");measure("dailyDone");
  t.mock.timers.tick(86400000);visit();
  assert.ok(sent.includes("completedD1")&&!sent.includes("playedD1"));
  measure("mistake");measure("solved");
  assert.equal(sent.filter(e=>e==="playedD1").length,1);
  assert.equal(sent.filter(e=>e==="firstDailyFinish").length,1);
  assert.ok(!sent.includes("dailyCompletedD1"));
  measure("dailyDone");measure("dailyDone");
  assert.equal(sent.filter(e=>e==="dailyCompletedD1").length,1);
  t.mock.timers.tick(6*86400000);measure("dailyDone");
  assert.equal(sent.filter(e=>e==="dailyCompletedD7").length,1);
  consent(false);measure("solved");
  assert.ok(!sent.includes("playedD7"));
  const data=sent.map(event=>({source:"meta/paid/launch/a",event,n:1,cohort:"2026-12-01"}));
  assert.equal(acquisition(data,"2026-12-02").returns[0].eligible,0);
  assert.equal(acquisition(data,"2026-12-03").returns[0].plays,1);
  data.push({event:"completedFirst",source:"legacy",n:7,cohort:"2026-12-01"});
  assert.equal(acquisition(data,"2026-12-03").returns[0].dailyEligible,1);
  assert.equal(acquisition(data,"2026-12-08").returns[1].finishes,0);
  assert.equal(acquisition(data,"2026-12-09").returns[1].finishes,1);
});

test("optional Meta delivery is off by default and strips URLs and account data",async t=>{
  const {conversion}=await import("../src/server/conversions");
  const before={...process.env};
  t.after(()=>{process.env=before});
  const sent:string[]=[];
  t.mock.method(globalThis,"fetch",async(_:string,init:RequestInit)=>{sent.push(String(init.body));return new Response();});
  const origin="https://chessfive.com";
  const request=new Request(origin+"/api/metrics?email=private",{headers:{origin,"user-agent":"Test","x-real-ip":"192.0.2.1"}});
  Object.assign(process.env,{APP_ORIGIN:origin,META_IP_HEADER:"x-real-ip",META_DATASET_ID:"1234567",META_ACCESS_TOKEN:"a".repeat(36),NEXT_PUBLIC_META_CONVERSIONS:"false"});
  await conversion(request,"account",true,"/");
  process.env.NEXT_PUBLIC_META_CONVERSIONS="true";
  await conversion(request,"account",false,"/");
  await conversion(request,"account",true,"/?email=private");
  await conversion(request,"active",true,"/");
  assert.equal(sent.length,0);
  await conversion(request,"account",true,"/");
  assert.equal(sent.length,1);
  assert.ok(sent[0].includes("CompleteRegistration")&&!sent[0].includes("private"));
});

import {consentScript,homeUnit,permitsAd,publisherId,publisher,placement} from "../src/lib/advertising";
import {GET as adsTxt} from "../src/app/ads.txt/route";

test("ChessFive verifies its publisher without enabling ad delivery",async t=>{
  if(process.env.NEXT_PUBLIC_ADSENSE_CLIENT!==undefined)return t.skip("custom publisher");
  const res=await adsTxt();
  assert.equal(publisher,"ca-pub-3394497759215986");
  assert.equal(res.status,200);
  assert.match(res.headers.get("content-type")??"",/^text\/plain/);
  assert.equal(await res.text(),"google.com, pub-3394497759215986, DIRECT, f08c47fec0942fa0\n");
  if(process.env.NEXT_PUBLIC_ADSENSE_CMP!=="true")assert.equal(consentScript,null);
  if(!consentScript||process.env.NEXT_PUBLIC_ADSENSE_ENABLED!=="true")assert.equal(placement,null);
});

test("ChessFive Home slot is scoped to its publisher",()=>{
  const id="ca-pub-3394497759215986";
  assert.deepEqual(homeUnit(id),{client:id,slot:"2292300309"});
  assert.equal(homeUnit(id,""),null);
  assert.equal(homeUnit(id,"22bad"),null);
  assert.equal(homeUnit("ca-pub-1234567890123456"),null);
  assert.equal(homeUnit(undefined,"2292300309"),null);
  assert.equal(homeUnit("bad","2292300309"),null);
});

test("no ad request without explicit ad purposes and vendor consent",()=>{
  assert.equal(publisherId("ca-pub-123"),undefined);
  assert.equal(publisherId("ca-pub-1234567890123456"),"ca-pub-1234567890123456");
  const ready={cmpStatus:"loaded",gdprApplies:true,cmpId:1,tcString:"sample",eventStatus:"tcloaded",
    purpose:{consents:{1:true,2:true}},vendor:{consents:{755:true}}};
  assert.ok(permitsAd(ready));
  assert.ok(!permitsAd());
  assert.ok(!permitsAd({...ready,vendor:{consents:{755:false}}}));
  assert.ok(!permitsAd({...ready,purpose:{consents:{1:true,2:false}}}));
  assert.ok(!permitsAd({...ready,eventStatus:"cmpuishown"}));
  assert.ok(!permitsAd({...ready,gdprApplies:undefined}));
});

test("Meta uses distinct repeat-completion events and a verified purchase only, with no search string",async t=>{
  const {conversion}=await import("../src/server/conversions");
  const before={...process.env};
  t.after(()=>{process.env=before;});
  const origin="https://chessfive.com";
  const request=new Request(origin+"/api/cup/account",{headers:{origin,"user-agent":"Test","x-real-ip":"192.0.2.1"}});
  Object.assign(process.env,{APP_ORIGIN:origin,META_IP_HEADER:"x-real-ip",META_DATASET_ID:"1234567",META_ACCESS_TOKEN:"a".repeat(36),NEXT_PUBLIC_META_CONVERSIONS:"true"});
  delete process.env.META_ACCESS_TOKEN_FILE;
  const sent:string[]=[];
  t.mock.method(globalThis,"fetch",async(_:string,init:RequestInit)=>{sent.push(String(init.body));return new Response();});
  const payment={eventId:"c".repeat(64),cents:299};
  await conversion(request,"purchase",true,"/");
  await conversion(request,"checkout",true,"/");
  await conversion(request,"purchase",false,"/",payment);
  await conversion(request,"purchase",true,"/?secret=1",payment);
  assert.equal(sent.length,0);
  for(const name of ["dailyCompletedD1","dailyCompletedD7"])await conversion(request,name,true,"/");
  await conversion(request,"purchase",true,"/",payment);
  const rows=sent.map(body=>JSON.parse(body).data[0]);
  assert.deepEqual(rows.map(row=>row.event_name),["DailyCompletedD1","DailyCompletedD7","Purchase"]);
  assert.deepEqual(rows[2].custom_data,{currency:"EUR",value:2.99});
  assert.equal(rows[2].event_id,payment.eventId);
  assert.equal(rows[2].event_source_url,origin+"/");
});
