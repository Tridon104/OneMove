import test from "node:test";
import assert from "node:assert/strict";
import {period} from "../src/lib/daily-summary";
import {completeDaily,defaultProgress} from "../src/lib/progress";
import {mergeProgress,portable} from "../src/lib/sync";
test("Weekly XP survives retries, sync and a month boundary",()=>{
  const p=defaultProgress();
  for(let i=0;i<14;i++){
    const date=new Date(Date.UTC(2026,11,26+i)).toISOString().slice(0,10);
    for(let n=0;n<2;n++)completeDaily(p,date,["first","first","first","first",i===0?"retry":"first"]);
    assert.equal(p.xp,Math.floor((i+1)/7)*100+(i>=3?100:0)+(i>=5?50:0));
  }
  const merged=mergeProgress(p,portable(p));
  assert.equal(merged.xp,350);
  assert.equal(merged.daily["2027-01-01"].weeklyBonus,true);
  assert.equal(period(merged,"2027-01-08",7).perfect,7);
  assert.equal(period(merged,"2027-01-08",7,7).clean,34);
  assert.deepEqual(period(merged,"2027-01-08",30).levels,[14,14,14,14,13]);
});
test("Subscriber designs persist without consuming the daily bonus budget",()=>{
  const p=defaultProgress();
  p.videos={studio:{light:"#fedabc",dark:"#123456",rim:"#132456"},updated:1000,claims:[],equipped:"studio",parts:0};
  assert.deepEqual(mergeProgress(defaultProgress(),portable(p)).videos,p.videos);
});

import {reserveReady,welcomeDays} from "../src/lib/progress";
test("welcome journey survives a pause, two devices, and retries, with one spare freeze",()=>{
  const a=defaultProgress(),b=defaultProgress();
  const finish=(p:typeof a,n:number)=>completeDaily(p,"2026-12-"+String(n).padStart(2,"0"),Array(5).fill("first"));
  for(const n of [1,2,3])finish(a,n);
  for(const n of [2,3,4])finish(b,n);
  const p=mergeProgress(a,portable(b));
  assert.equal(p.xp,100);
  assert.equal(welcomeDays(p).length,4);
  assert.ok(p.unlockedThemes.includes("tidal")&&p.unlockedTitles.includes("Dawn Rider"));
  finish(p,5);
  assert.equal(reserveReady(p),true);
  finish(p,7);
  assert.equal(p.freezeAvailable,false);
  assert.equal(reserveReady(p),true);
  finish(p,9);finish(p,9);
  assert.equal(reserveReady(p),false);
  assert.equal(p.streak,6);
  assert.equal(p.xp,150);
  assert.ok(p.unlockedThemes.includes("astral")&&p.unlockedTitles.includes("Treasure Keeper"));
  const merged=mergeProgress(p,portable(a));
  assert.equal(reserveReady(merged),false);
  assert.equal(merged.xp,150);
  assert.equal(welcomeDays(merged).length,7);
});
