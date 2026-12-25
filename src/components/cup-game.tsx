import { useEffect, useMemo, useState } from "react";
import type { Square } from "chess.js";
import { Check, Flag, SkipForward, Timer, Volume2, VolumeX, X } from "lucide-react";
import { ChessBoard } from "./chess-board";
import { ChessPiece } from "./chess-piece";
import { Pico } from "./art/pico";
import { Modal } from "./modal";
import { labels } from "@/lib/language";
import { coaching } from "@/lib/coach";
import { isWinningMove, loadPuzzle, parseMove, sideToMove, type MoveAttempt } from "@/lib/rules";
import { playSound } from "@/lib/sound";
import { CUP_ADVANCE_MS, CUP_POINTS, cupPoints, clock, type CupRound, type CupTicket } from "@/lib/cup";
import { cupPuzzles, CUP_SIZE } from "@/lib/schedule";
import { loadProgress, saveProgress, type Progress } from "@/lib/progress";

export type CupStart = {
  date: string;
  ticket: CupTicket | null;
  started: number;
  target?: CupRound;
  friend: boolean;
};

function Stopwatch({ start, frozen }: { start: number; frozen?: number }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (frozen !== undefined) return;
    const id = window.setInterval(() => setElapsed(performance.now() - start), 100);
    return () => clearInterval(id);
  }, [start, frozen]);
  return <span className="cup-clock" role="timer"><Timer size={18}/>{clock(frozen ?? elapsed)}</span>;
}

export function Pace({ marks, label, active = -1 }: { marks: boolean[]; label?: string; active?: number }) {
  return <div className="cup-pace">
    {label && <b>{label}</b>}
    <div>{Array.from({ length: CUP_SIZE }, (_, i) =>
      <span key={i} className={i < marks.length ? marks[i] ? "hit" : "missed" : i === active ? "current" : ""}>
        {i < marks.length ? marks[i] ? <Check /> : <X /> : null}
      </span>)}</div>
    {label && <strong>{marks.filter(Boolean).length}</strong>}
  </div>;
}

type Attempt = { move: string; hit: boolean };
type Feedback = { hit: boolean; fen?: string; move?: MoveAttempt; time?: number };

