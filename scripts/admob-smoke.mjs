// Exercise the Android message protocol against a local build. All ad signals are test doubles.
import {chromium} from "playwright";
import assert from "node:assert/strict";
const base=new URL(process.env.TEST_BASE_URL||"http://127.0.0.1:3000").origin;
assert.ok(["localhost","127.0.0.1"].includes(new URL(base).hostname));
const browser=await chromium.launch();
try {
  const page=await browser.newPage({viewport:{width:360,height:720},locale:"it-IT",serviceWorkers:"block",reducedMotion:"reduce"});
  page.setDefaultTimeout(18000);
  const external=[],errors=[];
  page.on("pageerror",error=>errors.push(String(error)));
  let plan="available";
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!==base){external.push(url.href);return route.abort();}
    if(url.pathname==="/api/cup/account")return route.fulfill({json:{plan,enabled:true}});
    return route.continue();
  });
  await page.addInitScript(()=>{
    window.sent=[];
    window.ChessFiveMobile={postMessage:s=>window.sent.push(s),onmessage:null};
  });
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("one-move-progress-v1")||"{}"));
  const go=async path=>page.goto(base+"/?app=android"+path);
  await go("");
  await page.waitForFunction(()=>window.sent.includes("banner:home"));
  await page.locator(".daily .start").click();
  await page.locator(".play-board").waitFor();
  await page.waitForFunction(()=>window.sent.at(-1)==="banner:");
  assert.equal(await page.locator(".cf-display,.cf-bonus").count(),0);
  await go("&view=settings");
  await page.getByText("Privacy annunci AdMob",{exact:true}).click();
  assert.equal(await page.evaluate(()=>window.sent.at(-1)),"privacy");
  await go("&view=collection");
  const lab=page.locator(".cf-lab");
  await lab.locator("summary").click();
  const custom=lab.getByRole("button",{name:/Colori personalizzati/});
  await custom.waitFor();
  const request=async()=>{
    await custom.click();
    await page.waitForFunction(()=>window.ChessFiveMobile.onmessage!=null);
    const msg=await page.evaluate(()=>window.sent.at(-1));
    assert.match(msg,/^reward:[a-f0-9-]{36}$/);
    return msg.slice(7);
  };
  const emit=async(data)=>page.evaluate(data=>{
    const reply=window.ChessFiveMobile.onmessage;
    reply({data});reply({data});
  },data);
  const skipped=await request();
  await emit("closed:"+skipped);
  await lab.locator('[role=status]').waitFor();
  assert.equal((await state()).videos?.claims?.length||0,0);
  for(let n=1;n<=3;n++){
    const current=await request();
    await emit("earned:"+skipped);
    assert.equal((await state()).videos?.claims?.length||0,n-1);
    await emit("earned:"+current);
    await page.waitForFunction(n=>JSON.parse(localStorage["one-move-progress-v1"]).videos?.claims.length===n,n);
  }
  const v=(await state()).videos;
  assert.equal(v.parts,0);
  assert.equal(v.equipped,"custom");
  assert.equal(v.custom.until-v.updated,86400000);
  assert.equal(await lab.getByText(/Guarda 1 annuncio/).count(),0);
  assert.equal(await page.evaluate(()=>window.sent.filter(m=>m.startsWith("reward:")).length),4);
  await page.evaluate(()=>{
    const key="one-move-progress-v1";
    const p=JSON.parse(localStorage[key]);
    delete p.resume;
    localStorage[key]=JSON.stringify(p);
  });
  plan="active";
  await go("");
  await page.locator(".daily .start").waitFor();
  await page.waitForLoadState("networkidle");
  assert.deepEqual(await page.evaluate(()=>window.sent),[]);
  assert.deepEqual(external,[]);
  assert.deepEqual(errors,[]);
  console.log("Android banners, privacy, skipped and duplicate rewards, daily limit, 24h board and Premium passed");
} finally { await browser.close(); }
