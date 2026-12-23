import { Chess, type Square } from "chess.js";
import type { Puzzle } from "@/lib/puzzles";

const PIECE_VALUE: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 100,
};

export type MoveAttempt = {
  from: string;
  to: string;
  promotion?: string;
};

export function loadPuzzle(puzzle: Puzzle) {
  return new Chess(puzzle.fen);
}

export function sideToMove(puzzle: Puzzle) {
  return puzzle.fen.split(" ")[1] === "b" ? "b" : "w";
}

export function uciOf(move: MoveAttempt) {
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}

function attackedValuables(chess: Chess, fromSquare: string, mover: "w" | "b") {
  const enemy = mover === "w" ? "b" : "w";
  const hits: { type: string; square: string }[] = [];
  for (const row of chess.board()) {
    for (const piece of row) {
      if (!piece || piece.color !== enemy || piece.type === "p") continue;
      if (chess.attackers(piece.square, mover).includes(fromSquare as Square)) {
        hits.push({ type: piece.type, square: piece.square });
      }
    }
  }
  return hits;
}

export function isWinningMove(puzzle: Puzzle, attempt: MoveAttempt) {
  const chess = loadPuzzle(puzzle);
  const mover = chess.turn();
  const enemy = mover === "w" ? "b" : "w";
  const legal = chess
    .moves({ square: attempt.from as Square, verbose: true })
    .find((move) => move.to === attempt.to);
  const target = chess.get(attempt.to as Square);
  if (!legal || target?.type === "k") {
    return { ok: false as const, reason: "illegal" as const };
  }

  const defenders = target ? chess.attackers(attempt.to as Square, enemy) : [];
  const hangingCapture =
    Boolean(legal.captured) &&
    legal.captured !== "k" &&
    legal.piece !== "k" &&
    defenders.length === 0 &&
    PIECE_VALUE[legal.captured ?? "p"] >= 3;

  chess.move({
    from: attempt.from,
    to: attempt.to,
    promotion: attempt.promotion ?? "q",
  });

  if (puzzle.theme === "mate") {
    return chess.isCheckmate()
      ? { ok: true as const, san: legal.san }
      : { ok: false as const, reason: "miss" as const, san: legal.san };
  }

  if (puzzle.theme === "hanging") {
    return hangingCapture
      ? { ok: true as const, san: legal.san }
      : { ok: false as const, reason: "miss" as const, san: legal.san };
  }

  if (legal.piece !== "n" || chess.moves({ verbose: true }).some(move => move.to === attempt.to)) {
    return { ok: false as const, reason: "miss" as const, san: legal.san };
  }
  const hits = attackedValuables(chess, attempt.to, mover);
  const fork =
    hits.some((hit) => hit.type === "k") &&
    hits.some((hit) => hit.type === "q" || hit.type === "r");

  return fork
    ? { ok: true as const, san: legal.san }
    : { ok: false as const, reason: "miss" as const, san: legal.san };
}

export function solutionMove(puzzle: Puzzle) {
  return {
    from: puzzle.solution.slice(0, 2),
    to: puzzle.solution.slice(2, 4),
    promotion: puzzle.solution[4],
  };
}
