// Exercise the Android bundle using actual Chromium touch events and no network.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {resolve} from "node:path";
const browser=await chromium.launch();
const root=resolve("android/app/build/generated/gameAssets/game");
try{
  const page=await browser.newPage({viewport:{width:375,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:2,offline:true});
  const errors=[];
  page.on("pageerror",error=>errors.push(String(error)));
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin==="https://chessfive.com"&&url.pathname.startsWith("/_game/"))
      return route.fulfill({path:resolve(root,url.pathname.slice(7))});
    return route.abort();
  });
  await page.addInitScript(()=>{
    localStorage["cf-choice-v1"]??=JSON.stringify({enabled:false});
    localStorage["one-move-progress-v1"]??=JSON.stringify({dailyTrack:6});
    window.ChessFiveMobile={postMessage:()=>{},onmessage:null};
  });
  page.setDefaultTimeout(12000);
  const base="https://chessfive.com/_game/index.html?app=android&ui=en";
  const hash="#pico1=20260101.10101.300";
  const group="#group="+"a".repeat(32);
  const send=detail=>page.evaluate(detail=>window.dispatchEvent(new CustomEvent("cf-invitation",{detail,cancelable:true})),detail);
  const modal=page.locator(".modal-heading");
  await page.goto(base+hash);
  await modal.filter({hasText:/challenged/}).waitFor();
  await page.locator(".modal-x").tap();
  await page.locator(".game-home .valley").waitFor();
  assert.equal(await send("#group=bad"),true);
  assert.equal(await send("#login="+"a".repeat(64)),true);
  assert.equal(await send(group),false);
  await modal.filter({hasText:/Join group/}).waitFor();
  assert.equal(await send(hash),false);
  assert.match(await modal.innerText(),/Join group/);
  await page.locator(".modal-x").tap();
  await modal.filter({hasText:/challenged/}).waitFor();
  await page.goto(base+"&view=friends"+group);
  await modal.filter({hasText:/Join group/}).waitFor();
  assert.deepEqual(errors,[]);
  console.log("Cold and warm invitations passed");
}finally{await browser.close()}
