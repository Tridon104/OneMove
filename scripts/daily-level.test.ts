import test from "node:test";
import assert from "node:assert/strict";
import {dailyTrack,pickTrack,suggestedTrack,tracks} from "../src/lib/daily-level";
import {dailyPuzzles,pastPositions,todayKey} from "../src/lib/schedule";
import {defaultProgress,type DailyRecord} from "../src/lib/progress";
import {startRun} from "../src/lib/session";
import {portable,mergeProgress} from "../src/lib/sync";
import {inviteCode,readInvite} from "../src/lib/challenge";

const date="2026-12-31";
const day=(i:number)=>todayKey(new Date(Date.parse(date)+i*86400000));
function win():DailyRecord{
  return {course:6,completed:true,chestOpened:true,marks:["first","first","retry","first","first"]};
}

test("each level has 90 distinct puzzles across 18 days including the wrap",()=>{
  const all=new Set<string>();
  for(const [index,track] of tracks.entries()){
    const lower=[700,1000,1400,1700,2100][index];
    for(let i=0;i<18;i++){
      const puzzles=dailyPuzzles(day(i),track);
      const pool=new Set(pastPositions(day(i),"practice",track).map(p=>p.id));
      assert.equal(puzzles.length,5);
      assert.deepEqual(puzzles,dailyPuzzles(day(i),track));
      for(const puzzle of puzzles){
        assert.equal(puzzle.track,track);
        assert.ok(puzzle.rating!>=lower && puzzle.rating!<lower+300);
        assert.ok(!pool.has(puzzle.id));
        assert.ok(!all.has(puzzle.id));
        all.add(puzzle.id);
      }
    }
  }
  assert.equal(all.size,450);
});

test("old and new invites keep the course and reproduce the same boards",()=>{
  const round={marks:[true,true,true,true,false],hits:4,ms:44000};
  for(const course of [undefined,2,3,...tracks,9,10,11,12,13] as const){
    const token=inviteCode({kind:"daily",date,course,round});
    const result=readInvite(token,date);
    assert.ok(result);
    assert.equal(result.course,course);
    assert.deepEqual(result.round,round);
    assert.deepEqual(dailyPuzzles(date,result.course??1),dailyPuzzles(date,course??1));
  }
  assert.equal(readInvite("#level6=20261231.11111.100",date),null);
});

test("only an untouched challenge can switch immediately, including on upgrade",()=>{
  const p=defaultProgress();
  assert.equal(dailyTrack(p,date),3);
  p.daily[date]={marks:[],completed:false,chestOpened:false,course:3};
  p.resume={run:startRun("daily",dailyPuzzles(date),p,date),target:null,review:false};
  pickTrack(p,date,4);
  assert.equal(dailyTrack(p,date),9);
  assert.equal(p.resume,undefined);
  p.daily[date]={marks:[],completed:false,chestOpened:false,course:4,assisted:true};
  pickTrack(p,date,5);
  assert.equal(dailyTrack(p,date),4);
  p.daily[date]={marks:["first"],completed:false,chestOpened:false,course:4};
  pickTrack(p,date,6);
  assert.equal(dailyTrack(p,date),4);
  assert.equal(dailyTrack(p,day(1)),11);
  p.daily[day(-1)]={...win(),course:undefined};
  const merged=mergeProgress(defaultProgress(),portable(p));
  assert.equal(dailyTrack(merged,day(-1)),1);
  assert.equal(dailyTrack(merged,date),4);
  assert.equal(dailyTrack(merged,day(1)),11);
  assert.throws(()=>portable({...p,dailyTrack:9}));
});

test("suggestions require three consecutive wins on one level, never auto-promote",()=>{
  const p=defaultProgress();
  pickTrack(p,date,6);
  p.daily[date]=win();
  p.daily[day(-1)]=win();
  assert.equal(suggestedTrack(p,date),undefined);
  p.daily[day(-2)]=win();
  assert.equal(suggestedTrack(p,date),7);
  assert.equal(suggestedTrack(p,day(1)),7);
  assert.equal(suggestedTrack(p,day(2)),undefined);
  assert.equal(p.dailyTrack,6);
  p.daily[date].marks[0]="retry";
  assert.equal(suggestedTrack(p,date),undefined);
  p.daily[date]={...win(),course:7};
  assert.equal(suggestedTrack(p,date),undefined);
  p.dailyTrack=8;
  for(const record of Object.values(p.daily))record.course=8;
  assert.equal(suggestedTrack(p,date),undefined);
});
