"use client";

import { useMemo, type CSSProperties } from "react";
import { Chess, type Square, type Color } from "chess.js";
import { ChessPiece } from "@/components/chess-piece";
import { themeById, type ThemeId } from "@/lib/rewards";
import { pieceLabel } from "@/lib/coach";
import { labels, type Language } from "@/lib/language";
import styles from "./board.module.css";

const files = "abcdefgh";
type Move = { from: string; to: string };

type ChessBoardProps = {
  language?: Language;
  fen: string;
  orientation: Color;
  themeId: ThemeId;
  selected: string | null;
  lastMove: Move | null;
  hint?: Partial<Move> | null;
  shake?: boolean;
  flash?: boolean;
  locked?: boolean;
  onSquare: (square: string) => void;
};

function point(square: string, side: Color) {
  const x = files.indexOf(square[0]), y = 8 - Number(square[1]);
  return side === "w" ? [x, y] : [7 - x, 7 - y];
}

function Guide({ from, to, side }: Move & { side: Color }) {
  const [x, y] = point(from, side);
  const [u, v] = point(to, side);
  const length = Math.hypot(u - x, v - y) * 100;
  const angle = Math.atan2(v - y, u - x) * 180 / Math.PI;
  return (
    <svg className={styles.guide} viewBox="0 0 800 800" aria-hidden="true">
      <g transform={`translate(${x * 100 + 50} ${y * 100 + 50}) rotate(${angle})`}>
        <path d={`M30 -8 H${length - 50} V-20 L${length - 14} 0 l-36 20 V8 H30Z`}
          fill="#ffca37" stroke="#714617" strokeWidth="4" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function ChessBoard({
  language = "it", fen, orientation, themeId, selected, lastMove, hint, shake, flash, locked, onSquare,
}: ChessBoardProps) {
  const t = labels(language);
  const chess = useMemo(() => new Chess(fen), [fen]);
  const theme = themeById(themeId);
  const targets = selected ? chess.moves({ square: selected as Square, verbose: true })
    .filter((move) => move.captured !== "k").map((move) => move.to) : [];
  const flipped = orientation === "b";
  const [x0, y0] = lastMove ? point(lastMove.from, orientation) : [0, 0];

  return (
    <div role="group" aria-label={t(`Scacchiera, giochi con il ${flipped ? "Nero" : "Bianco"}`, `Board, you play ${flipped ? "Black" : "White"}`)}
      className={[styles.board, shake && styles.shake, flash && styles.win].filter(Boolean).join(" ")}
      style={{ "--light": theme.light, "--dark": theme.dark, "--rim": theme.rim } as CSSProperties}>
      {Array.from({ length: 64 }, (_, i) => {
        const col = i % 8, row = Math.floor(i / 8);
        const file = files[flipped ? 7 - col : col];
        const rank = flipped ? row + 1 : 8 - row;
        const square = `${file}${rank}` as Square;
        const piece = chess.get(square);
        const active = selected === square;
        const target = targets.includes(square);
        const guided = hint?.from === square || hint?.to === square;
        const moved = lastMove?.to === square;
        const label = piece ? `, ${pieceLabel(piece.type, piece.color, language)}` : "";
        return (
          <button type="button" key={square} data-square={square}
            disabled={locked} onClick={() => onSquare(square)}
            aria-label={square + label + (target ? t(", destinazione possibile", ", legal target") : "")}
            aria-pressed={active}
            className={[styles.cell, (col + row) % 2 && styles.dark, active && styles.active,
              guided && styles.guided, (moved || lastMove?.from === square) && styles.last,
              piece?.color === orientation && styles.own].filter(Boolean).join(" ")}>
            {col === 0 && <span className={styles.rank}>{rank}</span>}
            {row === 7 && <span className={styles.file}>{file}</span>}
            {target && <span className={piece ? styles.capture : styles.dot} />}
            {piece && (
              <span className={`${styles.piece} ${moved ? styles.travel : ""}`}
                style={moved ? { "--dx": `${(x0 - col) * 100}%`, "--dy": `${(y0 - row) * 100}%` } as CSSProperties : undefined}>
                <ChessPiece type={piece.type} color={piece.color} />
              </span>
            )}
          </button>
        );
      })}
      {hint?.from && hint.to && <Guide from={hint.from} to={hint.to} side={orientation} />}
    </div>
  );
}
