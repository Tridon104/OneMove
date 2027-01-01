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
    if(!/^(ready$|tap$|language:(it|en|es|fr|pt)$|motion:|sfx:)/.test(msg))errors.push(msg);
  });
  await page.addInitScript(()=>{
    window.sent=[];
    window.ChessFiveMobile={postMessage:s=>{window.sent.push(s);window.traceMessage(s);},onmessage:null};
  });
  const gate="https://age.chessfive.invalid/_game/gate.html?app=android&mode=";
  for(const [index,band] of ["blocked","teen","adult"].entries()){
    await page.goto(gate+"ask");
    const go=page.locator(".age-box .action");
    await go.waitFor();
    assert.ok(await go.isDisabled());
    assert.equal(await page.locator('[aria-pressed=true]').count(),0);
    assert.equal(await page.locator("#age-title").innerText(),"How old are you?");
    if(index===1){await page.locator(".locale-open").tap();await page.locator(".locale-dialog [lang=it]").tap();}
    await page.locator(".age-options button").nth(index).tap();
    const clicks=await page.evaluate(()=>window.sent.filter(m=>m==="sfx:tap").length);
    assert.equal(clicks,index===1?3:1);
    await go.tap();
    await page.waitForURL("**/choose/"+band+"?ui="+(index===1?"it":"en"));
  }
  await page.goto(gate+"blocked");
  await page.locator(".age-box h1").waitFor();
  assert.equal(await page.locator(".age-options, .daily").count(),0);
  const start=()=>page.goto("https://local.chessfive.invalid/_game/index.html?app=android");
  await start();
  await page.waitForFunction(()=>window.sent.includes("ready"));
  assert.equal(await page.locator("html").getAttribute("lang"),"en");
  assert.equal(await page.locator(".tournament,.game-ad-space,.profile-login").count(),0);
  assert.doesNotMatch(await page.innerText("body"),/Cup|Friends|Account|Sign in|Ads\b|Premium/i);
  await page.locator("[data-level='2']").tap();
  assert.equal(await page.locator(".cf-first-privacy").count(),0);
  await page.locator(".cf-levels .action").tap();
  await page.locator(".game-links .mentor-card").tap();
  await page.locator(".practice-menu").waitFor();
  assert.equal(await page.locator(".game-ad-space,.premium-tab").count(),0);
  await page.locator(".modal-x").tap();
  await page.locator(".modal").waitFor({state:"hidden"});
  await page.locator(".wallet .icon-btn").tap();
  await page.locator(".modal").waitFor();
  assert.doesNotMatch(await page.innerText(".modal"),/AdMob|Sign in|Public rankings|Optional statistics/i);
  await page.locator(".modal-x").tap();
  await page.locator(".modal").waitFor({state:"hidden"});
  await page.locator(".daily .start").tap();
  await page.locator(".play-board").waitFor();
  assert.deepEqual(errors,[]);
  console.log("Age choices, blocked screen, local home, settings and play passed");
}finally{await browser.close();}
