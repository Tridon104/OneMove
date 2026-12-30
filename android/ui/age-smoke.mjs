// Exercise the packaged UI on its separate WebView origins. Android handles
// /choose/ internally. This test checks the outgoing navigation, not Android.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {resolve} from "node:path";
const browser=await chromium.launch();
const root=resolve("android/app/build/generated/gameAssets/game");
try{
  const page=await browser.newPage({viewport:{width:360,height:720},isMobile:true,hasTouch:true,locale:"it-IT"});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on("pageerror",error=>errors.push(String(error)));
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(["age.chessfive.invalid","local.chessfive.invalid"].includes(url.hostname)){
      if(url.pathname.startsWith("/_game/"))return route.fulfill({path:resolve(root,url.pathname.slice(7))});
      if(url.hostname==="age.chessfive.invalid"&&url.pathname.startsWith("/choose/"))return route.fulfill({body:"chosen"});
    }
    errors.push(url.href);
    return route.abort();
  });
  await page.exposeFunction("traceMessage",msg=>{
    if(!/^(ready$|tap$|motion:|sfx:)/.test(msg))errors.push(msg);
  });
  await page.addInitScript(()=>{
    window.sent=[];
    window.ChessFiveMobile={postMessage:s=>{window.sent.push(s);window.traceMessage(s);},onmessage:null};
  });
  const gate="https://age.chessfive.invalid/_game/index.html?app=android&mode=";
  for(const [index,band] of ["blocked","teen","adult"].entries()){
    await page.goto(gate+"ask");
    const go=page.locator(".age-box .action");
    await go.waitFor();
    assert.ok(await go.isDisabled());
    assert.equal(await page.locator('[aria-pressed=true]').count(),0);
    if(index===1)await page.getByText("English",{exact:true}).tap();
    await page.locator(".age-options button").nth(index).tap();
    await go.tap();
    await page.waitForURL("**/choose/"+band);
  }
  await page.goto(gate+"blocked");
  await page.locator(".age-box h1").waitFor();
  assert.equal(await page.locator(".age-options, .daily").count(),0);
  const start=()=>page.goto("https://local.chessfive.invalid/_game/index.html?app=android");
  await start();
  await page.waitForFunction(()=>window.sent.includes("ready"));
  assert.equal(await page.locator(".tournament,.game-ad-space,.profile-login").count(),0);
  assert.doesNotMatch(await page.innerText("body"),/Coppa|Amici|Account|Accedi|Pubblicità|Premium/i);
  await page.locator(".wallet .icon-btn").tap();
  await page.locator(".modal").waitFor();
  assert.doesNotMatch(await page.innerText(".modal"),/AdMob|Accedi|Classifiche pubbliche|Statistiche facoltative/i);
  await page.locator(".modal-x").tap();
  await page.locator(".modal").waitFor({state:"hidden"});
  await page.locator(".daily .start").tap();
  await page.locator(".play-board").waitFor();
  assert.deepEqual(errors,[]);
  console.log("Age choices, blocked screen, local home, settings and play passed");
}finally{await browser.close();}
