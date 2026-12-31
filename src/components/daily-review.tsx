import {SavePuzzle} from "./pico-training";
import { hasContinuation } from "@/lib/solution-line";
import { SolutionLine } from "./solution-line";
import { BookOpen, Check, ChevronRight, Lightbulb } from "lucide-react";
import { useMemo, useState } from "react";
import type { Square } from "chess.js";
import type { Puzzle } from "@/lib/puzzles";
import { ChessBoard } from "./chess-board";
import { Modal } from "./modal";
import { dailyDifficulty, labels } from "@/lib/language";
import { coaching, explainMiss } from "@/lib/coach";
import { isWinningMove, loadPuzzle, type MoveAttempt } from "@/lib/rules";
import type { Run } from "@/lib/session";
import type { Progress } from "@/lib/progress";

export function DailyReview({run,progress,close,solve}:{
  run:Run; progress:Progress; close:()=>void; solve:(index:number)=>void;
}) {
  const [index,select] = useState<number>();
  const t = labels(progress.language);
  const review = t("Ripasso della sfida","Daily review");
  const pending = run.marks.includes("study");
  const puzzleTitle = (i:number) => `Puzzle ${i+1} · ${dailyDifficulty(run.puzzles[i].track!==undefined?run.puzzles[i].track-4:i,progress.language)}`;
  if (index === undefined) return <Modal title={review} closeLabel={t("Chiudi","Close")} onClose={close}>
    <p>{pending
      ? t("Risolvi i puzzle saltati per completare la sfida.","Solve the skipped puzzles to finish your daily challenge.")
      : t("Sfida completata! Puoi riprovare questi puzzle senza cambiare il punteggio.","Challenge complete! Practise these puzzles without changing your score.")}</p>
    <div className="daily-review-list">
      {run.puzzles.map((p,i)=>run.marks[i]!=="first" && <button className="duel-row" key={p.id} data-solved={run.marks[i]==="retry"} onClick={()=>select(i)}>
        {run.marks[i]==="retry"?<Check/>:<BookOpen/>}
        <span>{puzzleTitle(i)}
          <strong>{run.marks[i]==="study"?t("Da risolvere","Unsolved"):t("Risolto","Solved")}</strong>
        </span>
        <ChevronRight/>
      </button>)}
    </div>
    <button className="plain-btn" onClick={close}>{t("Torna ai risultati","Back to results")}</button>
  </Modal>;
  const puzzle = run.puzzles[index];
  return <Modal title={puzzleTitle(index)} back closeLabel={t("Torna al ripasso","Back to review")} onClose={()=>select(undefined)}>
    <Exercise puzzle={puzzle} progress={progress} complete={()=>solve(index)} next={()=>select(undefined)}/>
  </Modal>;
}

function Exercise({ puzzle, progress, complete, next }: {
  puzzle: Puzzle; progress: Progress; complete: () => void; next: () => void;
}) {
  const [selected, select] = useState<string | null>(null);
  const [hint, show] = useState(0);
  const [error, setError] = useState("");
  const [solved, setSolved] = useState<{ fen: string; move: MoveAttempt }>();
  const lang = progress.language;
  const t = labels(lang);
  const chess = useMemo(()=>loadPuzzle(puzzle),[puzzle]);
  const coach = useMemo(()=>coaching(puzzle, chess, lang),[puzzle,chess,lang]);
  const orientation = chess.turn();

  function move(to: string | null, from = selected) {
    if (solved) return;
    if (to === null) { select(null); setError(""); return; }
    if (chess.get(to as Square)?.color === orientation) {
      select(to === selected ? null : to);
      setError("");
      return;
    }
    if (!from) return setError(t("Scegli prima un tuo pezzo.", "Choose one of your pieces first."));
    const attempt = { from, to, promotion: "q" };
    const verdict = isWinningMove(puzzle, attempt);
    if (verdict.reason === "illegal") return setError(t("Scegli una casella evidenziata.", "Choose a marked square."));
    select(null);
    if (!verdict.ok) return setError(explainMiss(verdict.detail, lang));
    setSolved({ fen: verdict.fen, move: attempt });
    complete();
  }

  const showLine=hasContinuation(puzzle,solved?.move);
  return <div className="exercise">
    <strong>{orientation === "w" ? t("Bianco","White") : t("Nero","Black")} · {coach.objective}</strong>
    {showLine ? <SolutionLine puzzle={puzzle} progress={progress}/> :
    <ChessBoard language={lang} fen={solved?.fen ?? puzzle.fen} orientation={orientation}
      selected={selected} lastMove={solved?.move ?? null} hint={hint === 2 && !solved ? coach.answer : null}
      themeId={progress.activeTheme} locked={!!solved} flash={!!solved} onSquare={move}/>}
    {!showLine&&<p role="status">{solved ? coach.why : error || (hint === 1 ? coach.first : hint === 2 ? coach.second : "")}</p>}
    {solved&&<SavePuzzle progress={progress} puzzle={puzzle}/>}
    {solved ? <button className="action" onClick={next}>{t("Torna al ripasso","Back to review")}<ChevronRight/></button> :
      <>
        {error && <button className="action" onClick={()=>{ setError(""); select(null); show(0); }}>{t("Riprova","Try again")}</button>}
        <button className="action light" onClick={()=>{ setError(""); show((hint + 1) % 3); }}>
          <Lightbulb/>{hint === 2 ? t("Nascondi aiuto","Hide hint") : hint ? t("Mostra la mossa","Show move") : t("Suggerimento","Hint")}
        </button>
      </>}
  </div>;
}
