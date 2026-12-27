// Local-only visual and interaction coverage for new players, invitations and finished rounds.
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
const origin=new URL(process.env.TEST_BASE_URL||"http://127.0.0.1:3000").origin;
assert.ok(["localhost","127.0.0.1"].includes(new URL(origin).hostname));
await mkdir("ux-screenshots",{recursive:true});
const browser=await chromium.launch();
try{
  for(const [width,height,locale] of [[390,790,"en-US"],[320,640,"it-IT"],[360,740,"en-US"],[390,844,"it-IT"],[768,930,"it-IT"],[1280,900,"en-US"]]){
    const context=await browser.newContext({viewport:{width,height},locale,reducedMotion:"reduce",serviceWorkers:"block"});
    const page=await context.newPage(),errors=[];
    page.setDefaultTimeout(9500);
    page.on("pageerror",error=>errors.push(String(error)));
    await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    await page.addInitScript(()=>{
      Object.defineProperty(navigator,"clipboard",{value:{writeText:async text=>{window.copied=text;}}});
    });
    const main=page.locator(".friends"),modal=page.getByRole("dialog");
    async function shot(name){
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,name);
      assert.equal(await page.locator(".friend-card,.modal").evaluateAll(nodes=>nodes.every(node=>node.scrollWidth<=node.clientWidth+1)),true);
      await page.screenshot({path:"ux-screenshots/friends-"+name+"-"+width+"-"+locale.slice(0,2)+".png"});
    }
    await page.goto(origin+"/?view=friends");
    await main.waitFor();
    await shot("new");
    await page.locator(".group-actions .light").click();
    await modal.locator("input").fill("https://example.org/#group="+"a".repeat(32));
    await modal.locator(".action").click();
    await modal.getByRole("alert").waitFor();
    await shot("join");
    await modal.locator(".modal-x").click();
    const day=new Date().toISOString().slice(0,10);
    const mine={marks:[true,false,false,false,false],ms:94100,hits:1};
    const save={xp:806,streak:2,daily:{[day]:{marks:["first","retry","retry","retry","retry"],ms:94100,completed:true,chestOpened:true,course:3}}};
    const show=async data=>{
      await page.evaluate(value=>localStorage.setItem("one-move-progress-v1",JSON.stringify(value)),data);
      await page.reload();await main.waitFor();
    };
    await show(save);
    await main.locator(".duel-score").waitFor();
    assert.match(await main.innerText(),/1\/5/);
    await shot("daily");
    await main.locator(".duel .action").click();
    const code=modal.locator(".copy-match");
    await code.waitFor();
    await shot("share");
    assert.ok((await modal.locator("a.save-match").getAttribute("href")).startsWith("https://wa.me/"));
    await code.click();
    assert.match(await page.evaluate(()=>window.copied),/#tactics=\d{8}\.10000\.941/);
    await modal.locator(".modal-x").click();
    await show({...save,cup:{[day]:{...mine,marks:[...mine.marks,false,false,false]}},club:"a".repeat(32),clubName:"The Chess Club",duels:[{date:day,mine,friend:mine,course:3}]});
    await main.locator(".duel-modes button").last().click();
    await shot("cup");
    await main.locator(".duel .action").click();
    await code.click();
    assert.match(await page.evaluate(()=>window.copied),/#cup=\d{8}\.10000000\.941/);
    await modal.locator(".modal-x").click();
    await main.locator(".friends-title button").click();
    await modal.locator(".duel-item button").waitFor();
    await modal.locator(".modal-x").click();
    await main.locator(".club .action.light").click();
    await modal.locator("input[readonly]").waitFor();
    await shot("invite");
    assert.deepEqual(errors,[]);
    console.log("Friends passed",width,locale);
    await context.close();
  }
}finally{await browser.close();}
