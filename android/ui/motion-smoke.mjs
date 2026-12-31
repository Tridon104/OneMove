// Exercise the Android bundle using actual Chromium touch events and no network.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {resolve} from "node:path";
const browser=await chromium.launch();
const root=resolve("android/app/build/generated/gameAssets/game");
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
  await shot("home");
  await nav.last().tap();
  const sprite=async(selector,file)=>{
    const icon=el(selector).first();
    await icon.waitFor({state:"attached"});
    const src=await icon.evaluate(node=>getComputedStyle(node).backgroundImage);
    assert.ok(src.includes("/_game/"+file+".webp"),src);
    await page.evaluate(async src=>{
      const img=new Image();
      img.src=src.slice(5,-2);
      await img.decode();
    },src);
    const size=await icon.boundingBox();
    assert.ok(size?.width>8 && size?.height>8,JSON.stringify(size));
  };
  await sprite(".badge-item:not(.earned) [data-medal]","locked");
  await el("[data-medal]").first().scrollIntoViewIfNeeded();
  await shot("medals");
  await el(".profile-tabs button").nth(1).tap();
  await sprite(".swatch [data-stone]","pieces");
  await el(".swatch").first().scrollIntoViewIfNeeded();
  await shot("swatches");
  await nav.first().tap();
  await el(".games button").nth(1).tap();
  await sprite(".modal [data-course-path]","paths");
  assert.equal(await el(".modal [data-course-path]").count(),6);
  await el(".modal [data-course-path]").first().scrollIntoViewIfNeeded();
  await shot("paths");
  await el(".modal-x").tap();
  await el(".modal").waitFor({state:"hidden"});
  await el(".daily .start").tap();
  await el(".play-board").waitFor();
  await shot("board");
  const cell=s=>el('[data-square="'+s+'"]');
  const box=async s=>{
    const {x,y,width,height}=await cell(s).boundingBox();
    return {x:x+width/2,y:y+height/2};
  };
  const session=await page.context().newCDPSession(page);
  const touch=(type,point)=>session.send("Input.dispatchTouchEvent",{type,touchPoints:point?[point]:[]});
  // Zero-duration swipes can trigger Chromium's fling suppression of the
  // next tap. Sample movement on display frames, as on a touchscreen.
  const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
  async function glide(a,b){
    for(let i=1;i<=6;i++){
      await frame();
      await touch("touchMove",{x:a.x+(b.x-a.x)*i/6,y:a.y+(b.y-a.y)*i/6});
    }
    await frame();
  }
  const cells=await el("[data-square]").elementHandles();
  assert.equal(cells.length,64);
  for(let i=0;i<3;i++){
    const answer=await page.evaluate(i=>JSON.parse(localStorage["one-move-progress-v1"]).resume.run.puzzles[i].solution,i);
    const from=answer.slice(0,2),to=answer.slice(2,4);
    const a=await box(from),b=await box(to);
    if(i===2)await page.emulateMedia({reducedMotion:"reduce"});
    await touch("touchStart",a);
    await cell(to).and(el("[data-legal]")).waitFor();
    await glide(a,b);
    await cell(to).and(el("[data-over]")).waitFor();
    const piece=cell(from).locator("[data-man]");
    const dragged=await piece.boundingBox();
    assert.ok(Math.abs(dragged.x+dragged.width/2-b.x)<2);
    assert.ok(Math.abs(dragged.y+dragged.height/2-b.y)<26);
    if(i===0){
      await shot("dragging");
      await touch("touchCancel");
      await el("[data-drag],[data-over]").first().waitFor({state:"detached"});
      assert.equal(await piece.evaluate(p=>p.style.transform),"");
      await touch("touchStart",a);
      await glide(a,b);
    }
    await touch("touchEnd");
    await el(".response.correct").waitFor();
    assert.equal(await el("[data-square]:disabled").count(),64);
    const landed=cell(to).locator("[data-travel=drop]");
    await landed.waitFor();
    if(i===2)assert.equal(await landed.evaluate(node=>getComputedStyle(node).animationName),"none");
    assert.equal(await el("[data-drag],[data-over]").count(),0);
    if(i===0)await shot("solved");
    // Keep using one CDP touch source across cancellation and the next tap.
    await landed.evaluate(node=>Promise.allSettled(node.getAnimations().map(anim=>anim.finished)));
    const button=await el(".advance").boundingBox();
    const center={x:button.x+button.width/2,y:button.y+button.height/2};
    if(i===1){
      await touch("touchStart",center);
      await touch("touchCancel");
      await page.waitForTimeout(140);
      assert.equal(await el(".response.correct").count(),1);
    }
    await touch("touchStart",center);
    await frame();
    await frame();
    await touch("touchEnd");
    await el(".response.correct").waitFor({state:"detached"});
    assert.equal(await el("[data-travel=drop],[data-travel=rollback],[data-legal],[data-drag],[data-over]").count(),0);
    await page.waitForTimeout(125);
    assert.equal(await el("[data-square]:enabled").count(),64);
    assert.equal(await el(".game-progress div span").first().innerText(),(i+2)+" / 5");
    assert.ok(await cells[0].evaluate(node=>node===document.querySelector("[data-square]")));
  }
  assert.deepEqual(errors,[]);
  console.log("Android sprites, touch drag, cancellation, landing, board reuse and reduced motion passed");
}finally{await browser.close()}
