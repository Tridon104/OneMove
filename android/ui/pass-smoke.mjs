// Simulated native channel and server. No purchase, personal data or network traffic.
import {chromium} from "playwright";
import {resolve} from "node:path";
import assert from "node:assert/strict";
const browser=await chromium.launch();
const root=resolve("android/app/build/generated/gameAssets/game");
try{
  const page=await browser.newPage({viewport:{width:375,height:790},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on("pageerror",error=>errors.push(String(error)));
  let ready=false,paid=false,checks=0;
  const id="a".repeat(64);
  await page.route("**/*",route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin!=="https://chessfive.com"){errors.push(url.origin);return route.abort();}
    if(url.pathname.startsWith("/_game/"))return route.fulfill({path:resolve(root,url.pathname.slice(7))});
    if(url.pathname==="/api/cup/account"){
      if(req.method()==="GET")return route.fulfill({json:{id,enabled:true,plan:paid?"active":"off",play:paid,playTest:true,playReady:ready,revision:0}});
      const body=req.postDataJSON();
      if(body.action==="sync")return route.fulfill({status:503,json:{ok:false}});
      if(body.action==="playReceipt"){
        assert.equal(body.id,id);
        assert.equal(body.purchase,"fake-test-receipt");
        checks++;
        if(checks===1)return route.fulfill({status:409,json:{ok:false}});
        paid=true;
      }
      return route.fulfill({json:{ok:true,revision:1}});
    }
    return route.abort();
  });
  await page.addInitScript(()=>{
    localStorage["cf-choice-v1"]=JSON.stringify({enabled:false});
    localStorage["one-move-progress-v1"]=JSON.stringify({dailyTrack:4,language:"it",languageChosen:true});
    window.ChessFiveMobile={postMessage:()=>{}};
    window.ChessFiveBilling={postMessage:s=>{
      window.messages.push(s.split(":")[0]);
      const data=s.startsWith("price:")?"price:2,99 €":"receipt:fake-test-receipt";
      setTimeout(()=>window.ChessFiveBilling.onmessage?.({data}),10);
    }};
    window.messages=[];
  });
  await page.goto("https://chessfive.com/_game/index.html?app=android&ui=it&view=premium");
  const offer=page.locator(".premium-native");
  await offer.waitFor();
  assert.equal(await page.locator(".premium-action,.premium-price").count(),0);
  assert.deepEqual(await page.evaluate(()=>window.messages),[]);
  await offer.getByText(/non è abilitato al test/).waitFor();
  ready=true;
  await page.goto("https://chessfive.com/_game/index.html?app=android&ui=it&view=premium");
  await offer.getByText(/2,99/).tap();
  await offer.getByText(/Verifica non riuscita/).waitFor();
  assert.equal(paid,false);
  await offer.getByRole("button",{name:"Ripristina acquisti"}).tap();
  await offer.getByText("Personalizza Pico").waitFor();
  assert.equal(checks,2);
  assert.deepEqual(errors,[]);
  console.log("Disabled store, price, rejected receipt, restore and server activation passed");
}finally{await browser.close();}
