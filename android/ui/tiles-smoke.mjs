// Use the packaged Android UI, a completed Daily Five and a mock leaderboard.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {resolve} from "node:path";
const browser=await chromium.launch();
const root=resolve("android/app/build/generated/gameAssets/game");
try{
  for(const [language,width] of [["en",360],["it",320],["it",414]]){
    const page=await browser.newPage({viewport:{width,height:790},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(15000);
    const errors=[];
    page.on("pageerror",error=>errors.push(String(error)));
    const date=new Date().toISOString().slice(0,10);
    const empty={total:0,rows:[]};
    await page.route("**/*",route=>{
      const url=new URL(route.request().url());
      if(url.origin==="https://chessfive.com"){
        if(url.pathname.startsWith("/_game/"))return route.fulfill({path:resolve(root,url.pathname.slice(7))});
        if(url.pathname==="/api/status")return route.fulfill({json:{healthy:true}});
        if(url.pathname==="/api/cup/account")return route.fulfill({json:{plan:"available",enabled:true}});
        if(url.pathname==="/api/cup"&&route.request().method()==="GET")
          return route.fulfill({json:{date,today:empty,week:empty,season:empty,friends:null,played:false}});
      }
      errors.push(url.pathname);return route.abort();
    });
    await page.addInitScript(({language,date})=>{
      localStorage["cf-choice-v1"]=JSON.stringify({enabled:false});
      window.ChessFiveMobile={postMessage:()=>{},onmessage:null};
      localStorage.setItem("one-move-progress-v1",JSON.stringify({
        dailyTrack:6,language,languageChosen:true,daily:{[date]:{marks:["first","first","retry","retry","retry"],completed:true,ms:39200,chestOpened:true,xp:150}}
      }));
    },{language,date});
    const el=sel=>page.locator(sel);
    const show=async(view,selector)=>{
      await page.goto("https://chessfive.com/_game/index.html?app=android&view="+view+"&ui="+language);
      await el(selector).first().waitFor();
      await page.evaluate(()=>document.fonts.ready);
      if(process.env.TILE_SHOTS)await page.screenshot({path:resolve(process.env.TILE_SHOTS,view+width+".png"),animations:"disabled"});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.ok(await el(".collection-groups button,.duel-score span,.cup-stats>div,.action:has(.game-go)").evaluateAll(
        nodes=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1)));
    };
    await show("collection",".collection-groups .tile-art");
    for(const group of ["titles","scarves","boards"]){
      const button=el('.collection-groups [data-group="'+group+'"]');
      await button.tap();
      assert.equal(await button.getAttribute("aria-pressed"),"true");
    }
    await show("friends",".duel-score .tile-art");
    assert.equal(await el(".duel-score strong").first().innerText(),"2/5");
    await el(".duel .action:has(.game-go)").tap();
    await el(".modal").waitFor();
    await show("cup",".cup-controls .game-go");
    assert.deepEqual(await el(".cup-stats b").allTextContents(),["8","1","120"]);
    await el(".cup-controls .action.ranked").tap();
    await el(".modal").waitFor();
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("Tiles OK",language,width);
  }
}finally{await browser.close();}
