import {chromium} from "playwright";
import assert from "node:assert/strict";
import {resolve} from "node:path";
const browser=await chromium.launch();
const root=resolve("android/app/build/generated/gameAssets/game");
try{
  for(const [width,lang,allow] of [[375,"it",false],[320,"en",true],[412,"it",null]]){
    const page=await browser.newPage({viewport:{width,height:width===320?640:800},isMobile:true,hasTouch:true,offline:true});
    const errors=[];
    page.setDefaultTimeout(15000);
    page.on("pageerror",error=>errors.push(String(error)));
    await page.route("**/*",route=>{
      const url=new URL(route.request().url());
      if(url.origin==="https://chessfive.com"&&url.pathname.startsWith("/_game/"))
        return route.fulfill({path:resolve(root,url.pathname.slice(7))});
      return route.abort();
    });
    await page.addInitScript(()=>{
      window.sent=[];
      window.ChessFiveMobile={postMessage:s=>window.sent.push(s),onmessage:null};
    });
    const main="https://chessfive.com/_game/index.html?app=android&ui="+lang;
    const el=sel=>page.locator(sel);
    const shot=async n=>{
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.SHOTS){
        await page.waitForTimeout(330);
        await page.screenshot({path:resolve(process.env.SHOTS,n+width+".png")});
      }
    };
    await page.goto(main+"&adChoice=ask");
    await el(".cf-first-privacy").waitFor();
    await page.waitForFunction(()=>window.sent.includes("ready"));
    assert.equal(await el(".daily,.cf-levels").count(),0);
    assert.equal(await page.evaluate(()=>localStorage["cf-choice-v1"]),undefined);
    assert.equal(await page.evaluate(()=>window.sent.some(s=>s.startsWith("first-ads:"))),false);
    await shot("privacy");
    const details=el(".cf-data summary");
    await details.tap();
    assert.ok(await el(".cf-data p").last().isVisible());
    assert.match(await el(".cf-data").innerText(),/IP/);
    await shot("details");
    await details.tap();
    assert.equal(await page.evaluate(()=>window.sent.some(s=>s.startsWith("first-ads:"))),false);
    assert.equal(await page.evaluate(()=>localStorage["cf-choice-v1"]),undefined);
    if(allow===null){
      await el(".cf-preferences").tap();
      assert.equal(await el(".cf-first-privacy input:checked").count(),0);
      await el(".cf-first-privacy input").last().check();
    }
    await el(allow===false?".cf-first-actions .light":".cf-accept").tap();
    await el(".cf-levels").waitFor();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage["cf-choice-v1"]).enabled),allow===true);
    assert.deepEqual(await page.evaluate(()=>window.sent.filter(m=>m.startsWith("first-ads:"))),[allow===false?"first-ads:no":"first-ads:yes"]);
    assert.equal(await el("[data-level='1']").getAttribute("aria-pressed"),"true");
    assert.equal(await el(".cf-levels .cf-crest").count(),5);
    assert.deepEqual(await el("[data-level] small").allTextContents(),
      ["0–799 Elo","800–1249 Elo","1250–1649 Elo","1650–2049 Elo","2050+ Elo"]);
    await el("[data-level='3']").tap();
    await shot("level");
    await el(".cf-levels .action").tap();
    await el(".cf-track").waitFor();
    await shot("home");
    await el(".cf-track").tap();
    await el("[data-level='4']").tap();
    await shot("edit");
    await el(".cf-levels .action").tap();
    await el(".modal").waitFor({state:"hidden"});
    await page.goto(main);
    await el(".cf-track").waitFor();
    assert.equal(await el(".cf-intro").count(),0);
    await el(".action.start").tap();
    await el(".play-board").waitFor();
    const run=await page.evaluate(()=>JSON.parse(localStorage["one-move-progress-v1"]).resume.run);
    assert.equal(run.puzzles.length,5);
    assert.ok(run.puzzles.every(p=>p.track===7&&p.rating>=1650&&p.rating<2050));
    if(width===375){
      for(const puzzle of run.puzzles){
        assert.equal(await el(".difficulty").innerText(),"Difficile");
        for(const square of [puzzle.solution.slice(0,2),puzzle.solution.slice(2,4)])await el('[data-square="'+square+'"]').tap();
        await el(".response.correct").waitFor();
        await el(".advance").tap();
      }
      await el(".modal .summary").waitFor();
      assert.equal(await el(".summary .reward-button").count(),1);
      await shot("results");
      await page.evaluate(()=>{
        const key="one-move-progress-v1",p=JSON.parse(localStorage[key]);
        for(let i=1;i<=2;i++)p.daily[new Date(Date.now()-86400000*i).toISOString().slice(0,10)]={course:7,marks:Array(5).fill("first"),completed:true,chestOpened:true};
        localStorage[key]=JSON.stringify(p);
      });
      await page.goto(main);
      await el(".cf-promote").waitFor();
      assert.equal(await el(".launchpad .reward-button").count(),1);
      assert.equal(await el(".stones button").count(),0);
      assert.ok(await page.evaluate(()=>document.querySelector(".cf-promote").getBoundingClientRect().top>
        document.querySelector(".reward-button").getBoundingClientRect().bottom));
      await shot("promote");
      await el(".cf-promote").tap();
      assert.ok(await el("[data-level='5'][aria-pressed=true]").count());
      await el(".cf-levels .action").tap();
      await el(".cf-promote").waitFor({state:"detached"});
      const state=await page.evaluate(()=>JSON.parse(localStorage["one-move-progress-v1"]));
      assert.equal(state.dailyTrack,8);
      assert.equal(state.daily[run.date].course,12);
      assert.equal(state.daily[run.date].completed,true);
      await el(".modal").waitFor({state:"hidden"});
      await el(".launchpad .reward-button").tap();
      await el(".treasure-stage").waitFor();
      const saved=()=>page.evaluate(()=>JSON.parse(localStorage["one-move-progress-v1"]));
      const claimed=await saved();
      assert.equal(claimed.chestsOpened,state.chestsOpened+1);
      assert.ok(claimed.daily[run.date].chestOpened);
      await page.goto(main);
      await el(".daily .start").waitFor();
      assert.equal(await el(".launchpad .reward-button").count(),0);
      await el(".daily .start").tap();
      await el(".modal .summary").waitFor();
      assert.equal(await el(".summary .reward-button").count(),0);
      assert.equal((await saved()).chestsOpened,claimed.chestsOpened);
      assert.equal((await saved()).xp,claimed.xp);
    }
    assert.deepEqual(errors,[]);
    console.log("Privacy, selection, home change and level-specific play passed",lang,width);
    await page.close();
  }
}finally{await browser.close()}
