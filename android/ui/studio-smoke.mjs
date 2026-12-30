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
      if(url.pathname==="/api/cup/account")return route.fulfill({json:{plan:"available",enabled:true}});
    }
    errors.push(url.pathname);return route.abort();
  });
  await page.addInitScript(()=>{
    window.sent=[];
    window.ChessFiveMobile={postMessage:s=>window.sent.push(s),onmessage:null};
  });
  const start=view=>page.goto("https://chessfive.com/_game/index.html?app=android&view="+view);
  const el=sel=>page.locator(sel);
  const snap=async name=>{
    if(process.env.STUDIO_SHOTS)await page.screenshot({path:resolve(process.env.STUDIO_SHOTS,name+".png")});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  };
  await start("collection");
  await el(".cf-lab summary").tap();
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
  await el(".cf-lab").evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}));
  await snap("studio");
  assert.deepEqual(errors,[]);
  console.log("Palette, live board, mixer, invalid input, apply and Back passed");
}finally{await browser.close();}
