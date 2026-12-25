"use client";

import { AnimatedNumber } from "./animated-number";

import { useMemo, useState } from "react";
import type { Square } from "chess.js";
import { ArrowRight, ChartNoAxesColumnIncreasing, CircleCheck, Flame, ListTree, SkipForward, Trophy, ChevronRight, CircleHelp, Heart, Lightbulb, RotateCcw, Volume2, VolumeX, X, Zap } from "lucide-react";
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
  const [replay,setReplay] = useState(false);
  const [dialog, setDialog] = useState<"reward" | "guide" | "leave" | "skip" | null>(null);
  const { mode, index, puzzles } = run;
  const puzzle = puzzles[index];
  const chess = useMemo(() => loadPuzzle(puzzle), [puzzle]);
  const lang = progress.language;
  const t = labels(lang);
  const coach = useMemo(() => coaching(puzzle, chess, lang), [puzzle, chess, lang]);
  const side = sideToMove(puzzle);
  const color = side === "w" ? t("Bianco", "White") : t("Nero", "Black");
  const rush = mode === "rush";
  const title = archiveDate ? t("Archivio","Archive")+" · "+new Date(archiveDate+"T00:00:00Z").toLocaleDateString(lang,{day:"numeric",month:"short",timeZone:"UTC"}) : rush ? "Rush" : mode === "daily" ? t("Sfida del giorno", "Daily Five") : t("Allenamento", "Training");
  const won = feedback?.kind === "correct";
  const lost = feedback?.kind === "miss";
  const canRetry = lost || feedback?.kind === "retry";
  const hasLine = puzzle.tactic?.line.includes(" ");
  // Rush has already recorded the miss and saved the next board. Replays are practice only.
  const practice = rush && run.marks[index] === "miss";
  const tutorial = mode === "training" && puzzles.length === 1 && puzzle.id === "h002";
  const guide = tutorial && !won ? (selected===coach.answer.from?coach.answer:{from:coach.answer.from}) : !won && hint === 2 ? coach.answer : !won && hint === 1 ? { from: coach.answer.from } : null;
  const hintLabel = hint === 0 ? t("Suggerimento","Hint") : hint === 1 ? t("Mostra la mossa","Show move") : t("Segui la freccia","Follow the arrow");
  const heading = won ? puzzle.theme==="mate" ? t("Scacco matto!","Checkmate!") : t("Ottima mossa!","Great move!") :
    lost ? t("Una vita in meno","One life lost") :
    canRetry ? t("Mossa da rivedere","Review this move") :
    feedback ? t("Tocca a te","Your move") :
    hint ? t("Suggerimento","Hint")+" "+hint+"/2" :
    practice ? t("Ripasso","Practice") : coach.objective;
  const info = feedback?.message ?? (tutorial ? selected===coach.answer.from?coach.second:coach.first : hint === 2 ? coach.second : hint === 1 ? coach.first :
    selected ? t("I punti indicano le mosse, i cerchi le catture.", "Dots show moves, rings show captures.") :
    practice ? t("Puoi riprovare senza perdere vite o punti.", "Try again without losing lives or points.") :
    t(`Tocca o trascina un pezzo ${color.toLowerCase()}.`, `Tap or drag a ${color.toLowerCase()} piece.`));

  function retry() {
    setReplay(false);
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
      if (!piece || canRetry) return;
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
    const message = verdict.ok ? coach.why : explainMiss(verdict.detail, lang);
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

  const nextLabel = finished(run) ? t("Risultati", "Results") : t("Continua", "Continue");
  const closeLabel = t("Chiudi", "Close");
  return (
    <main className={`play-session ${rush?"rush-arena":""}`}>
      <div className="play-grid">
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
        <div className="turn-strip">
          <div className={`your-side ${side}`}><ChessPiece type="p" color={side}/>{color}</div>
          {(mode === "daily" || archiveDate || puzzle.rating) && <span className="difficulty"
            title={t("Difficoltà del puzzle","Puzzle difficulty")}>
            <ChartNoAxesColumnIncreasing size={17} strokeWidth={3}/>
            {mode === "daily" || archiveDate ? dailyDifficulty(index, lang) : puzzle.rating}
          </span>}
          <div className="run-stats">
            <span title={t("XP della partita","Run XP")} aria-label={`${run.xp} XP ${t("partita","run")}`}>
              <Zap fill="#ffb828" color="#e9940b" size={17}/><AnimatedNumber value={run.xp} still={progress.reducedMotion||rush}/> XP
            </span>
            {rush ? <span aria-label={t("Punti","Score")+" "+run.score}><Trophy size={16}/>{run.score}</span> :
              run.combo > 1 ? <span className="combo-pop" key={run.combo} aria-label={`Combo ×${run.combo}`}><Flame size={17}/>×{run.combo}</span> :
              <span aria-label={`${countWins(run)} ${t("risolti","solved")}`}><CircleCheck size={17}/>{countWins(run)}</span>}
          </div>
        </div>

        <div className="play-board">
          {replay ? <SolutionLine puzzle={puzzle} progress={progress}/> :
            <ChessBoard key={index} fen={feedback?.fen ?? puzzle.fen} orientation={side} language={lang}
              selected={selected} lastMove={feedback?.move ?? (puzzle.tactic ? parseMove(puzzle.tactic.last) : null)} hint={guide} themeId={progress.activeTheme}
              failedMove={feedback?.attempt} flash={won} locked={won} onSquare={onSquare}/>}
        </div>

        {!replay && <div className={`response ${feedback?.kind ?? (hint ? "hint" : "")}`}>
          <div className="coach-bird"><Pico mood={won ? "cheer" : feedback || hint ? "think" : "idle"}/></div>
          <div className="move-message" role="status" aria-atomic="true">
            <h1>{heading}</h1>
            <p>{info}</p>
          </div>
          {won && feedback.gain !== undefined &&
            <button className="move-gain" onClick={()=>setDialog("reward")}
              aria-label={`+${feedback.gain} XP · ${t("Dettagli e premi","Details and rewards")}`}>
              {feedback.level || feedback.awards?.length ? <Trophy size={16}/> : null}
              +{feedback.gain} XP <ChevronRight size={16}/>
            </button>}
        </div>}

        <div className="move-actions">
          {won ? <>
            {hasLine && <button className="action light" aria-pressed={replay} onClick={()=>setReplay(!replay)}>
              <ListTree size={19}/>{replay ? t("Torna","Back") : t("Variante","Replay")}
            </button>}
            <button className="action advance" onClick={nextBoard}>{nextLabel}<ArrowRight size={20}/></button>
          </> : <>
            {canRetry && <button className="action retry-action" onClick={retry}>
              <RotateCcw size={18}/>{t("Riprova","Try again")}
            </button>}
            {(!canRetry || hint<2) && <button className={`action light hint-action ${canRetry?"compact":""}`}
              onClick={help} disabled={hint===2} aria-label={hintLabel} title={hintLabel}>
              <Lightbulb size={20} fill="#ffd655" color="#9b6306"/>{!canRetry && hintLabel}
            </button>}
            {mode === "daily" && <button className="action light skip" onClick={()=>setDialog("skip")}>
              {t("Salta","Skip")}<SkipForward size={17}/>
            </button>}
            {practice && <button className="action advance" onClick={nextBoard}>{nextLabel}<ArrowRight size={18}/></button>}
          </>}
        </div>
      </div>
      {dialog==="reward" && feedback && <Modal title={t("XP guadagnati","XP earned")} closeLabel={closeLabel} onClose={()=>setDialog(null)}>
        <div className="reward-detail">
          <div><Zap size={21}/>{t("Punti base","Base points")}<strong>+{baseXp(puzzle)} XP</strong></div>
          {!!feedback.bonus && <div><Flame size={21}/>{t("Bonus","Bonus")}<strong>+{feedback.bonus} XP</strong></div>}
          <div>{t("Totale","Total")}<strong>+{feedback.gain} XP</strong></div>
        </div>
        {run.assisted && <p>{t("Con un aiuto o dopo un errore ottieni i punti base del puzzle.","After a hint or mistake you earn the base points for the puzzle.")}</p>}
        {feedback.level && <strong>{t("Nuovo livello","Level up")} · {feedback.level}</strong>}
        {feedback.awards?.map(id=><div className="prize" key={id}><Medal id={id}/>{badgeInfo(id,lang).name}</div>)}
      </Modal>}
      {dialog && dialog!=="reward" && <Modal title={dialog === "guide" ? t("Come si gioca", "How to play") : dialog === "skip" ? t("Ripassa a fine sfida","Review at the end") : t("Vuoi uscire?", "Leave the game?")} closeLabel={closeLabel} onClose={() => setDialog(null)}>
        {dialog === "guide" ? <>
          {mode === "daily" ? <p>{t("I cinque puzzle diventano progressivamente più impegnativi. Gioca la prima mossa e, quando disponibile, esplora la variante.", "The five puzzles get progressively more challenging. Play the first move and explore the line when available.")}</p> : puzzle.tactic ? <p>{t("Il numero indica la difficoltà del puzzle su Lichess. Gli XP base aumentano con la difficoltà. Gioca solo la prima mossa, poi usa le frecce per esplorare la variante.",
            "The number is the Lichess puzzle rating. Harder puzzles earn more base XP. Play the first move, then use the arrows to explore the line.")}</p> :
          puzzle.rating && <p>{t("Da 300 a 2000, i valori indicano la difficoltà stimata da OneMove.", "Values from 300 to 2000 show estimated OneMove difficulty.")}</p>}
          <ol className="steps">
            <li>{t("Il pedone accanto alla difficoltà indica il tuo colore. Giochi dal basso.", "The pawn shows your colour. Your side is always at the bottom.")}</li>
            <li>{t("Tocca o trascina un tuo pezzo. I punti indicano le mosse possibili, i cerchi rossi le catture.", "Tap or drag your piece. Dots show legal moves and red rings show captures.")}</li>
            <li>{t("Tocca la destinazione. Ogni puzzle si risolve in una sola mossa.", "Tap a destination. Each puzzle takes just one move.")}</li>
          </ol>
          <p>{rush ? t("Hai 3 vite. Il primo errore su ogni scacchiera costa una vita. Puoi riprovare senza punti extra.", "You have 3 lives. The first miss on each board costs one life. Retry for practice only.") :
            t("Puoi riprovare quante volte vuoi.", "Retry as often as you like.")} {t("Con un aiuto guadagni XP base, senza bonus o combo.", "Hints give base XP but reset your combo and first-try bonus.")}</p>
        </> : dialog === "skip" ? <><p>{t("Ritroverai questo puzzle nel ripasso di fine sfida. Guadagnerai gli XP quando lo risolverai.","Review this puzzle at the end of the challenge. You earn XP when you solve it.")}</p><button className="action light" onClick={studyLater}>{t("Salta il puzzle","Skip puzzle")}</button></> : <>
          <p>{mode === "daily" ? t("I progressi di oggi sono salvati. Puoi riprendere dalla prima posizione da risolvere.", "Your daily progress is saved. Resume at the next unsolved puzzle.") :
            t("La partita finirà qui. Gli XP guadagnati restano tuoi.", "This run will end. You keep your XP.")}</p>
          <button className="action light" onClick={onLeave}>{archiveDate?t("Torna all’archivio","Back to archive"):t("Torna alla home", "Go home")}</button>
        </>}
        <button className="action" onClick={() => setDialog(null)}>{t("Continua a giocare", "Keep playing")}<ChevronRight /></button>
      </Modal>}
    </main>
  );
}
