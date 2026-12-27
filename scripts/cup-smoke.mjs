import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const base=process.env.TEST_BASE_URL||"http://127.0.0.1:3000";
assert.ok(["localhost","127.0.0.1"].includes(new URL(base).hostname));
const browser=await chromium.launch();
const errors=[];
await mkdir("ux-screenshots",{recursive:true});
try {
  for (const width of [390,320,1280]) {
    const page=await browser.newPage({viewport:{width,height:820},locale:width===1280?"en-US":"it-IT",serviceWorkers:"block",reducedMotion:"reduce"});
    page.setDefaultTimeout(11000);
    page.on("pageerror",err=>errors.push(err.message));
    const date=new Date().toISOString().slice(0,10);
    const rows=["KnightRider_C5_24","Bishop","ChessFan"].map((name,i)=>({rank:i+1,name,hits:7-i,ms:47810,points:100-i*15,mine:false,days:1}));
    const board={total:rows.length,rows};
    let starts=0;
    await page.route("**/*",route=>{
      const req=route.request();
      if(new URL(req.url()).origin!==base)return route.abort();
      if(req.url()!==base+"/api/cup")return route.continue();
      if(req.method()==="GET")return route.fulfill({json:{today:board,week:board,season:board,friends:board,date,played:starts>0}});
      const body=req.postDataJSON();
      if(body.action==="start"){starts++;return route.fulfill({json:{date,id:"test-round"}});}
      assert.equal(body.action,"finish");
      assert.equal(body.moves.length,8);
      return route.fulfill({json:{hits:0,ms:12345,points:0}});
    });
    async function check(name){
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" overflow "+width);
      await page.screenshot({path:"ux-screenshots/cup-"+name+"-"+width+".png",fullPage:true});
    }
    await page.goto(base+"/?view=cup");
    await page.locator(".cup-ranks li").first().waitFor();
    assert.equal(await page.locator(".cup-review").count(),0);
    assert.equal(await page.locator(".weekly-goal").count(),0);
    await check("start");
    await page.locator(".cup-rules summary").click();
    assert.equal(await page.locator(".cup-rules span").count(),8);
    await check("rules");
    await page.locator(".cup-shortcuts button").click();
    assert.equal(await page.evaluate(()=>document.activeElement.id),"cup-rankings");
    await page.locator(".ranked").click();
    await page.locator("#cup-name").fill("ChessTest");
    assert.equal(starts,0);
    await page.locator(".cup-name button").click();
    for(let i=0;i<8;i++)await page.locator(".cup-arena .move-actions button").click();
    await page.locator(".cup-result").waitFor();
    assert.equal(starts,1);
    await check("result");
    await page.locator(".cup-recap > .plain-btn").click();
    await page.locator(".cup-return time").waitFor();
    await check("played");
    await page.locator(".cup-controls .ranked").click();
    await page.locator(".play-board").waitFor();
    assert.equal(starts,1);
    await page.goto(base+"/?view=streak");
    await page.locator(".day-grid").waitFor();
    assert.equal(await page.locator(".day-grid [data-state]").count(),30);
    await check("calendar");
    await page.close();
    console.log("Cup and calendar passed",width);
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
