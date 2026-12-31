import {test} from "node:test";
import assert from "node:assert/strict";
import {Chess, SQUARES} from "chess.js";
import {destinations} from "../src/lib/destinations";

test("touch highlights match legal moves including castling, checks, promotions and en passant",()=>{
  for(const fen of [
    "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1",
    "r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1",
    "r3k3/1P6/8/8/8/8/8/4K3 w - - 0 1",
    "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2",
    "7k/5Q2/6K1/8/8/8/8/8 w - - 0 1",
    "4k3/8/8/3q4/8/2N1N3/8/4K3 w - - 0 1"
  ]){
    const chess=new Chess(fen);
    const moves=chess.moves({verbose:true});
    for(const from of SQUARES){
      const expected=new Set(moves.filter(m=>m.from===from&&m.captured!=="k").map(m=>m.to));
      assert.deepEqual(destinations(chess,from),expected,fen+" "+from);
    }
  }
});
