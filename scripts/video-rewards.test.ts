import {test} from "node:test";
import assert from "node:assert/strict";
import {defaultProgress,openDailyChest} from "../src/lib/progress";
import {mergeProgress,portable} from "../src/lib/sync";
import {dayMs,grantVideo,available,todays,type Offer} from "../src/lib/video-rewards";
import {startRun} from "../src/lib/session";
import {dailyPuzzles} from "../src/lib/schedule";

const date="2026-12-27",now=Date.parse(date)+1000;
const custom:Offer={kind:"custom",colors:{light:"#ffffff",dark:"#111111",rim:"#008844"}};
test("custom board needs three claims, survives sync and expires 24 hours after the last one",()=>{
  const p=defaultProgress();
  assert.ok(grantVideo(p,custom,now));
  assert.ok(grantVideo(p,custom,now+1));
  assert.equal(p.videos?.custom,undefined);
  const merged=mergeProgress(defaultProgress(),portable(p));
  const end=now+dayMs;
  assert.ok(grantVideo(merged,custom,end));
  assert.equal(merged.videos!.custom!.until,end+dayMs);
  assert.equal(merged.videos!.parts,0);
  assert.equal(available(merged,custom,end+dayMs-1),false);
  assert.equal(available(merged,custom,end+dayMs),true);
  assert.throws(()=>portable({...merged,videos:{...merged.videos,custom:{...merged.videos?.custom,dark:"url(test)"}}}));
  assert.equal(todays(mergeProgress(merged,portable(merged)).videos,date).length,2);
});
test("daily cap shared across boards, hints and chest rewards, with independent freeze cooldown",()=>{
  const p=defaultProgress();
  const trial:Offer={kind:"trial",board:"midnight"};
  assert.ok(grantVideo(p,trial,now));
  assert.ok(!grantVideo(p,trial,now+1));
  assert.ok(!grantVideo(p,{kind:"freeze"},now+2));
  p.freezeAvailable=false;
  assert.ok(grantVideo(p,{kind:"freeze"},now+3));
  assert.ok(p.freezeAvailable);
  p.freezeAvailable=false;
  assert.ok(!grantVideo(p,{kind:"freeze"},now+7*dayMs-1));
  assert.ok(grantVideo(p,{kind:"hint"},now+4));
  assert.ok(!grantVideo(p,custom,now+5));
  assert.ok(!grantVideo(p,{kind:"hint"},now+6));
  assert.ok(grantVideo(p,{kind:"hint"},now+dayMs));
  assert.ok(grantVideo(p,{kind:"hint"},now+dayMs+1));
  assert.ok(!grantVideo(p,{kind:"hint"},now+dayMs+2));
  assert.ok(grantVideo(p,{kind:"freeze"},now+7*dayMs+3));
});
test("chest bonuses only after opening, never duplicate the daily chest or its original XP",()=>{
  const p=defaultProgress();
  p.daily[date]={completed:true,marks:Array(5).fill("first"),chestOpened:false};
  assert.ok(!grantVideo(p,{kind:"extra"},now));
  openDailyChest(p,date);
  const xp=p.xp;
  for(const kind of ["double","extra"] as const){
    assert.ok(grantVideo(p,{kind},now+p.xp));
    assert.ok(!grantVideo(p,{kind},now+p.xp+1));
  }
  assert.equal(p.xp,xp*2+50);
  assert.equal(p.chestsOpened,1);
  assert.deepEqual(openDailyChest(p,date),[]);
});
test("one revive per Rush game, never in the Cup or Daily Five",()=>{
  const p=defaultProgress();
  const run=startRun("rush",dailyPuzzles(date),p,date);
  run.marks=["miss","miss","miss"];run.lives=0;
  assert.ok(!grantVideo(p,{kind:"life",run:{...run,mode:"daily"}},now));
  assert.ok(grantVideo(p,{kind:"life",run},now+1));
  assert.equal(p.resume?.run.index,3);
  assert.equal(p.resume?.run.lives,1);
  assert.ok(!grantVideo(p,{kind:"life",run},now+2));
  assert.ok(!grantVideo(p,{kind:"life",run:{...p.resume!.run,lives:0}},now+3));
});

test("weekly Premium freeze is separate from the daily credit budget and survives sync",()=>{
  const p=defaultProgress();
  p.freezeAvailable=false;
  p.videos={claims:[0,1,2].map(n=>({at:now+n,kind:"hint"})),parts:0,updated:now+2,royal:1,equipped:"royal"};
  const freeze:Offer={kind:"freeze"};
  assert.equal(available(p,freeze,now+3),false);
  assert.equal(grantVideo(p,freeze,now+3,true),true);
  const restored=mergeProgress(defaultProgress(),portable(p));
  assert.equal(restored.videos?.royal,1);
  assert.equal(todays(restored.videos,date).length,3);
  assert.equal(restored.freezeAvailable,true);
  restored.freezeAvailable=false;
  assert.equal(available(restored,freeze,now+dayMs,true),false);
  assert.equal(available(restored,freeze,now+7*dayMs+3,true),true);
});
