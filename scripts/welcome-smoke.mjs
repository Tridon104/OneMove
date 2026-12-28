import {chromium} from "playwright";
import assert from "node:assert/strict";
const base=new URL(process.env.TEST_BASE_URL||"http://127.0.0.1:3000").origin;
assert.ok(["localhost","127.0.0.1"].includes(new URL(base).hostname));
const browser=await chromium.launch();
try{
  for(const [width,height,locale] of [[320,640,"it-IT"],[360,740,"en-US"],[390,844,"it-IT"],[500,850,"en-US"]]){
    const page=await browser.newPage({viewport:{width,height},locale,isMobile:true,hasTouch:true,serviceWorkers:"block",
      userAgent:width===390?"Mozilla/5.0 (iPhone) Safari/605.1.15":"Mozilla/5.0 (Linux; Android 13) Chrome/133.0"});
    page.setDefaultTimeout(9000);
    const errors=[];
    page.on("pageerror",error=>errors.push(String(error)));
    let plan="active";
    await page.route("**/*",route=>{
      const req=route.request(),url=new URL(req.url());
      if(url.origin!==base||req.method()!=="GET")return route.abort();
      if(url.pathname==="/api/cup/account")return route.fulfill({json:{plan,enabled:true}});
      return route.continue();
    });
    const check=async label=>{
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,label);
      if(process.env.QA_SHOTS)await page.screenshot({path:process.env.QA_SHOTS+"/"+label+width+".png"});
    };
    await page.goto(base+(locale==="it-IT"?"/gioca":"/play"));
    const options=page.locator(".cf-choice button");
    await options.first().waitFor();
    assert.equal(await options.count(),3);
    await check("landing");
    assert.ok(await options.evaluateAll(buttons=>buttons.every(b=>b.getBoundingClientRect().bottom<=innerHeight&&b.getBoundingClientRect().height>=44&&b.clientWidth>=b.scrollWidth)));
    await options.first().click();
    await page.goto(base+"/?view=premium");
    const royal=page.locator(".royal-boards button");
    await royal.first().waitFor();
    assert.equal(await royal.count(),3);
    await royal.nth(1).click();
    await page.locator('.royal-boards [aria-pressed=true]').waitFor();
    await check("royal");
    await page.goto(base+"/?view=profile");
    await page.locator('.profile[data-royal=true]').waitFor();
    await page.locator(".title-picker").click();
    await page.locator(".title-option").first().click();
    await page.locator(".profile").getByText(/Custode della corona|Keeper of the Crown/).waitFor();
    await check("frame");
    plan="available";
    await page.reload();
    await page.locator('.profile[data-royal=false]').waitFor();
    assert.doesNotMatch(await page.locator(".profile").innerText(),/Custode della corona|Keeper of the Crown/);
    await page.evaluate(()=>{
      const k="one-move-progress-v1",p=JSON.parse(localStorage[k]);
      const day={completed:true,welcome:true,xp:150,marks:Array(5).fill("first"),chestOpened:true};
      const d=n=>new Date(Date.now()-n*86400000).toISOString().slice(0,10);
      p.daily={[d(1)]:day,[d(0)]:day};
      p.streak=2;p.lastDailyDate=d(0);p.unlockedThemes.push("tidal");
      localStorage[k]=JSON.stringify(p);
    });
    await page.goto(base);
    const steps=page.locator(".welcome-week");
    await steps.locator("summary").click();
    assert.equal(await steps.locator("li").count(),7);
    await steps.scrollIntoViewIfNeeded();
    await check("steps");
    await page.locator(".ios-install summary").click();
    assert.match(await page.locator(".ios-install").innerText(),width===390?/Safari/:/Chrome/);
    await page.locator(".dismiss-install").click();
    await page.reload();
    await steps.waitFor();
    assert.equal(await page.locator(".cf-install-row").count(),0);
    assert.deepEqual(errors,[]);
    console.log("OK",width);
    await page.close();
  }
}finally{await browser.close();}
