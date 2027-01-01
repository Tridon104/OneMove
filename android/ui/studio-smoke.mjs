// Test the offline Android bundle with a mock bridge. Never request real ads.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {resolve} from "node:path";
const browser=await chromium.launch();
const root=resolve("android/app/build/generated/gameAssets/game");
try{
  const page=await browser.newPage({viewport:{width:360,height:720},isMobile:true,hasTouch:true,locale:"it-IT"});
  page.setDefaultTimeout(20000);
  const errors=[];
  page.on("pageerror",error=>errors.push(String(error)));
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin==="https://chessfive.com"){
      if(url.pathname.startsWith("/_game/"))return route.fulfill({path:resolve(root,url.pathname.slice(7))});
      if(url.pathname==="/api/status")return route.fulfill({json:{healthy:true}});
      if(url.pathname==="/api/cup/account")return route.fulfill({json:{plan:"available",enabled:true}});
    }
    errors.push(url.pathname);return route.abort();
  });
  await page.addInitScript(()=>{
    window.sent=[];
    localStorage["cf-choice-v1"]??=JSON.stringify({enabled:false});
    localStorage["one-move-progress-v1"]??=JSON.stringify({dailyTrack:6});
    window.ChessFiveMobile={postMessage:s=>window.sent.push(s),onmessage:null};
  });
  const start=view=>page.goto("https://chessfive.com/_game/index.html?app=android&view="+view);
  const el=sel=>page.locator(sel);
  const snap=async name=>{
    if(process.env.STUDIO_SHOTS)await page.screenshot({path:resolve(process.env.STUDIO_SHOTS,name+".png")});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  };
  await start("collection");
  await el(".board-studio summary").tap();
  await el(".paint-open").tap();
  await el(".paint-sheet").waitFor();
  await el(".paint-swatches button").nth(2).tap();
  await snap("palette");
  await el(".paint-sheet .paint-fields button").nth(1).tap();
  await el(".paint-swatches button").nth(2).tap();
  const apply=el(".paint-sheet .action");
  assert.ok(await apply.isDisabled());
  await el(".paint-modes button").last().tap();
  await el(".paint-hex input").fill("abc");
  assert.ok(await apply.isDisabled());
  await el(".paint-hex input").fill("#874ec2");
  await el(".paint-hex input").blur();
  await snap("mix");
  await apply.tap();
  await el(".modal").waitFor({state:"hidden"});
  await el(".paint-open").tap();
  await el(".paint-swatches button").nth(5).tap();
  await page.evaluate(()=>window.dispatchEvent(new Event("game-back",{cancelable:true})));
  await el(".modal").waitFor({state:"hidden"});
  assert.equal(await el(".paint-open i").first().evaluate(n=>n.style.backgroundColor),"rgb(247, 234, 255)");
  await el(".board-studio").evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}));
  assert.ok((await el(".prize-art svg").first().boundingBox()).width>35);
  await snap("studio");
  assert.deepEqual(errors,[]);
  console.log("Palette, live board, mixer, invalid input, apply and Back passed");
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("one-move-progress-v1")));
  const watch=async(kind,done)=>{
    const card=el('[data-prize="'+kind+'"]');
    await card.tap();
    await page.waitForFunction(()=>window.ChessFiveMobile.onmessage!==null);
    const pending=await page.evaluate(()=>window.sent.filter(m=>m.startsWith("reward:")).at(-1));
    assert.match(pending,/^reward:/);
    assert.ok(await card.isDisabled());
    await page.evaluate(({pending,done})=>{
      const callback=window.ChessFiveMobile.onmessage;
      callback({data:"earned:unrelated"});
      const data=(done?"earned:":"closed:")+pending.slice(7);
      callback({data});callback({data});
    },{pending,done});
    await page.waitForFunction(()=>!document.querySelector('[aria-busy=true]'));
  };
  await watch("custom",false);
  assert.equal((await state())?.videos?.claims?.length||0,0);
  await watch("custom",true);
  assert.equal((await state()).videos.parts,1);
  await snap("part");
  await watch("custom",true);
  await watch("custom",true);
  const earned=(await state()).videos;
  assert.equal(earned.custom.light,"#f7eaff");
  assert.equal(earned.custom.dark,"#874ec2");
  assert.equal(earned.equipped,"custom");
  assert.equal(earned.custom.until-earned.updated,86400000);
  assert.equal(earned.claims.length,3);
  assert.equal(await el("[data-prize]").count(),0);
  await page.evaluate(()=>{
    const key="one-move-progress-v1",p=JSON.parse(localStorage[key]);
    delete p.videos;
    const date=new Date().toISOString().slice(0,10);
    p.daily={[date]:{marks:Array(5).fill("first"),completed:true,xp:150,chestOpened:false,chestXP:50}};
    localStorage[key]=JSON.stringify(p);
  });
  await start("chest");
  await el(".modal .action").first().tap();
  await el(".chest-bonuses summary").tap();
  await el('[data-prize="extra"]').waitFor();
  await snap("chest");
  const xp=(await state()).xp;
  await watch("double",true);
  await watch("extra",true);
  assert.equal((await state()).xp,xp+(await state()).daily[new Date().toISOString().slice(0,10)].chestXP+50);
  assert.deepEqual(errors,[]);
  await page.setViewportSize({width:320,height:600});
  await page.evaluate(()=>{
    const key="one-move-progress-v1",p=JSON.parse(localStorage[key]);
    p.language="en";p.languageChosen=true;
    localStorage[key]=JSON.stringify(p);
  });
  await start("collection");
  await el(".board-studio summary").tap();
  await el(".paint-open").tap();
  await el(".paint-sheet").waitFor();
  await snap("compact");
  assert.ok(await el(".paint-sheet").getByText("Apply colours").isVisible());
  assert.deepEqual(errors,[]);
  console.log("Closed ad, duplicate delivery, 24-hour board, daily cap and chest XP passed");
}finally{await browser.close();}
