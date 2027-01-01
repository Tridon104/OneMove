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
    localStorage["one-move-progress-v1"]??=JSON.stringify({dailyTrack:4,language:"it",languageChosen:true});
    window.ChessFiveMobile={postMessage:()=>{}};
    window.ChessFiveBilling={postMessage:s=>{
      window.messages.push(s.split(":")[0]);
      const data=s.startsWith("price:")?(window.messages.length===1?"unavailable":"price:2,99 €"):
        s.startsWith("buy:")?"pending":"receipt:fake-test-receipt";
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
  await offer.getByText(/non ha restituito/).waitFor();
  await offer.getByRole("button",{name:"Riprova"}).tap();
  await offer.getByText(/2,99/).tap();
  await offer.getByText(/Pagamento in attesa/).waitFor();
  assert.ok(await offer.getByText(/2,99/).isDisabled());
  await page.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  await offer.getByText(/Verifica non riuscita/).waitFor();
  assert.equal(paid,false);
  await offer.getByRole("button",{name:"Ripristina acquisti"}).tap();
  await page.getByText("Personalizza Pico").waitFor();
  assert.equal(checks,2);
  assert.deepEqual(errors,[]);
  console.log("Disabled store, price, rejected receipt, restore and server activation passed");
  const snapshot=async name=>{
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(300);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.PASS_SHOTS)await page.screenshot({path:resolve(process.env.PASS_SHOTS,name+".png")});
  };
  const pageUrl="https://chessfive.com/_game/index.html?app=android&ui=it&view=premium";
  const premium=async()=>{
    await page.goto(pageUrl);
    await page.locator(".wallet-count").waitFor();
    await page.evaluate(()=>window.scrollTo(0,0));
  };
  await premium();
  await snapshot("premium");
  assert.equal(await page.locator(".wallet-count").innerText(),"3/3");
  await page.locator(".daily-wallet").tap();
  assert.equal(await page.locator(".premium-guide li").count(),5);
  await snapshot("guide");
  await page.locator(".modal-x").tap();
  await page.locator('[data-tool="scarves"]').tap();
  await page.locator('[data-scarf="solar"]').waitFor();
  assert.ok(await page.locator('[data-scarf="ocean"]').isVisible());
  await premium();
  await page.locator('[data-tool="coach"]').tap();
  await page.locator(".modal").waitFor();
  await page.locator(".modal-x").tap();
  await page.locator('[data-tool="board"]').tap();
  await page.locator(".board-studio[open]").waitFor();
  await snapshot("studio");
  const studio=page.locator(".board-studio summary");
  const loan=page.locator(".board-loan summary");
  await studio.tap();
  await page.locator(".collection-groups").evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}));
  await snapshot("boards");
  for(const heading of [studio,loan]){
    assert.ok((await heading.locator(".board-badge").boundingBox()).width>55);
    assert.ok(await heading.locator(".board-arrow").isVisible());
  }
  await studio.tap();
  const videos=()=>page.evaluate(()=>JSON.parse(localStorage["one-move-progress-v1"]).videos);
  await page.locator(".studio-colors button").first().tap();
  await page.locator(".studio-save").tap();
  await page.locator(".studio-save:disabled").waitFor();
  assert.equal((await videos()).claims.length,0);
  assert.equal((await videos()).equipped,"studio");
  await page.locator(".board-loan summary").tap();
  await loan.evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}));
  await snapshot("trial");
  const trial=page.locator('[data-prize="trial"]');
  await trial.tap();
  await page.locator(".trial-confirm").waitFor();
  await snapshot("confirm");
  await page.locator(".trial-confirm .plain-btn").tap();
  assert.equal((await videos()).claims.length,0);
  await trial.tap();
  await page.locator(".trial-confirm .action").tap();
  await page.locator(".board-loan .cf-bonus small").waitFor();
  await snapshot("active");
  const state=await videos();
  assert.equal(state.claims.length,1);
  assert.equal(state.trial.until-state.updated,86400000);
  assert.equal(state.studio.light,"#f7eaff");
  await premium();
  assert.equal(await page.locator(".wallet-count").innerText(),"2/3");
  assert.deepEqual(errors,[]);
  await page.setViewportSize({width:320,height:680});
  for(const lang of ["en","es","pt","fr","it"]){
    await page.evaluate(lang=>{
      const key="one-move-progress-v1",p=JSON.parse(localStorage[key]);
      p.language=lang;
      localStorage[key]=JSON.stringify(p);
    },lang);
    await page.goto(pageUrl.replace("ui=it","ui="+lang));
    await page.locator(".wallet-count").waitFor();
    await snapshot("compact-"+lang);
    assert.equal(await page.locator(".wallet-count").innerText(),"2/3");
    await page.locator('[data-tool="board"]').tap();
    await page.locator(".board-studio[open]").waitFor();
    await snapshot("compact-studio-"+lang);
  }
  assert.deepEqual(errors,[]);
  console.log("Coach, scarves, studio, cancellation, trial and daily allowance passed");
}finally{await browser.close();}
