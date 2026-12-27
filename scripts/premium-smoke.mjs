// Run only against a local build. Billing, sign-in state and all third-party traffic are mocked.
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
const origin=new URL(process.env.TEST_BASE_URL||"http://127.0.0.1:3000").origin;
assert.ok(["localhost","127.0.0.1"].includes(new URL(origin).hostname));
await mkdir("ux-screenshots",{recursive:true});
const browser=await chromium.launch();
try{
  for(const [width,height,locale] of [[390,844,"it-IT"],[320,640,"it-IT"],[360,740,"en-US"],[812,375,"it-IT"],[941,850,"it-IT"],[1280,900,"en-US"]]){
    const context=await browser.newContext({viewport:{width,height},locale,reducedMotion:"reduce",serviceWorkers:"block"});
    const page=await context.newPage();
    page.setDefaultTimeout(15000);
    const errors=[],actions=[];
    page.on("pageerror",error=>errors.push(String(error)));
    let plan="available",signed=false;
    await context.route("**/*",route=>{
      const req=route.request(),url=new URL(req.url());
      if(url.origin!==origin){
        if(["https://checkout.stripe.com","https://billing.stripe.com"].includes(url.origin))
          return route.fulfill({contentType:"text/html",body:"MOCK"});
        errors.push(url.origin);
        return route.abort();
      }
      if(url.pathname!=="/api/cup/account")return route.continue();
      if(req.method()==="GET")return route.fulfill({json:{plan,enabled:true,...(signed?{id:"player",email:"player@example.org",revision:0}:{})}});
      const body=req.postDataJSON();
      if(body.action==="sync")return route.fulfill({json:{revision:1}});
      actions.push([body.action,body.id]);
      return route.fulfill({json:{url:"https://"+(body.action==="checkout"?"checkout":"billing")+".stripe.com/mock"}});
    });
    const main=page.locator(".premium-page");
    const button=main.locator(".premium-action");
    const entry=page.locator("nav:visible .premium-tab");
    const capture=async name=>{
      await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:"ux-screenshots/"+name+"-"+width+".png"});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    };
    await page.goto(origin);
    const homeLink=page.locator(".dashboard .premium-link");
    const profile=page.locator("nav:visible button").last();
    await homeLink.waitFor();
    await entry.click();
    await main.locator(".premium-price").waitFor();
    assert.equal(new URL(page.url()).searchParams.get("view"),"premium");
    assert.equal(await entry.getAttribute("aria-current"),"page");
    assert.match(await main.innerText(),/2[.,]99/);
    await capture("premium");
    const nav=await page.locator("nav:visible button").evaluateAll(items=>items.map(node=>{
      const r=node.getBoundingClientRect();
      return r.x>=0&&r.right<=window.innerWidth+1&&r.height>=44&&r.width>=44&&node.scrollWidth<=node.clientWidth+1;
    }));
    assert.deepEqual(nav,[true,true,true,true,true],"Navigation "+width);
    await main.locator(".premium-details").click();
    const list=page.locator(".premium-guide");
    await list.waitFor();
    assert.equal(await list.locator("li").count(),7);
    assert.match(await list.locator("li b").last().innerText(),/3 (bonus|credits)/);
    await capture("premium-guide");
    await page.locator(".modal-x").click();
    await button.click();
    await page.locator('.account-page input[type="email"]').waitFor();
    assert.match(await page.locator(".account-page").innerText(),/Stripe/);
    assert.deepEqual(actions,[]);
    await page.locator(".modal-x").click();
    await main.waitFor();
    await profile.click();
    await page.locator(".profile-login").waitFor();
    assert.equal(await page.locator(".premium-badge").count(),0);
    const checkShortcuts=async()=>{
      const [login,offer]=await page.locator(".content > .profile-shortcut").evaluateAll(nodes=>nodes.map(node=>{
        const rect=node.getBoundingClientRect();
        return [rect.left,rect.width,node.querySelector("strong").getBoundingClientRect().left,getComputedStyle(node).borderRadius];
      }));
      assert.deepEqual(login,offer);
      await page.locator(".profile-login").click();
      await page.locator(".account-page").waitFor();
      await page.locator(".modal-x").click();
    };
    await capture("premium-profile");
    await checkShortcuts();
    await page.locator("nav:visible button").first().click();
    await homeLink.scrollIntoViewIfNeeded();
    await capture("premium-home");
    await homeLink.click();
    await main.waitFor();
    if(width===390||width===360){
      signed=true;
      const open=()=>page.goto(origin+"/?view=premium");
      await open();
      await button.getByText(/Stripe/).waitFor();
      await button.click();
      await page.waitForURL("https://checkout.stripe.com/mock");
      plan="active";await open();
      await main.locator(".premium-balance").waitFor();
      await capture("premium-member");
      await profile.click();
      await page.locator(".rank-pass .premium-badge").waitFor();
      await capture("premium-pass");
      await checkShortcuts();
      const link=page.locator('.premium-link[data-member="true"]');
      assert.match(await link.innerText(),/3\/3/);
      await link.click();
      await main.locator(".premium-balance").waitFor();
      await button.click();
      await page.waitForURL("https://billing.stripe.com/mock");
      plan="ending";await open();
      await main.locator(".premium-notice").waitFor();
      assert.equal(await main.locator(".premium-balance").count(),1);
      plan="manage";await open();
      await main.locator(".premium-notice").waitFor();
      assert.match(await button.innerText(),/Gestisci|Manage/);
      for(plan of ["off","unknown"]){
        await open();
        await main.locator(".premium-notice").waitFor();
        assert.equal(await main.locator(".premium-price").count(),0);
        assert.match(await button.innerText(),/Riprova|Retry/);
      }
      assert.deepEqual(actions,[["checkout","player"],["portal","player"]]);
    }
    assert.deepEqual(errors,[]);
    console.log("Premium navigation and membership checks passed",width);
    await context.close();
  }
}finally{await browser.close();}
