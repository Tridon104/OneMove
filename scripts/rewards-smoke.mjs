import {chromium} from "playwright";
import assert from "node:assert/strict";
const base=new URL(process.env.TEST_BASE_URL||"http://127.0.0.1:3000").origin;
assert.ok(["localhost","127.0.0.1"].includes(new URL(base).hostname));
const browser=await chromium.launch();
try{
  const page=await browser.newPage({viewport:{width:320,height:680},locale:"it-IT",serviceWorkers:"block"});
  page.setDefaultTimeout(10000);
  const external=[],errors=[];
  page.on("pageerror",error=>errors.push(String(error)));
  let plan="off";
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!==base){external.push(url.href);return route.abort();}
    if(url.pathname==="/api/cup/account")return route.fulfill({json:{plan,enabled:true}});
    return route.continue();
  });
  const lab=page.locator(".cf-lab");
  await page.goto(base+"/?view=collection");
  await lab.locator("summary").click();
  assert.equal(await lab.locator("input").count(),3);
  assert.equal(await lab.locator("button").count(),0);
  plan="active";
  await page.reload();
  await lab.locator("summary").click();
  await lab.locator("input").first().fill("#fceadd");
  await lab.getByRole("button",{name:/Salva e usa/}).click();
  await lab.getByRole("button",{name:/Personalizzata.*Disattiva/}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
  const key="one-move-progress-v1";
  await page.evaluate(k=>{
    const p=JSON.parse(localStorage[k]);
    if(p.videos.claims.length||p.videos.studio.light!=="#fceadd")throw Error("Design used credits");
    const date=new Date().toISOString().slice(0,10);
    p.daily={[date]:{marks:Array(5).fill("first"),completed:true,xp:150,chestOpened:true,chestXP:50}};
    localStorage[k]=JSON.stringify(p);
    localStorage["cf-adsterra-v2"]=JSON.stringify({ok:true,time:Date.now()});
  },key);
  await page.goto(base);
  await page.locator(".archive").scrollIntoViewIfNeeded();
  assert.equal(await page.locator(".cf-display,.cf-ad-choice").count(),0);
  await page.goto(base+"/?view=chest");
  await page.locator(".modal").waitFor();
  assert.ok(await page.locator(".cf-bonus").count()>0);
  await page.goto(base+"/?view=training");
  await page.getByRole("button",{name:/Smart Training/}).click();
  await page.locator(".play-board").waitFor();
  const color=()=>page.locator('[style*="--light:"]').first().evaluate(el=>el.style.getPropertyValue("--light").trim());
  assert.equal(await color(),"#fceadd");
  assert.deepEqual(external,[]);
  assert.deepEqual(errors,[]);
  console.log("Board preview, ad-free unlock, saved palette and training board passed");
}finally{await browser.close();}
