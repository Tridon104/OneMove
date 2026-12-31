import test from "node:test";
import assert from "node:assert/strict";
import {Chess} from "chess.js";
import {dailyPuzzles,cupPuzzles} from "../src/lib/schedule";
import {playableFavourites,comeback,focusPlan,strengths,byPuzzleId,dailySkills,motif} from "../src/lib/focus";
import {defaultProgress,type DailyRecord} from "../src/lib/progress";
import {isWinningMove,parseMove} from "../src/lib/rules";
import {counterCaption} from "../src/lib/coach";
import {noteAttempt} from "../src/lib/training";
import {easierTrack} from "../src/lib/daily-level";
import {portable,mergeProgress} from "../src/lib/sync";

const today="2026-12-31",yesterday="2026-12-30";
const rough=():DailyRecord=>({completed:true,chestOpened:true,course:6,marks:["retry","first","retry","retry","retry"]});

test("Pico shows a legal sample reply and the piece actually lost",()=>{
  const p=byPuzzleId("lichess-0E01p")!;
  const v=isWinningMove(p,parseMove("d8c8"));
  assert.equal(v.reason,"miss");
  assert.equal(v.detail.kind,"counter");
  const board=new Chess(p.fen);
  assert.equal(board.move("d8c8").after,v.detail.before);
  assert.equal(board.move("b7c8").after,v.detail.after);
  assert.match(counterCaption(v.detail,"en"),/queen takes your rook/i);
  assert.match(counterCaption(v.detail,"it"),/regina prende la torre/i);
  assert.equal(isWinningMove(p,parseMove("d8e8")).ok,true);
});

test("Focus uses actual motifs and skips today’s puzzles, respects side and limits",()=>{
  const p=defaultProgress();
  p.dailyTrack=6;
  const blocked=[...dailyPuzzles(today,11),...cupPuzzles(today)];
  const past=dailyPuzzles(yesterday,11);
  for(const item of [...past,...blocked])noteAttempt(p.skills,item.id,false,yesterday);
  const stats=strengths(p.skills);
  assert.equal(stats.reduce((sum,r)=>sum+r.total,0),18);
  for(const side of ["any","b","w"] as const){
    const plan=focusPlan(p,today,side);
    assert.ok(plan.puzzles.length<=3);
    if(side==="any")assert.ok(plan.puzzles.length);
    assert.equal(new Set(plan.puzzles.map(q=>q.id)).size,plan.puzzles.length);
    for(const q of plan.puzzles){
      assert.equal(motif(q),plan.focus?.key);
      if(side!=="any")assert.equal(q.fen.split(" ")[1],side);
      assert.ok(!blocked.some(b=>b.id===q.id));
    }
  }
});

test("Rematch unlocks after today’s five and disappears after practice without changing daily results",()=>{
  const p=defaultProgress();
  p.daily[yesterday]=rough();
  assert.equal(comeback(p,today),undefined);
  p.daily[today]=rough();
  const puzzle=comeback(p,today)!;
  assert.equal(puzzle.id,dailyPuzzles(yesterday,6)[0].id);
  const before=dailySkills(p,[today,yesterday]);
  noteAttempt(p.skills,puzzle.id,true,today);
  assert.equal(comeback(p,today),undefined);
  assert.deepEqual(dailySkills(p,[today,yesterday]),before);
  p.daily[yesterday].marks.fill("first");
  p.skills={};
  assert.equal(comeback(p,today),undefined);
});

test("Three tough days can suggest a lower level, never change the selection",()=>{
  const p=defaultProgress();
  p.dailyTrack=6;
  p.daily[today]=rough();
  p.daily[yesterday]=rough();
  assert.equal(easierTrack(p,today),undefined);
  p.daily["2026-12-29"]=rough();
  assert.equal(easierTrack(p,today),5);
  assert.equal(p.dailyTrack,6);
  p.daily[yesterday].course=5;
  assert.equal(easierTrack(p,today),undefined);
});

test("Saved puzzles survive backup, respect local removal and enforce the cap",()=>{
  const p=defaultProgress();
  p.favourites=["lichess-0E01p"];
  const copy=portable(p);
  assert.deepEqual(mergeProgress(defaultProgress(),copy).favourites,p.favourites);
  assert.deepEqual(mergeProgress({...p,favourites:[]},copy).favourites,[]);
  assert.throws(()=>portable({...p,favourites:Array(101).fill("a")}));
});

test("A saved position cannot reveal an unfinished daily or Cup",()=>{
  const p=defaultProgress();
  p.dailyTrack=6;
  const daily=dailyPuzzles(today,11)[0],cup=cupPuzzles(today)[0];
  p.favourites=[daily.id,cup.id];
  assert.deepEqual(playableFavourites(p,today),[]);
  p.daily[today]=rough();
  assert.deepEqual(playableFavourites(p,today).map(q=>q.id),[daily.id]);
});
