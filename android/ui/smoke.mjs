// Exercise the packaged UI with no server. Never request a real ad or account.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {resolve} from "node:path";
const browser=await chromium.launch();
const root=resolve("android/app/build/generated/gameAssets/game");
try{
  const page=await browser.newPage({viewport:{width:375,height:735},isMobile:true,hasTouch:true,locale:"it-IT",offline:true});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on("pageerror",error=>errors.push(String(error)));
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!=="https://chessfive.com") errors.push(url.href);
    if(url.pathname.startsWith("/_game/"))return route.fulfill({path:resolve(root,url.pathname.slice(7))});
    return route.abort();
  });
  await page.addInitScript(()=>{
    window.sent=[];
    localStorage["cf-choice-v1"]??=JSON.stringify({enabled:false});
    localStorage["one-move-progress-v1"]??=JSON.stringify({dailyTrack:6});
    window.ChessFiveMobile={postMessage:s=>window.sent.push(s),onmessage:null};
  });
  const start=()=>page.goto("https://chessfive.com/_game/index.html?app=android");
  const back=()=>page.evaluate(()=>window.dispatchEvent(new Event("game-back",{cancelable:true})));
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("one-move-progress-v1")));
  await start();
  await page.waitForFunction(()=>window.sent.includes("ready"));
  const effects=()=>page.evaluate(()=>window.sent.filter(m=>m.startsWith("sfx:")));
  await page.locator(".wallet .icon-btn").tap();
  assert.equal(await page.locator("html").getAttribute("lang"),"en");
  // A fast burst on an enabled setting must not be coalesced by a timer.
  const burst=await page.evaluate(()=>{
    const before=window.sent.length;
    const en=document.querySelector(".language-options button[aria-pressed=true]");
    for(let i=0;i<8;i++)en.click();
    return window.sent.slice(before).filter(m=>m.startsWith("sfx:"));
  });
  assert.deepEqual(burst,Array(8).fill("sfx:tap"));
  await page.locator(".language-options button").first().tap();
  await page.waitForFunction(()=>document.documentElement.lang==="it");
  await start();
  await page.waitForFunction(()=>window.sent.includes("ready"));
  assert.equal(await page.locator("html").getAttribute("lang"),"it");
  await page.locator(".wallet .icon-btn").tap();
  await page.locator(".language-options button").last().tap();
  await page.waitForFunction(()=>document.documentElement.lang==="en");
  const sound=page.locator("[data-sound-switch]");
  await sound.tap();
  assert.equal((await state()).muted,true);
  const muted=await effects();
  await back();
  await page.locator(".modal").waitFor({state:"hidden"});
  await page.locator(".wallet .icon-btn").tap();
  await sound.waitFor();
  assert.deepEqual(await effects(),muted);
  await sound.tap();
  assert.equal((await state()).muted,false);
  await back();
  await page.locator(".modal").waitFor({state:"hidden"});
  await page.locator(".mode-title button").tap();
  const heading=page.locator(".modal-heading");
  await heading.hover();
  const box=await heading.boundingBox();
  await page.mouse.move(70,box.y+22);
  await page.mouse.down();
  await page.mouse.move(70,box.y+150,{steps:5});
  await page.mouse.up();
  await page.locator(".modal").waitFor({state:"hidden"});
  await page.locator(".games button").nth(1).tap();
  await page.locator(".academy").waitFor();
  assert.equal(await back(),false);
  await page.locator(".daily .start").tap();
  await page.locator(".play-board").waitFor();
  for(let i=0;i<5;i++){
    const run=(await state()).resume.run;
    assert.equal(run.index,i);
    const move=run.puzzles[i].solution;
    const before=(await effects()).length;
    for(const square of [move.slice(0,2),move.slice(2,4)])await page.locator('[data-square="'+square+'"]').tap();
    await page.locator(".response.correct").waitFor();
    const sounds=(await effects()).slice(before);
    assert.equal(sounds.filter(x=>x==="sfx:lift").length,1,sounds.join());
    assert.equal(sounds.filter(x=>["sfx:move","sfx:capture","sfx:castle"].includes(x)).length,1,sounds.join());
    assert.ok(!sounds.includes("sfx:tap"));
    await page.locator(".advance").tap();
    if(i===1){
      await page.waitForFunction(()=>JSON.parse(localStorage["one-move-progress-v1"]).resume.run.index===2);
      await start();
      await page.locator(".play-board").waitFor();
    }
  }
  await page.locator(".modal .summary").waitFor();
  const saved=await state();
  assert.ok(Object.values(saved.daily).some(result=>result.completed));
  assert.ok(saved.xp>0);
  assert.deepEqual(errors,[]);
  console.log("Offline launch, gestures, mute, board sounds, back, five puzzles, cold resume, XP and result passed");

  // Simulate the native SDK reporting a successful fill. No real ad requests.
  await page.context().setOffline(false);
  let plan="available";
  await page.route("**/api/cup/account",r=>r.fulfill({json:{enabled:true,plan}}));
  await page.evaluate(()=>localStorage.clear());
  await start();
  const space=page.locator(".game-ad-space");
  const fill=async slot=>{
    await page.waitForFunction(id=>window.sent.includes("banner:"+id),slot);
    assert.equal(await space.count(),0);
    await page.evaluate(id=>window.dispatchEvent(new CustomEvent("game-ad",{detail:id})),slot);
    await space.waitFor({state:"attached"});
  };
  const positioned=slot=>page.waitForFunction(id=>{
    const value=window.sent.filter(m=>m.startsWith("position:"+id+":")).at(-1);
    const el=document.querySelector(".game-ad-space>div");
    if(!value||value.endsWith("hide")||!el)return false;
    const rect=el.getBoundingClientRect();
    const [center,width,bottom,fixed]=value.split(":")[2].split(",").map(Number);
    return width===innerWidth && rect.bottom<=bottom && rect.top>=0 &&
      Math.abs(rect.top+rect.height/2-center+(fixed?0:scrollY))<1;
  },slot);
  await fill("home");
  await positioned("home");
  const band=await space.boundingBox();
  const play=await page.locator(".launchpad").boundingBox();
  assert.ok(play.y+play.height<=band.y && band.y+band.height<=(await page.locator(".games").boundingBox()).y);
  await page.locator(".quest-link").tap();
  await page.locator(".game-ad-rest").waitFor({state:"attached"});
  assert.equal(await space.count(),0);
  await back();
  await page.locator(".modal").waitFor({state:"hidden"});
  await positioned("home");
  await page.setViewportSize({width:375,height:390});
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
  await page.waitForFunction(()=>window.sent.at(-1)==="position:home:hide");
  await page.setViewportSize({width:375,height:735});
  await page.evaluate(()=>scrollTo(0,0));
  await positioned("home");
  for(const [index,slot] of [[1,"learn"],[2,"archive"]]){
    await page.locator(".games button").nth(index).tap();
    await fill(slot);
    await space.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
    await positioned(slot);
    await back();
    await page.locator(".modal").waitFor({state:"hidden"});
    await space.waitFor({state:"detached"});
  }
  await page.locator(".daily .start").tap();
  await page.locator(".play-board").waitFor();
  assert.equal(await space.count(),0);
  await page.evaluate(()=>localStorage.clear());
  plan="active";
  await start();
  await page.locator(".profile-login, .daily .start").first().waitFor();
  await page.waitForFunction(()=>window.sent.includes("ready"));
  assert.equal(await page.evaluate(()=>window.sent.includes("banner:home")),false);
  assert.deepEqual(errors,[]);
  console.log("Banner no-fill, Home, scroll, Learn, Archive, game and Premium checks passed");
}finally{await browser.close();}
