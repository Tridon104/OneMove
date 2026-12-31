import {chromium} from "playwright";
import {resolve} from "node:path";
import assert from "node:assert/strict";
const browser=await chromium.launch();
const root=resolve("android/app/build/generated/gameAssets/game");
try{
  for(const [width,lang,still] of [[320,"it",true],[375,"en",false],[412,"it",false]]){
    const page=await browser.newPage({viewport:{width,height:width===320?620:800},isMobile:true,hasTouch:true,offline:true});
    const errors=[];
    page.on("pageerror",error=>errors.push(String(error)));
    page.setDefaultTimeout(5000);
    await page.route("**/*",route=>{
      const url=new URL(route.request().url());
      return url.origin==="https://chessfive.com"&&url.pathname.startsWith("/_game/")?
        route.fulfill({path:resolve(root,url.pathname.slice(7))}):route.abort();
    });
    await page.addInitScript(({lang,still})=>{
      localStorage["cf-choice-v1"]??=JSON.stringify({enabled:false});
      localStorage["one-move-progress-v1"]??=JSON.stringify({languageChosen:true,language:lang,dailyTrack:6,reducedMotion:still,
        skills:{"lichess-15I33":{clean:0,attempts:4,due:0,interval:1}}});
      window.ChessFiveMobile={postMessage:()=>{},onmessage:null};
      window.writes=0;
      const save=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){if(k==="one-move-progress-v1")window.writes++;save.call(this,k,v);};
    },{lang,still});
    const el=sel=>page.locator(sel);
    const shot=async n=>{
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.SHOTS)await page.screenshot({path:resolve(process.env.SHOTS,n+width+".png"),scale:"css"});
    };
    const main="https://chessfive.com/_game/index.html?app=android&ui="+lang;
    await page.goto(main);
    await el(".daily .start").tap();
    await el(".play-board").waitFor();
    const read=()=>page.evaluate(()=>JSON.parse(localStorage["one-move-progress-v1"]));
    const puzzle=(await read()).resume.run.puzzles[0];
    const pair=puzzle.tactic.replies.split(" ")[0];
    const play=async uci=>{
      for(const square of [uci.slice(0,2),uci.slice(2,4)])await el('[data-square="'+square+'"]').tap();
    };
    await play(pair);
    await el(".pico-show").waitFor();
    await shot("miss");
    const saved=await read();
    const writes=await page.evaluate(()=>window.writes);
    await el(".pico-show").tap();
    if(still)await el(".pico-counter .line-next").tap();
    await el(".pico-counter .line-caption small").filter({hasText:"2/2"}).waitFor();
    await page.waitForTimeout(460);
    assert.ok((await el(".line-caption b").innerText()).includes(pair.slice(6,8)));
    await shot("reply");
    await el(".retry-action").tap();
    await play(pair);
    await el(".pico-show").waitFor();
    assert.equal(await page.evaluate(()=>window.writes),writes);
    assert.deepEqual(await read(),saved);
    await el(".retry-action").tap();
    await play(puzzle.solution);
    await el(".response.correct").waitFor();
    assert.equal((await read()).daily[saved.resume.run.date].marks[0],"retry");
    await el(".move-gain").tap();
    await el(".modal .plain-btn[aria-pressed=false]").tap();
    assert.ok((await read()).favourites.includes(puzzle.id));
    await page.goto(main+"&view=profile");
    await el(".pico-link").first().waitFor();
    await shot("profile");
    await el(".pico-link").first().tap();
    await el(".pico-plan").waitFor();
    await page.waitForTimeout(300);
    await shot("training");
    await el(".pico-plan summary").tap();
    await page.waitForTimeout(340);
    await shot("skills");
    await el(".pico-plan button").tap();
    await el(".play-board").waitFor();
    const practice=(await read()).resume.run;
    assert.equal(practice.mode,"training");
    assert.ok(practice.puzzles.length<=3&&practice.puzzles.length);
    assert.equal(errors.length,0,errors.join());
    await page.close();
    console.log("Coach replay, no duplicate saves, focus training",width,lang);
  }
}finally{await browser.close();}
