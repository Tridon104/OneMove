// node --import tsx scripts/check-alternatives.ts
// Offline only. Check each sample defence, then exhaust all replies if it
// allows mate next move. This intentionally makes no material evaluations.
import assert from "node:assert/strict";
import {Chess} from "chess.js";
import {dailyBank} from "../src/lib/daily-bank";
import {cupBank} from "../src/lib/cup-bank";

let checked=0;
const review:string[]=[];
for(const [id,fen,,,,line,pairs] of [...dailyBank,...cupBank]){
  const board=new Chess(fen);
  const remaining=new Set(board.moves({verbose:true}).map(move=>move.lan));
  assert(remaining.delete(line.split(" ")[0]),id);
  for(const pair of pairs.split(" ")){
    const move=pair.slice(0,4);
    assert(remaining.delete(move),id+" "+pair);
    const after=board.move(move).after;
    board.move(pair.slice(4));
    const candidate=board.moves().some(san=>san.endsWith("#"));
    board.undo();
    if(candidate && board.moves().every(defence=>{
      const copy=new Chess(after);
      copy.move(defence);
      return copy.moves().some(san=>san.endsWith("#"));
    }))review.push(id+" "+move);
    board.undo();
    checked++;
  }
  for(const move of remaining){
    board.move(move);
    assert(board.isDraw(),id+" missing alternative "+move);
    board.undo();
  }
}
console.log("Legal alternatives with a sample reply",checked);
assert.deepEqual(review,[],"Check these alternative forced mates in two");
