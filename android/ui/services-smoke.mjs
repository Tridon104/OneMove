import {chromium} from "playwright";
import {resolve} from "node:path";
import assert from "node:assert/strict";
const browser=await chromium.launch();
const root=resolve("android/app/build/generated/gameAssets/game");
try{
  const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,offline:true});
  page.setDefaultTimeout(45000);
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin==="https://chessfive.com"&&url.pathname.startsWith("/_game/"))
      return route.fulfill({path:resolve(root,url.pathname.slice(7))});
    return route.abort();
  });
  await page.addInitScript(()=>{
    window.ops=[];
    let time="0",push=false,crash=false;
    window.ChessFiveMobile={postMessage:()=>{},onmessage:null};
    window.ChessFiveSettings={postMessage:s=>{
      window.ops.push(s);
      if(s.startsWith("hour:"))time=s.slice(5);
      if(s.startsWith("crash:"))crash=s==="crash:on";
      if(s.startsWith("push:"))push=s==="push:on";
      window.ChessFiveSettings.onmessage?.({data:["ok",time,push,crash,true,push].join(":")});
    },onmessage:null};
  });
  await page.goto("https://chessfive.com/_game/index.html?app=android&ui=it&adChoice=ask");
  await page.locator(".cf-first-actions .light").tap();
  await page.locator(".cf-levels .action").tap();
  await page.locator(".wallet .icon-btn").tap();
  const sw=name=>page.getByRole("switch",{name});
  await sw("Notifiche di Pico").waitFor();
  assert.ok(await page.evaluate(()=>window.ops.every(s=>s==="get")));
  await page.getByRole("button",{name:"18:00",exact:true}).tap();
  await sw("Notifiche di Pico").tap();
  assert.equal(await sw("Diagnostica facoltativa").getAttribute("aria-checked"),"false");
  await sw("Diagnostica facoltativa").tap();
  await sw("Notifiche di Pico").tap();
  assert.deepEqual(await page.evaluate(()=>window.ops.filter(s=>s!=="get")),["hour:18","push:on","crash:on","push:off"]);
  assert.ok(await page.locator(".settings-list").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  console.log("Settings start off, local reminders, separate push and diagnostics, revocation passed");
}finally{await browser.close()}
