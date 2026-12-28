import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pieceLabel } from "@/lib/coach";
import { labels } from "@/lib/language";
import type { Progress } from "@/lib/progress";
import type { Puzzle } from "@/lib/puzzles";
import { sideToMove } from "@/lib/rules";
import { solutionFrames } from "@/lib/solution-line";
import { ChessBoard } from "./chess-board";

// Local replay only. Stepping through the continuation never submits another move.
export function SolutionLine({ puzzle, progress, replay = false }: { puzzle: Puzzle; progress: Progress; replay?: boolean }) {
  const [index, setIndex] = useState(1);
  const lang = progress.language;
  const t = labels(lang);
  const frames = useMemo(() => solutionFrames(puzzle,lang), [puzzle,lang]);
  const frame = frames[index - 1];
  const move = frame?.move;
  const piece = move ? pieceLabel(move.piece, move.color, lang) : "";
  const moveLabel = piece.charAt(0).toUpperCase() + piece.slice(1);
  const side = sideToMove(puzzle);
  const title = !move ? t("Prima della mossa","Before the move") :
    index===frames.length ? t("Risultato","Outcome") : index===1 ? replay ? t("Soluzione","Solution") : t("La tua mossa","Your move") :
    move.color===side ? t("Continuazione","Follow-up") : t("Risposta","Reply");
  return <>
    <ChessBoard language={lang} fen={frame?.fen ?? puzzle.fen} orientation={side}
      themeId={progress.activeTheme} selected={null} lastMove={move ?? null}
      locked flash={index === 1} lessonArrows={frame?.arrows} onSquare={() => {}}/>
    <div className="solution-line" role="group" aria-label={t("Mosse spiegate","Moves explained")}>
      <button className="icon-btn" disabled={!index} aria-label={t("Mossa precedente","Previous move")}
        onClick={() => setIndex(index - 1)}><ChevronLeft/></button>
      <div className="line-caption" aria-live="polite" aria-atomic="true">
        <small>{title} · {index}/{frames.length}</small>
        <b>{move ? <>{moveLabel} {move.from} {move.captured ? "×" : "→"} {move.to}
          {move.san.endsWith("#") ? t(" · Matto", " · Mate") : move.san.endsWith("+") ? t(" · Scacco", " · Check") : ""}</> :
          side==="w"?t("Muove il Bianco","White to move"):t("Muove il Nero","Black to move")}</b>
      </div>
      <button className="icon-btn line-next" disabled={index === frames.length} aria-label={t("Mossa successiva","Next move")}
        onClick={() => setIndex(index + 1)}><ChevronRight/></button>
      <p className="line-note" role="status">{frame?.text??t("Questa è la posizione iniziale. Premi la freccia a destra per rivedere la soluzione.",
        "This is the starting position. Use the right arrow to step through the solution.")}</p>
    </div>
  </>;
}
