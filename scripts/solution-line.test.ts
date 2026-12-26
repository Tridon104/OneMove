import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { dailyPuzzles, cupPuzzles, todayKey } from "../src/lib/schedule";
import { hasContinuation, solutionFrames } from "../src/lib/solution-line";
import { solutionMove } from "../src/lib/rules";

test("the archive's bishop check opens the d-file, then the second rook wins the exchange",()=>{
  const puzzle=dailyPuzzles("2026-12-25")[0];
  assert.equal(puzzle.id,"lichess-0thgo");
  const frames=solutionFrames(puzzle,"it");
  assert.deepEqual(frames.map(f=>f.move.san),["Bxh2+","Kxh2","Rxd2","Rxd2","Rxd2"]);
  assert.match(frames[0].text,/scacco in h2.*colonna d.*d7.*d2/);
  assert.deepEqual(frames[0].arrows,[{from:"d7",to:"d2"}]);
  assert.deepEqual(frames[2].arrows,[{from:"d8",to:"d2"}]);
  assert.match(frames[4].text,/due torri e un pedone/);
  assert.match(solutionFrames(puzzle,"en")[0].text,/d-file.*d7.*d2/);
  assert.equal(hasContinuation(puzzle,{from:"d6",to:"e5"}),false);
  assert.equal(hasContinuation(puzzle),false);
});

test("replay descriptions cover both languages and every arrow is present on that exact board",()=>{
  const ids=new Set<string>();
  for(let i=0;i<90;i++){
    const date=todayKey(new Date(Date.UTC(2026,11,26+i)));
    for(const puzzle of [...dailyPuzzles(date),...cupPuzzles(date)]){
      const line=puzzle.tactic!.line.split(" ");
      assert.equal(hasContinuation(puzzle,solutionMove(puzzle)),line.length>1,puzzle.id);
      ids.add(puzzle.id);
      const frames=solutionFrames(puzzle,"it"), english=solutionFrames(puzzle,"en");
      assert.deepEqual(frames.map(f=>f.move.lan),line);
      for(const [j,frame] of frames.entries()){
        assert.equal(frame.fen,english[j].fen);
        assert.notEqual(frame.text,english[j].text);
        for(const text of [frame.text,english[j].text]){
          assert.ok(text.length>10&&!text.includes("undefined"),puzzle.id+" "+text);
        }
        const board=new Chess(frame.fen);
        for(const {from,to} of frame.arrows){
          assert.ok(board.attackers(to,board.get(from)!.color).includes(from),puzzle.id+" "+from+to);
        }
      }
    }
  }
  assert.equal(ids.size,1170);
});
