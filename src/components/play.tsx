"use client";

import { AnimatedNumber } from "./animated-number";

import { useMemo, useState } from "react";
import type { Square } from "chess.js";
import { ArrowRight, Check, ChevronRight, CircleHelp, Heart, Lightbulb, RotateCcw, Volume2, VolumeX, X, Zap } from "lucide-react";
import { SolutionLine } from "./solution-line";
import { ChessBoard } from "./chess-board";
import { ChessPiece } from "./chess-piece";
import { Pico } from "./art/pico";
import { Modal } from "./modal";
import { coaching, explainMiss } from "@/lib/coach";
import { dailyDifficulty, labels, localName } from "@/lib/language";
import { loadProgress, saveProgress, type Progress } from "@/lib/progress";
import { Medal } from "./art/medal";
import { badgeInfo } from "@/lib/achievements";
import { rankForXp } from "@/lib/rewards";
import { isWinningMove, loadPuzzle, parseMove, sideToMove, type MoveAttempt } from "@/lib/rules";
import { baseXp, assistedRun, deferDaily, commitStep, countWins, finished, type Run } from "@/lib/session";
import { measure } from "@/lib/metrics";
import { playSound } from "@/lib/sound";

type Props = {
  initial: Run;
  archiveDate?: string;
  progress: Progress;
  onLeave: () => void;
  onFinish: (result: Run) => void;
};

type Feedback = {
  kind: "correct" | "miss" | "retry" | "invalid";
  message: string;
  move?: MoveAttempt;
  attempt?: MoveAttempt;
  bonus?: number;
  fen?: string;
  gain?: number;
  awards?: string[];
  level?: string;
};