export function CupGame({ start, progress, leave, finish }: {
  start: CupStart; progress: Progress; leave: () => void;
  finish: (round: CupRound, moves: string[]) => void;
}) {
  const course = useMemo(() => cupPuzzles(start.date), [start.date]);
  const [index, setIndex] = useState(0);
  const [moves, setMoves] = useState<Attempt[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const puzzle = course[index];
  const chess = useMemo(() => loadPuzzle(puzzle), [puzzle]);
  const lang = progress.language;
  const t = labels(lang);
  const side = sideToMove(puzzle);
  const coach = coaching(puzzle, chess, lang);
  const last = index === CUP_SIZE - 1;
  const marks = moves.map(m => m.hit);

  useEffect(() => {
    if (!feedback || last) return;
    const next = window.setTimeout(() => {
      setFeedback(null);
      setIndex(n => n + 1);
    }, CUP_ADVANCE_MS);
    return () => window.clearTimeout(next);
  }, [feedback, last]);

  function submit(move?: MoveAttempt) {
    if (feedback || confirm) return;
    const verdict = move && isWinningMove(puzzle, move);
    if (verdict?.reason === "illegal") {
      setInvalid(true);
      return;
    }
    const hit = !!verdict?.ok;
    const next = [...moves, { move: move ? move.from + move.to : "-", hit }];
    const response: Feedback = { hit };
    if (hit && move) {
      if (progress.haptics) navigator.vibrate?.(12);
      const after = loadPuzzle(puzzle);
      after.move(move);
      response.fen = after.fen();
      response.move = move;
    }
    if (last) {
      const ms = Math.floor((performance.now() - start.started) / 100) * 100;
      response.time = ms;
      finish({ marks: next.map(m => m.hit), hits: next.filter(m => m.hit).length, ms }, next.map(m => m.move));
    }
    setInvalid(false);
    setFeedback(response);
    setSelected(null);
    setMoves(next);
    playSound(hit ? "good" : "bad", progress.muted);
  }

  function onSquare(square: string | null, from = selected) {
    if (feedback || confirm) return;
    if (square === null) { setSelected(null); setInvalid(false); return; }
    if (chess.get(square as Square)?.color === side) {
      setSelected(selected === square ? null : square);
      setInvalid(false);
      playSound("select", progress.muted);
    } else if (from) {
      submit({ from, to: square, promotion: "q" });
    } else setInvalid(true);
  }

  return <main className="arena cup-arena">
    <div className="game">
      <header className="game-bar">
        <button className="icon-btn" disabled={!!feedback} onClick={() => setConfirm(true)} aria-label={t("Esci", "Exit")}><X/></button>
        <div className="game-progress">
          <div><b>{t("Coppa Pico", "Pico Cup")}</b><span>{index + 1} / {CUP_SIZE}</span></div>
          <div className="track"><span style={{ width: 100 * moves.length / CUP_SIZE + "%" }}/></div>
        </div>
        <Stopwatch start={start.started} frozen={feedback?.time}/>
        <button className="icon-btn" onClick={() => saveProgress({ ...loadProgress(), muted: !progress.muted })}
          aria-label={progress.muted ? t("Attiva suoni", "Unmute") : t("Disattiva suoni", "Mute")}>
          {progress.muted ? <VolumeX /> : <Volume2 />}
        </button>
      </header>
      <div className="coach" key={index} aria-live="polite">
        <div className="coach-bird"><Pico mood={feedback?.hit ? "cheer" : "think"} /></div>
        <div className="bubble">
          <div className={`your-side ${side}`}><ChessPiece type="p" color={side} />
            {side === "w" ? t("Giochi con il Bianco", "You play White") : t("Giochi con il Nero", "You play Black")}
          </div>
          {puzzle.tactic && <span className="rating">{puzzle.rating} · {CUP_POINTS[index]} {t("pt","pts")}</span>}
          <h1>{coach.objective}</h1>
        </div>
      </div>
      <div className="play-board">
        <ChessBoard key={index} fen={feedback?.fen ?? puzzle.fen} orientation={side} language={lang}
          selected={selected} lastMove={feedback?.move ?? (puzzle.tactic ? parseMove(puzzle.tactic.last) : null)}
          themeId={progress.activeTheme} shake={feedback?.hit === false} flash={feedback?.hit}
          locked={!!feedback} onSquare={onSquare}/>
      </div>
      <div className="moves">
        <div className="cup-tracks">
          <Pace marks={marks} label={t("Tu", "You")} active={index}/>
          {start.target && <Pace marks={start.target.marks} label={start.friend ? t("Amico","Friend") : t("Record","Best")}/>}
        </div>
        <div className={"cup-call " + (feedback ? feedback.hit ? "right" : "wrong" : "")} role="status">
          {feedback ? last ? t("Arrivo!", "Finish!") :
            feedback.hit ? t("Ottima mossa!", "Great move!") : t("Rivedila alla fine", "Review it at the end") :
            invalid ? t("Scegli una mossa legale.", "Choose a legal move.") :
            puzzle.tactic ? <>{cupPoints(marks)} {t("punti", "points")}
              {start.target && <> · <Flag size={17}/>{cupPoints(start.target.marks)} · {clock(start.target.ms)}</>}</> :
            start.target ? <><Flag size={17}/>{start.target.hits}/8 · {clock(start.target.ms)}</> :
            t("Una mossa per posizione. Senza aiuti.", "One move per board. No hints.")}
        </div>
        <button className="action light" onClick={() => submit()} disabled={!!feedback}>
          {t("Salta", "Skip")} <SkipForward size={18}/>
        </button>
      </div>
    </div>
    {confirm && <Modal title={t("Lasci la Coppa?", "Leave the Cup?")} closeLabel={t("Chiudi", "Close")} onClose={() => setConfirm(false)}>
      <p>{t("Il tempo continua a scorrere. Se esci, perdi il tentativo di oggi.", "The clock keeps running. Leaving uses today’s only attempt.")}</p>
      <button className="action" onClick={() => setConfirm(false)}>{t("Continua", "Keep playing")}</button>
      <button className="plain-btn" onClick={leave}>{t("Abbandona", "Leave round")}</button>
    </Modal>}
  </main>;
}
