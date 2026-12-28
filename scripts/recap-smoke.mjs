// Run against a local build with node --import tsx scripts/recap-smoke.mjs.
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import {THEMES,TITLES} from "../src/lib/rewards.ts";
const origin=new URL(process.env.TEST_BASE_URL||"http://127.0.0.1:3000").origin;
assert.ok(["localhost","127.0.0.1"].includes(new URL(origin).hostname));
await mkdir("ux-screenshots",{recursive:true});
const browser=await chromium.launch();
const date=new Date().toISOString().slice(0,10);
const key="one-move-progress-v1";
const completed={marks:["first","first","retry","first","first"],course:3,completed:true,xp:201,chestOpened:false,ms:107300};
const boards=THEMES.map(b=>b.id);
try{
  for(const [width,height,locale] of [[320,640,"it-IT"],[390,804,"en-US"],[360,740,"it-IT"],[1280,900,"en-US"]]){
    const context=await browser.newContext({viewport:{width,height},locale,reducedMotion:"reduce",serviceWorkers:"block",isMobile:width<600,hasTouch:width<600});
    const page=await context.newPage(),errors=[];
    page.setDefaultTimeout(10500);
    page.on("pageerror",error=>errors.push(String(error)));
    let plan="active";
    await page.route("**/*",route=>{
      const req=route.request(),url=new URL(req.url());
      if(url.origin!==origin||req.method()!=="GET")return route.abort();
      if(url.pathname==="/api/cup/account")return route.fulfill({json:{plan,enabled:true}});
      return route.continue();
    });
    const modal=page.locator(".modal");
    const state=()=>page.evaluate(k=>JSON.parse(localStorage[k]),key);
    const seed=async (data,path="")=>{
      await page.evaluate(([k,value])=>localStorage[k]=JSON.stringify(value),[key,{muted:true,xp:1007,daily:{[date]:completed},...data}]);
      await page.goto(origin+"/"+path);
    };
    const shot=async(name,fit=true)=>{
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,name+" fits width");
      if(fit)assert.equal(await modal.evaluate(el=>el.scrollHeight<=el.clientHeight+1),true,name+" fits height "+width);
      await page.screenshot({path:"ux-screenshots/recap-"+name+"-"+width+".png"});
    };
    await page.goto(origin);
    await page.locator(".daily").waitFor();
    // Complete a real position to check the change of primary action after claiming.
    const marks=completed.marks.slice(0,4);
    const puzzle={id:"h002",fen:"8/8/5k2/8/8/1b2R3/5K2/8 w - - 0 1",solution:"e3b3",theme:"hanging",difficulty:1};
    const run={mode:"daily",date,puzzles:Array(5).fill(puzzle),index:4,marks,assisted:false,xp:179,combo:0,score:0,started:Date.now()-104000,ms:100000,lives:3};
    await seed({daily:{[date]:{...completed,completed:false,marks}},resume:{run,review:false,target:null}},"?view=play&mode=daily");
    for(const square of ["e3","b3"])await page.locator('[data-square="'+square+'"]').click();
    await page.locator("button.advance").click();
    await modal.locator(".open-chest").waitFor();
    assert.equal(await modal.locator(".result-share").count(),1);
    assert.deepEqual((await modal.locator(".result-breakdown dd").allTextContents()).slice(0,2),["+201","4/5"]);
    await shot("before",false);
    await modal.locator(".open-chest").click();
    await modal.locator(".loot-later").click();
    await modal.locator(".action.result-share").waitFor();
    await shot("after");
    await modal.locator(".result-share").click();
    await modal.locator(".share-sheet a[href^='https://wa.me/']").waitFor();
    for(const kind of ["theme","title"]){
      const isBoard=kind==="theme";
      const allTitles=TITLES.filter(t=>t!=="Board Sniper");
      const data={xp:1070,chestsOpened:isBoard?4:5,unlockedThemes:boards.filter(id=>!isBoard||id!=="denim"),
        unlockedTitles:isBoard?["Quiet Eye"]:allTitles,activeTheme:"walnut",activeTitle:"Quiet Eye",
        videos:{parts:0,claims:[],updated:1,equipped:"royal",royal:0}};
      for(const later of [true,false]){
        await seed(data);
        await page.locator(".daily .start").click();
        await modal.locator(".loot-later").waitFor();
        await modal.locator(".chest-bonuses summary").waitFor();
        assert.equal(await modal.locator(".loot-confirm").count(),0);
        const title=await modal.locator(".loot-item strong").innerText();
        const claimed=await state();
        assert.equal(claimed.xp,1120);
        assert.equal(claimed.chestsOpened,data.chestsOpened+1);
        assert.ok(claimed.badges.includes("collector"));
        if(later){
          await shot(kind);
          await modal.locator(".loot-later").click();
        }else{
          await modal.locator(".loot-choice .action").click();
          await modal.locator(".loot-confirm").waitFor();
          await shot(kind+"-active");
          await modal.locator(".loot-done").click();
        }
        await modal.waitFor({state:"hidden"});
        await page.reload();
        await page.locator(".daily .start").waitFor();
        const saved=await state();
        assert.equal(saved.xp,1120);
        assert.equal(saved.activeTheme,isBoard&&!later?"denim":"walnut");
        assert.equal(saved.activeTitle,!isBoard&&!later?"Board Sniper":"Quiet Eye");
        assert.equal(saved.videos.equipped,isBoard&&!later?undefined:"royal");
        await page.locator(".daily-chest").click();
        await modal.locator(".treasure-stage").waitFor();
        assert.equal(await modal.locator(".loot-choice").count(),0);
        assert.equal((await state()).xp,1120);
        await page.goto(origin+"/?view=collection");
        if(!isBoard)await page.locator('[data-group="titles"]').click();
        const item=page.locator((isBoard?".board-option":".title-option")+'[data-locked="false"]').filter({hasText:title});
        await item.waitFor();
        assert.equal(await item.getAttribute("aria-pressed"),String(!later));
      }
    }
    await seed({unlockedThemes:boards,unlockedTitles:TITLES},"?view=chest");
    await modal.locator(".treasure:enabled").waitFor();
    assert.equal((await state()).xp,1007,"Deep links never claim");
    await modal.locator(".treasure").click();
    await modal.locator(".loot-done").waitFor();
    assert.match(await modal.locator(".loot-head").innerText(),/80 XP/);
    await modal.locator(".chest-bonuses summary").click();
    await modal.locator(".cf-bonus").first().click();
    await page.waitForFunction(k=>JSON.parse(localStorage[k]).xp===1167,key);
    await modal.locator(".cf-bonus").click();
    await page.waitForFunction(k=>JSON.parse(localStorage[k]).xp===1217,key);
    assert.equal((await state()).videos.claims.length,2);
    plan="off";
    await seed({unlockedThemes:boards,unlockedTitles:TITLES,freezeAvailable:false});
    await page.locator(".daily .start").click();
    await modal.locator(".loot-done").waitFor();
    assert.equal((await state()).freezeAvailable,true);
    assert.equal(await modal.locator(".chest-bonuses").isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log("Recap and chest checks passed",width,locale);
    await context.close();
  }
}finally{await browser.close();}
