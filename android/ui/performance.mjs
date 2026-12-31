// Exercise the Android bundle using actual Chromium touch events and no network.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {resolve} from "node:path";
const browser=await chromium.launch();
const root=resolve(process.env.GAME_ROOT||"android/app/build/generated/gameAssets/game");
try{
  const page=await browser.newPage({viewport:{width:375,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:2,offline:true});
  const errors=[];
  page.on("pageerror",error=>errors.push(String(error)));
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin==="https://chessfive.com"&&url.pathname.startsWith("/_game/"))
      return route.fulfill({path:resolve(root,url.pathname.slice(7))});
    return route.abort();
  });
  await page.addInitScript(()=>{
    localStorage["cf-choice-v1"]??=JSON.stringify({enabled:false});
    localStorage["one-move-progress-v1"]??=JSON.stringify({dailyTrack:6});
    window.ChessFiveMobile={postMessage:()=>{},onmessage:null};
  });
  await page.addInitScript(()=>{
    window.results=[];window.tasks=[];
    new PerformanceObserver(e=>window.tasks.push(...e.getEntries().map(x=>Math.round(x.duration)))).observe({type:'longtask',buffered:true});
    addEventListener('click',e=>{
      const t=performance.now();
      const button=e.target.closest("button");
      const check=()=>{
        if(!button.matches('[aria-current="page"]')&&performance.now()-t<3000)return requestAnimationFrame(check);
        window.results.push({nav:button.textContent,ms:Math.round(performance.now()-t),dom:document.querySelectorAll("*").length,svg:document.querySelectorAll("svg *").length});
      };
      requestAnimationFrame(check);
    },true);
  });
  page.setDefaultTimeout(45000);
  await page.goto("https://chessfive.com/_game/index.html?app=android&ui=en");
  const el=sel=>page.locator(sel);
  const shot=async name=>{
    if(process.env.SHOTS){
      await page.waitForTimeout(380);
      await page.screenshot({path:resolve(process.env.SHOTS,name+".png"),scale:"css"});
    }
  };
  const nav=el(".bottom-navigation button");
  await el(".game-home .valley").waitFor();

  await page.waitForTimeout(600);
  console.log("load",await page.evaluate(()=>Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime)));
  for(const i of [4,2,1,3,0,4,2,1,3,0]) {
    await nav.nth(i).tap();
    await page.waitForFunction(i=>document.querySelectorAll(".bottom-navigation button")[i]?.matches('[aria-current="page"]'),i);
    await page.waitForTimeout(360);
    if(i===4||i===0)console.log("scroll",await page.evaluate(()=>new Promise(resolve=>{
      let start=0,last=0,frames=[];
      function step(ts){
        if(!start)start=ts;
        if(last)frames.push(ts-last);
        last=ts;
        scrollTo(0,Math.sin((ts-start)/650*Math.PI)*Math.min(document.body.scrollHeight-innerHeight,700));
        if(ts-start<650)requestAnimationFrame(step);
        else{window.scrollTo(0,0);resolve({count:frames.length,max:Math.round(Math.max(...frames)),slow:frames.filter(f=>f>24).length})}
      }
      requestAnimationFrame(step)
    })));
  }
  console.log(await page.evaluate(()=>[window.results,window.tasks]),errors);
  assert.deepEqual(errors,[]);
  assert.equal(await page.evaluate(()=>window.results.length),10);
}finally{await browser.close()}
