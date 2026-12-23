import type { PuzzleTheme } from "./puzzles";
import type { Progress } from "./progress";

export const MISSIONS = [
  { id: "solved", goal: 3, xp: 15, it: "Risolvi 3 puzzle", en: "Solve 3 puzzles" },
  { id: "mates", goal: 1, xp: 20, it: "Dai scacco matto", en: "Deliver checkmate" },
  { id: "clean", goal: 3, xp: 25, it: "Risolvi 3 puzzle al primo colpo", en: "Solve 3 on your first try" },
] as const;
export type Mission = typeof MISSIONS[number];
export type Journal = {
  date: string;
  claimed: Mission["id"][];
  solved: number;
  mates: number;
  clean: number;
};

export function journalFor(progress: Progress, date: string): Journal {
  return progress.journal?.date === date ? progress.journal :
    { date, claimed: [], solved: 0, mates: 0, clean: 0 };
}

export function recordMission(progress: Progress, date: string, theme: PuzzleTheme, clean: boolean) {
  const journal = journalFor(progress, date);
  journal.solved += 1;
  if (theme === "mate") journal.mates += 1;
  if (clean) journal.clean += 1;
  progress.journal = journal;
}

export function claimMission(progress: Progress, date: string, mission: Mission) {
  const journal = journalFor(progress, date);
  if (journal[mission.id] < mission.goal || journal.claimed.includes(mission.id)) return false;
  progress.xp += mission.xp;
  journal.claimed.push(mission.id);
  return true;
}
