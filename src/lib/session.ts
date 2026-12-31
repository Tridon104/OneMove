import { noteAttempt } from "./training";
import type { Puzzle } from "./puzzles";
import { applySolve, completeDaily, grantBadge, type Progress, type DailyMark } from "./progress";
import { recordMission } from "./missions";

export type Mode = "daily" | "rush" | "training";
export type Run = {
  mode: Mode;
  date: string;
  puzzles: Puzzle[];
  index: number;
  marks: DailyMark[];
  assisted: boolean;
  xp: number;
  combo: number;
  score: number;
  started: number; ms: number;
  lives: number;
  revived?: boolean;
  drill?:"focus"|"rematch"|"extra"|"follow";
};

export function baseXp(puzzle: Puzzle) {
  return puzzle.tactic && puzzle.rating ? Math.round(puzzle.rating / 50) : puzzle.difficulty * 12;
}

export function dailySteps(progress: Progress, date: string) {
  const record = progress.daily[date];
  // Old saves may include skipped boards. Only resume a solved prefix.
  const marks = record?.marks ?? [];
  const miss = marks.indexOf("miss");
  return miss < 0 ? marks : marks.slice(0, miss);
}

export function startRun(mode: Mode, puzzles: Puzzle[], progress: Progress, date: string): Run {
  const record = mode === "daily" ? progress.daily[date] : undefined;
  const marks = record ? dailySteps(progress, date) : [];
  return {
    mode, date, puzzles, marks, index: marks.length,
    xp: record?.xp ?? 0, assisted: !!record?.assisted,
    started: record?.started ?? Date.now(), ms: record?.ms ?? 0,
    lives: 3, score: 0,
    combo: record?.assisted ? 0 : marks.length - Math.max(marks.lastIndexOf("retry"),marks.lastIndexOf("study")) - 1,
  };
}

export function assistedRun(run: Run, progress: Progress): Run {
  if (run.mode === "daily") {
    const record = progress.daily[run.date];
    if (!record?.completed && dailySteps(progress, run.date).length === run.index) {
      progress.daily[run.date] = {
        ...record, completed: false, chestOpened: false, marks: run.marks, started:run.started, assisted: true,
      };
    }
  }
  return { ...run, assisted: true, combo: 0 };
}

export function countWins(run: Run) {
  return run.marks.filter(mark => mark === "first" || mark === "retry").length;
}

export function finished(run: Run) {
  return run.lives === 0 || run.marks.length === run.puzzles.length;
}

// A committed step is a solve or a lost life in Rush. Daily and training
// mistakes stay on the same board and never require a timed transition.
export function commitStep(progress: Progress, run: Run, solved: boolean): Run | null {
  const { mode, index, date, puzzles } = run;
  if (finished(run) || run.marks.length !== index || (!solved && mode !== "rush")) return null;
  if (mode === "daily" && (progress.daily[date]?.completed ||
      dailySteps(progress, date).length !== index)) return null;

  const puzzle = puzzles[index];
  const clean = solved && !run.assisted;
  const combo = clean ? run.combo + 1 : 0;
  if(solved&&mode==="training"&&run.drill==="focus"){
    const count=progress.coaching?.date===date?progress.coaching.count:0;
    progress.coaching={date,count:count+1};
  }
  const rematch=solved&&mode==="training"&&run.drill==="rematch"&&progress.rematchDay!==date;
  if(rematch)progress.rematchDay=date;
  const gain = solved ? (rematch?10:0) + baseXp(puzzle) + (clean ? 8 : 0) + Math.min(combo, 8) * 2 : 0;
  const mark = !solved ? "miss" : clean ? "first" : "retry";
  const next: Run = {
    ...run, ms: Math.max(100,Math.floor((Date.now()-run.started)/100)*100), marks: [...run.marks, mark], combo,
    score: run.score + gain + combo * 10, xp: run.xp + gain,
    lives: run.lives - (solved ? 0 : 1),
  };
  noteAttempt(progress.skills, puzzle.id, clean, date);
  if (solved) {
    applySolve(progress, puzzle.theme, gain);
    recordMission(progress, date, puzzle.theme, clean);
    if (clean) progress.cleanSolves += 1;
    if (progress.cleanSolves >= 10) grantBadge(progress, "clean-10");
    if (progress.solves >= 50) grantBadge(progress, "solves-50");
    if (progress.forks && progress.mates && progress.hanging) grantBadge(progress, "trio");
  }
  if (mode === "daily") {
    completeDaily(progress, date, next.marks);
    Object.assign(progress.daily[date], {xp: next.xp, started:run.started, ms:next.ms});
  } else if (mode === "rush") {
    if (index === 0) progress.rushesPlayed += 1;
    const wins = countWins(next);
    progress.bestRush = Math.max(progress.bestRush, wins);
    progress.bestCombo = Math.max(progress.bestCombo, combo);
    if (combo >= 5) grantBadge(progress, "combo-5");
    if (combo >= 10) grantBadge(progress, "combo-10");
    if (wins >= 10) grantBadge(progress, "rush-10");
    if (wins >= 20) grantBadge(progress, "rush-20");
  }
  return next;
}

// A deferred board never earns XP, a chest or a clean solve until it is played.
export function deferDaily(progress:Progress, run:Run):Run|null {
  const {date,index,puzzles} = run;
  if (run.mode!=="daily" || finished(run) || run.marks.length!==index ||
      dailySteps(progress,date).length!==index || progress.daily[date]?.completed) return null;
  const marks:DailyMark[] = [...run.marks,"study"];
  const ms = Math.max(100, Math.floor((Date.now()-run.started)/100)*100);
  completeDaily(progress,date,marks);
  Object.assign(progress.daily[date],{xp:run.xp,started:run.started,ms});
  noteAttempt(progress.skills,puzzles[index].id,false,date);
  return {...run,marks,index:index+1,ms,assisted:false,combo:0};
}

export function recoverDaily(progress:Progress, run:Run, index:number):Run|null {
  const record=progress.daily[run.date];
  if (run.mode!=="daily" || !record || record.completed || record.marks.length!==5 ||
      record.marks[index]!=="study") return null;
  const puzzle=run.puzzles[index];
  const marks=record.marks.slice();
  marks[index]="retry";
  const gain=baseXp(puzzle);
  applySolve(progress,puzzle.theme,gain);
  recordMission(progress,run.date,puzzle.theme,false);
  completeDaily(progress,run.date,marks);
  const xp=(record.xp??0)+gain;
  progress.daily[run.date].xp=xp;
  return {...run,marks,xp};
}
