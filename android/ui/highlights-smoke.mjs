import {chromium} from "playwright";
import {resolve} from "node:path";
import assert from "node:assert/strict";
const browser=await chromium.launch();
const root=resolve("android/app/build/generated/gameAssets/game");
try{
  for(const [language,width,xp] of [["it",375,272],["en",320,272],["it",320,90000],["en",412,11000]]){
    const page=await browser.newPage({viewport:{width,height:800},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(30000);
    const errors=[];
    page.on("pageerror",error=>errors.push(String(error)));
    const date=new Date().toISOString().slice(0,10);
    await page.route("**/*",route=>{
      const url=new URL(route.request().url());
      if(url.origin==="https://chessfive.com"){
        if(url.pathname.startsWith("/_game/"))return route.fulfill({path:resolve(root,url.pathname.slice(7))});
        if(url.pathname==="/api/status")return route.fulfill({json:{healthy:true}});
        if(url.pathname==="/api/cup/account")return route.fulfill({json:{plan:xp>500?"active":"available",enabled:true}});
      }
      return route.abort();
    });
    await page.addInitScript(({language,date,xp})=>{
      localStorage["cf-choice-v1"]=JSON.stringify({enabled:false});
      window.ChessFiveMobile={postMessage:()=>{},onmessage:null};
      localStorage["one-move-progress-v1"]=JSON.stringify({
        dailyTrack:5,language,languageChosen:true,xp,username:xp>500?"ChessFivePlayer99":"Alex",streak:1,solves:5,
        unlockedTitles:["Quiet Eye","Board Sniper"],activeTitle:"Quiet Eye",
        daily:{[date]:{course:10,marks:["first","first","first","retry","first"],completed:true,ms:39200,chestOpened:true,xp:150}}
      });
    },{language,date,xp});
    const el=sel=>page.locator(sel);
    const shot=async(name,sel)=>{
      const target=el(sel);
      await target.waitFor();
      await page.evaluate(()=>document.fonts.ready);
      await target.evaluate(n=>n.scrollIntoView({block:"start",behavior:"instant"}));
      await page.waitForTimeout(300);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.ok(await target.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
      if(process.env.SHOTS)await page.screenshot({path:resolve(process.env.SHOTS,name+width+language+".png"),animations:"disabled",scale:"css"});
    };
    const main="https://chessfive.com/_game/index.html?app=android&ui="+language;
    await page.goto(main);
    await shot("results",".game-home");
    assert.match(await el(".results-link small").textContent(),/4\/5/);
    await el(".results-link").tap();
    await el(".modal .summary").waitFor();
    await page.goto(main);
    await shot("explore",".game-links");
    await el(".tournament + .mentor-card").tap();
    await el(".practice-menu").waitFor();
    await page.goto(main+"&view=profile");
    if(xp>500)await el(".premium-badge").waitFor();
    await shot("rank",".profile-tabs");
    assert.equal(await el(".rank-pass .track").getAttribute("aria-valuenow"),xp===272?"76":xp===90000?"100":"20");
    await el(".rank-pass").tap();
    await el(".rank-list").waitFor();
    await page.evaluate(()=>window.dispatchEvent(new Event("game-back",{cancelable:true})));
    await el(".rank-list").waitFor({state:"detached"});
    await el(".title-picker").tap();
    await el(".title-option[aria-pressed=false]").first().tap();
    await el(".title-grid").waitFor({state:"detached"});
    assert.notEqual(await page.evaluate(()=>JSON.parse(localStorage["one-move-progress-v1"]).activeTitle),"Quiet Eye");
    assert.deepEqual(errors,[]);
    console.log("Results, Coach, rank ladder and title selection passed",language,width,xp);
    await page.close();
  }
}finally{await browser.close();}
