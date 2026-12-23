"use client";

import { Chess, type Square } from "chess.js";
import { ChessPiece } from "@/components/chess-piece";
import { themeById, type ThemeId } from "@/lib/rewards";
import { cn } from "@/lib/utils";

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
      <div className="mx-auto flex aspect-square w-full max-w-[min(94vw,460px)] items-center justify-center rounded-[28px] border-2 border-[#2c3d4a] bg-[#18242e] text-sm text-[#d5e2ea]">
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
        "relative mx-auto aspect-square w-full max-w-[min(94vw,460px)] overflow-hidden rounded-[28px] border-[5px] shadow-[0_10px_0_rgba(0,0,0,0.28)] transition-transform",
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
            const labelColor = isLight ? "rgba(26,39,64,0.55)" : "rgba(255,253,247,0.78)";

            return (
              <button
                key={square}
                type="button"
                onClick={() => onSquare(square)}
                className="relative flex items-center justify-center"
                style={{ background: isLight ? theme.light : theme.dark }}
                aria-label={square}
              >
                {isLast ? <span className="absolute inset-0 bg-[#ffe566]/55" /> : null}
                {isHint ? <span className="absolute inset-0 bg-[#7cdb3a]/45" /> : null}
                {isSelected ? (
                  <span className="absolute inset-0 ring-[4px] ring-inset ring-[#ffe566]" />
                ) : null}
                {isTarget ? (
                  <span
                    className={cn(
                      "absolute rounded-full",
                      piece
                        ? "inset-[6px] ring-[4px] ring-[#10200a]/70"
                        : "size-[30%] bg-[#10200a]/45",
                    )}
                  />
                ) : null}
                {piece ? <ChessPiece type={piece.type} color={piece.color} /> : null}
                {file === files[0] ? (
                  <span
                    className="absolute left-1 top-0.5 text-[11px] font-extrabold"
                    style={{ color: labelColor }}
                  >
                    {rank}
                  </span>
                ) : null}
                {rank === ranks[ranks.length - 1] ? (
                  <span
                    className="absolute bottom-0.5 right-1 text-[11px] font-extrabold"
                    style={{ color: labelColor }}
                  >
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
