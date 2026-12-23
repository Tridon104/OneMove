"use client";

import { useMemo, useRef, useState, type CSSProperties, type PointerEvent, type KeyboardEvent } from "react";
import { Chess, type Square, type Color } from "chess.js";
import { ChessPiece } from "@/components/chess-piece";
import { themeById, type ThemeId } from "@/lib/rewards";
import { pieceLabel } from "@/lib/coach";
import { labels, type Language } from "@/lib/language";
import styles from "./board.module.css";

const files = "abcdefgh";
type Move = { from: string; to: string };
type Drag = {
  id: number;
  startX: number;
  startY: number;
  from: Square;
  board: HTMLElement;
  piece: HTMLElement;
  left: number;
  top: number;
  size: number;
  lift: number;
  dragging: boolean;
  over?: HTMLElement;
};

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
  onSquare: (square: string, from?: string) => void;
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
  language = "en", fen, orientation, themeId, selected, lastMove, hint, shake, flash, locked, onSquare,
}: ChessBoardProps) {
  const drag = useRef<Drag | null>(null);
  const ignoreClick = useRef(false);
  const [drop, setDrop] = useState<{ x: number; y: number } | null>(null);
  const t = labels(language);
  const chess = useMemo(() => new Chess(fen), [fen]);
  const theme = themeById(themeId);
  const targets = useMemo(() => selected && !locked ? new Set(
    chess.moves({ square: selected as Square, verbose: true })
      .filter(move => move.captured !== "k").map(move => move.to)
  ) : null, [chess, locked, selected]);
  const check = chess.inCheck() ? chess.turn() : null;
  const flipped = orientation === "b";
  const [x0, y0] = lastMove ? point(lastMove.from, orientation) : [0, 0];

  function startDrag(event: PointerEvent<HTMLButtonElement>, square: Square) {
    if (!event.isPrimary || event.button !== 0 || locked || drag.current) return;
    ignoreClick.current = false;
    if (chess.get(square)?.color !== orientation) return;
    const button = event.currentTarget;
    const board = button.parentElement!;
    const rect = board.getBoundingClientRect();
    const size = (rect.width - 2 * board.clientLeft) / 8;
    button.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId, startX: event.clientX, startY: event.clientY,
      from: square, dragging: false, board, size,
      piece: button.querySelector<HTMLElement>("[data-man]")!,
      left: rect.left + board.clientLeft, top: rect.top + board.clientTop,
      lift: event.pointerType === "touch" ? Math.min(24, size * .4) : 0,
    };
    // Show legal destinations on press. The following click must not undo the selection.
    if (selected !== square) {
      ignoreClick.current = true;
      setDrop(null);
      onSquare(square);
    }
  }

  function cellAt(current: Drag, event: PointerEvent) {
    const col = Math.floor((event.clientX - current.left) / current.size);
    const row = Math.floor((event.clientY - current.top) / current.size);
    if (col < 0 || row < 0 || col > 7 || row > 7) return;
    return current.board.children[row * 8 + col] as HTMLElement;
  }

  function offset(current: Drag, event: PointerEvent, square: string) {
    const [col, row] = point(square, orientation);
    return {
      x: event.clientX - current.left - (col + .5) * current.size,
      y: event.clientY - current.top - (row + .5) * current.size - current.lift,
    };
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    if (!current.dragging) {
      const travel = Math.hypot(event.clientX - current.startX, event.clientY - current.startY);
      if (travel < (current.lift ? 5 : 2)) return;
      current.dragging = true;
      event.currentTarget.dataset.drag = "true";
    }
    // No layout reads or React updates in the pointer-move loop.
    const over = cellAt(current, event);
    if (over !== current.over) {
      if (current.over) delete current.over.dataset.over;
      if (over && over !== event.currentTarget) over.dataset.over = "true";
      current.over = over;
    }
    const { x, y } = offset(current, event, current.from);
    current.piece.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(" + (current.lift ? 1.28 : 1.1) + ")";
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    if (!current.dragging) return;
    delete event.currentTarget.dataset.drag;
    if (current.over) delete current.over.dataset.over;
    current.piece.style.removeProperty("transform");
    ignoreClick.current = true;
    if (event.type !== "pointerup" || locked) return;
    const to = cellAt(current, event)?.dataset.square as Square | undefined;
    if (!to || to === current.from || chess.get(to)?.color === orientation) return;
    setDrop(offset(current, event, to));
    onSquare(to, current.from);
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const offsets: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 8, ArrowUp: -8 };
    const delta = offsets[event.key];
    if (!delta) return;
    event.preventDefault();
    if ((delta === -1 && index % 8 === 0) || (delta === 1 && index % 8 === 7)) return;
    const cells = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[data-square]");
    cells?.[index + delta]?.focus();
  }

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
        const target = targets?.has(square);
        const guided = hint?.from === square || hint?.to === square;
        const moved = lastMove?.to === square;
        const label = piece ? `, ${pieceLabel(piece.type, piece.color, language)}` : "";
        return (
          <button type="button" key={square} data-square={square}
            disabled={locked} data-legal={target || undefined}
            onContextMenu={event => event.preventDefault()}
            onPointerDown={event => startDrag(event, square)}
            onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
            onKeyDown={event => navigate(event, i)}
            onClick={event => {
              if (ignoreClick.current && event.detail > 0) return;
              setDrop(null);
              onSquare(square);
            }}
            aria-label={square + label + (target ? t(", destinazione possibile", ", legal target") : "")}
            aria-pressed={active}
            className={[styles.cell, (col + row) % 2 && styles.dark, active && styles.active,
              guided && styles.guided, (moved || lastMove?.from === square) && styles.last,
              piece?.type === "k" && piece.color === check && styles.check,
              piece?.color === orientation && styles.own].filter(Boolean).join(" ")}>
            {col === 0 && <span className={styles.rank}>{rank}</span>}
            {row === 7 && <span className={styles.file}>{file}</span>}
            {target && <span className={piece ? styles.capture : styles.dot} />}
            {piece && active && <span className={styles.ghost}><ChessPiece type={piece.type} color={piece.color} /></span>}
            {piece && (
              <span data-man="" className={`${styles.piece} ${moved ? styles.travel : ""}`}
                style={moved ? {
                  "--dx": drop ? drop.x + "px" : `${(x0 - col) * 100}%`,
                  "--dy": drop ? drop.y + "px" : `${(y0 - row) * 100}%`,
                  "--duration": (drop ? 92 : 108 + Math.hypot(x0 - col, y0 - row) * 10) + "ms",
                } as CSSProperties : undefined}>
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
