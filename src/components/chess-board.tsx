"use client";

import { Chess, type Square } from "chess.js";
import { themeById, type ThemeId } from "@/lib/rewards";
import { cn } from "@/lib/utils";

const GLYPH: Record<string, string> = {
  wp: "♙",
  wn: "♘",
  wb: "♗",
  wr: "♖",
  wq: "♕",
  wk: "♔",
  bp: "♟",
  bn: "♞",
  bb: "♝",
  br: "♜",
  bq: "♛",
  bk: "♚",
};

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

type ChessBoardProps = {
  fen: string;
  orientation: "w" | "b";
  themeId: ThemeId;
  selected: string | null;
  lastMove: { from: string; to: string } | null;
  hint?: { from: string; to: string } | null;
  shake?: boolean;
  flash?: boolean;
  onSquare: (square: string) => void;
};

export function ChessBoard({
  fen,
  orientation,
  themeId,
  selected,
  lastMove,
  hint,
  shake,
  flash,
  onSquare,
}: ChessBoardProps) {
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return (
      <div className="mx-auto flex aspect-square w-full max-w-[min(92vw,440px)] items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-sm text-amber-100">
        This position could not be loaded.
      </div>
    );
  }
  const flipped = orientation === "b";
  const theme = themeById(themeId);
  const ranks = flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const files = flipped ? [...FILES].reverse() : FILES;
  const legalTargets = selected
    ? chess
        .moves({ square: selected as Square, verbose: true })
        .filter((move) => chess.get(move.to)?.type !== "k")
        .map((move) => move.to)
    : [];

  return (
    <div
      className={cn(
        "relative mx-auto aspect-square w-full max-w-[min(92vw,440px)] overflow-hidden rounded-2xl border-4 shadow-xl transition-transform",
        shake && "animate-[shake_0.35s_ease-in-out]",
        flash && "animate-[pulse-win_0.45s_ease-out]",
      )}
      style={{ borderColor: theme.rim, background: theme.rim }}
    >
      <div className="grid h-full w-full grid-cols-8 grid-rows-8">
        {ranks.map((rank) =>
          files.map((file) => {
            const square = `${file}${rank}`;
            const piece = chess.get(square as Square);
            const isLight = (FILES.indexOf(file) + rank) % 2 === 1;
            const isSelected = selected === square;
            const isTarget = legalTargets.includes(square as Square);
            const isLast =
              lastMove && (lastMove.from === square || lastMove.to === square);
            const isHint =
              hint && (hint.from === square || hint.to === square);

            return (
              <button
                key={square}
                type="button"
                onClick={() => onSquare(square)}
                className="relative flex items-center justify-center text-[clamp(1.6rem,7vw,2.6rem)] leading-none"
                style={{ background: isLight ? theme.light : theme.dark }}
                aria-label={square}
              >
                {isLast ? (
                  <span className="absolute inset-0 bg-amber-300/35" />
                ) : null}
                {isHint ? (
                  <span className="absolute inset-0 bg-emerald-300/40" />
                ) : null}
                {isSelected ? (
                  <span className="absolute inset-0 ring-4 ring-inset ring-amber-200/90" />
                ) : null}
                {isTarget ? (
                  <span
                    className={cn(
                      "absolute rounded-full",
                      piece ? "inset-1 ring-4 ring-black/25" : "size-3 bg-black/25",
                    )}
                  />
                ) : null}
                {piece ? (
                  <span
                    className="relative z-10 font-semibold"
                    style={{
                      color: piece.color === "w" ? "#fffaf0" : "#1c1917",
                      WebkitTextStroke:
                        piece.color === "w" ? "1.4px #3f2a1d" : "0.6px #f5f5f4",
                      textShadow:
                        piece.color === "w"
                          ? "0 1px 0 #3f2a1d, 0 0 1px #1c1917"
                          : "0 1px 0 #fafaf9",
                    }}
                  >
                    {GLYPH[`${piece.color}${piece.type}`]}
                  </span>
                ) : null}
                {file === files[0] ? (
                  <span className="absolute left-0.5 top-0.5 text-[9px] font-semibold text-black/40">
                    {rank}
                  </span>
                ) : null}
                {rank === ranks[ranks.length - 1] ? (
                  <span className="absolute bottom-0.5 right-1 text-[9px] font-semibold text-black/40">
                    {file}
                  </span>
                ) : null}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