export function PlayScreen({ initial, progress, onLeave, onFinish, archiveDate }: Props) {
  const [run, setRun] = useState(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [hint, setHint] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [dialog, setDialog] = useState<"guide" | "leave" | "skip" | null>(null);
  const { mode, index, puzzles } = run;
  const puzzle = puzzles[index];
  const chess = useMemo(() => loadPuzzle(puzzle), [puzzle]);
  const lang = progress.language;
  const t = labels(lang);
  const coach = useMemo(() => coaching(puzzle, chess, lang), [puzzle, chess, lang]);
  const side = sideToMove(puzzle);
  const color = side === "w" ? t("Bianco", "White") : t("Nero", "Black");
  const rush = mode === "rush";
  const title = archiveDate ? t("Archivio","Archive")+" · "+new Date(archiveDate+"T00:00:00Z").toLocaleDateString(lang,{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}) : rush ? "Rush" : mode === "daily" ? t("Sfida del giorno", "Daily Five") : t("Allenamento", "Training");
  const won = feedback?.kind === "correct";
  const lost = feedback?.kind === "miss";
  const wrong = lost || feedback?.kind === "retry" || feedback?.kind === "invalid";
  // Rush has already recorded the miss and saved the next board. Replays are practice only.
  const practice = rush && run.marks[index] === "miss";
  const tutorial = mode === "training" && puzzles.length === 1 && puzzle.id === "h002";
  const guide = tutorial && !won ? (selected===coach.answer.from?coach.answer:{from:coach.answer.from}) : !won && hint === 2 ? coach.answer : !won && hint === 1 ? { from: coach.answer.from } : null;
  const info = feedback?.message ?? (tutorial ? selected===coach.answer.from?coach.second:coach.first : hint === 2 ? coach.second : hint === 1 ? coach.first :
    selected ? t("Tocca un punto per muoverti o un cerchio per catturare.", "Tap a dot to move or a ring to capture.") :
    practice ? t("Riprova senza perdere altre vite. Il punteggio resta invariato.", "Try again without losing lives. Your score stays the same.") :
    t(`Tocca un pezzo ${color.toLowerCase()}, poi la casella di arrivo.`, `Tap a ${color.toLowerCase()} piece, then its destination.`));

  function retry() {
    setFeedback(null);
    setHint(0);
    setSelected(null);
  }

  function help() {
    if (won || hint === 2) return;
    if (!practice) {
      const draft = loadProgress();
      const assisted = assistedRun(run, draft);
      if (draft.resume) draft.resume.run = assisted;
      setRun(assisted);
      saveProgress(draft);
    }
    setFeedback(null);
    setSelected(hint ? coach.answer.from : null);
    setHint(hint + 1);
    playSound("hint", progress.muted);
  }

  function onSquare(square: string | null, from = selected) {
    if (won) return;
    if (square === null) { setSelected(null); setFeedback(null); return; }
    const piece = chess.get(square as Square);
    if (piece?.color === side) {
      setFeedback(null);
      setSelected(selected === square && !(hint === 2 && square === coach.answer.from) ? null : square);
      playSound("select", progress.muted);
      return;
    }
    if (!from) {
      setFeedback({ kind: "invalid", message: t(`Scegli prima un pezzo ${color.toLowerCase()}.`, `Choose a ${color.toLowerCase()} piece first.`) });
      return;
    }
    const move = { from, to: square, promotion: "q" };
    const verdict = isWinningMove(puzzle, move);
    if (verdict.reason === "illegal") {
      setFeedback({ kind: "invalid", message: t(
        `${from} → ${square} non è consentita. Scegli una casella evidenziata o un altro pezzo.`,
        `${from} → ${square} is illegal. Choose a marked square or another piece.`,
      ) });
      return;
    }
    setSelected(null);
    const message = verdict.ok ? `${from} → ${square}. ${coach.why}` :
      `${from} → ${square}. ${explainMiss(verdict.detail, lang)}`;
    if (practice) {
      if (verdict.ok) {
        const after = loadPuzzle(puzzle);
        after.move(move);
        setFeedback({ kind: "correct", message, move, fen: after.fen() });
      } else setFeedback({ kind: "retry", message, attempt:move });
      playSound(verdict.ok ? "good" : "bad", progress.muted);
      return;
    }
    const draft = loadProgress();
    if (!verdict.ok) measure("retry-"+puzzle.theme);
    if (!verdict.ok && !rush) {
      const assisted = assistedRun(run, draft);
      if (draft.resume) draft.resume.run = assisted;
      setRun(assisted);
      saveProgress(draft);
      playSound("bad", progress.muted);
      setFeedback({ kind: "retry", message, attempt:move });
      return;
    }
    const previousRank = rankForXp(draft.xp);
    const previousBadges = draft.badges.length;
    const next = commitStep(draft, run, verdict.ok);
    if (!next) { onLeave(); return; }
    if (verdict.ok) measure("firstSolve",true);
    if (finished(next) && mode === "daily" && draft.daily[run.date].completed) measure("dailyDone");
    if (tutorial) draft.seenTutorial = true;
    if (finished(next)) delete draft.resume;
    else if (draft.resume) draft.resume.run = {...next,index:index+1,assisted:false};
    saveProgress(draft);
    setRun(next);
    if (!verdict.ok) {
      setFeedback({ kind: "miss", message, attempt:move });
      playSound("bad", progress.muted);
      return;
    }
    if (progress.haptics) navigator.vibrate?.(12);
    const position = loadPuzzle(puzzle);
    position.move(move);
    const awards = draft.badges.slice(previousBadges);
    const rank = rankForXp(draft.xp);
    const level = rank !== previousRank ? localName(rank.title, lang) : undefined;
    setFeedback({
      kind: "correct", move, fen: position.fen(), gain: next.xp - run.xp, bonus:next.xp-run.xp-baseXp(puzzle), awards, level,
      message,
    });
    playSound(rank !== previousRank ? "rank" : next.combo >= 3 ? "combo" : "good", progress.muted);
  }

  function studyLater() {
    setDialog(null);
    const draft = loadProgress();
    const next = deferDaily(draft,run);
    if (!next) return onLeave();
    if (finished(next)) delete draft.resume;
    else if (draft.resume) draft.resume.run = next;
    saveProgress(draft);
    if (finished(next)) return onFinish(next);
    setRun(next);
    retry();
  }

  function nextBoard() {
    if (finished(run)) {
      playSound("win", progress.muted);
      onFinish(run);
    } else {
      retry();
      setRun({ ...run, index: run.index + 1, assisted: false });
    }
  }

  const nextLabel = finished(run) ? t("Vedi risultato", "See result") : t("Continua", "Continue");
  const closeLabel = t("Chiudi", "Close");
  return (
    <main className={`arena ${rush?"rush-arena":""}`}>
      <div className={`game ${wrong?"has-error":""}`}>
        <header className="game-bar">
          <button className="icon-btn" aria-label={t("Esci", "Exit")} onClick={() => setDialog("leave")}><X /></button>
          <div className="game-progress">
            <div><b>{title}</b><span>{index + 1} / {puzzles.length}</span></div>
            <div className="track"><span style={{ width: `${100 * run.marks.length / puzzles.length}%` }} /></div>
          </div>
          {rush && <div className="lives" aria-label={`${run.lives} ${t("vite", "lives")}`}>
            <span className="life-count" aria-hidden="true">{run.lives}/3</span>{[1,2,3].map(n => <Heart key={n} size={21} fill="currentColor" style={{ color: n <= run.lives ? "#ff596d" : "#dce6ed" }} />)}
          </div>}
          <button className="icon-btn" onClick={() => { saveProgress({ ...loadProgress(), muted: !progress.muted }); playSound("select", !progress.muted); }}
            aria-label={progress.muted ? t("Attiva suoni", "Unmute") : t("Disattiva suoni", "Mute")}>
            {progress.muted ? <VolumeX /> : <Volume2 />}
          </button>
          <button className="icon-btn" onClick={() => setDialog("guide")} title={t("Come si gioca","How to play")} aria-label={t("Come si gioca", "How to play")}><CircleHelp /></button>
        </header>
        <div className="coach" key={index} aria-live="polite">
          <div className="coach-bird"><Pico mood={won ? "cheer" : feedback || hint ? "think" : "idle"} /></div>
          <div className="bubble">
            <div className={`your-side ${side}`}><ChessPiece type="p" color={side} /><span>{t("Giochi con il", "You play")}</span> {color}</div>
            {mode === "daily" || archiveDate ? <span className="rating">{dailyDifficulty(index, lang)}</span> : puzzle.rating && <span className="rating" title={t("Rating: difficoltà del puzzle, non il tuo punteggio personale","Rating: puzzle difficulty, not your personal score")}>{t("Difficoltà","Difficulty")} {puzzle.rating}{puzzle.tactic && ` · ${baseXp(puzzle)} XP`}</span>}
            <h1>{coach.objective}</h1>
            {wrong && <div className="inline-error" role="status"><p><b>{t("Mossa da rivedere","Review this move")}</b> {info}{lost && t(" · −1 vita"," · −1 life")}</p><button className="plain-btn" onClick={retry}><RotateCcw size={16}/>{t("Riprova","Try again")}</button></div>}
          </div>
        </div>
        <div className="play-board">
          {won && puzzle.tactic && puzzle.tactic.line.length > 4 ?
            <SolutionLine puzzle={puzzle} progress={progress}/> :
          <ChessBoard key={index} fen={feedback?.fen ?? puzzle.fen} orientation={side} language={lang}
            selected={selected} lastMove={feedback?.move ?? (puzzle.tactic ? parseMove(puzzle.tactic.last) : null)} hint={guide} themeId={progress.activeTheme}
            failedMove={feedback?.attempt} shake={feedback?.kind === "retry" || lost} flash={won} locked={won} onSquare={onSquare} />}
        </div>
        <div className="moves">
          <div className={`response ${feedback?.kind ?? (hint ? "hint" : "")}`} role="status" key={`${index}-${feedback?.kind}-${hint}`}>
            {won ? <b><Check />{puzzle.theme === "mate" ? t("Scacco matto!", "Checkmate!") : t("Ottima mossa!", "Great move!")} <span>{practice ? t("Ripasso", "Practice") : `+${feedback.gain} XP`}</span></b> :
              lost ? <b>{t("Mossa errata", "Wrong move")} <span>−1 <Heart size={16} fill="currentColor" /></span></b> :
              feedback?.kind === "retry" ? <b>{t("Mossa errata", "Wrong move")}</b> :
              !feedback && hint > 0 ? <b>{t("Suggerimento", "Hint")} {hint}/2</b> : null}
            <p>{info}</p>
            {won && !practice && feedback.gain !== undefined && <small className="xp-breakdown">+{baseXp(puzzle)} XP {t("base","base")} · +{feedback.bonus??0} {t("bonus","bonus")}{run.assisted && " · "+t("Aiuti o errori: nessun bonus","Hints or mistakes: no bonus")}</small>}
            {feedback?.level && <small>{t("Nuovo livello", "Level up")} · {feedback.level}</small>}
            {!!feedback?.awards?.length && <small className="new-badges">
              <Medal id={feedback.awards[0]} />
              {feedback.awards.map(id => badgeInfo(id,lang).name).join(" · ")}
            </small>}
          </div>
          {won ?
            <button className="action" onClick={nextBoard}>{nextLabel} <ArrowRight /></button> :
            <div className="help-action">
              {(lost || feedback?.kind === "retry" || feedback?.kind === "invalid") &&
                <button className="action retry-action" onClick={retry}>
                  <RotateCcw size={18}/>{t("Riprova", "Try again")}
                </button>}
              <div className={mode === "daily" || practice ? "daily-actions" : "help-action"}>
                <button className="action light" onClick={help} disabled={hint === 2}>
                  <Lightbulb fill="#ffd655" color="#ad7314" />{hint === 0 ? t("Suggerimento", "Hint") :
                    hint === 1 ? t("Mostra la mossa", "Show move") : t("Segui la freccia", "Follow the arrow")}
                </button>
                {mode === "daily" && <button className="plain-btn" onClick={()=>setDialog("skip")}>{t("Salta e ripassa alla fine","Skip & review at the end")}</button>}
                {practice && <button className="plain-btn" onClick={nextBoard}>{nextLabel}</button>}
              </div>
            </div>}
          <div className="run-stats">
            <span aria-label={`${run.xp} XP ${t("partita","run")}`}><Zap fill="#ffb828" color="#f29a17" size={18}/><AnimatedNumber value={run.xp} still={progress.reducedMotion||rush}/> XP {t("partita","run")}</span>
            <span className={run.combo > 1 ? "combo-pop" : ""} key={run.combo}>{run.combo > 1 ? `Combo ×${run.combo}` : `${countWins(run)} ${t(countWins(run) === 1 ? "risolto" : "risolti", "solved")}`}</span>
            {rush && <span>{t("Punti", "Score")} {run.score}</span>}
          </div>
        </div>
      </div>
      {dialog && <Modal title={dialog === "guide" ? t("Come si gioca", "How to play") : dialog === "skip" ? t("Ripassa a fine sfida","Review at the end") : t("Vuoi uscire?", "Leave the game?")} closeLabel={closeLabel} onClose={() => setDialog(null)}>
        {dialog === "guide" ? <>
          {mode === "daily" ? <p>{t("I cinque puzzle diventano progressivamente più impegnativi. Gioca la prima mossa e, quando disponibile, esplora la variante.", "The five puzzles get progressively more challenging. Play the first move and explore the line when available.")}</p> : puzzle.tactic ? <p>{t("Il numero indica la difficoltà del puzzle su Lichess. Gli XP base aumentano con la difficoltà. Gioca solo la prima mossa, poi usa le frecce per esplorare la variante.",
            "The number is the Lichess puzzle rating. Harder puzzles earn more base XP. Play the first move, then use the arrows to explore the line.")}</p> :
          puzzle.rating && <p>{t("Da 300 a 2000, i valori indicano la difficoltà stimata da OneMove.", "Values from 300 to 2000 show estimated OneMove difficulty.")}</p>}
          <ol className="steps">
            <li>{t("Guarda il colore accanto a Pico. La scacchiera è già girata dal tuo lato.", "Pico shows your colour. Your side is always at the bottom.")}</li>
            <li>{t("Tocca o trascina un tuo pezzo. I punti indicano le mosse possibili, i cerchi rossi le catture.", "Tap or drag your piece. Dots show legal moves and red rings show captures.")}</li>
            <li>{t("Tocca la destinazione. Ogni puzzle si risolve in una sola mossa.", "Tap a destination. Each puzzle takes just one move.")}</li>
          </ol>
          <p>{rush ? t("Hai 3 vite. Il primo errore su ogni scacchiera costa una vita. Puoi riprovare senza punti extra.", "You have 3 lives. The first miss on each board costs one life. Retry for practice only.") :
            t("Puoi riprovare quante volte vuoi.", "Retry as often as you like.")} {t("Con un aiuto guadagni XP base, senza bonus o combo.", "Hints give base XP but reset your combo and first-try bonus.")}</p>
        </> : dialog === "skip" ? <><p>{t("Questo puzzle verrà messo nelle lezioni alla fine dei cinque. Non dà XP finché non lo risolvi; puoi completarlo dopo.","This puzzle will appear in your lessons after all five. It earns no XP until you solve it; you can finish it later.")}</p><button className="action light" onClick={studyLater}>{t("Salta il puzzle","Skip puzzle")}</button></> : <>
          <p>{mode === "daily" ? t("I progressi di oggi sono salvati. Puoi riprendere dalla prima posizione da risolvere.", "Your daily progress is saved. Resume at the next unsolved puzzle.") :
            t("La partita finirà qui. Gli XP guadagnati restano tuoi.", "This run will end. You keep your XP.")}</p>
          <button className="action light" onClick={onLeave}>{archiveDate?t("Torna all’archivio","Back to archive"):t("Torna alla home", "Go home")}</button>
        </>}
        <button className="action" onClick={() => setDialog(null)}>{t("Continua a giocare", "Keep playing")}<ChevronRight /></button>
      </Modal>}
    </main>
  );
}
