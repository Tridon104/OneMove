// Local production build only. Every external request is served by a test double.
import assert from "node:assert/strict";
import {chromium} from "playwright";

const origin=new URL(process.env.TEST_BASE_URL||"http://127.0.0.1:3000").origin;
assert.ok(["localhost","127.0.0.1"].includes(new URL(origin).hostname));
const display="https://bauval.org/22/e43718937e843a57e97114243b612e06";
const rectangle="https://bauval.org/22/2bf3431e99af1eead567a65018e74044";
const cmp="https://fundingchoicesmessages.google.com/i/pub-3394497759215986?ers=1";
const ads="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3394497759215986";
const mockConsent=`
  window.googlefc={showRevocationMessage:()=>{window.preferencesOpened=true}};
  window.__tcfapi=(event,v,cb)=>{
    if(event!=="addEventListener")return;
    window.setConsent=yes=>cb({listenerId:1,gdprApplies:true,cmpId:1,tcString:"test",eventStatus:"useractioncomplete",
      cmpStatus:"loaded",purpose:{consents:{1:yes,2:yes}},vendor:{consents:{755:yes}}},true);
    window.setConsent(false);
  };
`;
const browser=await chromium.launch();
try {
  for(const width of [320,360,390,500,1280]){
    const context=await browser.newContext({viewport:{width,height:width===1280&&process.argv.includes("--adsterra")?1640:740},locale:"it-IT",serviceWorkers:"block",reducedMotion:"reduce"});
    const network=[],errors=[];
    let plan="off";
    await context.route("**/*",route=>{
      const url=route.request().url();
      if(process.argv.includes("--adsterra")&&url===origin+"/api/cup/account"){
        return route.fulfill({json:{plan,enabled:true,...(width===390?{id:"player",revision:0,email:"mock@example.org"}:{})}});
      }
      if(new URL(url).origin===origin)return route.continue();
      network.push(url);
      if(url===display||url===rectangle)return route.fulfill({contentType:"application/javascript",body:`
        (()=>{
        const script=document.currentScript;
        if(top!==window||script.dataset.cfasync!=="false"||atOptions.format!=="iframe"||
          script.src!=="https://bauval.org/22/"+atOptions.key)throw Error("Invalid placement");
        const creative=document.createElement("div");
        creative.dataset.creative="mock";
        creative.style.cssText="width:"+atOptions.width+"px;height:"+atOptions.height+"px";
        script.after(creative);
        })();`});
      if(url!==cmp&&url!==ads)return route.abort();
      return route.fulfill({contentType:"application/javascript",headers:{"Access-Control-Allow-Origin":"*"},
        body:url===cmp?mockConsent:"window.adsbygoogle=[];"});
    });
    const page=await context.newPage();
    page.setDefaultTimeout(10000);
    page.on("pageerror",error=>errors.push(String(error)));
    await page.goto(origin);
    await page.locator(".daily").waitFor();
    assert.deepEqual(network,[]);
    await page.evaluate(()=>{
      const k="one-move-progress-v1",data=JSON.parse(localStorage[k]||"{}");
      const date=new Date().toISOString().slice(0,10);
      data.daily={[date]:{marks:Array(5).fill("first"),course:3,completed:true,xp:150,chestOpened:false}};
      data.streak=1;data.lastDailyDate=date;localStorage[k]=JSON.stringify(data);
    });
    await page.reload();
    if(process.argv.includes("--adsterra")){
      const prompt=page.locator(".dashboard .cf-choice");
      const preference=page.locator(".ad-setting");
      await prompt.waitFor();
      assert.equal(await page.locator(".cf-choice").count(),1);
      await page.evaluate(()=>{
        localStorage["cf-adsterra-v1"]=JSON.stringify({ok:true,time:Date.now()});
        localStorage["cf-choice-v1"]=JSON.stringify({enabled:true});
      });
      await page.reload();
      await prompt.waitFor();
      await page.locator(".archive").scrollIntoViewIfNeeded();
      assert.equal(await page.locator(".cf-display").count(),0);
      assert.deepEqual(network,[]);
      await prompt.getByRole("button",{name:/Rifiuta tutto|Decline all/}).click();
      await page.reload();
      await page.locator(".archive").scrollIntoViewIfNeeded();
      assert.equal(await page.locator(".cf-choice,.cf-display").count(),0);
      assert.deepEqual(network,[]);
      plan="active";
      await page.evaluate(()=>{
        localStorage.removeItem("cf-choice-v1");
        localStorage.removeItem("cf-adsterra-v2");
      });
      await page.reload();
      if(width===360){
        await prompt.locator(".cf-choose").click();
        await prompt.locator("input").nth(1).check();
        await prompt.locator(".cf-choose").click();
      }else await prompt.getByRole("button",{name:/Accetta tutto|Accept all/}).click();
      const saved=()=>page.evaluate(()=>[JSON.parse(localStorage["cf-choice-v1"]).enabled,JSON.parse(localStorage["cf-adsterra-v2"]).ok]);
      assert.deepEqual(await saved(),[width!==360,true]);
      for(const protectedPlan of ["active","ending","unknown"]){
        plan=protectedPlan;
        const checked=page.waitForResponse(r=>r.url()===origin+"/api/cup/account");
        await page.goto(origin);
        await checked;
        await page.locator(".archive").scrollIntoViewIfNeeded();
        assert.equal(await page.locator(".cf-display,.cf-ad-choice").count(),0);
      }
      assert.deepEqual(network,[]);
      plan=width===390?"available":"off";
      const idle=width===360||width===1280;
      if(idle)await page.clock.install();
      await page.goto(origin);
      const placement=async(name,tag)=>{
        const slot=page.locator('[data-slot="'+name+'"] .cf-display-slot');
        await slot.scrollIntoViewIfNeeded();
        const creative=slot.locator('[data-creative="mock"]');
        await creative.waitFor();
        assert.equal(await page.locator(".cf-display").count(),1);
        assert.equal(await page.locator(".cf-display script[src]").count(),1);
        assert.equal(await slot.locator("script[src]").getAttribute("src"),tag);
        const rect=await creative.boundingBox();
        const [w,h]=tag===display?[320,50]:[300,250];
        assert.ok(rect.width===w&&rect.height===h&&rect.x>=-1&&rect.x+w<=width+1,name+JSON.stringify(rect));
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        assert.equal(await slot.evaluate(node=>{
          for(let e=node.parentElement;e;e=e.parentElement){
            if(getComputedStyle(e).overflowX==="visible")continue;
            const r=e.getBoundingClientRect(),box=node.getBoundingClientRect();
            if(box.left<r.left-1||box.right>r.right+1)return e.className;
          }
          return "";
        }),"",name+" clipped");
        return {slot,creative};
      };
      const {slot,creative}=await placement("home",display);
      assert.equal(await slot.locator("iframe").count(),0);
      const original=await creative.elementHandle();
      for(const button of [".daily-chest",".top .icon-btn"]){
        await page.locator(button).click();
        await page.locator(".modal-x").waitFor();
        await slot.waitFor({state:"hidden"});
        assert.equal(await original.evaluate(node=>node.isConnected),true);
        await page.locator(".modal-x").click();
        await slot.scrollIntoViewIfNeeded();
        await creative.waitFor();
        assert.equal(await original.evaluate(node=>node.isConnected),true);
      }
      // A failed background sync pauses the existing banner. Recovery must
      // not require a reload or count a second impression.
      const accountUrl=origin+"/api/cup/account";
      const failCheck=route=>route.fulfill({status:503,body:"Unavailable"});
      const refresh=async()=>{
        const response=page.waitForResponse(r=>r.url()===accountUrl&&r.request().method()==="GET");
        await page.evaluate(()=>window.dispatchEvent(new Event("cf-refresh")));
        await response;
      };
      await page.route(accountUrl,failCheck);
      await refresh();
      await slot.waitFor({state:"hidden"});
      await page.unroute(accountUrl,failCheck);
      if(idle){
        // No focus, click, online event or manual refresh to help recovery.
        const automatic=page.waitForResponse(r=>r.url()===accountUrl&&r.request().method()==="GET");
        await page.clock.fastForward(61000);
        await automatic;
      }else await refresh();
      await creative.waitFor();
      assert.equal(await original.evaluate(node=>node.isConnected),true);
      assert.deepEqual(network,[display]);
      await page.locator("nav:visible button").last().click();
      await slot.waitFor({state:"detached"});
      await page.locator(".top .identity").click();
      await placement("home",display);
      assert.deepEqual(network,[display,display]);
      await page.locator(".archive").click();
      await placement("archive",rectangle);
      assert.equal(await page.locator(".archive-row:nth-child(7) + .cf-display").count(),1);
      await page.locator(".archive-row").nth(1).click();
      await page.locator(".archive-selected").waitFor();
      assert.equal(await page.locator(".cf-display").count(),0);
      await page.goto(origin+"/?view=chapters");
      await placement("learn",rectangle);
      await page.locator(".ratings button").first().click();
      await page.locator('[data-study="pawn"]').click();
      await page.locator(".start-study").click();
      assert.equal(await page.locator(".cf-display").count(),0);
      for(const sq of ["e2","e4"])await page.locator('[data-square="'+sq+'"]').click();
      await page.locator(".see-reply").click();
      for(const sq of ["e4","e5"])await page.locator('[data-square="'+sq+'"]').click();
      await page.getByRole("button",{name:"Verifica cosa ricordi"}).click();
      assert.equal(await page.locator(".cf-display").count(),0);
      await page.getByText(/Alla prima mossa, se entrambe/).click();
      await placement("lesson",display);
      await page.route(origin+"/api/cup",route=>{
        const board={rows:[],total:0};
        return route.fulfill({json:{date:new Date().toISOString().slice(0,10),today:board,week:board,season:board,played:true}});
      });
      await page.goto(origin+"/?view=cup");
      await placement("cup",display);
      const cupBanner=page.locator('.cup-ranking-column > [data-slot="cup"]');
      const [lobby,ad,rankings]=await Promise.all([
        page.locator(".cup-lobby").boundingBox(),cupBanner.boundingBox(),
        page.locator(".standings").boundingBox()
      ]);
      assert.ok(ad.y+ad.height<=rankings.y+1,"Cup banner must precede rankings");
      if(width<=940){
        assert.ok(lobby.y+lobby.height<=ad.y+1,"Cup banner must follow the game panel");
        assert.ok(Math.abs(ad.x+ad.width/2-width/2)<=1,"Cup banner must be centred");
      }
      await page.evaluate(()=>{
        const k="one-move-progress-v1",p=JSON.parse(localStorage[k]);
        const date=new Date().toISOString().slice(0,10);
        p.daily[date].chestOpened=true;
        localStorage[k]=JSON.stringify(p);
      });
      await page.goto(origin);
      await page.locator(".daily .start").click();
      await placement("daily",display);
      await page.evaluate(()=>{
        const k="one-move-progress-v1",p=JSON.parse(localStorage[k]);
        const date=new Date().toISOString().slice(0,10);
        const puzzle={id:"h002",fen:"8/8/5k2/8/8/1b2R3/5K2/8 w - - 0 1",solution:"e3b3",theme:"hanging",difficulty:1};
        p.resume={target:null,review:false,run:{mode:"rush",date,puzzles:[puzzle],index:0,marks:[],assisted:false,xp:0,combo:0,score:0,started:Date.now(),ms:0,lives:1}};
        localStorage[k]=JSON.stringify(p);
      });
      await page.goto(origin+"/?view=play&mode=rush");
      await page.locator(".rush-arena").waitFor();
      assert.equal(await page.locator(".cf-display").count(),0);
      for(const sq of ["e3","e4"])await page.locator('[data-square="'+sq+'"]').click();
      await page.locator(".advance").click();
      await placement("rush",rectangle);
      const beforeRevocation=network.slice();
      await page.goto(origin+"/?view=privacy");
      await page.locator("details:has(.ad-setting) summary").click();
      await preference.click();
      assert.deepEqual(await saved(),[width!==360,false]);
      await page.goto(origin);
      await page.locator(".archive").scrollIntoViewIfNeeded();
      assert.deepEqual(network,beforeRevocation);
      assert.deepEqual(errors,[]);
      console.log("Seven placements, plan, consent, chest, dialogs, offline recovery, navigation and revocation passed",width);
      await context.close();
      continue;
    }
    if(process.argv.includes("--off")){
      await page.locator(".daily").waitFor();
      await page.locator(".archive").scrollIntoViewIfNeeded();
      assert.equal(await page.locator("ins.adsbygoogle").count(),0);
      await page.goto(origin+"/?view=privacy");
      await page.locator(".cf-info").waitFor();
      assert.deepEqual(network,[]);
      assert.deepEqual(errors,[]);
      console.log("No CMP or ad traffic",width);
      await context.close();
      continue;
    }
    await page.waitForFunction(()=>!!window.setConsent);
    const ad=page.locator("ins.adsbygoogle");
    assert.equal(await ad.count(),0);
    assert.deepEqual(network,[cmp]);
    await page.evaluate(()=>window.setConsent(true));
    await ad.waitFor();
    assert.equal(await ad.getAttribute("data-ad-client"),"ca-pub-3394497759215986");
    assert.equal(await ad.getAttribute("data-ad-slot"),"2292300309");
    const geometry=()=>ad.evaluate(el=>[el.offsetWidth,el.offsetHeight,document.documentElement.scrollWidth]);
    const initial=await geometry();
    assert.ok(initial[0]>0 && initial[1]===100 && initial[2]<=width);
    await ad.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>window.adsbygoogle?.length===1);
    assert.deepEqual(await geometry(),initial);
    assert.deepEqual(network,[cmp,ads]);
    await page.evaluate(()=>window.setConsent(false));
    await ad.waitFor({state:"detached"});
    await page.evaluate(()=>window.setConsent(true));
    await page.goto(origin+"/?view=privacy");
    await page.waitForFunction(()=>!!window.googlefc);
    await page.getByRole("button",{name:"Gestisci consenso pubblicitario"}).click();
    assert.ok(await page.evaluate(()=>window.preferencesOpened));
    assert.deepEqual(network,[cmp,ads,cmp]);
    assert.deepEqual(errors,[]);
    console.log("Home slot, refusal, consent, revocation and preferences passed",width);
    await context.close();
  }
} finally {await browser.close();}
