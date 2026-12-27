// Local production build only. Every external request is served by a test double.
import assert from "node:assert/strict";
import {chromium} from "playwright";

const origin=new URL(process.env.TEST_BASE_URL||"http://127.0.0.1:3000").origin;
assert.ok(["localhost","127.0.0.1"].includes(new URL(origin).hostname));
const display="https://bauval.org/22/e43718937e843a57e97114243b612e06";
const cmp="https://fundingchoicesmessages.google.com/i/pub-3394497759215986?ers=1";
const ads="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3394497759215986";
const mockConsent=`
  window.googlefc={showRevocationMessage:()=>{window.preferencesOpened=true}};
  window.__tcfapi=(event,v,cb)=>{
    if(event!=="addEventListener")return;
    window.setConsent=yes=>cb({listenerId:1,gdprApplies:true,cmpId:1,tcString:"test",eventStatus:"useractioncomplete",
      cmpStatus:"loaded",purpose:{consents:{1:yes,2:yes}},vendor:{consents:{755:yes}}},true);
    window.setConsent(false);
  };
`;
const browser=await chromium.launch();
try {
  for(const width of [320,360,390,500,1280]){
    const context=await browser.newContext({viewport:{width,height:740},locale:"it-IT",serviceWorkers:process.argv.includes("--adsterra")?"allow":"block",reducedMotion:"reduce"});
    const network=[],errors=[];
    await context.route("**/*",route=>{
      const url=route.request().url();
      if(new URL(url).origin===origin)return route.continue();
      network.push(url);
      if(url===display)return route.fulfill({contentType:"application/javascript",body:"document.write(atOptions.width+'x'+atOptions.height);"});
      if(url!==cmp&&url!==ads)return route.abort();
      return route.fulfill({contentType:"application/javascript",headers:{"Access-Control-Allow-Origin":"*"},
        body:url===cmp?mockConsent:"window.adsbygoogle=[];"});
    });
    if(process.argv.includes("--adsterra"))await context.addInitScript(()=>{if(window===top)navigator.serviceWorker.register=async()=>({});});
    const page=await context.newPage();
    page.setDefaultTimeout(10000);
    page.on("pageerror",error=>errors.push(String(error)));
    await page.goto(origin);
    await page.locator(".daily").waitFor();
    assert.deepEqual(network,[]);
    await page.evaluate(()=>{
      const k="one-move-progress-v1",data=JSON.parse(localStorage[k]||"{}");
      const date=new Date().toISOString().slice(0,10);
      data.daily={[date]:{marks:Array(5).fill("first"),course:3,completed:true,xp:150,chestOpened:true}};
      data.streak=1;data.lastDailyDate=date;localStorage[k]=JSON.stringify(data);
    });
    await page.reload();
    if(process.argv.includes("--adsterra")){
      const buttons=page.locator(".cf-ad-choice button");
      await buttons.first().click();
      await page.reload();
      await page.locator(".archive").scrollIntoViewIfNeeded();
      assert.deepEqual(network,[]);
      await page.goto(origin+"/?view=privacy");
      await buttons.last().click();
      await page.goto(origin);
      await page.locator(".cf-display").scrollIntoViewIfNeeded();
      const frame=page.locator(".cf-display iframe");
      await frame.contentFrame().getByText("320x50").waitFor();
      const rect=await frame.boundingBox();
      assert.ok(rect.width===320&&rect.height===50&&rect.x>=-1&&rect.x+320<=width+1,JSON.stringify(rect));
      await page.goto(origin+"/?view=privacy");
      await buttons.first().click();
      await page.goto(origin);
      await page.locator(".archive").scrollIntoViewIfNeeded();
      assert.deepEqual(network,[display]);
      assert.deepEqual(errors,[]);
      console.log("Adsterra opt-in, dimensions, revocation passed",width);
      await context.close();
      continue;
    }
    if(process.argv.includes("--off")){
      await page.locator(".daily").waitFor();
      await page.locator(".archive").scrollIntoViewIfNeeded();
      assert.equal(await page.locator("ins.adsbygoogle").count(),0);
      await page.goto(origin+"/?view=privacy");
      await page.locator(".cf-info").waitFor();
      assert.deepEqual(network,[]);
      assert.deepEqual(errors,[]);
      console.log("No CMP or ad traffic",width);
      await context.close();
      continue;
    }
    await page.waitForFunction(()=>!!window.setConsent);
    const ad=page.locator("ins.adsbygoogle");
    assert.equal(await ad.count(),0);
    assert.deepEqual(network,[cmp]);
    await page.evaluate(()=>window.setConsent(true));
    await ad.waitFor();
    assert.equal(await ad.getAttribute("data-ad-client"),"ca-pub-3394497759215986");
    assert.equal(await ad.getAttribute("data-ad-slot"),"2292300309");
    const geometry=()=>ad.evaluate(el=>[el.offsetWidth,el.offsetHeight,document.documentElement.scrollWidth]);
    const initial=await geometry();
    assert.ok(initial[0]>0 && initial[1]===100 && initial[2]<=width);
    await ad.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>window.adsbygoogle?.length===1);
    assert.deepEqual(await geometry(),initial);
    assert.deepEqual(network,[cmp,ads]);
    await page.evaluate(()=>window.setConsent(false));
    await ad.waitFor({state:"detached"});
    await page.evaluate(()=>window.setConsent(true));
    await page.goto(origin+"/?view=privacy");
    await page.waitForFunction(()=>!!window.googlefc);
    await page.getByRole("button",{name:"Gestisci consenso pubblicitario"}).click();
    assert.ok(await page.evaluate(()=>window.preferencesOpened));
    assert.deepEqual(network,[cmp,ads,cmp]);
    assert.deepEqual(errors,[]);
    console.log("Home slot, refusal, consent, revocation and preferences passed",width);
    await context.close();
  }
} finally {await browser.close();}
