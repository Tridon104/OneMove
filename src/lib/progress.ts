import {weeklyXP} from "./daily-summary";
import type { LessonReview } from "./lesson-review";
import type { PuzzleTheme } from "./puzzles";
import { compareScores, cupPoints, weekDates, type CupRound } from "./cup";
import type { Language } from "./language";
import type { Journal } from "./missions";
import type { Run } from "./session";
import type { Invite } from "./challenge";
import { noteAttempt, type Skills } from "./training";
import { WELCOME_BOARDS, WELCOME_TITLES, LEVEL_BOARDS, RANKS, BADGES, THEMES, TITLES, rankForXp, type ThemeId } from "@/lib/rewards";
import { todayKey, yesterdayKey, RATED_CUP_START, cupPuzzles } from "@/lib/schedule";

export type DailyMark = "first" | "retry" | "miss" | "study";

export type DailyRecord = {
  course?: Exclude<import('./daily-level').Course,1>;
  marks: DailyMark[];
  completed: boolean;
  chestOpened: boolean;
  chestXP?: number;
  weeklyBonus?: boolean;
  welcome?: boolean;
  usedReserve?: boolean;
  assisted?: boolean;
  xp?: number; started?: number; ms?: number;
};

export type Progress = {
  favourites?:string[];
  coaching?:{date:string;count:number};
  rematchDay?:string;
  videos?:import("./video-rewards").Videos;
  resume?: {run:Run; target:Invite|null; review:boolean; archiveDay?:string};
  dailyTrack?: import('./daily-level').Track;
  duels: {course?:DailyRecord['course']; date:string; mine:CupRound; friend:CupRound}[];
  scarf?: "red" | "mint" | "violet" | "polar" | "solar" | "ocean";
  analytics?: boolean;
  lessons?: string[];
  unitResults?: Record<string, 1 | 2>; // 1 after help or retries, 2 on first try without help
  lessonReviews?: Record<string, LessonReview>;
  username?: string;
  club?: string;
  clubName?: string;
  language: Language;
  languageChosen: boolean;
  journal: Journal | null;
  featured: string | null;
  bestCombo: number;
  cleanSolves: number;
  reducedMotion: boolean;
  xp: number;
  streak: number;
  bestStreak: number;
  lastDailyDate: string | null;
  freezeAvailable: boolean;
  daily: Record<string, DailyRecord>;
  archiveDone?: Record<string, boolean>;
  cup: Record<string, CupRound>;
  bestCupWeek: number;
  bestCup: number;
  bestRush: number;
  badges: string[];
  unlockedThemes: ThemeId[];
  unlockedTitles: string[];
  activeTheme: ThemeId;
  activeTitle: string;
  chestsOpened: number;
  solves: number;
  mates: number;
  forks: number;
  hanging: number;
  perfectDailies: number;
  seenTutorial: boolean;
  skills: Skills;
  haptics: boolean;
  muted: boolean;
  rushesPlayed: number;
};

const KEY = "one-move-progress-v1";
const listeners = new Set<() => void>();

