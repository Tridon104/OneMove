import test from "node:test";
import assert from "node:assert/strict";
import {dailyPuzzles,todayKey} from "../src/lib/schedule";
import {defaultProgress} from "../src/lib/progress";
import {byPuzzleId,dailyAdvice,comeback,bonusPractice,motif} from "../src/lib/focus";
import {tracks,yearCourse,easierTrack} from "../src/lib/daily-level";
import {startRun,commitStep} from "../src/lib/session";
import {mergeProgress,portable} from "../src/lib/sync";
import {reminderCopy} from "../src/lib/reminder-copy";

const day=(i:number)=>todayKey(new Date(Date.UTC(2027,0,i+1)));
test("365 consecutive sets per band, including calendar wrap and review lookup",()=>{
  const seen=new Set<string>();
  const bounds=[0,800,1250,1650,2050,Infinity];
  for(const [i,t] of tracks.entries()){
    for(let d=0;d<365;d++){
      const rows=dailyPuzzles(day(d),yearCourse(t));
      assert.equal(rows.length,5);
      for(const row of rows){
        assert.ok(!seen.has(row.id));
        seen.add(row.id);
        assert.equal(byPuzzleId(row.id)?.fen,row.fen);
        assert.ok(row.rating!>=bounds[i]&&row.rating!<bounds[i+1]);
      }
    }
  }
  assert.equal(seen.size,9125);
});
test("reminders only promise a mate in two when still playable",()=>{
  let found=0;
  for(let i=0;i<30;i++){
    const rows=dailyPuzzles(day(i),11);
    for(const n of [0,2,4]){
      const mate=rows.slice(n).some(p=>motif(p)==="mateIn2");
      if(mate)found++;
      assert.equal(reminderCopy(true,day(i),6,null,n,true).title.includes("in 2"),mate);
    }
  }
  assert.ok(found>0);
});
test("adaptive coach, optional rematch and a different position with the same idea",()=>{
  const p=defaultProgress(),date=day(2);
  p.dailyTrack=6;
  for(let i=0;i<=2;i++)p.daily[day(i)]={course:11,marks:["first","retry","retry","retry","retry"],completed:true,chestOpened:true};
  assert.equal(easierTrack(p,date),5);
  assert.equal(dailyAdvice(p,date),"train");
  const old=comeback(p,date)!;
  assert.equal(old.id,dailyPuzzles(day(1),11)[1].id);
  const next=bonusPractice(p,date,old)!;
  assert.notEqual(next.id,old.id);
  assert.equal(motif(next),motif(old));
  const run=startRun("training",[old],p,date);
  const bonus=commitStep(p,{...run,drill:"rematch"},true)!;
  assert.equal(comeback(p,date),undefined);
  assert.equal(bonus.xp,commitStep(p,{...run,drill:"focus"},true)!.xp+10);
  const saved=mergeProgress(defaultProgress(),portable(p));
  assert.equal(saved.coaching?.count,1);
  assert.equal(saved.rematchDay,date);
  assert.equal(saved.daily[date].course,11);
});

test("smart review includes overdue mistakes and respects the selected side and live daily",async()=>{
  const {smartCourse}=await import("../src/lib/training");
  const previous=dailyPuzzles(day(3),9)[0];
  const side=previous.fen.split(" ")[1]==="b"?"b":"w";
  const set=smartCourse({[previous.id]:{attempts:1,clean:0,due:0,interval:1}},day(5),side,9);
  assert.equal(set.length,10);
  assert.equal(new Set(set.map(p=>p.id)).size,10);
  assert.equal(set[0].id,previous.id);
  const daily=dailyPuzzles(day(5),9);
  for(const p of set){
    assert.equal(p.fen.split(" ")[1],side);
    assert.ok(p.rating!<800);
    assert.ok(!daily.some(q=>q.id===p.id));
  }
});
