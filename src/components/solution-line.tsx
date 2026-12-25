import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pieceLabel } from "@/lib/coach";
import { labels } from "@/lib/language";
import type { Progress } from "@/lib/progress";
import type { Puzzle } from "@/lib/puzzles";
import { loadPuzzle, parseMove, sideToMove } from "@/lib/rules";
import { ChessBoard } from "./chess-board";

// Local replay only. Stepping through the continuation never submits another move.
export function SolutionLine({ puzzle, progress }: { puzzle: Puzzle; progress: Progress }) {
  const [index, setIndex] = useState(1);
  const lang = progress.language;
  const t = labels(lang);
  const frames = useMemo(() => {
    const chess = loadPuzzle(puzzle);
    return puzzle.tactic!.line.split(" ").map(uci => {
      const move = chess.move(parseMove(uci));
      return { fen: chess.fen(), move };
    });
  }, [puzzle]);
  const frame = frames[index - 1];
  const move = frame?.move;
  const piece = move ? pieceLabel(move.piece, move.color, lang) : "";
  const moveLabel = piece.charAt(0).toUpperCase() + piece.slice(1);
  return <>
    <ChessBoard language={lang} fen={frame?.fen ?? puzzle.fen} orientation={sideToMove(puzzle)}
      themeId={progress.activeTheme} selected={null} lastMove={move ?? null}
      locked flash={index === 1} onSquare={() => {}}/>
    <div className="solution-line">
      <button className="icon-btn" disabled={!index} aria-label={t("Mossa precedente","Previous move")}
        onClick={() => setIndex(index - 1)}><ChevronLeft/></button>
      <div aria-live="polite">
        <small title={t("Le frecce mostrano le mosse successive di entrambi i giocatori.","Arrows show the following moves for both players.")}>{t("Variante: mosse successive", "Line: following moves")} · {index}/{frames.length}</small>
        <b>{move ? <>{moveLabel} {move.from} {move.captured ? "×" : "→"} {move.to}
          {move.san.endsWith("#") ? t(" · Matto", " · Mate") : move.san.endsWith("+") ? t(" · Scacco", " · Check") : ""}</> :
          t("Posizione iniziale", "Starting position")}</b>
      </div>
      <button className="icon-btn" disabled={index === frames.length} aria-label={t("Mossa successiva","Next move")}
        onClick={() => setIndex(index + 1)}><ChevronRight/></button>
    </div>
  </>;
}
