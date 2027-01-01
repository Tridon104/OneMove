"use client";
import {mobilePort} from "@/lib/mobile-ads";
import {todays} from "@/lib/video-rewards";
import {todayKey} from "@/lib/schedule";
import {SavePuzzle} from "./pico-training";
import {CounterPreview} from "./counter-preview";
import {PuzzleReport} from "./report";

import { AnimatedNumber } from "./animated-number";

import { useContext, useMemo, useRef, useState } from "react";
import type { Square } from "chess.js";
import {RushLives} from "./art/round";
import { ArrowRight, ChartNoAxesColumnIncreasing, CircleCheck, Flame, ChevronLeft, SkipForward, Trophy, ChevronRight, CircleHelp, Lightbulb, RotateCcw, Volume2, VolumeX, X, Zap } from "lucide-react";
import { hasContinuation } from "@/lib/solution-line";
import { SolutionLine } from "./solution-line";
import { GameArt } from "./app-art";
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
import { measure,reminderVisit } from "@/lib/metrics";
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
  counter?: Extract<import("@/lib/rules").Miss,{kind:"counter"}>;
  bonus?: number;
  fen?: string;
  gain?: number;
  awards?: string[];
  level?: string;
};

// A WebView may suppress the compatibility click immediately after a fast
// drag. Give the regular click priority and recover only a stationary tap on
// this exact button. Leaving the button or opening a dialog cancels recovery.
function Advance({label,advance,size}:{label:string;advance:()=>void;size:number}){
  const app=useContext(GameArt);
  const tap=useRef<{id:number;x:number;y:number;time:number}|null>(null);
  const pending=useRef<number|undefined>(undefined);
  const reset=()=>{
    tap.current=null;
    clearTimeout(pending.current);
    pending.current=undefined;
  };
  return <button className="action advance" onClick={()=>{reset();advance();}}
    onPointerDown={e=>{
      reset();
      if(app&&e.isPrimary&&e.pointerType==="touch"){
        tap.current={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp};
      }
    }}
    onPointerCancel={reset}
    onPointerMove={e=>{
      const t=tap.current;
      if(t&&Math.hypot(e.clientX-t.x,e.clientY-t.y)>9)reset();
    }}
    onPointerUp={e=>{
      const t=tap.current;
      tap.current=null;
      const button=e.currentTarget,x=e.clientX,y=e.clientY;
      if(!t||t.id!==e.pointerId||e.timeStamp-t.time>450||Math.hypot(x-t.x,y-t.y)>9)return;
      pending.current=window.setTimeout(()=>{
        if(button.isConnected&&!document.hidden&&button.contains(document.elementFromPoint(x,y)))button.click();
      },85);
    }}>{label}<ArrowRight size={size}/></button>;
}