export function subscribeProgress(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function emitProgress() {
  listeners.forEach((listener) => listener());
}

export function defaultProgress(): Progress {
  return {
    language: "en",
    languageChosen: false,
    journal: null, duels: [],
    featured: null,
    bestCombo: 0,
    cleanSolves: 0,
    reducedMotion: false,
    xp: 0,
    streak: 0,
    bestStreak: 0,
    lastDailyDate: null,
    freezeAvailable: true,
    daily: {},
    cup: {},
    bestCupWeek: 0,
    bestCup: 0,
    bestRush: 0,
    badges: [],
    unlockedThemes: ["walnut"],
    unlockedTitles: ["Quiet Eye"],
    activeTheme: "walnut",
    activeTitle: "Quiet Eye",
    chestsOpened: 0,
    solves: 0,
    mates: 0,
    forks: 0,
    hanging: 0,
    perfectDailies: 0,
    seenTutorial: false,
    skills: {}, haptics: true,
    muted: false,
    rushesPlayed: 0,
  };
}

let volatile: string | null = null;

export function loadProgress(): Progress {
  return parseProgress(getProgressSnapshot());
}

export function getProgressSnapshot() {
  if (typeof window === "undefined") return "";
  try {
    return volatile ?? window.localStorage.getItem(KEY) ?? "";
  } catch {
    return volatile ?? "";
  }
}

export function getServerProgressSnapshot() {
  return "__server__";
}

// The installed app supplies a default. Explicit player choices still win.
let appLanguage: Language | undefined;
export function setAppLanguageFallback(value: Language) { appLanguage=value; }

export function parseProgress(raw: string): Progress {
  const browserLanguage: Language = appLanguage ?? (typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("it") ? "it" : "en");
  if (!raw) return {...defaultProgress(),language:browserLanguage};
  try {
    const saved = JSON.parse(raw);
    // Previous builds wrote Italian on every save, even without a language choice.
    const language: Language = saved?.languageChosen ? saved.language === "it" ? "it" : "en" : browserLanguage;
    return unlockLevels({ ...defaultProgress(), ...saved, language });
  } catch {
    return defaultProgress();
  }
}

function unlockLevels(progress: Progress) {
  LEVEL_BOARDS.forEach((board,i) => {
    if (progress.xp >= RANKS[i+1].minXp && !progress.unlockedThemes.includes(board.id))
      progress.unlockedThemes.push(board.id);
  });
  return progress;
}

export function saveProgress(progress: Progress) {
  unlockLevels(progress);
  const data = JSON.stringify(progress);
  try {
    window.localStorage.setItem(KEY, data);
    volatile = null;
  } catch {
    // Keep the game playable in a storage-restricted browser.
    volatile = data;
  }
  emitProgress();
}

export function grantBadge(progress: Progress, id: string) {
  if (!progress.badges.includes(id) && BADGES.some((badge) => badge.id === id)) {
    progress.badges.push(id);
    return true;
  }
  return false;
}

export function applySolve(
  progress: Progress,
  theme: PuzzleTheme,
  xpGain: number,
) {
  const before = rankForXp(progress.xp);
  progress.xp += xpGain;
  progress.solves += 1;
  if (theme === "hanging") progress.hanging += 1;
  if (theme === "mate") progress.mates += 1;
  if (theme === "fork") progress.forks += 1;
  const unlocked: string[] = [];
  if (grantBadge(progress, "first-solve")) unlocked.push("first-solve");
  if (progress.mates >= 10 && grantBadge(progress, "mate-10")) unlocked.push("mate-10");
  if (progress.forks >= 8 && grantBadge(progress, "fork-8")) unlocked.push("fork-8");
  if (progress.hanging >= 15 && grantBadge(progress, "hanging-15")) unlocked.push("hanging-15");
  const after = rankForXp(progress.xp);
  return { unlocked, rankedUp: after.id !== before.id, rank: after };
}

// Count distinct new Daily Fives, even when two devices played offline.
// Missing a day pauses the welcome journey without restarting it.
export function welcomeDays(progress:Pick<Progress,"daily">){
  return Object.keys(progress.daily).filter(key=>progress.daily[key].completed&&progress.daily[key].welcome).sort().slice(0,7);
}
export function welcomeXP(days:number){
  return (days>=4?100:0)+(days>=6?50:0);
}
export function reserveReady(progress:Pick<Progress,"daily">){
  return welcomeDays(progress).length>=5&&!Object.values(progress.daily).some(d=>d.usedReserve);
}
export function welcomeItems(progress:Progress){
  const n=welcomeDays(progress).length;
  WELCOME_BOARDS.forEach(({id},i)=>{
    if(n>=[2,7][i]&&!progress.unlockedThemes.includes(id))progress.unlockedThemes.push(id);
  });
  WELCOME_TITLES.forEach((name,i)=>{
    if(n>=[3,6][i]&&!progress.unlockedTitles.includes(name))progress.unlockedTitles.push(name);
  });
}

export function completeDaily(
  progress: Progress,
  dateKey: string,
  marks: DailyMark[],
) {
  const previous = progress.daily[dateKey];
  if (previous?.completed) {
    return { completed: true, perfect: previous.marks.every(mark => mark === "first"), unlocked: [] as string[] };
  }
  const completed = marks.length === 5 && marks.every(mark => mark === "first" || mark === "retry");
  const perfect = completed && marks.every((mark) => mark === "first");
  progress.daily[dateKey] = {
    ...previous,
    marks,
    assisted: false,
    completed,
    chestOpened: progress.daily[dateKey]?.chestOpened ?? false,
  };

  const unlocked: string[] = [];
  if (completed) {
    const yesterday = yesterdayKey(new Date(`${dateKey}T00:00:00Z`));
    if (progress.lastDailyDate === dateKey) {
      // already counted
    } else if (progress.lastDailyDate === yesterday) {
      progress.streak += 1;
    } else if (
      progress.lastDailyDate &&
      (progress.freezeAvailable||reserveReady(progress)) &&
      progress.lastDailyDate === yesterdayKey(new Date(yesterday + "T00:00:00Z"))
    ) {
      if(progress.freezeAvailable)progress.freezeAvailable = false;
      else progress.daily[dateKey].usedReserve=true;
      progress.streak += 1;
    } else {
      progress.streak = 1;
    }
    const earned=welcomeDays(progress).length;
    if(earned<7){
      progress.daily[dateKey].welcome=true;
      progress.xp+=welcomeXP(earned+1)-welcomeXP(earned);
      welcomeItems(progress);
    }
    progress.lastDailyDate = dateKey;
    progress.bestStreak = Math.max(progress.bestStreak, progress.streak);
    if (progress.streak > 0 && progress.streak % 7 === 0) {
      progress.freezeAvailable = true;
      if(!previous?.weeklyBonus){
        progress.daily[dateKey].weeklyBonus=true;
        progress.xp+=weeklyXP;
      }
    }
    if (grantBadge(progress, "daily-debut")) unlocked.push("daily-debut");
    if (perfect) {
      progress.perfectDailies += 1;
      if (grantBadge(progress, "perfect-daily")) unlocked.push("perfect-daily");
    }
    if (progress.streak >= 3 && grantBadge(progress, "streak-3")) unlocked.push("streak-3");
    if (progress.streak >= 7 && grantBadge(progress, "streak-7")) unlocked.push("streak-7");
  }

  return { completed, perfect, unlocked };
}

export type ChestReward =
  | { kind: "xp"; amount: number; label: string }
  | { kind: "theme"; id: ThemeId; label: string }
  | { kind: "title"; title: string; label: string }
  | { kind: "badge"; id: string; label: string }
  | { kind: "freeze"; label: string };

export function openDailyChest(progress: Progress, dateKey: string): ChestReward[] {
  const record = progress.daily[dateKey];
  if (!record?.completed || record.chestOpened) return [];

  const rewards: ChestReward[] = [];
  const xp = 50;
  progress.xp += xp;
  rewards.push({ kind: "xp", amount: xp, label: `+${xp} XP` });

  // Alternate a new board with a new title. Achievement badges are earned
  // only by meeting their criteria, never drawn from a chest.
  const themes = THEMES.filter(theme => !progress.unlockedThemes.includes(theme.id));
  const titles = TITLES.filter(title => !progress.unlockedTitles.includes(title));
  if (themes.length && (!titles.length || progress.chestsOpened % 2 === 0)) {
    const theme = themes[Math.floor(Math.random() * themes.length)];
    progress.unlockedThemes.push(theme.id);
    rewards.push({ kind: "theme", id: theme.id, label: theme.name });
  } else if (titles.length) {
    const title = titles[Math.floor(Math.random() * titles.length)];
    progress.unlockedTitles.push(title);
    rewards.push({ kind: "title", title, label: title });
  } else if (!progress.freezeAvailable) {
    progress.freezeAvailable = true;
    rewards.push({ kind: "freeze", label: "Streak freeze" });
  } else {
    progress.xp += 30;
    rewards.push({ kind: "xp", amount: 30, label: "+30 XP" });
  }

  record.chestXP=rewards.reduce((sum,r)=>sum+(r.kind==="xp"?r.amount:0),0);
  record.chestOpened = true;
  progress.chestsOpened += 1;
  for (const id of ["collector", "chest-5"]) {
    if ((id === "collector" ? progress.unlockedThemes.length >= 4 : progress.chestsOpened >= 5)
      && grantBadge(progress, id)) {
      rewards.push({ kind: "badge", id, label: BADGES.find(b => b.id === id)!.name });
    }
  }
  return rewards;
}

export function todayRecord(progress: Progress) {
  return progress.daily[todayKey()] ?? null;
}

export function cupCrowns(progress: Progress, date: string) {
  return weekDates(date).filter(day => progress.cup[day]?.hits >= 4).length;
}

// Reward improvements only. Playing the same course again never multiplies XP.
export function recordCup(progress: Progress, date: string, round: CupRound) {
  const best = progress.cup[date];
  if (!best && date >= RATED_CUP_START) {
    cupPuzzles(date).forEach((p,i)=>noteAttempt(progress.skills,p.id,round.marks[i],date));
  }
  const improved = !best || compareScores(round, best, date) > 0;
  const before = cupCrowns(progress, date);
  if (improved) progress.cup[date] = round;
  const crowns = cupCrowns(progress, date);
  const bonus = before < 3 && crowns >= 3;
  const gain = date >= RATED_CUP_START
    ? (cupPoints(round.marks) - cupPoints(best?.marks ?? [])) / 2
    : 5 * (round.hits - (best?.hits ?? 0));
  const xp = Math.max(0, gain) + (bonus ? 120 : 0);
  progress.xp += xp;
  progress.bestCup = Math.max(progress.bestCup, round.hits);
  progress.bestCupWeek = Math.max(progress.bestCupWeek, crowns);
  const badges: string[] = [];
  if (round.hits === 8 && grantBadge(progress, "cup-eight")) badges.push("cup-eight");
  if (bonus && grantBadge(progress, "cup-week")) badges.push("cup-week");
  return { xp, improved, bonus, badges };
}

export function seasonDays(progress: Progress, date: string) {
  return Object.keys(progress.daily).filter(key => key.startsWith(date.slice(0,7)) && progress.daily[key].completed).length;
}
