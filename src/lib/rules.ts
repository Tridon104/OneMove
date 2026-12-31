import { Chess, type PieceSymbol, type Square } from "chess.js";
import type { Puzzle } from "@/lib/puzzles";

export type Miss =
  | { kind: "counter"; before:string; after:string; piece:PieceSymbol; taken?:PieceSymbol;
      mate:boolean; from: string; to: string; check: boolean; captured: boolean; promotion?: string }
  | { kind: "draw" | "unrated" }
  | { kind: "noCapture" | "pawn" | "kingCapture" | "noCheck" | "needKnight" | "noKing" | "noSecond" }
  | { kind: "defended" | "reply" | "unsafe"; from: string; to: string };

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

type Verdict =
  | { ok: true; san: string; fen:string; reason?: never }
  | { ok: false; reason: "illegal" }
  | { ok: false; reason: "miss"; san: string; detail: Miss };

export function isWinningMove(puzzle: Puzzle, attempt: MoveAttempt): Verdict {
  const chess = loadPuzzle(puzzle);
  const mover = chess.turn();
  const enemy = mover === "w" ? "b" : "w";
  const target = chess.get(attempt.to as Square);
  if (target?.type === "k") return {ok:false,reason:"illegal"};
  const defenders = target && puzzle.theme === "hanging" ? chess.attackers(attempt.to as Square, enemy) : [];
  // Validate and play once. A verbose move list also computes SAN and FEN
  // for every other destination, and the UI would then replay the move.
  let legal;
  try {
    legal = chess.move({...attempt,promotion:attempt.promotion ?? "q"});
  } catch {
    return {ok:false,reason:"illegal"};
  }
  const win = { ok: true as const, san: legal.san, fen:legal.after };
  function miss(detail: Miss) {
    return { ok: false as const, reason: "miss" as const, san: win.san, detail };
  }

  if (puzzle.tactic) {
    const move = attempt.from + attempt.to;
    if (move === puzzle.solution) return win;
    if (chess.isCheckmate()) return win;
    // The sample defence is for feedback only. Scoring uses the validated main line.
    const response = puzzle.tactic.replies.split(" ").find(pair => pair.startsWith(move))?.slice(4);
    if (!response) return miss({ kind: chess.isDraw() ? "draw" : "unrated" });
    const reply = chess.move(response);
    return miss({ kind: "counter", before:reply.before, after:reply.after, piece:reply.piece, taken:reply.captured, mate:reply.san.endsWith("#"), from: reply.from, to: reply.to,
      check: chess.inCheck(), captured: !!reply.captured, promotion: reply.promotion });
  }

  if (puzzle.theme === "hanging") {
    if (!legal.captured) return miss({ kind: "noCapture" });
    if (legal.captured === "p") return miss({ kind: "pawn" });
    if (legal.piece === "k") return miss({ kind: "kingCapture" });
    if (defenders.length) return miss({ kind: "defended", from: defenders[0], to: legal.to });
    return win;
  }

  if (puzzle.theme === "mate") {
    if (!chess.inCheck()) return miss({ kind: "noCheck" });
    const reply = chess.moves({ verbose: true })[0];
    return reply ? miss({ kind: "reply", from: reply.from, to: reply.to }) : win;
  }

  if (legal.piece !== "n") return miss({ kind: "needKnight" });
  const capture = chess.moves({ verbose: true }).find(move => move.to === attempt.to);
  if (capture) return miss({ kind: "unsafe", from: capture.from, to: capture.to });
  const hits = attackedValuables(chess, attempt.to, mover);
  if (!hits.some(hit => hit.type === "k")) return miss({ kind: "noKing" });
  return hits.some(hit => hit.type === "q" || hit.type === "r") ? win : miss({ kind: "noSecond" });
}

export function parseMove(uci: string): MoveAttempt {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] };
}

export function solutionMove(puzzle: Puzzle) {
  return parseMove(puzzle.solution);
}