export function PlayScreen({ initial, progress, onLeave, onFinish, archiveDate }: Props) {
  const inApp=!!useContext(GameArt);
  const [run, setRun] = useState(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [clue,setClue]=useState(-1);
  const [hint, setHint] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [preview,setPreview]=useState(false);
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
  const hasLine = hasContinuation(puzzle,feedback?.move);
  // Rush has already recorded the miss and saved the next board. Replays are practice only.
  const practice = rush && run.marks[index] === "miss";
  const tutorial = mode === "training" && puzzles.length === 1 && puzzle.id === "h002";
  const extra=mode==="training"&&!archiveDate&&!tutorial&&!hint&&!feedback;
  const guide = tutorial && !won ? (selected===coach.answer.from?coach.answer:{from:coach.answer.from}) : !won && hint === 2 ? coach.answer : !won && hint === 1 ? { from: coach.answer.from } : null;
  const hintLabel = hint === 0 ? t("Suggerimento","Hint") : hint === 1 ? t("Mostra la mossa","Show move") : t("Segui la freccia","Follow the arrow");
  const heading = won ? puzzle.theme==="mate" ? t("Scacco matto!","Checkmate!") : t("Ottima mossa!","Great move!") :
    lost ? t("Una vita in meno","One life lost") :
    canRetry ? t("Mossa da rivedere","Review this move") :
    feedback ? t("Tocca a te","Your move") :
    hint ? t("Suggerimento","Hint")+" "+hint+"/2" :
    extra&&clue===index?t("Indizio tattico","Tactical clue"):practice ? t("Ripasso","Practice") : coach.objective;
  const info = feedback?.message ?? (tutorial ? selected===coach.answer.from?coach.second:coach.first : hint === 2 ? coach.second : hint === 1 ? coach.first :
    extra&&clue===index?coach.why:selected ? t("I punti indicano le mosse, i cerchi le catture.", "Dots show moves, rings show captures.") :
    practice ? t("Puoi riprovare senza perdere vite o punti.", "Try again without losing lives or points.") :
    t(`Tocca o trascina un pezzo ${color.toLowerCase()}.`, "Tap or drag a {0} piece.", color.toLowerCase()));

  function retry() {
    setPreview(false);
    setReplay(false);
    setFeedback(null);
    setHint(0);
    setSelected(null);
  }

  function revealClue(){
    const draft=loadProgress();
    const token=todays(draft.videos,todayKey()).find(c=>c.kind==="hint"&&!c.spent);
    if(!token||!extra)return;
    token.spent=true;
    const updated=assistedRun(run,draft);
    if(draft.resume)draft.resume.run=updated;
    setRun(updated);
    saveProgress(draft);
    setClue(index);
  }

  function help() {
    if (won || hint === 2) return;
    measure("hint");
    if (!practice && !run.assisted) {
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
    if (won || preview) return;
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
      setFeedback({ kind: "invalid", message: t(`Scegli prima un pezzo ${color.toLowerCase()}.`, "Choose a {0} piece first.", color.toLowerCase()) });
      return;
    }
    const move = { from, to: square, promotion: "q" };
    const verdict = isWinningMove(puzzle, move);
    if(verdict.reason!=="illegal"){
      if(mode==="daily")reminderVisit("returnMove");
      measure("firstMove",true);
      measure(verdict.ok?"solved":"mistake");
    }
    if (verdict.reason === "illegal") {
      setFeedback({ kind: "invalid", message: t(
        `${from} → ${square} non è consentita. Scegli una casella evidenziata o un altro pezzo.`,
        "{0} → {1} is illegal. Choose a marked square or another piece.", from, square,
      ) });
      return;
    }
    setSelected(null);
    const counter = !verdict.ok && verdict.detail.kind==="counter" ? verdict.detail : undefined;
    const message = verdict.ok ? coach.why : explainMiss(verdict.detail, lang);
    if (practice) {
      if (verdict.ok) {
        setFeedback({ kind: "correct", message, move, fen: verdict.fen });
      } else setFeedback({ kind: "retry", message, counter, attempt:move });
      playSound(verdict.ok ? "good" : "bad", progress.muted);
      return;
    }
    if (!verdict.ok) measure("retry-"+puzzle.theme);
    if (!verdict.ok && !rush) {
      // Persist the first miss immediately. Further tries change only feedback.
      if(!run.assisted){
        const draft=loadProgress();
        const assisted=assistedRun(run,draft);
        if(draft.resume)draft.resume.run=assisted;
        setRun(assisted);
        saveProgress(draft);
      }
      playSound("bad", progress.muted);
      setFeedback({ kind: "retry", message, counter, attempt:move });
      return;
    }
    const draft=loadProgress();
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
      setFeedback({ kind: "miss", message, counter, attempt:move });
      playSound("bad", progress.muted);
      return;
    }
    if (progress.haptics) {
      const port=mobilePort();
      if(port)port.postMessage("tap");
      else navigator.vibrate?.(12);
    }
    const awards = draft.badges.slice(previousBadges);
    const rank = rankForXp(draft.xp);
    const level = rank !== previousRank ? localName(rank.title, lang) : undefined;
    setFeedback({
      kind: "correct", move, fen: verdict.fen, gain: next.xp - run.xp, bonus:next.xp-run.xp-baseXp(puzzle), awards, level,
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
            <div className="track"><span style={{ transform: `translateX(${100 * run.marks.length / puzzles.length - 100}%)` }} /></div>
          </div>
          {rush && <RushLives count={run.lives} language={lang}/>}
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
            {mode === "daily" || archiveDate ? dailyDifficulty(puzzle.track ? puzzle.track-4 : index, lang) : puzzle.rating}
          </span>}
          <div className="run-stats">
            <span title={t("XP della partita","Run XP")} aria-label={`${run.xp} XP ${t("partita","run")}`}>
              <Zap fill="#ffb828" color="#e9940b" size={17}/>{inApp?run.xp:<AnimatedNumber value={run.xp} still={progress.reducedMotion||rush}/>} XP
            </span>
            {rush ? <span aria-label={t("Punti","Score")+" "+run.score}><Trophy size={16}/>{run.score}</span> :
              run.combo > 1 ? <span className="combo-pop" key={run.combo} aria-label={`Combo ×${run.combo}`}><Flame size={17}/>×{run.combo}</span> :
              <span aria-label={`${countWins(run)} ${t("risolti","solved")}`}><CircleCheck size={17}/>{countWins(run)}</span>}
          </div>
        </div>

        <div className="play-board">
          {preview && feedback?.counter && feedback.attempt ?
            <CounterPreview mateInOne={puzzle.tactic?.motif==="mateIn1"} attempt={feedback.attempt} reply={feedback.counter} side={side} progress={progress} paused={!!dialog}/> :
            replay ? <SolutionLine puzzle={puzzle} progress={progress}/> :
            <ChessBoard key={inApp?undefined:index} positionId={index} fen={feedback?.fen ?? puzzle.fen} orientation={side} language={lang}
              selected={selected} lastMove={feedback?.move ?? (puzzle.tactic ? parseMove(puzzle.tactic.last) : null)} hint={guide} themeId={progress.activeTheme}
              failedMove={feedback?.attempt} flash={won} locked={won} onSquare={onSquare}/>}
        </div>

        {!preview && !replay && <div className={`response ${feedback?.kind ?? (hint ? "hint" : "")}`}>
          <div className="coach-bird"><Pico mood={won ? "cheer" : feedback || hint ? "think" : "idle"}/></div>
          <div className="move-message" role="status" aria-atomic="true">
            <h1>{feedback?.counter ? lost ? heading : "Pico Coach" : heading}</h1>
            {feedback?.counter && <button className="pico-show" onClick={()=>setPreview(true)}>
              {t("Mostrami perché","Show me why")}<ChevronRight size={16} strokeWidth={3}/>
            </button>}
            <p>{info.replace(/([a-h][1-8]) → ([a-h][1-8])/g, "$1\u00a0→\u00a0$2")}</p>
          </div>
          {won && feedback.gain !== undefined &&
            <button className="move-gain" onClick={()=>setDialog("reward")}
              aria-label={`+${feedback.gain} XP · ${t("Dettagli e premi","Details and rewards")}`}>
              {feedback.level || feedback.awards?.length ? <Trophy size={16}/> : null}
              +{feedback.gain} XP <ChevronRight size={16}/>
            </button>}
        </div>}

        <div className="move-actions">
          {preview ? <>
            <button className="action light" onClick={()=>setPreview(false)}><ChevronLeft size={18}/>{t("Indietro","Back")}</button>
            <button className="action retry-action" onClick={retry}><RotateCcw size={18}/>{t("Riprova","Try again")}</button>
          </> : won ? <>
            {hasLine && <button className="action light why-action" aria-expanded={replay} onClick={()=>setReplay(!replay)}>
              {replay ? <><ChevronLeft size={18}/>{t("Torna","Back")}</> :
                <span>{t("Perché funziona?","Why it works")}<small>{t("Vedi le prossime mosse","See the next moves")}</small></span>}
            </button>}
            <Advance label={nextLabel} advance={nextBoard} size={20}/>
          </> : <>
            {canRetry && <button className={practice ? "action light retry-action" : "action retry-action"} onClick={retry}>
              <RotateCcw size={18}/>{t("Riprova","Try again")}
            </button>}
            {extra&&clue!==index&&todays(progress.videos,todayKey()).some(c=>c.kind==="hint"&&!c.spent)&&
              <button className="action light" onClick={revealClue}>{t("Indizio","Clue")}</button>}
            {(!canRetry || hint<2) && <button className={`action light hint-action ${canRetry?"compact":""}`}
              onClick={help} disabled={hint===2} aria-label={hintLabel} title={hintLabel}>
              <Lightbulb size={20} fill="#ffd655" color="#9b6306"/>{!canRetry && hintLabel}
            </button>}
            {mode === "daily" && <button className="action light skip" onClick={()=>setDialog("skip")}>
              {t("Salta","Skip")}<SkipForward size={17}/>
            </button>}
            {practice && <Advance label={nextLabel} advance={nextBoard} size={18}/>}
          </>}
        </div>
      </div>
      {preview&&feedback?.attempt&&<div className="coach-report"><PuzzleReport language={lang} context={[mode,archiveDate||run.date,index+1,puzzle.id,feedback.attempt.from+feedback.attempt.to].join(" ")}/></div>}
      {dialog==="reward" && feedback && <Modal title={t("XP guadagnati","XP earned")} closeLabel={closeLabel} onClose={()=>setDialog(null)}>
        <SavePuzzle progress={progress} puzzle={puzzle}/>
        {feedback.move && <strong>{feedback.move.from} → {feedback.move.to} · {heading}</strong>}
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
          {won&&<SavePuzzle progress={progress} puzzle={puzzle}/>}
          <PuzzleReport language={lang} context={[mode,archiveDate||run.date,index+1,puzzle.id,feedback?.attempt?feedback.attempt.from+feedback.attempt.to:""].join(" ").trim()}/>
          <ol className="steps">
            <li>{t("Il pedone sopra la scacchiera indica il tuo colore. Giochi dal basso.", "The pawn shows your colour. You play from the bottom.")}</li>
            <li>{t("Tocca o trascina un pezzo. I punti indicano le mosse, i cerchi le catture.", "Tap or drag a piece. Dots show moves, rings show captures.")}</li>
            <li>{t("Dopo la prima mossa, tocca “Perché funziona?” per vedere come prosegue il gioco. Usa le frecce per esplorare le risposte.", "After the first move, tap “Why it works” to see how the game continues. Use the arrows to step through the replies.")}</li>
          </ol>
          {rush && <p>{t("Hai 3 vite. Solo il primo errore su ogni scacchiera costa una vita. Puoi riprovare per allenarti.", "You have 3 lives. Only the first mistake on each board costs a life. Retry to practise.")}</p>}
          <p className="stat-tip">{t("Più il puzzle è difficile, più XP vale. Dopo un aiuto o un errore ricevi solo gli XP base.", "Harder puzzles earn more XP. After a hint or mistake, you earn base XP only.")}</p>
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
