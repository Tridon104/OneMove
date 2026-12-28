// Run with node --import tsx scripts/cup-result-smoke.mjs against a local build.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {cupPuzzles} from "../src/lib/schedule.ts";
import {cupPoints,scoreMoves} from "../src/lib/cup.ts";
import {loadPuzzle,isWinningMove} from "../src/lib/rules.ts";

const base=new URL(process.env.TEST_BASE_URL||"http://127.0.0.1:3000").origin;
assert.ok(["localhost","127.0.0.1"].includes(new URL(base).hostname));
// Keep the same eight positions, including a missed move with a concrete reply.
const date="2026-12-28", course=cupPuzzles(date);
const browser=await chromium.launch();
await mkdir("ux-screenshots",{recursive:true});
try {
  for(const [width,height,locale,pattern] of [
    [360,760,"en-US","10000101"],[320,640,"it-IT","10000101"],
    [390,820,"it-IT","11111111"],[1280,900,"en-US","11111110"]
  ]){
    const hits=Array.from(pattern,c=>c==="1");
    const count=hits.filter(Boolean).length,points=cupPoints(hits),ms=73100;
    const page=await browser.newPage({viewport:{width,height},locale,reducedMotion:"reduce",isMobile:width<600,hasTouch:width<600,serviceWorkers:"block"});
    page.setDefaultTimeout(11000);
    await page.clock.setFixedTime(new Date(date+"T10:00:00Z"));
    const errors=[];
    page.on("pageerror",error=>errors.push(String(error)));
    let posted=0,starts=0;
    await page.route("**/*",route=>{
      const req=route.request(),url=new URL(req.url());
      if(url.origin!==base)return route.abort();
      if(url.pathname==="/api/cup/account")return route.fulfill({json:{enabled:false}});
      if(url.pathname!=="/api/cup")return route.continue();
      if(req.method()==="GET"){
        const rows=posted?[{rank:1,name:"ChessTest",hits:count,points,ms,mine:true,days:1}]:[];
        const board={total:rows.length,rows};
        return route.fulfill({json:{date,played:!!posted,today:board,week:board,season:board,friends:null}});
      }
      const body=req.postDataJSON();
      if(body.action==="start"){starts++;return route.fulfill({json:{date,id:"cup-ui-test"}});}
      assert.equal(body.action,"finish");
      const actual=scoreMoves(date,body.moves);
      assert.deepEqual(actual,{hits:count,points});
      posted++;
      return route.fulfill({json:{...actual,ms}});
    });
    async function shot(name){
      await page.evaluate(()=>document.fonts.ready);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" overflow");
      await page.screenshot({path:"ux-screenshots/cup-"+name+"-"+width+".png"});
    }
    const duel=width===1280?"#cup="+date.replaceAll("-","")+".11000101.555":"";
    await page.goto(base+"/?view=cup"+duel);
    await page.locator(".ranked").click();
    await page.locator("#cup-name").fill("ChessTest");
    await page.locator(".cup-name button").click();
    for(const [i,puzzle] of course.entries()){
      await page.locator(".cup-arena .move-actions button:enabled").waitFor();
      if(!hits[i]&&i!==1){
        await page.locator(".cup-arena .move-actions button").click();
      }else{
        const wrong=loadPuzzle(puzzle).moves({verbose:true}).find(m=>isWinningMove(puzzle,m).reason==="miss");
        const move=hits[i]?puzzle.solution:wrong.from+wrong.to;
        for(const square of [move.slice(0,2),move.slice(2,4)])await page.locator('[data-square="'+square+'"]').click();
      }
    }
    const result=page.locator(".cup-result"),modal=page.locator(".modal");
    await result.locator(".my-place").waitFor();
    assert.deepEqual(await result.locator("dd").allTextContents(),[String(points),"1:13.1","+"+points/2]);
    assert.equal(await result.locator(".cup-score strong").innerText(),count+"/8");
    assert.equal(await result.locator(".cup-strip button").count(),8);
    assert.equal(await result.locator(".cup-review").count(),count<8?1:0);
    assert.equal(await result.locator(".action.result-share").count(),count===8?1:0);
    assert.ok(await result.locator(".result-actions").evaluate(el=>el.getBoundingClientRect().bottom<=window.innerHeight-72),"Keep actions above mobile navigation");
    await shot("recap");
    await result.locator(".cup-solutions").click();
    const first=count===8?0:hits.indexOf(false);
    await modal.locator(".solution-line").waitFor();
    assert.equal(await modal.locator('[aria-current="step"]').innerText(),String(first+1));
    if(first===1){
      await modal.locator(".cup-miss").waitFor();
      const move=await modal.locator(".cup-miss dd").first().innerText();
      assert.equal((await modal.innerText()).split(move).length,2,"display the missed move once");
    }
    await shot("solutions");
    await modal.locator(".cup-strip button").first().click();
    await modal.locator(".cup-strip button[aria-current]").getByText("1",{exact:true}).waitFor();
    assert.equal(await modal.locator(".cup-miss").count(),0);
    if(await modal.locator(".line-next").isEnabled())await modal.locator(".line-next").click();
    await modal.locator(".modal-x").click();
    await result.locator(".cup-strip button").nth(2).click();
    await modal.locator(".solution-line").waitFor();
    assert.equal(await modal.locator('[aria-current="step"]').innerText(),"3");
    await modal.locator(".modal-x").click();
    await result.locator(".result-share").click();
    await modal.locator('.share-sheet a[href^="https://wa.me/"]').waitFor();
    await modal.locator(".modal-x").click();
    const periods=page.locator("#cup-rankings .options button");
    await periods.nth(1).click();
    await result.locator(".my-place").click();
    assert.equal(await periods.first().getAttribute("aria-pressed"),"true");
    assert.equal(await page.evaluate(()=>document.activeElement.id),"cup-rankings");
    if(count!==8){
      await result.locator(".cup-review").click();
      await page.locator(".play-board").waitFor();
    }
    assert.equal(starts,1);
    assert.equal(posted,1);
    assert.deepEqual(errors,[]);
    console.log("Cup result, solutions, share, standings and practice passed",width,locale,pattern);
    await page.close();
  }
}finally{await browser.close();}
