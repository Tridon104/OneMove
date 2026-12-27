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
    assert.equal(p.xp,Math.floor((i+1)/7)*100);
  }
  const merged=mergeProgress(p,portable(p));
  assert.equal(merged.xp,200);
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
