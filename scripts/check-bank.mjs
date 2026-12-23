import { Chess } from "chess.js";
import { readFileSync } from "fs";

const src = readFileSync(new URL("../src/lib/puzzles.ts", import.meta.url), "utf8");
const puzzles = [...src.matchAll(/fen: "([^"]+)",\n\s+solution: "([^"]+)",\n\s+theme: "([^"]+)"/g)].map(
  (match) => ({ fen: match[1], solution: match[2], theme: match[3] }),
);

const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
let failed = 0;

for (const [index, puzzle] of puzzles.entries()) {
  const chess = new Chess(puzzle.fen);
  const from = puzzle.solution.slice(0, 2);
  const to = puzzle.solution.slice(2, 4);
  const legal = chess.moves({ square: from, verbose: true }).find((move) => move.to === to);
  if (!legal) {
    console.log("illegal", index, puzzle);
    failed++;
    continue;
  }
  const mover = chess.turn();
  const enemy = mover === "w" ? "b" : "w";
  const target = chess.get(to);
  const king = chess.board().flat().find(piece => piece?.color === enemy && piece.type === "k");
  if (chess.isAttacked(king.square, mover)) {
    console.log("opposing king already in check", index, puzzle.fen);
    failed++;
    continue;
  }
  const defenders = target ? chess.attackers(to, enemy) : [];
  const hanging =
    Boolean(legal.captured) &&
    legal.piece !== "k" &&
    target?.type !== "k" &&
    defenders.length === 0 &&
    PIECE_VALUE[legal.captured] >= 3;
  if (target?.type === "k") {
    console.log("captures king", index, puzzle);
    failed++;
    continue;
  }
  chess.move({ from, to });
  if (puzzle.theme === "mate" && !chess.isCheckmate()) {
    console.log("not mate", index, puzzle.fen, legal.san);
    failed++;
  }
  if (puzzle.theme === "hanging" && !hanging) {
    console.log("not hanging", index, puzzle.fen, legal.san);
    failed++;
  }
  if (puzzle.theme === "fork") {
    if (legal.piece !== "n" || chess.moves({verbose: true}).some(move => move.to === to)) {
      console.log("unsafe knight fork", index, puzzle.fen);
      failed++;
      continue;
    }
    const hits = [];
    for (const row of chess.board()) {
      for (const piece of row) {
        if (!piece || piece.color !== enemy || piece.type === "p") continue;
        if (chess.attackers(piece.square, mover).includes(to)) hits.push(piece.type);
      }
    }
    if (!(hits.includes("k") && (hits.includes("q") || hits.includes("r")))) {
      console.log("not fork", index, puzzle.fen, legal.san, hits);
      failed++;
    }
  }
}

console.log(`${puzzles.length - failed}/${puzzles.length} puzzles pass`);
if (failed) process.exit(1);
