import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
if (!["localhost","127.0.0.1"].includes(new URL(base).hostname) && process.env.ALLOW_TEST_HOST !== "1") {
  throw new Error("Run only against a local test server. Never run this script against production.");
}
await mkdir("ux-screenshots",{recursive:true});
const browser=await chromium.launch();
const errors=[];
const ready=async(page)=>{await page.locator(".loading-shell").waitFor({state:"hidden",timeout:20000});};
const open=async(page,path="")=>{
  const response=await page.goto(base+"/"+path);
  assert.ok(response?.ok(),"Page HTTP "+response?.status()+" at "+path);
  await ready(page);
  console.log("Opened",page.url(),await page.evaluate(()=>({language:navigator.language,lang:document.documentElement.lang,text:document.body.innerText.slice(0,350)})));
};
const assertNoOverflow=async(page,label)=>{
  const size=await page.evaluate(()=>({width:innerWidth,document:document.documentElement.scrollWidth}));
  assert.ok(size.document<=size.width+1,label+": "+JSON.stringify(size));
};
const shot=async(page,name)=>page.screenshot({path:"ux-screenshots/"+name+".png",fullPage:true});
try {
  for(const [width,height] of [[320,640],[360,740],[390,844],[500,850],[1280,900]]) {
    const context=await browser.newContext({viewport:{width,height},locale:"it-IT",timezoneId:"Europe/Rome",serviceWorkers:"block",reducedMotion:"reduce"});
    const page=await context.newPage();
    page.on("pageerror",error=>{errors.push(String(error));console.error("PAGE ERROR",error.stack||String(error));});
    page.on("console",message=>{if(message.type()==="error")console.error("BROWSER",message.text());});
    await open(page);
    await shot(page,"initial-"+width);
    try {await page.getByRole("heading",{name:"Sfida del giorno"}).waitFor({timeout:10000});}
    catch(e){console.error("Initial failure",await page.evaluate(()=>({language:navigator.language,lang:document.documentElement.lang,text:document.body.innerText.slice(0,2000),headings:[...document.querySelectorAll("h1,h2")].map(x=>x.textContent)})));await shot(page,"initial-failure-"+width);throw e;}
    await assertNoOverflow(page,"home "+width);
    const headerFits=await page.locator(".top").evaluate(top=>{
      const header=top.getBoundingClientRect();
      const logo=top.querySelector(".brand");
      const rook=logo.querySelector(".art-rook").getBoundingClientRect();
      const wallet=top.querySelector(".wallet").getBoundingClientRect();
      if(rook.width<18 || rook.height<18 || logo.getBoundingClientRect().right>wallet.left || rook.bottom<wallet.top || rook.top>wallet.bottom)return false;
      const controls=[...top.querySelectorAll(".wallet button")];
      return controls.length===4 && controls.every(button=>{
        const rect=button.getBoundingClientRect();
        return rect.top>=header.top && rect.bottom<=header.bottom &&
          rect.left>=header.left && rect.right<=header.right && rect.height>=44 && rect.width>=44;
      });
    });
    assert.ok(headerFits,"Header controls out of bounds at "+width);
    await shot(page,"home-"+width);
    await page.getByRole("button",{name:"Impostazioni",exact:true}).click();
    const en=page.locator(".language-options button").filter({hasText:"English"});
    await en.waitFor();
    const size=await en.evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,whiteSpace:getComputedStyle(el).whiteSpace,wordBreak:getComputedStyle(el).wordBreak}));
    assert.ok(size.width>=64&&size.height>=44&&size.whiteSpace==="nowrap","EN control "+width+" "+JSON.stringify(size));
    await en.click();
    await page.getByRole("heading",{name:"Settings"}).waitFor();
    await page.locator(".language-options button").filter({hasText:"Italiano"}).click();
    await page.getByRole("heading",{name:"Impostazioni"}).waitFor();
    await assertNoOverflow(page,"settings "+width);
    await shot(page,"settings-"+width);
    await page.getByRole("button",{name:"Chiudi",exact:true}).click();

    // A guest can save after play, without an account form in the recap.
    await page.route("**/api/cup/account",route=>route.fulfill({json:{enabled:true,reminders:true,minimum:"18"}}));
    // A deterministic legal but incorrect move, with a saved training session.
    await page.evaluate(()=>{
      const k="one-move-progress-v1";
      const p=JSON.parse(localStorage.getItem(k)||"{}");
      const date=new Date().toISOString().slice(0,10);
      p.resume={target:null,review:false,run:{mode:"training",date,puzzles:[{id:"ux-test",fen:"8/8/5k2/8/8/1b2R3/5K2/8 w - - 0 1",solution:"e3b3",theme:"hanging",difficulty:1}],index:0,marks:[],assisted:false,xp:0,combo:0,score:0,started:Date.now(),ms:0,lives:3}};
      localStorage.setItem(k,JSON.stringify(p));
    });
    await open(page,"?view=play&mode=training");
    const board=page.locator(".play-board [role=group]");
    await board.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const initial=await board.boundingBox();
    const stable=async state=>{
      const current=await board.boundingBox();
      assert.deepEqual(current,initial,state+" moved the board at "+width);
      const controls=await page.locator(".move-actions").boundingBox();
      assert.ok(controls && controls.y>=0 && controls.y+controls.height<=height+1,state+" controls out of view at "+width);
    };
    const square=name=>page.locator(`[data-square="${name}"]`).click();
    await square("e3");
    await stable("selection");
    await square("e4");
    const error=page.locator(".response.retry");
    await error.waitFor();
    await stable("incorrect move");
    await assertNoOverflow(page,"incorrect move "+width);
    await shot(page,"incorrect-"+width);
    await page.getByRole("button",{name:"Riprova",exact:true}).click();
    await error.waitFor({state:"hidden"});
    await stable("retry");
    await page.getByRole("button",{name:"Suggerimento",exact:true}).click();
    await stable("hint");
    await page.getByRole("button",{name:"Mostra la mossa",exact:true}).click();
    await stable("arrow");
    await square("b3");
    await page.locator(".response.correct").waitFor();
    await stable("success");
    await page.locator(".move-gain").click();
    await page.getByRole("button",{name:"Chiudi",exact:true}).click();
    await stable("reward details");
    await shot(page,"correct-"+width);
    await page.locator("button.advance").click();
    await page.locator(".save-offer").waitFor();
    assert.equal(await page.locator(".modal input[type=email]").count(),0);
    await page.getByRole("button",{name:"Accedi gratis"}).click();
    await page.locator(".account-page input[type=email]").waitFor();
    assert.equal(new URL(page.url()).searchParams.get("view"),"account");
    assert.equal(await page.locator(".settings-list").count(),0);
    await shot(page,"sign-in-"+width);
    if(width===320){
      await page.locator(".account-page input").fill("player@example.org");
      await page.locator(".account-page form button").click();
      await page.locator(".mail-stage").waitFor();
      await page.evaluate(()=>{location.hash="login="+"a".repeat(64);});
      await page.getByRole("button",{name:"Conferma accesso e unisci"}).waitFor();
    }
    if(width===360)await page.goBack();
    else await page.locator(".modal-x").click();
    await page.locator(".summary").waitFor();
    assert.equal(await page.locator(".save-offer").count(),0);

    await page.evaluate(()=>{
      const k="one-move-progress-v1", p=JSON.parse(localStorage.getItem(k)||"{}");
      delete p.resume;
      p.xp=95420;
      p.streak=365;
      p.daily={[new Date().toISOString().slice(0,10)]:{course:3,marks:["first","study","retry","first","first"],completed:false}};
      localStorage.setItem(k,JSON.stringify(p));
    });
    await open(page,"?view=home");
    await page.locator(".stage.deferred").waitFor();
    assert.equal(await page.locator(".journey-legend").count(),0);
    await assertNoOverflow(page,"review pending "+width);
    await page.locator(".start").click();
    await page.locator(".daily-review-list").waitFor();
    await page.locator(".duel-row").first().click();
    await page.locator(".exercise").waitFor();
    await page.getByRole("button",{name:"Torna al ripasso",exact:true}).click();
    await page.getByRole("button",{name:"Torna ai risultati"}).click();
    await page.locator(".summary").waitFor();
    await page.getByRole("button",{name:"Completa la sfida",exact:true}).waitFor();
    await assertNoOverflow(page,"results "+width);
    await shot(page,"results-"+width);
    await page.locator(".result-share").click();
    await page.locator(".share-sheet a[href^='https://wa.me/']").waitFor();
    await page.locator(".modal-x").click();
    await page.locator(".summary").waitFor();
    await page.evaluate(()=>{
      const k="one-move-progress-v1", p=JSON.parse(localStorage.getItem(k));
      const today=p.daily[new Date().toISOString().slice(0,10)];
      today.marks[1]="retry";today.completed=true;today.chestOpened=false;
      localStorage.setItem(k,JSON.stringify(p));
    });
    await open(page);
    await page.locator(".start").click();
    await page.locator(".loot-head").waitFor();
    assert.equal(await page.locator(".modal").evaluate(el=>el.scrollHeight>el.clientHeight+1),false);
    await shot(page,"chest-"+width);
    await page.locator(".modal-x").click();
    await page.locator(".start").click();
    await page.locator(".summary").waitFor();
    assert.equal(await page.locator(".open-chest,.save-offer,.account-page").count(),0);
    await context.close();
  }
  const response=await fetch(base+"/api/version");
  assert.equal((await response.json()).release,"Beta 1.3.10");
  const context=await browser.newContext({viewport:{width:1280,height:900},locale:"it-IT",timezoneId:"Europe/Rome",serviceWorkers:"block",reducedMotion:"reduce"});
  const page=await context.newPage();
  page.on("pageerror",error=>{errors.push(String(error));console.error("PAGE ERROR",error.stack||String(error));});
  await open(page,"?view=info");
  await page.getByText("ChessFive · Beta 1.3.10",{exact:true}).waitFor();
  await open(page,"?view=basics");
  await page.getByRole("heading",{name:"Pedone",exact:true}).waitFor();
  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await page.getByRole("button",{name:"Prossimo pezzo"}).click();
  await page.getByRole("heading",{name:"Torre",exact:true}).waitFor();
  await open(page,"?view=chapters");
  await page.getByText("Consigliato per te",{exact:true}).waitFor();
  await page.locator(".ratings button").first().click();
  await page.locator(".book button[data-study]").first().click();
  await page.waitForURL(/lesson=/);
  const lessonUrl=page.url();
  assert.ok(lessonUrl.includes("lesson="),"Lesson URL missing context");
  await page.reload();await ready(page);
  await page.locator(".study").waitFor();
  await page.getByRole("button",{name:"Torna alle lezioni",exact:true}).click();
  await page.locator(".book").waitFor();
  await open(page,"?view=archive");
  const days=page.locator(".archive-row");
  await days.first().waitFor();
  assert.equal(await days.count(),Math.min(90,31+Math.max(0,Math.floor((Date.now()-Date.UTC(2026,11,25))/86400000))));
  await days.last().click();
  await page.locator(".archive-selected").waitFor();
  assert.equal(await page.locator(".archive-levels b").count(),5);
  assert.equal(await page.locator(".archive-themes[open]").count(),0);
  await page.getByRole("button",{name:"Tutte le date"}).click();
  await days.last().waitFor();
  await page.waitForFunction(()=>document.activeElement===document.querySelector(".archive-row:last-child"));
  await page.getByRole("searchbox",{name:"Cerca nell’archivio"}).fill(new Date().toISOString().slice(0,10));
  assert.equal(await page.locator(".archive-row").count(),1);
  await page.locator(".archive-row").click();
  await page.locator(".archive-selected").waitFor();
  await page.waitForURL(/day=/);
  await page.reload();await ready(page);
  await page.locator(".archive-selected").waitFor();
  await open(page,"?view=collection");
  await page.locator(".board-option[data-locked=true]").first().click();
  await page.getByText("Come sbloccare",{exact:false}).waitFor();
  await open(page,"?view=cup");
  await page.locator(".standings .cup-empty").waitFor({timeout:15000});
  await page.getByRole("button",{name:"Mese",exact:true}).click();
  assert.equal(await page.locator(".division").count(),0);
  await page.getByRole("button",{name:"Aggiorna classifica"}).click();
  await page.getByText(/Aggiornata alle/).waitFor();
  await open(page,"?view=friends");
  await page.getByText("Entra con un codice",{exact:true}).click();
  await page.getByRole("textbox",{name:"Codice gruppo"}).fill("TEST");
  assert.equal(await page.getByText("Controlla il codice di 32 caratteri.").count(),0);
  await page.getByRole("button",{name:"Entra nel gruppo"}).click();
  await page.getByText("Controlla il codice di 32 caratteri.").waitFor();
  await page.getByRole("button",{name:"Crea un gruppo"}).click();
  const create=page.getByRole("dialog");
  await create.getByRole("textbox",{name:"Nome del gruppo"}).fill("UX smoke test");
  await create.getByRole("button",{name:"Crea gruppo",exact:true}).click();
  await page.getByText("UX smoke test",{exact:true}).waitFor();
  const code=await page.getByRole("textbox",{name:"Codice gruppo"}).inputValue();
  assert.match(code,/^[a-f0-9]{32}$/);
  await page.getByRole("button",{name:"Esci dal gruppo"}).click();
  await page.getByRole("button",{name:"Conferma uscita"}).click();
  await page.getByRole("button",{name:"Crea un gruppo"}).waitFor();
  await shot(page,"friends-desktop");
  // Follow a real campaign visit through consent and a deep link while a daily is in progress.
  const metrics=[];
  page.on("request",r=>{if(new URL(r.url()).pathname==="/api/metrics")metrics.push(r.postDataJSON());});
  await open(page,"gioca?utm_source=meta&utm_medium=paid&utm_campaign=unique");
  await page.locator("header .brand .art-rook").waitFor();
  await page.getByRole("button",{name:"Rifiuta",exact:true}).click();
  await page.locator(".cf-choice").waitFor({state:"hidden"});
  await page.locator(".cf-intro a").click();
  await page.locator(".play-board").waitFor();
  assert.equal(metrics.length,0);
  await open(page,"tattiche");
  await page.locator("summary").first().click();
  await page.getByRole("link",{name:"Gioca questa posizione"}).first().click();
  await page.getByRole("button",{name:"Prova la posizione"}).click();
  await page.locator(".play-board").waitFor();
  await open(page,"?view=settings&utm_source=meta&utm_medium=paid&utm_campaign=unique");
  const joined=page.waitForResponse(r=>r.url().endsWith("/api/metrics")&&r.request().postDataJSON().event==="joined");
  await page.getByRole("button",{name:"Accetta",exact:true}).click();
  assert.equal((await joined).status(),204);
  assert.ok(metrics.every(m=>m.source==="meta/paid/unique"));
  await page.getByRole("button",{name:"Rifiuta",exact:true}).click();
  await open(page,"?view=friends#group="+code);
  assert.equal(await page.getByRole("textbox",{name:"Codice gruppo"}).inputValue(),code);
  await context.close();
  assert.deepEqual(errors,[]);
  console.log("UX smoke checks passed on 320, 360, 390, 500, 1280 px.");
} finally {
  await browser.close();
}
