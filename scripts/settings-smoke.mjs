import { chromium } from "playwright";
import assert from "node:assert/strict";
const base=process.env.TEST_BASE_URL||"http://127.0.0.1:3000";
assert.ok(["localhost","127.0.0.1"].includes(new URL(base).hostname));
const browser=await chromium.launch();
try {
  for(const locale of ["it-IT","en-US"]){
    const page=await browser.newPage({locale,viewport:{width:320,height:680},serviceWorkers:"block"});
    await page.route("**/*",route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
    await page.goto(base);
    await page.locator(".cf-choice").getByRole("button",{name:/Decline all|Rifiuta tutto/}).click();
    await page.goto(base+"/?view=settings");
    await page.locator(".analytics-setting").waitFor();
    assert.equal(await page.locator(".modal .ad-setting,.modal input[type=file]").count(),0);
    assert.doesNotMatch(await page.locator(".modal").innerText(),/JSON|Ad banners|Banner pubblicitari/);
    await page.locator(".modal").getByRole("button",{name:/Privacy/}).click();
    const backup=page.locator("details:has(input[type=file])");
    await backup.locator("summary").click();
    const [file]=await Promise.all([page.waitForEvent("download"),backup.locator("button.plain-btn").click()]);
    assert.equal(file.suggestedFilename(),"chessfive-progress.json");
    await page.goto(base+"/?view=cup");
    await page.locator(".standings").waitFor();
    assert.equal(await page.locator(".weekly-goal").count(),0);
    await page.close();
    console.log("Settings, privacy and Cup passed",locale);
  }
} finally {await browser.close();}
