import test from "node:test";
import assert from "node:assert/strict";
import {createClient} from "@libsql/client";
import {schema} from "../src/server/schema";
import {adRows,days,costRows,storeAdMob,storeCosts} from "../src/server/google-income";
import {googleDashboard,lock,unlock,syncGoogle} from "../src/server/economy-sync";
import {readOrder} from "../src/server/play-billing";
import {adsExport} from "../src/server/ads-export";
import {runInNewContext} from "node:vm";

test("AdMob totals are strict, reject truncated or wrong-app reports and retain micros",()=>{
  const header={header:{localizationSettings:{currencyCode:"EUR"}}};
  const line={row:{dimensionValues:{DATE:{value:"20261216"},APP:{value:"ca-app-pub-3394497759215986~6580726225"},AD_UNIT:{value:"ca-app-pub-3394497759215986/9431707114"}},
    metricValues:{ESTIMATED_EARNINGS:{microsValue:"2203"},IMPRESSIONS:{integerValue:"4"}}}};
  const range=["2026-12-16","2026-12-15"];
  assert.equal(adRows([header,line,{footer:{}}],range)[0].banner,2203);
  assert.throws(()=>adRows([header,line],range));
  line.row.dimensionValues.APP.value="other";
  assert.throws(()=>adRows([header,line,{footer:{}}],range));
});
test("Google Ads export limits spend to the right app and archive replaces snapshots",async()=>{
  const through=days()[0];
  const rows=[["ChessFive test","com.other.app"],["PreventiGO",undefined],["ChessFive - IT",undefined],["Install","com.chessfive.daily"]]
    .map(([name,appId])=>({campaign:{name,appCampaignSetting:{appId}},metrics:{costMicros:"4700"},segments:{date:through}}));
  let sent;
  runInNewContext(adsExport("dummy")+"\nmain();",{
    AdsApp:{currentAccount:()=>({getCustomerId:()=>"000-000-6772",getCurrencyCode:()=>"EUR",getTimeZone:()=>"UTC"}),
      search:()=>rows,getExecutionInfo:()=>({isPreview:()=>false})},
    Utilities:{formatDate:()=>through},UrlFetchApp:{fetch:(_:string,r:{payload:string})=>{sent=JSON.parse(r.payload);return {getResponseCode:()=>200}}}
  });
  const result=costRows(sent);
  assert.equal(result[0].micros,9400);
  assert.throws(()=>costRows({customer:"0000006772",currency:"EUR",through,rows:result.slice(1)}));
  const db=createClient({url:"file::memory:"});
  try{
    await db.batch(schema,"write");
    await storeCosts(db,result);await storeCosts(db,result);
    await storeAdMob(db,[{day:through,banners:2,banner:1,videos:3,video:223}]);
    await syncGoogle(db);
    const data=await googleDashboard(db);
    assert.equal(data.ads.length,90);assert.equal(data.admob.length,1);
    assert.equal(data.sync.length,3);
  }finally{db.close()}
});
test("Play reads net income, tracks renewals, reconciles refunds and preserves other currencies",()=>{
  const order={orderId:"GPA.test..0",createTime:"2026-06-02T18:12:34Z",state:"PROCESSED",lineItems:[{productId:"chessfive_premium",subscriptionDetails:{basePlanId:"monthly"}}],developerRevenueInBuyerCurrency:{currencyCode:"USD",units:"2",nanos:253000000}};
  assert.deepEqual(readOrder(order,order.orderId),{day:"2026-06-02",micros:2253000,currency:"USD",renewal:1,refunded:0});
  assert.equal(readOrder({...order,state:"REFUNDED"},order.orderId).micros,0);
  assert.throws(()=>readOrder(order,"different"));
});
test("AdMob refresh token is encrypted and authenticated",t=>{
  const before=process.env;t.after(()=>{process.env=before});
  process.env={...before,ADMOB_CLIENT:"a".repeat(90)};delete process.env.ADMOB_CLIENT_FILE;
  const value=lock("sample");assert.equal(unlock(value),"sample");
  process.env.ADMOB_CLIENT="b".repeat(90);assert.throws(()=>unlock(value));
});

import {dailyEconomy,type GoogleData} from "../src/lib/google-totals";
test("Daily profit requires current real reports, confirmed orders and matching currency",()=>{
  const day="2026-10-12",now=Date.parse(day);
  const g:GoogleData={
    sync:["admob","ads","play"].map(provider=>({provider,success:now,status:"ok"})),
    admob:[{day,banner:45,video:120,banners:2,videos:3}],
    ads:[{day,micros:0}],active:1,
    sales:[{day,currency:"EUR",micros:2000000,n:1,renewals:0,refunds:0}]
  };
  const margin=()=>dailyEconomy(g,day,day,now)[0].margin;
  assert.equal(margin(),2000165);
  assert.equal(dailyEconomy(g,"2026-10-11",day,now)[1].margin,null);
  assert.equal(dailyEconomy(g,day,day,now+86400000)[0].margin,null);
  g.ads[0].micros=3000000;
  assert.equal(margin(),-999835);
  g.pending=1;assert.equal(margin(),null);
  g.pending=0;g.sales[0].currency="USD";assert.equal(margin(),null);
  g.sales=[];g.sync[2].status="test";assert.equal(margin(),null);
  assert.equal(dailyEconomy(g,day,day,now)[0].play,null);
  assert.deepEqual(dailyEconomy(g,day,"2026-10-10",now),[]);
});
test("AdMob can report a EUR estimate, never accept delayed data as fresh",()=>{
  const header={header:{localizationSettings:{currencyCode:"EUR"}}};
  const rows=(type:string)=>adRows([header,{footer:{warnings:[{type}]}}],["2026-10-12"]);
  assert.equal(rows("REPORT_CURRENCY_NOT_ACCOUNT_CURRENCY")[0].banner,0);
  assert.throws(()=>rows("DATA_DELAYED"));
});

test("Revenue is independent of ad spend but stale reports cannot produce margins",()=>{
  const day="2026-10-12",now=Date.parse(day);
  const g:GoogleData={sync:["play","admob"].map(provider=>({provider,success:now,status:"ok"})),
    admob:[{day,banner:75,video:120,banners:2,videos:3}],ads:[],active:0,sales:[]};
  const row=()=>dailyEconomy(g,day,day,now)[0];
  assert.equal(row().revenue,195);
  assert.equal(row().margin,null);
  g.ads.push({day,micros:50});
  g.sync.push({provider:"ads",success:now-180*60000,status:"ok"});
  assert.equal(row().revenue,195);
  assert.equal(row().margin,null);
  g.sync[2].success=now;
  assert.equal(row().margin,145);
  g.sync[0].success=now-60*60000;
  assert.equal(row().revenue,null);
  g.sync[0].success=now;
  g.billing="test";
  assert.equal(row().revenue,null);
});
