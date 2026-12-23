import { BADGES, THEMES, TITLES, rankForXp, type ThemeId } from "@/lib/rewards";
import { todayKey, yesterdayKey } from "@/lib/schedule";

export type DailyMark = "first" | "retry" | "miss";

export type DailyRecord = {
  marks: DailyMark[];
  completed: boolean;
  chestOpened: boolean;
};

export type Progress = {
  xp: number;
  streak: number;
  bestStreak: number;
  lastDailyDate: string | null;
  freezeAvailable: boolean;
  daily: Record<string, DailyRecord>;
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
  muted: boolean;
  rushesPlayed: number;
};

const KEY = "one-move-progress-v1";
const listeners = new Set<() => void>();

export function subscribeProgress(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emitProgress() {
  listeners.forEach((listener) => listener());
}

export function defaultProgress(): Progress {
  return {
    xp: 0,
    streak: 0,
    bestStreak: 0,
    lastDailyDate: null,
    freezeAvailable: true,
    daily: {},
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
    muted: false,
    rushesPlayed: 0,
  };
}

export function loadProgress(): Progress {
  if (typeof window === "undefined") return defaultProgress();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaultProgress();
    return { ...defaultProgress(), ...JSON.parse(raw) } as Progress;
  } catch {
    return defaultProgress();
  }
}

export function getProgressSnapshot() {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(KEY) ?? "";
}

export function getServerProgressSnapshot() {
  return "__server__";
}

export function parseProgress(raw: string): Progress {
  if (!raw) return defaultProgress();
  try {
    return { ...defaultProgress(), ...JSON.parse(raw) } as Progress;
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress: Progress) {
  window.localStorage.setItem(KEY, JSON.stringify(progress));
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
  theme: "hanging" | "mate" | "fork",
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

export function completeDaily(
  progress: Progress,
  dateKey: string,
  marks: DailyMark[],
) {
  const completed = marks.length === 5 && marks.every((mark) => mark !== "miss");
  const perfect = completed && marks.every((mark) => mark === "first");
  progress.daily[dateKey] = {
    marks,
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
      progress.freezeAvailable &&
      progress.lastDailyDate < yesterday
    ) {
      progress.freezeAvailable = false;
      progress.streak += 1;
    } else {
      progress.streak = 1;
    }
    progress.lastDailyDate = dateKey;
    progress.bestStreak = Math.max(progress.bestStreak, progress.streak);
    progress.freezeAvailable = progress.streak > 0 ? progress.freezeAvailable || progress.streak % 7 === 0 : progress.freezeAvailable;
    if (progress.streak > 0 && progress.streak % 7 === 0) progress.freezeAvailable = true;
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
  const xp = 40 + Math.floor(Math.random() * 50);
  progress.xp += xp;
  rewards.push({ kind: "xp", amount: xp, label: `+${xp} XP` });

  const lockedThemes = THEMES.filter((theme) => !progress.unlockedThemes.includes(theme.id));
  const lockedTitles = TITLES.filter((title) => !progress.unlockedTitles.includes(title));
  const lockedBadges = BADGES.filter((badge) => !progress.badges.includes(badge.id));

  const roll = Math.random();
  if (lockedThemes.length && roll < 0.45) {
    const theme = lockedThemes[Math.floor(Math.random() * lockedThemes.length)];
    progress.unlockedThemes.push(theme.id);
    rewards.push({ kind: "theme", id: theme.id, label: theme.name });
  } else if (lockedTitles.length && roll < 0.8) {
    const title = lockedTitles[Math.floor(Math.random() * lockedTitles.length)];
    progress.unlockedTitles.push(title);
    rewards.push({ kind: "title", title, label: title });
  } else if (!progress.freezeAvailable) {
    progress.freezeAvailable = true;
    rewards.push({ kind: "freeze", label: "Streak freeze" });
  } else if (lockedBadges.length) {
    const badge = lockedBadges[Math.floor(Math.random() * lockedBadges.length)];
    grantBadge(progress, badge.id);
    rewards.push({ kind: "badge", id: badge.id, label: badge.name });
  } else {
    progress.xp += 30;
    rewards.push({ kind: "xp", amount: 30, label: "+30 bonus XP" });
  }

  if (Math.random() < 0.35) {
    const bonusXp = 15 + Math.floor(Math.random() * 25);
    progress.xp += bonusXp;
    rewards.push({ kind: "xp", amount: bonusXp, label: `+${bonusXp} spark XP` });
  }

  record.chestOpened = true;
  progress.chestsOpened += 1;
  if (progress.unlockedThemes.length >= 4) grantBadge(progress, "collector");
  if (progress.chestsOpened >= 5) grantBadge(progress, "chest-5");
  return rewards;
}

export function todayRecord(progress: Progress) {
  return progress.daily[todayKey()] ?? null;
}
