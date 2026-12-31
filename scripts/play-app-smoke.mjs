// Run against a local production build. No external traffic or ad impressions.
import assert from "node:assert/strict";
import {chromium} from "playwright";

const origin=new URL(process.env.TEST_BASE_URL||"http://127.0.0.1:3000").origin;
assert.ok(["localhost","127.0.0.1"].includes(new URL(origin).hostname));
const browser=await chromium.launch();
try {
  const links=await (await fetch(origin+"/.well-known/assetlinks.json")).json();
  assert.ok(links.some(link=>link.target.package_name==="com.chessfive.app"&&
    link.target.sha256_cert_fingerprints.some(key=>/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(key))));
  for (const width of [320,390]) {
    const page=await browser.newPage({viewport:{width,height:780},locale:"it-IT",isMobile:true,hasTouch:true,serviceWorkers:"block",reducedMotion:"reduce"});
    const errors=[];
    page.setDefaultTimeout(16000);
    page.on("pageerror",error=>errors.push(String(error)));
    await page.route("**/*",route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin){errors.push(url.origin);return route.abort();}
      if(url.pathname==="/api/cup/account")return route.fulfill({json:{enabled:true,plan:"available",reminders:true}});
      return route.continue();
    });
    const check=async()=>{
      await page.locator(".bottom-navigation").waitFor();
      assert.equal(await page.locator(".bottom-navigation button").count(),5);
      assert.equal(await page.locator(".premium-action,.premium-price,.cf-pass,.cf-display,.cf-install-row").count(),0);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    };
    await page.goto(origin+"/?app=android");
    await check();
    await page.locator(".cf-choice").getByText("Rifiuta tutto").click();
    await page.locator(".daily .start").click();
    await page.locator(".play-board").waitFor();
    assert.equal(new URL(page.url()).searchParams.get("app"),"android");
    for(const [suffix,selector] of [["&view=cup",".cup-left"],["&view=chapters",".modal"],["&start=daily",".play-board"]]){
      await page.goto(origin+"/?app=android"+suffix);
      await page.locator(selector).first().waitFor();
    }
    await page.goto(origin+"/?view=premium");
    await check();
    assert.equal(await page.locator(".premium-price").count(),0);
    assert.deepEqual(errors,[]);
    await page.close();
  }
  console.log("Android launch, game, shortcuts, billing separation and asset association passed");
} finally {await browser.close();}
